-- Teste do centro de custo por fornecedor. TUDO É DESFEITO: o relatório vem na mensagem de erro que começa com "ENSAIO".
-- Antes de aplicar: rode com o texto de financeiro_centro_do_fornecedor.sql colado entre o `begin;` e o `do`.
-- Usa o fornecedor de nota com mais contas em aberto e um centro ativo; o mês fechado é inventado dentro do ensaio.
begin;
set local lock_timeout = '3s';
-- >>> MIGRAÇÃO EM ENSAIO <<<
do $$
declare
  r text := '';
  v_admin uuid := (select auth_id from public.auth_usuarios where perfil = 'Admin' and ativo and auth_id is not null order by nome limit 1);
  v_sem uuid := (select auth_id from public.auth_usuarios where perfil <> 'Admin' and ativo and auth_id is not null and coalesce(abas_permitidas::text, '') not like '%financeiro%' and length(coalesce(abas_permitidas::text, '')) > 4 order by nome limit 1);
  v_doc text; v_centro uuid; v_carimbo timestamptz; j jsonb; n int; n_aberto int; a public.financeiro_titulos;
  v_antes numeric; v_depois numeric;
begin
  select credor_doc into v_doc from public.financeiro_titulos t where origem like 'nota%' and situacao = 'aberto' and credor_doc is not null
     and not exists (select 1 from public.compras_entregas_notas l where l.chave = t.chave and l.desligada_em is null)
   group by credor_doc order by count(*) desc limit 1;
  select id into v_centro from public.centros_custo where codigo = 'TESTE-001';
  select count(*) into n_aberto from public.financeiro_titulos where origem like 'nota%' and credor_doc = v_doc and situacao <> 'cancelado';

  perform set_config('request.jwt.claims', json_build_object('sub', v_sem, 'role', 'authenticated')::text, true);
  begin perform public.financeiro_centro_do_fornecedor_gravar(jsonb_build_object('documento', v_doc, 'passa_pelo_compras', false, 'centro_custo_id', v_centro));
    r := r || E'\nFALHA 1 quem não é do Financeiro gravou';
  exception when others then r := r || E'\n' || case when sqlstate = 'CF001' then 'OK 1 só o Financeiro marca' else 'FALHA 1 ' || sqlstate || ' ' || sqlerrm end; end;

  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  begin perform public.financeiro_centro_do_fornecedor_gravar(jsonb_build_object('documento', v_doc, 'passa_pelo_compras', false));
    r := r || E'\nFALHA 2 gravou sem centro';
  exception when others then r := r || E'\n' || case when sqlstate = 'CF004' then 'OK 2 sem centro não grava' else 'FALHA 2 ' || sqlstate || ' ' || sqlerrm end; end;

  select coalesce(sum((x ->> 'valor')::numeric), 0) into v_antes from jsonb_array_elements(public.centro_custo_contas_a_pagar()) x where x ->> 'centro_custo_id' = v_centro::text;
  j := public.financeiro_centro_do_fornecedor_gravar(jsonb_build_object('documento', v_doc, 'fornecedor_nome', 'ENSAIO', 'passa_pelo_compras', false, 'centro_custo_id', v_centro));
  r := r || E'\n' || case when (j ->> 'contas_mudadas')::int = n_aberto then 'OK 3 marcou as ' || n_aberto || ' conta(s) do fornecedor' else 'FALHA 3 ' || j::text || ' esperava ' || n_aberto end;
  select coalesce(sum((x ->> 'valor')::numeric), 0) into v_depois from jsonb_array_elements(public.centro_custo_contas_a_pagar()) x where x ->> 'centro_custo_id' = v_centro::text;
  r := r || E'\n' || case when v_depois > v_antes then 'OK 4 o painel soma (' || (v_depois - v_antes) || ')' else 'FALHA 4 painel não somou ' || v_antes || ' ' || v_depois end;

  begin perform public.financeiro_centro_do_fornecedor_gravar(jsonb_build_object('documento', v_doc, 'passa_pelo_compras', true));
    r := r || E'\nFALHA 5 gravou com a tela velha';
  exception when others then r := r || E'\n' || case when sqlstate = 'CF006' then 'OK 5 quem leu antes da mudança é avisado' else 'FALHA 5 ' || sqlstate || ' ' || sqlerrm end; end;

  -- uma conta nova do fornecedor nasce com o centro
  select * into a from public.financeiro_titulos where origem like 'nota%' and credor_doc = v_doc and situacao = 'aberto' order by numero limit 1;
  insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, parcelas_total, credor_nome, credor_doc, nota_numero, emissao_dia, vencimento, valor, historico)
  values (a.empresa, 'nota_parcela', 'ENSAIO-CHAVE-CENTRO', 1, 1, a.credor_nome, v_doc, 999999, '2026-12-01', '2027-01-10', 100, '[]');
  select count(*) into n from public.financeiro_titulos where chave = 'ENSAIO-CHAVE-CENTRO' and rateio -> 0 ->> 'centro_custo_id' = v_centro::text;
  r := r || E'\n' || case when n = 1 then 'OK 6 a conta que nasce depois já vem com o centro' else 'FALHA 6 sem rateio' end;

  -- mês fechado: a mudança não mexe nas contas do mês
  select f.atualizado_em into v_carimbo from public.financeiro_fornecedor_centros f where f.documento = v_doc;
  insert into public.centro_custo_fechamentos (ano, mes, fechado_por_nome) values (2026, 11, 'ensaio');
  j := public.financeiro_centro_do_fornecedor_gravar(jsonb_build_object('documento', v_doc, 'passa_pelo_compras', true, 'atualizado_em', v_carimbo));
  select count(*) into n from public.financeiro_titulos where origem like 'nota%' and credor_doc = v_doc and situacao <> 'cancelado' and emissao_dia < '2026-12-01' and rateio is not null;
  r := r || E'\n' || case when n = (j ->> 'contas_de_mes_fechado')::int then 'OK 7 o mês fechado ficou como estava (' || n || ')' else 'FALHA 7 ' || n || ' ' || j::text end;
  select count(*) into n from public.financeiro_titulos where chave = 'ENSAIO-CHAVE-CENTRO' and rateio is null;
  r := r || E'\n' || case when n = 1 then 'OK 8 passando pelo Compras o mês aberto perde o centro' else 'FALHA 8' end;

  j := public.centro_aviso_saldo(v_centro);
  r := r || E'\n' || case when j ->> 'codigo' = 'TESTE-001' then 'OK 9 o aviso de saldo responde' else 'FALHA 9 ' || coalesce(j::text, 'nulo') end;
  j := public.financeiro_fornecedores_das_notas();
  r := r || E'\n' || case when jsonb_array_length(j -> 'fornecedores') > 50 and jsonb_array_length(j -> 'centros') > 10 then 'OK 10 a lista tem ' || jsonb_array_length(j -> 'fornecedores') || ' fornecedores e ' || jsonb_array_length(j -> 'centros') || ' centros' else 'FALHA 10' end;
  raise exception 'ENSAIO (tudo desfeito):%', r;
end $$;
rollback;
