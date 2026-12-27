-- Locação de rádios, fatia L4 (PLANO_LOCACAO_RADIOS.md, 27/12/2026): reajuste, fim do prazo e avisos. Por cima de locacao_l3.sql.
-- Decisões do Matheus (27/12/2026): o aniversário conta do início do contrato; avisa um mês antes do reajuste e 30 dias antes do fim previsto;
-- quem recebe é quem tem a aba Telecom; o contrato anota o índice combinado (opcional). O aviso nunca leva valor.

alter table public.locacao_contratos add column if not exists indice_reajuste text;

-- o aniversário que pede o valor novo hoje: de um mês antes até 15 dias depois, se ninguém informou um preço que comece por ali.
-- Sem reajuste no ano: informe o mesmo valor, com o motivo.
create or replace function public.locacao_reajuste_devido(p_contrato uuid, p_hoje date)
returns date language sql stable security definer set search_path to 'public', 'pg_temp' as $f$
  select d.dia
    from public.locacao_contratos c
    cross join lateral (select (c.inicio + make_interval(years => n))::date as dia from generate_series(1, 30) n) d
   where c.id = p_contrato and c.encerrado_em is null and c.cancelado_em is null
     and exists (select 1 from public.locacao_contratos_valores v where v.contrato_id = c.id)
     and p_hoje between (d.dia - interval '1 month')::date and d.dia + 15
     and not exists (select 1 from public.locacao_precos_historico h where h.contrato_id = c.id
                       and h.vale_desde between (d.dia - interval '1 month')::date and d.dia + 60)
   order by d.dia limit 1
$f$;
revoke all on function public.locacao_reajuste_devido(uuid, date) from public, anon, authenticated;

-- as datas no Calendário: o fim previsto e cada aniversário, para quem tem a aba Telecom
create or replace function public.calendario_eventos_locacao(p_inicio date, p_fim date)
returns table(fonte text, ref_id text, dia date, hora time without time zone, titulo text, detalhe text, responsavel text, emails text[], nomes text[], perfis text[], aba_destino text, concluido boolean, alerta boolean, extra jsonb)
language sql stable security definer set search_path to 'public', 'pg_temp' as $f$
  with quem as (
    select coalesce(array_agg(lower(u.email)), '{}'::text[]) as emails from public.auth_usuarios u
     where coalesce(u.ativo, false) and (u.abas_permitidas is null or jsonb_array_length(u.abas_permitidas) = 0 or u.abas_permitidas ? 'telecom')
  )
  select 'locacao_fim'::text, c.id::text, c.fim_previsto, null::time, 'Fim previsto da locação ' || c.numero || ' · ' || c.cliente_nome,
         'Renove o fim previsto, ou registre a volta e encerre. Com rádio no cliente, a cobrança continua.',
         null::text, q.emails, '{}'::text[], '{}'::text[], 'telecom'::text, false, false, jsonb_build_object('contrato', c.numero, 'empresa', c.empresa)
    from public.locacao_contratos c cross join quem q
   where c.encerrado_em is null and c.cancelado_em is null and c.fim_previsto between p_inicio and p_fim
  union all
  select 'locacao_reajuste'::text, c.id::text, d.dia, null::time, 'Reajuste da locação ' || c.numero || ' · ' || c.cliente_nome,
         'Aniversário do contrato: informe o novo valor e a partir de quando vale.' || coalesce(' Índice combinado: ' || c.indice_reajuste || '.', ''),
         null::text, q.emails, '{}'::text[], '{}'::text[], 'telecom'::text, false, false, jsonb_build_object('contrato', c.numero, 'empresa', c.empresa)
    from public.locacao_contratos c cross join quem q
    cross join lateral (select (c.inicio + make_interval(years => n))::date as dia from generate_series(1, 30) n) d
   where c.encerrado_em is null and c.cancelado_em is null and d.dia between p_inicio and p_fim
$f$;
revoke all on function public.calendario_eventos_locacao(date, date) from public, anon, authenticated;

create or replace function public.locacao_contrato_gravar(p jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.locacao_ator();
  v_acao text := p ->> 'acao';
  c public.locacao_contratos; v_id uuid;
  v_empresa text; v_cliente uuid; v_nome text; v_modo text; v_dia integer; v_inicio date; v_fim date; v_desde date; v_obs text;
  v_valor numeric; v_tem boolean; v_primeira date; v_ultima date; v_dia_enc date; v_fora integer; v_acess integer; v_vale date; v_modo_hoje text; v_indice text;
begin
  if a is null or not (a ->> 'ver')::boolean then raise exception 'Sem permissão para a locação de rádios.' using errcode = 'LR001'; end if;

  -- o preço tem porta própria: quem vê valores (Telecom ou Financeiro)
  if v_acao = 'preco' then
    if not (a ->> 'valores')::boolean then raise exception 'Só quem tem "Ver valores" informa o preço.' using errcode = 'LR030'; end if;
    begin v_id := nullif(p ->> 'id', '')::uuid; exception when others then v_id := null; end;
    select * into c from public.locacao_contratos where id = v_id for update;
    if c.id is null then raise exception 'Contrato não encontrado.' using errcode = 'LR002'; end if;
    if c.cancelado_em is not null or c.encerrado_em is not null then raise exception 'O contrato % está encerrado ou cancelado.', c.numero using errcode = 'LR031'; end if;
    begin v_valor := nullif(btrim(coalesce(p ->> 'valor', '')), '')::numeric; exception when others then v_valor := null; end;
    if v_valor is null or v_valor <= 0 or v_valor > 1000000 then raise exception 'Informe o valor (maior que zero).' using errcode = 'LR032'; end if;
    -- o jeito do preço muda junto com o valor: o mesmo número não troca de sentido sozinho
    v_modo := coalesce(nullif(p ->> 'preco_modo', ''), c.preco_modo);
    if v_modo not in ('por_radio', 'fixo') then raise exception 'Escolha o jeito do preço: por rádio ou valor fechado.' using errcode = 'LR035'; end if;
    select exists (select 1 from public.locacao_contratos_valores x where x.contrato_id = c.id) into v_tem;
    if v_tem and length(btrim(coalesce(p ->> 'motivo', ''))) < 5 then raise exception 'Escreva o motivo para mudar o preço (5 letras ou mais).' using errcode = 'LR005'; end if;
    -- o primeiro preço vale desde o começo do contrato; a mudança, desde a data informada
    v_vale := case when v_tem then public.locacao_data(p ->> 'vale_desde', 'a partir de quando vale') else c.inicio end;
    if v_vale < c.inicio then raise exception 'O preço não pode valer antes do início do contrato (%).', to_char(c.inicio, 'DD/MM/YYYY') using errcode = 'LR064'; end if;
    if v_vale > public.locacao_hoje() + 366 then raise exception 'A data é longe demais (no máximo um ano à frente).' using errcode = 'LR064'; end if;
    insert into public.locacao_contratos_valores (contrato_id, valor, atualizado_por_id) values (c.id, round(v_valor, 2), (a ->> 'id')::uuid)
      on conflict (contrato_id) do update set valor = excluded.valor, atualizado_em = now(), atualizado_por_id = excluded.atualizado_por_id;
    insert into public.locacao_precos_historico (contrato_id, preco_modo, valor, motivo, criado_por_id, vale_desde)
    values (c.id, v_modo, round(v_valor, 2), case when v_tem then btrim(p ->> 'motivo') end, (a ->> 'id')::uuid, v_vale);
    if v_modo <> c.preco_modo then update public.locacao_contratos set preco_modo = v_modo where id = c.id; end if;
    perform public.locacao_anotar(c.id, a, case when v_tem then 'Preço alterado' else 'Preço informado' end);
    return jsonb_build_object('ok', true);
  end if;

  if not (a ->> 'gravar')::boolean then raise exception 'Quem cadastra contratos é o Telecom (ou a direção).' using errcode = 'LR003'; end if;

  if v_acao in ('criar', 'editar') then
    v_empresa := upper(btrim(coalesce(p ->> 'empresa', '')));
    if not exists (select 1 from public.fiscal_emitentes e where e.codigo = v_empresa) then raise exception 'Escolha a empresa que aluga (ACN ou DETECH).' using errcode = 'LR033'; end if;
    begin v_cliente := nullif(p ->> 'cliente_id', '')::uuid; exception when others then v_cliente := null; end;
    select x.nome into v_nome from public.clientes x where x.id = v_cliente;
    if v_nome is null then raise exception 'Escolha o cliente no cadastro.' using errcode = 'LR034'; end if;
    v_modo := p ->> 'preco_modo';
    if v_modo is null or v_modo not in ('por_radio', 'fixo') then raise exception 'Escolha o jeito do preço: por rádio ou valor fechado.' using errcode = 'LR035'; end if;
    begin v_dia := nullif(btrim(coalesce(p ->> 'dia_vencimento', '')), '')::integer; exception when others then v_dia := null; end;
    if v_dia is null or v_dia < 1 or v_dia > 31 then raise exception 'Informe o dia do vencimento (1 a 31).' using errcode = 'LR036'; end if;
    v_inicio := public.locacao_data(p ->> 'inicio', 'o início do contrato');
    v_fim := case when nullif(btrim(coalesce(p ->> 'fim_previsto', '')), '') is null then null else public.locacao_data(p ->> 'fim_previsto', 'o fim previsto') end;
    if v_fim is not null and v_fim < v_inicio then raise exception 'O fim previsto não pode ser antes do início.' using errcode = 'LR037'; end if;
    v_desde := date_trunc('month', public.locacao_data(p ->> 'cobrar_desde', 'o primeiro mês a cobrar'))::date;
    if v_desde < date_trunc('month', v_inicio)::date then raise exception 'O primeiro mês a cobrar não pode ser antes do início do contrato.' using errcode = 'LR038'; end if;
    v_obs := nullif(btrim(coalesce(p ->> 'observacao', '')), '');
    v_indice := left(nullif(btrim(coalesce(p ->> 'indice_reajuste', '')), ''), 40);
  end if;

  if v_acao = 'criar' then
    insert into public.locacao_contratos (empresa, cliente_id, cliente_nome, preco_modo, dia_vencimento, inicio, fim_previsto, cobrar_desde, observacao, indice_reajuste, criado_por_id)
    values (v_empresa, v_cliente, v_nome, v_modo, v_dia, v_inicio, v_fim, v_desde, v_obs, v_indice, (a ->> 'id')::uuid)
    returning id into v_id;
    perform public.locacao_anotar(v_id, a, 'Contrato criado');
    -- o preço pode vir junto, de quem vê valores (quem não vê deixa o contrato "sem preço")
    begin v_valor := nullif(btrim(coalesce(p ->> 'valor', '')), '')::numeric; exception when others then raise exception 'Valor inválido.' using errcode = 'LR032'; end;
    if v_valor is not null then
      if not (a ->> 'valores')::boolean then raise exception 'Só quem tem "Ver valores" informa o preço.' using errcode = 'LR030'; end if;
      if v_valor <= 0 or v_valor > 1000000 then raise exception 'Informe o valor (maior que zero).' using errcode = 'LR032'; end if;
      insert into public.locacao_contratos_valores (contrato_id, valor, atualizado_por_id) values (v_id, round(v_valor, 2), (a ->> 'id')::uuid);
      insert into public.locacao_precos_historico (contrato_id, preco_modo, valor, criado_por_id, vale_desde) values (v_id, v_modo, round(v_valor, 2), (a ->> 'id')::uuid, v_inicio);
    end if;
    return jsonb_build_object('ok', true, 'id', v_id, 'numero', (select numero from public.locacao_contratos where id = v_id));
  end if;

  begin v_id := nullif(p ->> 'id', '')::uuid; exception when others then v_id := null; end;
  select * into c from public.locacao_contratos where id = v_id for update;
  if c.id is null then raise exception 'Contrato não encontrado.' using errcode = 'LR002'; end if;
  if c.cancelado_em is not null then raise exception 'O contrato % foi cancelado.', c.numero using errcode = 'LR039'; end if;
  select min(m.saida_dia), max(greatest(m.saida_dia, coalesce(m.volta_dia, m.saida_dia))) into v_primeira, v_ultima from public.locacao_movimentos m where m.contrato_id = c.id and m.cancelado_em is null;
  select count(*) into v_fora from public.locacao_movimentos m where m.contrato_id = c.id and m.volta_dia is null and m.cancelado_em is null;
  select coalesce(sum(case when x.tipo = 'saida' then x.quantidade else -x.quantidade end), 0) into v_acess from public.locacao_acessorios x where x.contrato_id = c.id and x.cancelado_em is null;

  if v_acao = 'editar' then
    if (p ->> 'atualizado_em')::timestamptz is distinct from c.atualizado_em then raise exception 'Outra pessoa mudou este contrato. Leia de novo.' using errcode = 'LR004'; end if;
    if c.encerrado_em is not null then raise exception 'O contrato % está encerrado. Reabra para mudar.', c.numero using errcode = 'LR040'; end if;
    if (v_empresa <> c.empresa or v_cliente <> c.cliente_id) and v_primeira is not null then raise exception 'Empresa e cliente não mudam depois que um rádio saiu.' using errcode = 'LR041'; end if;
    -- com preço, o jeito só muda pelo "Mudar o preço" (a tela manda o que está em vigor hoje, que pode diferir de um preço já marcado para depois)
    if exists (select 1 from public.locacao_contratos_valores x where x.contrato_id = c.id) then
      select h.preco_modo into v_modo_hoje from public.locacao_precos_historico h where h.contrato_id = c.id
       order by (h.vale_desde <= public.locacao_hoje()) desc, case when h.vale_desde <= public.locacao_hoje() then h.vale_desde end desc nulls last, h.vale_desde, h.criado_em desc limit 1;
      if v_modo <> c.preco_modo and v_modo is distinct from v_modo_hoje then raise exception 'Para mudar o jeito do preço, use "Mudar o preço".' using errcode = 'LR063'; end if;
      v_modo := c.preco_modo;
    end if;
    if v_primeira is not null and v_inicio > v_primeira then raise exception 'O início não pode ser depois do primeiro rádio que saiu (%).', to_char(v_primeira, 'DD/MM/YYYY') using errcode = 'LR042'; end if;
    update public.locacao_contratos set empresa = v_empresa, cliente_id = v_cliente, cliente_nome = v_nome, preco_modo = v_modo, dia_vencimento = v_dia,
           inicio = v_inicio, fim_previsto = v_fim, cobrar_desde = v_desde, observacao = v_obs, indice_reajuste = v_indice, atualizado_em = now() where id = c.id;
    perform public.locacao_anotar(c.id, a, 'Contrato alterado');
    return jsonb_build_object('ok', true);
  elsif v_acao = 'encerrar' then
    if c.encerrado_em is not null then raise exception 'O contrato % já está encerrado.', c.numero using errcode = 'LR040'; end if;
    v_dia_enc := public.locacao_data(p ->> 'dia', 'o dia do encerramento');
    if v_dia_enc > public.locacao_hoje() then raise exception 'O encerramento não pode ser no futuro.' using errcode = 'LR043'; end if;
    if v_dia_enc < c.inicio or v_dia_enc < coalesce(v_ultima, c.inicio) then raise exception 'O encerramento não pode ser antes do último rádio que voltou.' using errcode = 'LR044'; end if;
    if v_fora > 0 then raise exception 'Ainda há % rádio(s) com o cliente. Registre a volta antes de encerrar.', v_fora using errcode = 'LR045'; end if;
    if v_acess > 0 then raise exception 'Ainda há % acessório(s) com o cliente. Registre a volta antes de encerrar.', v_acess using errcode = 'LR046'; end if;
    update public.locacao_contratos set encerrado_em = v_dia_enc, atualizado_em = now() where id = c.id;
    perform public.locacao_anotar(c.id, a, 'Contrato encerrado em ' || to_char(v_dia_enc, 'DD/MM/YYYY'));
    return jsonb_build_object('ok', true);
  elsif v_acao = 'reabrir' then
    if c.encerrado_em is null then raise exception 'O contrato % não está encerrado.', c.numero using errcode = 'LR047'; end if;
    if length(btrim(coalesce(p ->> 'motivo', ''))) < 5 then raise exception 'Escreva o motivo (5 letras ou mais).' using errcode = 'LR005'; end if;
    update public.locacao_contratos set encerrado_em = null, atualizado_em = now() where id = c.id;
    perform public.locacao_anotar(c.id, a, 'Contrato reaberto: ' || btrim(p ->> 'motivo'));
    return jsonb_build_object('ok', true);
  elsif v_acao = 'cancelar' then
    if length(btrim(coalesce(p ->> 'motivo', ''))) < 5 then raise exception 'Escreva o motivo (5 letras ou mais).' using errcode = 'LR005'; end if;
    if v_primeira is not null or v_acess <> 0 then raise exception 'Contrato com rádio ou acessório registrado não se cancela: registre a volta e encerre.' using errcode = 'LR048'; end if;
    update public.locacao_contratos set cancelado_em = now(), cancelado_motivo = btrim(p ->> 'motivo'), atualizado_em = now() where id = c.id;
    perform public.locacao_anotar(c.id, a, 'Contrato cancelado: ' || btrim(p ->> 'motivo'));
    return jsonb_build_object('ok', true);
  end if;
  raise exception 'Ação desconhecida.' using errcode = 'LR006';
end
$f$;

create or replace function public.locacao_ler(p_contrato uuid default null)
returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.locacao_ator();
  v_radios jsonb; v_contratos jsonb; v_detalhe jsonb;
begin
  if a is null or not (a ->> 'ver')::boolean then raise exception 'Sem permissão para a locação de rádios.' using errcode = 'LR001'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', r.id, 'serie', r.serie, 'modelo', r.modelo, 'item_id', r.item_id, 'observacao', r.observacao, 'ativo', r.ativo, 'fora_motivo', r.fora_motivo,
           'perdido_em', r.perdido_em, 'perdido_motivo', r.perdido_motivo,
           'atualizado_em', r.atualizado_em, 'contrato_id', m.contrato_id, 'contrato_numero', c.numero, 'cliente_nome', c.cliente_nome, 'desde', m.saida_dia,
           'conserto', (select jsonb_build_object('id', k.id, 'os_numero', k.os_numero, 'os_status', o.status, 'desde', k.entrada_dia, 'defeito', k.defeito)
                          from public.locacao_consertos k left join public.sac_ordens_servico o on o.id = k.os_id
                         where k.radio_id = r.id and k.volta_dia is null and k.cancelado_em is null),
           -- quem voltou do cliente ou do conserto num dia só sai de novo a partir dele
           'ultima_volta', greatest((select max(x.volta_dia) from public.locacao_movimentos x where x.radio_id = r.id and x.cancelado_em is null),
                                    (select max(k.volta_dia) from public.locacao_consertos k where k.radio_id = r.id and k.cancelado_em is null)))
         order by r.serie_norm), '[]'::jsonb)
    into v_radios
    from public.locacao_radios r
    left join public.locacao_movimentos m on m.radio_id = r.id and m.volta_dia is null and m.cancelado_em is null
    left join public.locacao_contratos c on c.id = m.contrato_id;
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', c.id, 'numero', c.numero, 'empresa', c.empresa, 'cliente_id', c.cliente_id, 'cliente_nome', c.cliente_nome, 'preco_modo', coalesce(h.preco_modo, c.preco_modo),
           'tem_preco', v.contrato_id is not null, 'valor', case when (a ->> 'valores')::boolean then coalesce(h.valor, v.valor) end,
           'proximo_preco', case when (a ->> 'valores')::boolean then
               (select jsonb_build_object('valor', f.valor, 'preco_modo', f.preco_modo, 'vale_desde', f.vale_desde) from public.locacao_precos_historico f
                 where f.contrato_id = c.id and f.vale_desde > public.locacao_hoje() order by f.vale_desde, f.criado_em desc limit 1) end,
           'dia_vencimento', c.dia_vencimento, 'inicio', c.inicio, 'fim_previsto', c.fim_previsto, 'cobrar_desde', c.cobrar_desde, 'observacao', c.observacao, 'indice_reajuste', c.indice_reajuste,
           'reajuste_em', public.locacao_reajuste_devido(c.id, public.locacao_hoje()),
           'encerrado_em', c.encerrado_em, 'cancelado_em', c.cancelado_em, 'cancelado_motivo', c.cancelado_motivo, 'atualizado_em', c.atualizado_em,
           'radios_fora', (select count(*) from public.locacao_movimentos m where m.contrato_id = c.id and m.volta_dia is null and m.cancelado_em is null),
           'movimentos', (select count(*) from public.locacao_movimentos m where m.contrato_id = c.id and m.cancelado_em is null),
           'acessorios_fora', (select coalesce(sum(case when x.tipo = 'saida' then x.quantidade else -x.quantidade end), 0) from public.locacao_acessorios x where x.contrato_id = c.id and x.cancelado_em is null))
         order by c.cancelado_em nulls first, c.encerrado_em nulls first, c.numero desc), '[]'::jsonb)
    into v_contratos
    from public.locacao_contratos c
    left join public.locacao_contratos_valores v on v.contrato_id = c.id
    left join lateral (
      select x.valor, x.preco_modo from public.locacao_precos_historico x where x.contrato_id = c.id
       order by (x.vale_desde <= public.locacao_hoje()) desc, case when x.vale_desde <= public.locacao_hoje() then x.vale_desde end desc nulls last, x.vale_desde, x.criado_em desc
       limit 1) h on true;
  if p_contrato is not null then
    select jsonb_build_object(
             'historico', c.historico,
             'movimentos', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'radio_id', m.radio_id, 'serie', r.serie, 'modelo', r.modelo, 'saida_dia', m.saida_dia, 'volta_dia', m.volta_dia,
                                      'cancelado_em', m.cancelado_em, 'cancelado_motivo', m.cancelado_motivo, 'perdido', m.perdido,
                                      'os_numero', (select k.os_numero from public.locacao_consertos k where k.movimento_id = m.id and k.cancelado_em is null order by k.criado_em desc limit 1))
                                      order by m.cancelado_em nulls first, m.volta_dia nulls first, m.saida_dia, r.serie_norm), '[]'::jsonb)
                              from public.locacao_movimentos m join public.locacao_radios r on r.id = m.radio_id where m.contrato_id = c.id),
             'acessorios', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'descricao', x.descricao, 'tipo', x.tipo, 'quantidade', x.quantidade, 'dia', x.dia,
                                      'cancelado_em', x.cancelado_em, 'cancelado_motivo', x.cancelado_motivo) order by x.dia, x.criado_em), '[]'::jsonb)
                              from public.locacao_acessorios x where x.contrato_id = c.id),
             'precos', case when (a ->> 'valores')::boolean then (select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'preco_modo', h.preco_modo, 'valor', h.valor, 'motivo', h.motivo, 'em', h.criado_em, 'vale_desde', h.vale_desde,
                                      'por', (select u.nome from public.auth_usuarios u where u.id = h.criado_por_id)) order by h.vale_desde desc, h.criado_em desc), '[]'::jsonb)
                              from public.locacao_precos_historico h where h.contrato_id = c.id) end,
             'cobrancas', (select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'competencia', k.competencia, 'numero', r.numero, 'situacao', r.situacao,
                                      'valor', case when (a ->> 'valores')::boolean then r.valor end,
                                      'conferir', r.situacao <> 'cancelado' and k.valor_de_hoje is distinct from k.valor and k.valor_de_hoje is distinct from r.valor and k.valor_de_hoje is distinct from k.conferido_valor)
                                      order by k.competencia desc), '[]'::jsonb)
                              from public.locacao_cobrancas k join public.financeiro_receber r on r.id = k.receber_id where k.contrato_id = c.id))
      into v_detalhe
      from public.locacao_contratos c where c.id = p_contrato;
    if v_detalhe is null then raise exception 'Contrato não encontrado.' using errcode = 'LR002'; end if;
  end if;
  return jsonb_build_object('hoje', public.locacao_hoje(), 'pode_gravar', (a ->> 'gravar')::boolean, 'ver_valores', (a ->> 'valores')::boolean,
                            'radios', v_radios, 'contratos', v_contratos, 'detalhe', v_detalhe);
end
$f$;

-- a base do Calendário e os alvos do aviso: acrescenta os ramos no fim, sem refazer o que outras sessões puseram
do $remendo$
declare
  d text; n int; ramo text;
  ancora_base constant text := E'  select * from public.calendario_eventos_fiscal(p_inicio, p_fim)\n';
  ancora_alvos constant text := E'  -- fim do ramo de risco\n';
begin
  d := pg_get_functiondef('public.calendario_eventos_base(date,date)'::regprocedure);
  if position('calendario_eventos_locacao' in d) = 0 then
    n := (length(d) - length(replace(d, ancora_base, ''))) / length(ancora_base);
    if n <> 1 then raise exception 'A âncora de calendario_eventos_base mudou (% ocorrências): refaça o remendo à mão.', n; end if;
    execute replace(d, ancora_base, ancora_base || E'  union all\n  select * from public.calendario_eventos_locacao(p_inicio, p_fim)\n');
  end if;
  d := pg_get_functiondef('public.calendario_alvos(date)'::regprocedure);
  if position('locacao_reajuste' in d) = 0 then
    n := (length(d) - length(replace(d, ancora_alvos, ''))) / length(ancora_alvos);
    if n <> 1 then raise exception 'A âncora de calendario_alvos mudou (% ocorrências): refaça o remendo à mão.', n; end if;
    ramo := $ramo$  union all
  -- locação: reajuste (um mês antes do aniversário) e fim do prazo (30 dias antes; depois, "vencido")
  select u.id, u.nome, 'locacao_reajuste'::text, c.id::text, r.dia, 'Reajuste da locação ' || c.numero, null::text, 'telecom'::text, (p_hoje - r.dia),
         'Locação ' || c.numero || ' (' || c.cliente_nome || '): o contrato faz ' || (extract(year from r.dia) - extract(year from c.inicio))::int || ' ano(s) em ' || to_char(r.dia, 'DD/MM/YYYY')
         || '. Informe o novo valor e a partir de quando vale, em Telecom › Locação.' || coalesce(' Índice combinado: ' || c.indice_reajuste || '.', '')
    from public.locacao_contratos c
    cross join lateral (select public.locacao_reajuste_devido(c.id, p_hoje) as dia) r
    join public.auth_usuarios u on coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid'
     and (u.abas_permitidas is null or jsonb_array_length(u.abas_permitidas) = 0 or u.abas_permitidas ? 'telecom')
   where r.dia is not null
  union all
  select u.id, u.nome, 'locacao_fim'::text, c.id::text || case when p_hoje <= c.fim_previsto then '#30' else '#vencido' end, c.fim_previsto,
         'Fim do prazo da locação ' || c.numero, null::text, 'telecom'::text, (p_hoje - c.fim_previsto),
         'Locação ' || c.numero || ' (' || c.cliente_nome || '): o prazo '
         || case when c.fim_previsto > p_hoje then 'termina em ' || to_char(c.fim_previsto, 'DD/MM/YYYY') when c.fim_previsto = p_hoje then 'termina hoje' else 'venceu em ' || to_char(c.fim_previsto, 'DD/MM/YYYY') end
         || '. Renove o fim previsto, ou registre a volta e encerre.'
    from public.locacao_contratos c
    join public.auth_usuarios u on coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid'
     and (u.abas_permitidas is null or jsonb_array_length(u.abas_permitidas) = 0 or u.abas_permitidas ? 'telecom')
   where c.encerrado_em is null and c.cancelado_em is null and p_hoje between c.fim_previsto - 30 and c.fim_previsto + 15
$ramo$;
    execute replace(d, ancora_alvos, ancora_alvos || ramo);
  end if;
end
$remendo$;
