-- Desfaz a fatia L4 da locação (reajuste, fim do prazo e avisos). A coluna indice_reajuste FICA (não se apaga dado do usuário).
-- Depois: npm run tipos-banco e publicar a tela anterior.

do $remendo$
declare d text;
begin
  d := pg_get_functiondef('public.calendario_eventos_base(date,date)'::regprocedure);
  execute replace(d, E'  union all\n  select * from public.calendario_eventos_locacao(p_inicio, p_fim)\n', '');
  d := pg_get_functiondef('public.calendario_alvos(date)'::regprocedure);
  if position('-- locação: reajuste' in d) > 0 then
    execute substr(d, 1, position(E'  union all\n  -- locação: reajuste' in d) - 1) || substr(d, position('p_hoje between c.fim_previsto - 30 and c.fim_previsto + 15' in d) + length('p_hoje between c.fim_previsto - 30 and c.fim_previsto + 15') + 1);
  end if;
end
$remendo$;

drop function if exists public.calendario_eventos_locacao(date, date);

create or replace function public.locacao_contrato_gravar(p jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  a jsonb := public.locacao_ator();
  v_acao text := p ->> 'acao';
  c public.locacao_contratos; v_id uuid;
  v_empresa text; v_cliente uuid; v_nome text; v_modo text; v_dia integer; v_inicio date; v_fim date; v_desde date; v_obs text;
  v_valor numeric; v_tem boolean; v_primeira date; v_ultima date; v_dia_enc date; v_fora integer; v_acess integer; v_vale date; v_modo_hoje text;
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
  end if;

  if v_acao = 'criar' then
    insert into public.locacao_contratos (empresa, cliente_id, cliente_nome, preco_modo, dia_vencimento, inicio, fim_previsto, cobrar_desde, observacao, criado_por_id)
    values (v_empresa, v_cliente, v_nome, v_modo, v_dia, v_inicio, v_fim, v_desde, v_obs, (a ->> 'id')::uuid)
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
           inicio = v_inicio, fim_previsto = v_fim, cobrar_desde = v_desde, observacao = v_obs, atualizado_em = now() where id = c.id;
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
           'dia_vencimento', c.dia_vencimento, 'inicio', c.inicio, 'fim_previsto', c.fim_previsto, 'cobrar_desde', c.cobrar_desde, 'observacao', c.observacao,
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

drop function if exists public.locacao_reajuste_devido(uuid, date);
