-- Sobra de OP cancelada ou devolvida volta ao estoque (PLANO_ALMOXARIFADO.md, item 5.11 / revisão R1, decidido pelo Matheus em 16/12/2026).
--
-- POR QUÊ: a baixa do kit não voltava quando a OP era cancelada, excluída ou devolvida. Com todos os itens sob controle em 2027, o saldo do sistema ficaria menor que o da
-- prateleira e a trava do Kit 100% barraria kit com material em mãos.
--
-- DECISÕES (16/12/2026): quem responde é o ALMOXARIFADO, numa lista (aba "A conferir"); a OP devolvida também entra, com a resposta "fica guardado com a OP".
--
-- O QUE FAZ:
--   estoque_sobras_de_op()  lista as OPs "Cancelado" (inclui a excluída, por isso roda com o poder do dono), "Devolvida PCP" e "Devolvida Comercial" que ainda têm material
--                           baixado no kit (saídas menos entradas de motivo 'kiting') e que não foram respondidas nesta etapa;
--   estoque_sobra_decidir(op, devolver)  numa transação só, com a mesma trava da baixa do kit: confere que a OP continua numa dessas etapas e que não se devolve mais do que
--                           está baixado; dá a entrada no estoque pelo MESMO motivo 'kiting' (assim, se a OP voltar, a baixa do kit tira de novo só o que faltar); tira a
--                           quantidade da separação salva; marca a OP como conferida e escreve o histórico. `devolver` vazio = nada voltou (fica guardado, ou foi usado).
-- A reserva NÃO é reaberta: OP morta não precisa, e a devolvida é reservada de novo pelo PCP ao liberar.
-- Nenhuma tabela, política, gatilho ou índice é tocado; nenhum dado existente é mexido.

create or replace function public.estoque_sobras_de_op()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $f$
declare v jsonb;
begin
  if coalesce(auth.role(), '') = 'authenticated' and not (select public.esta_logado()) then
    return jsonb_build_object('erro', 'Sua sessão expirou. Entre de novo no sistema e repita.');
  end if;
  -- quem responde pela sobra é quem cuida do estoque (a função passa por cima das regras da OP): Almoxarifado, Admin e gerentes, a mesma conta da tela
  if coalesce(auth.role(), '') = 'authenticated' and not ((select public.eh_admin()) or coalesce((select public.perfil_atual()), '') = 'Almoxarifado' or coalesce((select public.perfil_atual()), '') ~* '^gerente') then
    return jsonb_build_object('erro', 'Só o Almoxarifado, o Admin e os gerentes conferem a sobra de OP.');
  end if;
  with ops as (
    select o.id, o.opl, o.cliente_nome, o.status_geral, o.excluida_em, o.kit_conferencia
      from oples o
     where o.status_geral in ('Cancelado', 'Devolvida PCP', 'Devolvida Comercial')
  ), movs as (
    select o.id as opl_id, m.item_id, m.tipo, m.quantidade, m.criado_em
      from ops o
      join estoque_movimentos m on m.vinculo_tipo = 'op' and m.vinculo_id = o.id::text and m.motivo = 'kiting'
  ), ultimo as (
    select opl_id, max(criado_em) as em from movs group by opl_id
  ), baixado as (
    select opl_id, item_id, sum(case tipo when 'saida' then quantidade else -quantidade end) as qtd from movs group by opl_id, item_id
  ), linhas as (
    select b.opl_id, jsonb_agg(jsonb_build_object('item_id', c.id, 'codigo', c.codigo, 'nome', c.nome, 'unidade', c.unidade, 'quantidade', b.qtd) order by c.nome) as itens
      from baixado b join cadastro_itens c on c.id = b.item_id and c.controla_estoque
     where b.qtd > 0.0005
     group by b.opl_id
  )
  select coalesce(jsonb_agg(jsonb_build_object('opl_id', o.id, 'opl', o.opl, 'cliente', o.cliente_nome, 'status', o.status_geral, 'excluida', o.excluida_em is not null,
                                               'ultima_baixa', u.em, 'itens', l.itens) order by u.em, o.opl), '[]'::jsonb)
    into v
    from ops o
    join linhas l on l.opl_id = o.id
    join ultimo u on u.opl_id = o.id
   -- respondida nesta mesma etapa e sem movimento depois: não volta para a lista
   where not coalesce(o.kit_conferencia -> 'sobra' ->> 'status' = o.status_geral and u.em <= (o.kit_conferencia -> 'sobra' ->> 'em')::timestamptz, false);
  return jsonb_build_object('ok', true, 'ops', v);
end;
$f$;

create or replace function public.estoque_sobra_decidir(
  p_opl_id uuid,
  p_devolver jsonb,
  p_por text default null,
  p_por_nome text default null
) returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $f$
declare
  r record;
  l jsonb;
  v_op record;
  v_ja numeric;
  v_mov jsonb;
  v_kit jsonb;
  v_linhas jsonb;
  v_nova jsonb;
  v_resta numeric;
  v_sep numeric;
  v_tira numeric;
  v_nome text;
  v_unidade text;
  v_devolvidos jsonb := '[]'::jsonb;
  v_frases text[] := '{}';
  v_evento text;
  v_uuid text := '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$';
begin
  if coalesce(auth.role(), '') = 'authenticated' and not (select public.esta_logado()) then
    return jsonb_build_object('erro', 'Sua sessão expirou. Entre de novo no sistema e repita.');
  end if;
  -- quem responde pela sobra é quem cuida do estoque (a função passa por cima das regras da OP): Almoxarifado, Admin e gerentes, a mesma conta da tela
  if coalesce(auth.role(), '') = 'authenticated' and not ((select public.eh_admin()) or coalesce((select public.perfil_atual()), '') = 'Almoxarifado' or coalesce((select public.perfil_atual()), '') ~* '^gerente') then
    return jsonb_build_object('erro', 'Só o Almoxarifado, o Admin e os gerentes conferem a sobra de OP.');
  end if;
  if p_opl_id is null then return jsonb_build_object('erro', 'Informe a OP.'); end if;
  if p_devolver is null or jsonb_typeof(p_devolver) <> 'array' or jsonb_array_length(p_devolver) > 500 then
    return jsonb_build_object('erro', 'A lista do que voltou não veio no formato esperado.');
  end if;
  if exists (select 1 from jsonb_array_elements(p_devolver) e
              where case when jsonb_typeof(e) <> 'object' then true
                         when coalesce(e ->> 'item_id', '') !~ v_uuid then true
                         when jsonb_typeof(e -> 'quantidade') is distinct from 'number' then true
                         else (e ->> 'quantidade')::numeric <= 0 end) then
    return jsonb_build_object('erro', 'Há linha sem item ou com quantidade que não é um número maior que zero.');
  end if;

  -- a mesma trava da baixa do kit: ninguém baixa nem devolve esta OP ao mesmo tempo
  perform pg_advisory_xact_lock(hashtextextended('estoque_baixar_kit:' || p_opl_id::text, 0));
  select id, opl, status_geral, kit_conferencia into v_op from oples where id = p_opl_id for update;
  if not found then return jsonb_build_object('erro', 'OP não encontrada.', 'reler', true); end if;
  if v_op.status_geral not in ('Cancelado', 'Devolvida PCP', 'Devolvida Comercial') then
    return jsonb_build_object('erro', 'A OP ' || v_op.opl || ' voltou a andar (' || v_op.status_geral || '). A lista foi atualizada.', 'reler', true);
  end if;

  -- tudo é conferido ANTES de gravar qualquer coisa
  for r in select (e ->> 'item_id')::uuid as item_id, sum((e ->> 'quantidade')::numeric) as qtd from jsonb_array_elements(p_devolver) e group by 1 order by 1 loop
    select coalesce(sum(case m.tipo when 'saida' then m.quantidade else -m.quantidade end), 0) into v_ja
      from estoque_movimentos m
     where m.vinculo_tipo = 'op' and m.vinculo_id = p_opl_id::text and m.motivo = 'kiting' and m.item_id = r.item_id;
    if r.qtd > v_ja + 0.0005 then
      select nome into v_nome from cadastro_itens where id = r.item_id;
      return jsonb_build_object('erro', 'De ' || coalesce(v_nome, 'um item') || ' há ' || replace(trim_scale(v_ja)::text, '.', ',') || ' baixado para esta OP; não dá para devolver ' || replace(trim_scale(r.qtd)::text, '.', ',') || '.', 'reler', true);
    end if;
  end loop;

  for r in select (e ->> 'item_id')::uuid as item_id, sum((e ->> 'quantidade')::numeric) as qtd from jsonb_array_elements(p_devolver) e group by 1 order by 1 loop
    select nome, unidade into v_nome, v_unidade from cadastro_itens where id = r.item_id;
    v_mov := estoque_movimentar(r.item_id, 'entrada', r.qtd, 'kiting', 'Sobra devolvida à prateleira (OP ' || lower(v_op.status_geral) || ').',
                                'op', p_opl_id::text, 'OP ' || coalesce(v_op.opl, ''), null, p_por, p_por_nome, 'acabado');
    if v_mov ? 'erro' then raise exception 'estoque_sobra_decidir: % (item %)', v_mov ->> 'erro', coalesce(v_nome, r.item_id::text) using errcode = 'ES001'; end if;
    if v_mov ? 'ignorado' then raise exception 'estoque_sobra_decidir: % não está mais sob controle de estoque; nada foi gravado.', coalesce(v_nome, 'um item') using errcode = 'ES002'; end if;
    v_devolvidos := v_devolvidos || jsonb_build_object('item_id', r.item_id, 'nome', v_nome, 'quantidade', r.qtd, 'saldo_depois', v_mov -> 'saldo_depois');
    v_frases := v_frases || (replace(trim_scale(r.qtd)::text, '.', ',') || ' ' || coalesce(v_unidade, 'un') || ' ' || coalesce(v_nome, 'item'));
  end loop;

  -- a separação salva deixa de contar o que voltou (se a OP voltar, o item aparece por separar)
  v_kit := case when jsonb_typeof(v_op.kit_conferencia) = 'object' then v_op.kit_conferencia else '{}'::jsonb end;
  if jsonb_typeof(v_kit -> 'linhas') = 'array' and jsonb_array_length(v_devolvidos) > 0 then
    v_linhas := v_kit -> 'linhas';
    for r in select d ->> 'item_id' as item_id, (d ->> 'quantidade')::numeric as qtd from jsonb_array_elements(v_devolvidos) d loop
      v_resta := r.qtd;
      v_nova := '[]'::jsonb;
      for l in select value from jsonb_array_elements(v_linhas) loop
        if l ->> 'item_id' = r.item_id and v_resta > 0 and coalesce(l ->> 'separado', '') ~ '^[0-9]+(\.[0-9]+)?$' then
          v_sep := (l ->> 'separado')::numeric;
          v_tira := least(v_sep, v_resta);
          l := jsonb_set(l, '{separado}', to_jsonb(v_sep - v_tira));
          if v_sep - v_tira = 0 then l := l - 'seriais'; end if;
          v_resta := v_resta - v_tira;
        end if;
        v_nova := v_nova || jsonb_build_array(l);
      end loop;
      v_linhas := v_nova;
    end loop;
    v_kit := jsonb_set(v_kit, '{linhas}', v_linhas);
  end if;
  v_kit := v_kit || jsonb_build_object('sobra', jsonb_build_object('status', v_op.status_geral, 'em', now(), 'por', p_por_nome, 'devolvido', v_devolvidos));
  update oples set kit_conferencia = v_kit where id = p_opl_id;

  v_evento := case
    when cardinality(v_frases) > 0 then 'Sobra conferida pelo Almoxarifado, voltou à prateleira: ' || array_to_string(v_frases, '; ') || '.'
    when v_op.status_geral = 'Cancelado' then 'Sobra conferida pelo Almoxarifado: nada voltou; o material baixado fica como usado.'
    else 'Sobra conferida pelo Almoxarifado: o material fica guardado com a OP.' end;
  insert into logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo, usuario_nome, usuario_email, usuario_setor, data_hora)
  values (p_opl_id, v_op.opl, 'Almoxarifado', v_evento, v_op.status_geral, v_op.status_geral, coalesce(p_por_nome, '—'), p_por, 'Almoxarifado', now());

  return jsonb_build_object('ok', true, 'devolvidos', v_devolvidos, 'status', v_op.status_geral);
end;
$f$;

comment on function public.estoque_sobras_de_op() is 'OPs canceladas ou devolvidas com material de kit ainda baixado e não conferido. 16/12/2026, PLANO_ALMOXARIFADO 5.11.';
comment on function public.estoque_sobra_decidir(uuid, jsonb, text, text) is 'O Almoxarifado diz quanto da sobra voltou à prateleira: entrada no estoque, separação e histórico numa transação. 16/12/2026, PLANO_ALMOXARIFADO 5.11.';

-- quem entrou executa; a chave pública não (regra da Etapa 17)
revoke all on function public.estoque_sobras_de_op() from public, anon;
grant execute on function public.estoque_sobras_de_op() to authenticated;
revoke all on function public.estoque_sobra_decidir(uuid, jsonb, text, text) from public, anon;
grant execute on function public.estoque_sobra_decidir(uuid, jsonb, text, text) to authenticated;
