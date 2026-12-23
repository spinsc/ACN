-- Desfaz cartoes_estorno_assinatura.sql (23/12/2026). Só enquanto NÃO há estorno anotado nem assinatura no cartão: senão recusa, para não perder o que o Financeiro lançou.
-- Tirar a linha de uma fatura não se faz aqui: a linha gerada por assinatura que já existe barra o desfazer.
set local lock_timeout = '3s';
do $$ begin
  if exists (select 1 from public.cartao_estornos) then raise exception 'Há estorno esperado anotado: não dá para desfazer sem perdê-lo.'; end if;
  if exists (select 1 from public.compras_pagamentos where conta_fixa_id is not null) then raise exception 'Há linha de fatura gerada por assinatura: não dá para desfazer.'; end if;
  if exists (select 1 from public.financeiro_contas_fixas where assinatura or cartao_id is not null) then raise exception 'Há assinatura cadastrada: desmarque-as antes de desfazer.'; end if;
end $$;
drop trigger if exists cartao_estorno_credito_tirado on public.compras_pagamentos;
drop function if exists public.cartao_estorno_credito_tirado();
drop function if exists public.cartao_estorno_gravar(jsonb);
drop function if exists public.cartao_linha_valor(uuid, numeric, numeric);
drop function if exists public.cartao_linha_valor(uuid, numeric);
drop table if exists public.cartao_estornos;
drop sequence if exists public.cartao_estornos_seq;

-- as três funções das contas fixas voltam ao texto da P3b
create or replace function public.financeiro_contas_fixas_gerar(p_mes date default null, p_conta uuid default null)
returns integer
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_mes date := date_trunc('month', coalesce(p_mes, v_hoje))::date;
  c record; v_venc date; v_valor numeric; v_ult int; v_chave text; v_n int := 0;
begin
  if public.centro_custo_mes_fechado(v_mes) then return 0; end if;   -- mês fechado: nada nasce nele
  v_ult := extract(day from (v_mes + interval '1 month' - interval '1 day'))::int;
  for c in select * from public.financeiro_contas_fixas f
            where f.ativo and f.inicio <= v_mes and (f.fim is null or f.fim >= v_mes) and (p_conta is null or f.id = p_conta)
            order by f.numero for update loop
    v_chave := 'fixa:' || c.id::text || ':' || to_char(v_mes, 'YYYY-MM');
    -- um título por conta e por mês, nunca de novo: o que uma pessoa cancelou não volta
    continue when exists (select 1 from public.financeiro_titulos t where t.chave = v_chave);
    v_venc := v_mes + (least(c.dia_vencimento, v_ult) - 1);
    continue when v_venc < date '2026-12-01';
    v_valor := c.valor;
    if c.valor_muda then
      select t.valor into v_valor from public.financeiro_titulos t
       where t.conta_fixa_id = c.id and t.situacao <> 'cancelado' and not t.valor_a_confirmar
       order by t.competencia desc, t.criado_em desc limit 1;
      v_valor := coalesce(v_valor, c.valor);
    end if;
    insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, fornecedor_id, credor_nome, credor_doc, vencimento, vencimento_original, valor, descricao,
                                           categoria_id, competencia, rateio, referente_tipo, referente_id, referente_descricao, conta_fixa_id, valor_a_confirmar, historico)
    values (c.empresa, 'conta_fixa', v_chave, 0, c.fornecedor_id, c.credor_nome, c.credor_doc, v_venc, v_venc, v_valor,
            c.descricao || ' — ' || to_char(v_mes, 'MM/YYYY'), c.categoria_id, v_mes, c.rateio, c.referente_tipo, c.referente_id, c.referente_descricao, c.id, c.valor_muda,
            jsonb_build_array(jsonb_build_object('em', clock_timestamp(), 'por', 'Sistema', 'acao', 'gerado',
              'texto', 'Gerado pela conta fixa ' || c.numero || ' para ' || to_char(v_mes, 'MM/YYYY')
                || case when c.valor_muda then ', com o último valor confirmado (' || public.financeiro_reais(v_valor) || '): confirme o valor da conta que chegou' else '' end || '.')));
    v_n := v_n + 1;
  end loop;
  return v_n;
end;
$$;
revoke all on function public.financeiro_contas_fixas_gerar(date, uuid) from public, anon, authenticated;

create or replace function public.financeiro_conta_fixa_gravar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_agora timestamptz := clock_timestamp();
  v_acao text := coalesce(p ->> 'acao', '');
  v_motivo text := btrim(coalesce(p ->> 'motivo', ''));
  v_ator uuid; v_nome text; v_id uuid; v_carimbo timestamptz; c public.financeiro_contas_fixas%rowtype;
  v_desc text; v_empresa text; v_credor text; v_doc text; v_forn uuid; v_valor numeric; v_muda boolean; v_dia int; v_ini date; v_fim date; v_rateio jsonb; v_cat uuid;
  v_ref_tipo text; v_ref_id text; v_ref_desc text; v_gerados int := 0; v_texto text; v_num text;
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: as contas a pagar são do Financeiro (com "Ver valores") e do Admin.' using errcode = 'CP001';
  end if;
  if v_acao not in ('criar', 'editar', 'desativar', 'reativar') then
    raise exception 'Faltou dizer o que fazer com a conta fixa. Atualize a tela e tente de novo.' using errcode = 'CP002';
  end if;
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = auth.uid();
  v_nome := coalesce(v_nome, 'Usuário');

  if v_acao <> 'criar' then
    begin
      v_id := nullif(p ->> 'id', '')::uuid;
      v_carimbo := nullif(p ->> 'atualizado_em', '')::timestamptz;
    exception when others then v_id := null;
    end;
    if v_id is null then raise exception 'Faltou a conta fixa. Atualize a tela e tente de novo.' using errcode = 'CP002'; end if;
    select * into c from public.financeiro_contas_fixas where id = v_id for update;
    if not found then raise exception 'Não encontrei esta conta fixa. Atualize a tela.' using errcode = 'CP003'; end if;
    if v_carimbo is null or c.atualizado_em <> v_carimbo then
      raise exception 'Esta conta fixa mudou depois que você a abriu. Leia de novo e confira.' using errcode = 'CP004';
    end if;
  end if;

  if v_acao = 'desativar' then
    if not c.ativo then raise exception 'Esta conta fixa já está desativada.' using errcode = 'CP150'; end if;
    if length(v_motivo) < 5 then raise exception 'Diga o motivo de desativar (5 letras ou mais).' using errcode = 'CP151'; end if;
    update public.financeiro_contas_fixas
       set ativo = false, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'desativada',
             'texto', 'Desativada (os títulos já gerados continuam; nenhum novo nasce). Motivo: ' || v_motivo))
     where id = c.id;
    return jsonb_build_object('ok', true, 'id', c.id, 'numero', c.numero, 'gerados', 0);
  end if;
  if v_acao = 'reativar' then
    if c.ativo then raise exception 'Esta conta fixa já está ativa.' using errcode = 'CP150'; end if;
    update public.financeiro_contas_fixas
       set ativo = true, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'reativada',
             'texto', 'Reativada.' || case when v_motivo <> '' then ' Motivo: ' || v_motivo else '' end))
     where id = c.id;
    v_gerados := public.financeiro_contas_fixas_gerar(null, c.id);
    return jsonb_build_object('ok', true, 'id', c.id, 'numero', c.numero, 'gerados', v_gerados);
  end if;

  -- ── criar e editar: os campos ──
  v_desc := nullif(btrim(coalesce(p ->> 'descricao', '')), '');
  v_empresa := nullif(btrim(coalesce(p ->> 'empresa', '')), '');
  v_credor := nullif(btrim(coalesce(p ->> 'credor_nome', '')), '');
  v_doc := nullif(regexp_replace(coalesce(p ->> 'credor_doc', ''), '\D', '', 'g'), '');
  v_ref_tipo := nullif(btrim(coalesce(p ->> 'referente_tipo', '')), '');
  v_ref_id := nullif(btrim(coalesce(p ->> 'referente_id', '')), '');
  v_ref_desc := nullif(btrim(coalesce(p ->> 'referente_descricao', '')), '');
  v_muda := coalesce((p ->> 'valor_muda')::boolean, false);
  begin
    v_forn := nullif(p ->> 'fornecedor_id', '')::uuid;
    v_cat := nullif(p ->> 'categoria_id', '')::uuid;
    v_valor := nullif(p ->> 'valor', '')::numeric;
    v_dia := nullif(p ->> 'dia_vencimento', '')::int;
    v_ini := date_trunc('month', nullif(p ->> 'inicio', '')::date)::date;
    v_fim := date_trunc('month', nullif(p ->> 'fim', '')::date)::date;
  exception when others then
    raise exception 'Algum campo chegou num formato que não se lê (valor, dia ou meses). Confira e tente de novo.' using errcode = 'CP110';
  end;
  if v_desc is null or length(v_desc) < 3 then raise exception 'Descreva a conta fixa (3 letras ou mais): aluguel, internet, contador…' using errcode = 'CP115'; end if;
  if v_empresa is null or not exists (select 1 from public.fiscal_emitentes e where e.codigo = v_empresa) then
    raise exception 'Escolha a empresa que paga a conta (ACN ou DETECH).' using errcode = 'CP111';
  end if;
  if v_credor is null or length(v_credor) < 2 then raise exception 'Informe a quem se paga (o credor).' using errcode = 'CP112'; end if;
  if v_doc is not null and length(v_doc) not in (11, 14) then raise exception 'O CPF tem 11 dígitos e o CNPJ, 14. Confira ou deixe em branco.' using errcode = 'CP113'; end if;
  if v_forn is not null and not exists (select 1 from public.compras_fornecedores f where f.id = v_forn) then
    raise exception 'O fornecedor escolhido não está mais no cadastro. Escolha de novo.' using errcode = 'CP114';
  end if;
  if v_cat is not null and not exists (select 1 from public.centro_custo_categorias k where k.id = v_cat) then
    raise exception 'A categoria escolhida não existe mais. Escolha de novo.' using errcode = 'CP116';
  end if;
  if v_valor is null or v_valor <= 0 or v_valor <> round(v_valor, 2) or v_valor > 99999999 then
    raise exception 'Informe o valor da conta (maior que zero, com até dois centavos; na conta que muda, um valor de partida).' using errcode = 'CP117';
  end if;
  if v_dia is null or v_dia < 1 or v_dia > 31 then raise exception 'O dia do vencimento vai de 1 a 31 (31 num mês de 30 dias = o último dia).' using errcode = 'CP152'; end if;
  if v_ini is null or v_ini < date '2026-12-01' or v_ini > v_hoje + 1830 then
    raise exception 'O primeiro mês vai de 12/2026 até 5 anos à frente.' using errcode = 'CP153';
  end if;
  if v_fim is not null and v_fim < v_ini then raise exception 'O último mês não pode vir antes do primeiro.' using errcode = 'CP154'; end if;
  if (v_ref_tipo is null) <> (v_ref_id is null) or (v_ref_tipo is not null and v_ref_tipo not in ('op', 'os', 'pv', 'licitacao')) then
    raise exception 'O "referente a" é uma OP, uma OS, um PV ou uma licitação escolhida da lista.' using errcode = 'CP122';
  end if;
  v_rateio := public.financeiro_rateio_validar(p -> 'rateio');

  if v_acao = 'criar' then
    insert into public.financeiro_contas_fixas (descricao, empresa, credor_nome, credor_doc, fornecedor_id, valor, valor_muda, dia_vencimento, inicio, fim, rateio, categoria_id,
                                                referente_tipo, referente_id, referente_descricao, criado_por_id, historico)
    values (v_desc, v_empresa, v_credor, v_doc, v_forn, v_valor, v_muda, v_dia, v_ini, v_fim, v_rateio, v_cat, v_ref_tipo, v_ref_id, case when v_ref_tipo is null then null else v_ref_desc end, v_ator,
            jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'criada', 'texto', 'Conta fixa criada.')))
    returning id, numero into v_id, v_num;
    v_gerados := public.financeiro_contas_fixas_gerar(null, v_id);
    return jsonb_build_object('ok', true, 'id', v_id, 'numero', v_num, 'gerados', v_gerados);
  end if;

  -- editar: vale para os próximos meses; o título já gerado se corrige nele
  v_texto := 'Conta fixa editada (vale para os próximos meses; o título já gerado se corrige nele).';
  update public.financeiro_contas_fixas
     set descricao = v_desc, empresa = v_empresa, credor_nome = v_credor, credor_doc = v_doc, fornecedor_id = v_forn, valor = v_valor, valor_muda = v_muda,
         dia_vencimento = v_dia, inicio = v_ini, fim = v_fim, rateio = v_rateio, categoria_id = v_cat, referente_tipo = v_ref_tipo, referente_id = v_ref_id,
         referente_descricao = case when v_ref_tipo is null then null else v_ref_desc end, atualizado_em = v_agora,
         historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'editada',
           'texto', v_texto || case when v_motivo <> '' then ' Motivo: ' || v_motivo else '' end))
   where id = c.id;
  -- se o primeiro mês passou a ser o atual (ou antes), o título deste mês nasce agora
  v_gerados := public.financeiro_contas_fixas_gerar(null, c.id);
  return jsonb_build_object('ok', true, 'id', c.id, 'numero', c.numero, 'gerados', v_gerados);
end;
$$;
revoke all on function public.financeiro_conta_fixa_gravar(jsonb) from public, anon;
grant execute on function public.financeiro_conta_fixa_gravar(jsonb) to authenticated;

create or replace function public.financeiro_contas_fixas_ler()
returns jsonb
language plpgsql
stable
set search_path to 'public', 'pg_temp'
as $$
begin
  return jsonb_build_object(
    'hoje', (now() at time zone 'America/Sao_Paulo')::date,
    'contas', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', f.id, 'numero', f.numero, 'descricao', f.descricao, 'empresa', f.empresa, 'credor_nome', coalesce(nullif(btrim(fo.nome), ''), f.credor_nome),
        'credor_doc', f.credor_doc, 'fornecedor_id', f.fornecedor_id, 'valor', f.valor, 'valor_muda', f.valor_muda, 'dia_vencimento', f.dia_vencimento,
        'inicio', f.inicio, 'fim', f.fim, 'categoria_id', f.categoria_id, 'categoria', k.nome, 'ativo', f.ativo,
        'referente_tipo', f.referente_tipo, 'referente_id', f.referente_id, 'referente_descricao', f.referente_descricao,
        'rateio', (select coalesce(jsonb_agg(jsonb_build_object('centro_custo_id', r ->> 'centro_custo_id', 'percentual', (r ->> 'percentual')::numeric,
                                                                'codigo', cc.codigo, 'nome', cc.nome)), '[]'::jsonb)
                     from jsonb_array_elements(f.rateio) r left join public.centros_custo cc on cc.id = (r ->> 'centro_custo_id')::uuid),
        'ultimo', (select jsonb_build_object('numero', t.numero, 'competencia', t.competencia, 'situacao', t.situacao, 'valor', t.valor, 'valor_a_confirmar', t.valor_a_confirmar)
                     from public.financeiro_titulos t where t.conta_fixa_id = f.id order by t.competencia desc, t.criado_em desc limit 1),
        'titulos', (select count(*) from public.financeiro_titulos t where t.conta_fixa_id = f.id),
        'criado_em', f.criado_em, 'criado_por', uc.nome, 'atualizado_em', f.atualizado_em, 'historico', f.historico
      ) order by f.ativo desc, f.descricao)
      from public.financeiro_contas_fixas f
      left join public.compras_fornecedores fo on fo.id = f.fornecedor_id
      left join public.centro_custo_categorias k on k.id = f.categoria_id
      left join public.auth_usuarios uc on uc.id = f.criado_por_id), '[]'::jsonb));
end;
$$;
revoke all on function public.financeiro_contas_fixas_ler() from public, anon;
grant execute on function public.financeiro_contas_fixas_ler() to authenticated;

drop index if exists public.compras_pagamentos_conta_fixa_uk;
alter table public.compras_pagamentos drop constraint if exists compras_pagamentos_conta_fixa_check;
alter table public.compras_pagamentos drop column if exists conta_fixa_mes;
alter table public.compras_pagamentos drop column if exists conta_fixa_id;
alter table public.financeiro_contas_fixas drop constraint if exists financeiro_contas_fixas_cartao_check;
alter table public.financeiro_contas_fixas drop column if exists cartao_id;
alter table public.financeiro_contas_fixas drop column if exists assinatura;
