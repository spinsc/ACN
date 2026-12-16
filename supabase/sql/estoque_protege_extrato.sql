-- Proteção do extrato do estoque e do saldo (Almoxarifado, item 6.4 do PLANO_ALMOXARIFADO.md), escolhida pelo Matheus Spinelli em 16/12/2026, antes da contagem de 2027.
-- Antes: quem tinha entrado no sistema conseguia, por fora da tela (pela própria API), alterar ou apagar linhas de estoque_movimentos, lançar linha falsa
--        e mudar o saldo do item (cadastro_itens.estoque_atual / estoque_inacabado) sem deixar movimento.
-- Agora: o extrato só cresce, e só pela função estoque_movimentar; o saldo só muda por ela (baixa do kit, carga por planilha, contagem, entrada e saída passam todas por lá).
-- Nenhuma linha de dado é alterada. Desfazer: estoque_protege_extrato_reverter.sql.
set local lock_timeout = '2s';

-- 1) a função passa a gravar com o poder do dono; por isso confere ela mesma quem chama, já que as regras por linha deixam de valer dentro dela.
--    Fora o bloco marcado 6.4, o corpo é o mesmo que estava no ar (o teste compara).
create or replace function public.estoque_movimentar(p_item_id uuid, p_tipo text, p_quantidade numeric, p_motivo text default null::text, p_observacoes text default null::text, p_vinculo_tipo text default null::text, p_vinculo_id text default null::text, p_vinculo_descricao text default null::text, p_retirado_por_nome text default null::text, p_criado_por text default null::text, p_criado_por_nome text default null::text, p_estado text default 'acabado'::text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_item     cadastro_itens%rowtype;
  v_antes    numeric;
  v_depois   numeric;
  v_minimo   numeric;
  v_alvo     numeric;
  v_sugestao numeric := 0;
  v_estado   text := lower(coalesce(nullif(btrim(p_estado), ''), 'acabado'));
begin
  -- [6.4 inicio] com o poder do dono, a política das tabelas não barra ninguém aqui dentro: quem entrou é conferido pela própria função
  if coalesce(auth.role(), '') = 'authenticated' and not (select public.esta_logado()) then
    return jsonb_build_object('erro', 'Sua sessão expirou. Entre de novo no sistema e repita.');
  end if;
  -- [6.4 fim]
  if p_quantidade is null or p_quantidade < 0 then
    return jsonb_build_object('erro', 'Quantidade inválida.');
  end if;
  if v_estado not in ('acabado', 'inacabado') then
    return jsonb_build_object('erro', 'Estado inválido: ' || v_estado);
  end if;

  select * into v_item from cadastro_itens where id = p_item_id for update;
  if not found then
    return jsonb_build_object('erro', 'Item não encontrado.');
  end if;

  -- o coração do controle progressivo
  if not v_item.controla_estoque then
    return jsonb_build_object('ignorado', true, 'motivo', 'Item sem controle de estoque.');
  end if;
  -- mexer no inacabado de um item que não guarda peça bruta seria inventar um
  -- saldo que a prateleira não tem
  if v_estado = 'inacabado' and not coalesce(v_item.tem_inacabado, false) then
    return jsonb_build_object('erro', 'Este item não guarda peça inacabada. Ligue os dois estados no cadastro.');
  end if;

  v_antes := case v_estado when 'inacabado' then coalesce(v_item.estoque_inacabado, 0)
                           else coalesce(v_item.estoque_atual, 0) end;
  v_depois := case p_tipo
                when 'entrada'  then v_antes + p_quantidade
                when 'saida'    then v_antes - p_quantidade
                when 'contagem' then p_quantidade
              end;
  if v_depois is null then
    return jsonb_build_object('erro', 'Tipo de movimento inválido: ' || coalesce(p_tipo, '(vazio)'));
  end if;

  if v_estado = 'inacabado' then
    update cadastro_itens set estoque_inacabado = v_depois, atualizado_em = now() where id = p_item_id;
  else
    update cadastro_itens set estoque_atual = v_depois, atualizado_em = now() where id = p_item_id;
  end if;

  insert into estoque_movimentos (
    item_id, item_codigo, item_nome, tipo, quantidade, saldo_anterior, saldo_depois,
    motivo, observacoes, vinculo_tipo, vinculo_id, vinculo_descricao,
    retirado_por_nome, criado_por, criado_por_nome, estado
  ) values (
    p_item_id, v_item.codigo, v_item.nome, p_tipo, p_quantidade, v_antes, v_depois,
    p_motivo, p_observacoes, p_vinculo_tipo, p_vinculo_id, p_vinculo_descricao,
    p_retirado_por_nome, p_criado_por, p_criado_por_nome, v_estado
  );

  -- quanto repor: até o ideal; sem ideal cadastrado, até o mínimo
  if v_estado = 'inacabado' then
    v_minimo := v_item.inacabado_minimo;
    v_alvo   := coalesce(v_item.inacabado_ideal, v_minimo);
  else
    v_minimo := v_item.estoque_minimo;
    v_alvo   := coalesce(v_item.estoque_ideal, v_minimo);
  end if;
  if v_minimo is not null and v_depois <= v_minimo then
    v_sugestao := greatest(coalesce(v_alvo, 0) - v_depois, 0);
  end if;

  return jsonb_build_object(
    'ok', true,
    'item_id', p_item_id,
    'item_nome', v_item.nome,
    'estado', v_estado,
    'saldo_anterior', v_antes,
    'saldo_depois', v_depois,
    'estoque_minimo', v_minimo,
    'estoque_ideal', v_alvo,
    'abaixo_do_minimo', (v_minimo is not null and v_depois <= v_minimo),
    'sugestao_compra', v_sugestao,
    'negativo', (v_depois < 0),
    'tem_inacabado', coalesce(v_item.tem_inacabado, false),
    'estoque_inacabado', case when v_estado = 'inacabado' then v_depois else coalesce(v_item.estoque_inacabado, 0) end
  );
end;
$function$;

-- 2) o extrato: quem entrou lê; ninguém escreve, altera nem apaga por fora da função (o renome de usuário roda com o poder do dono e continua valendo)
revoke insert, update, delete, truncate on public.estoque_movimentos from authenticated, anon, public;

-- 3) o saldo do item: a gravação direta de quem entrou é recusada; dentro da função acima quem grava é o dono, e passa
create or replace function public.cadastro_itens_protege_saldo()
returns trigger
language plpgsql
security invoker
set search_path to 'public', 'pg_temp'
as $function$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      if coalesce(new.estoque_atual, 0) <> 0 or coalesce(new.estoque_inacabado, 0) <> 0 then
        raise exception 'Item novo nasce sem saldo: o estoque só entra por contagem ou entrada.';
      end if;
    elsif new.estoque_atual is distinct from old.estoque_atual or new.estoque_inacabado is distinct from old.estoque_inacabado then
      raise exception 'O saldo do estoque não se muda direto no cadastro: use Contar, a entrada ou a saída do estoque.';
    end if;
  end if;
  return new;
end;
$function$;
revoke all on function public.cadastro_itens_protege_saldo() from public, anon, authenticated;

drop trigger if exists cadastro_itens_protege_saldo on public.cadastro_itens;
create trigger cadastro_itens_protege_saldo
  before insert or update of estoque_atual, estoque_inacabado on public.cadastro_itens
  for each row execute function public.cadastro_itens_protege_saldo();
