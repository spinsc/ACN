-- Teste de financeiro_titulos_pagos_fora.sql ("Registrar como já pago", 14/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE PAGOS FORA").
-- Notas, fornecedor, pedido, cotação, contas, centro de custo INVENTADOS (chaves 6666…, pedido PC-99903). As gravações rodam como a conta de teste ZZTESTE, que troca de
-- perfil pelo ajudante zz_perfil. Qualquer linha com "<< FALHA" é defeito. Gasta números TP- (a sequência não volta). Antes de aplicar, rode junto com a migração entre
-- "begin; set local lock_timeout = '2s';" e "rollback;".
do $teste$
declare
  r text := ''; s text; j jsonb; lin jsonb; t1 uuid; t2 uuid; t3 uuid; t4 uuid; t5 uuid; t6 uuid; t7 uuid; av uuid;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  conta_zz constant text := 'cf31bc23-b910-4ea5-9056-a6cb2427fad7';
  cnpjF constant text := '99999999000177';
  dest text := (select regexp_replace(cnpj, '\D', '', 'g') from public.fiscal_emitentes where codigo = 'ACN');
  fa uuid := gen_random_uuid(); ped uuid := gen_random_uuid(); cot uuid := gen_random_uuid(); c1 uuid := gen_random_uuid();
  cacn uuid; cdet uuid; hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  comp constant text := 'privado:contas-a-pagar/pagos-fora/zz-teste.pdf';
  k text[] := array[]::text[]; i int;
begin
  for i in 1..7 loop k := k || (repeat('6', 40) || lpad(i::text, 4, '0')); end loop;

  execute $f$ create function public.zz_ok(ok boolean, msg text) returns text language sql as $b$ select case when ok then 'OK    ' else '<< FALHA ' end || msg || E'\n' $b$ $f$;
  execute $f$ create function public.zz_r(p jsonb) returns text language plpgsql as $b$ begin perform public.financeiro_titulos_registrar_pagos(p); return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_g(p jsonb) returns text language plpgsql as $b$ begin perform public.financeiro_titulo_gravar(p); return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_c(t uuid) returns text language sql security definer as $b$ select atualizado_em::text from public.financeiro_titulos where id = t $b$ $f$;
  execute $f$ create function public.zz_perfil(p text) returns void language sql security definer as $b$ update public.auth_usuarios set perfil = p where id = 'c399c9dc-db94-47c4-8943-5ef20aa2125d' $b$ $f$;
  execute $f$ create function public.zz_col(t uuid, c text) returns text language plpgsql security definer as $b$ declare v text; begin execute format('select (%I)::text from public.financeiro_titulos where id = $1', c) into v using t; return v; end $b$ $f$;
  execute $f$ create function public.zz_hist(t uuid) returns text language sql security definer as $b$ select historico -> -1 ->> 'texto' from public.financeiro_titulos where id = t $b$ $f$;
  execute $f$ create function public.zz_desp(t uuid) returns text language sql security definer as $b$ select count(*) || '|' || coalesce(sum(valor), 0) || '|' || coalesce(max(data)::text, '') from public.centro_custo_despesas where titulo_id = t $b$ $f$;
  execute $f$ create function public.zz_fat(p uuid) returns text language sql security definer as $b$ select status_faturamento || '|' || coalesce(data_pagamento::text, '') from public.pcp_pedidos_faturamento where pedido_id = p $b$ $f$;
  -- um item do lote, com o carimbo de agora; "extra" troca o que o teste quiser
  execute $f$ create function public.zz_it(t uuid, conta uuid, extra jsonb default '{}'::jsonb) returns jsonb language sql security definer as $b$
    select jsonb_build_object('id', x.id, 'atualizado_em', x.atualizado_em, 'conta_id', conta, 'pago_em', '2026-12-10', 'juros', '', 'desconto', '', 'valor_pago', x.valor::text) || extra
      from public.financeiro_titulos x where x.id = t $b$ $f$;
  execute $f$ create function public.zz_lote(variadic itens jsonb[]) returns jsonb language sql as $b$ select jsonb_build_object('motivo', 'pago pelo banco antes do sistema', 'itens', to_jsonb(itens)) $b$ $f$;

  -- ═══ o mundo de mentira ═══
  insert into public.compras_fornecedores (id, nome, nome_norm, cnpj_cpf) values (fa, 'ZZ PF FORNECEDOR', 'zz pf fornecedor', cnpjF);
  insert into public.fiscal_entradas (chave, emitente_cnpj, emitente_nome, numero, serie, emissao_dia, destinatario_doc, empresa, fornecedor_id, qtd_itens, autorizada, so_pdf)
    select k[n], cnpjF, 'ZZ PF', 70000 + n, 1, case when n = 7 then date '2026-11-05' else date '2026-12-02' end, dest, 'ACN', fa, 1, true, false from generate_series(1, 7) n;
  insert into public.fiscal_entradas_valores (chave, valor_nf) values (k[1], 1000), (k[2], 300), (k[3], 10000), (k[4], 1100), (k[5], 200), (k[6], 500), (k[7], 50);
  insert into public.fiscal_entradas_itens (chave, n, codigo, descricao, unidade, quantidade, cfop) select k[n], 1, 'A', 'X', 'UN', 1, '5102' from generate_series(1, 7) n;
  insert into public.fiscal_entradas_parcelas (chave, n, numero, vencimento, valor) values
    (k[1], 1, '001', '2026-12-05', 1000), (k[2], 1, '001', '2026-12-08', 300), (k[3], 1, '001', '2026-12-09', 10000), (k[4], 1, '001', '2026-12-10', 1100),
    (k[6], 1, '001', '2026-12-28', 500), (k[7], 1, '001', '2026-11-20', 50);
  insert into public.pcp_pedidos_compra (id, numero_pedido, numero_oc, status_compra, empresa, fornecedor, descricao_material, itens, numero_nf, data_recebimento_real)
    values (ped, 'PC-99903', 'OC-ZZ-PF', 'Recebido', 'ACN', 'ZZ PF FORNECEDOR', 'ZZ pedido PF', jsonb_build_array(jsonb_build_object('nome', 'ITEM ZZ', 'quantidade', 1, 'quantidade_comprada', 1)), '70004', '2026-12-04');
  insert into public.pcp_cotacoes_fornecedores (id, pedido_id, fornecedor_nome, fornecedor_id, valor, frete_tipo) values (cot, ped, 'ZZ PF FORNECEDOR', fa, 1000, 'gratis');
  update public.pcp_pedidos_compra set vencedora_id = cot where id = ped;
  insert into public.pcp_pedidos_faturamento (pedido_id, numero_oc, numero_pedido, fornecedor, status_faturamento, recebimento_confirmado)
    values (ped, 'OC-ZZ-PF', 'PC-99903', 'ZZ PF FORNECEDOR', 'liberado', true)
    on conflict (pedido_id) do update set status_faturamento = 'liberado', recebimento_confirmado = true, data_pagamento = null, pago_por_titulos_em = null;
  insert into public.compras_entregas_notas (pedido_id, cotacao_id, chave, origem) values (ped, cot, k[4], 'manual');
  insert into public.contas_bancarias (empresa, apelido, banco_codigo, banco_nome, agencia, conta) values ('ACN', 'ZZ PF ACN', '001', 'Banco de teste', '0001', '33333-3') returning id into cacn;
  insert into public.contas_bancarias (empresa, apelido, banco_codigo, banco_nome, agencia, conta) values ('DETECH', 'ZZ PF DETECH', '001', 'Banco de teste', '0001', '44444-4') returning id into cdet;
  insert into public.centros_custo (id, codigo, nome, ativo, recebe_lancamento) values (c1, 'ZZTESTE-PF-1', 'ZZ centro', true, true);
  set constraints all immediate; set constraints all deferred;
  select id into t1 from public.financeiro_titulos where chave = k[1];
  select id into t2 from public.financeiro_titulos where chave = k[2];
  select id into t3 from public.financeiro_titulos where chave = k[3];
  select id into t4 from public.financeiro_titulos where chave = k[4];
  select id into t5 from public.financeiro_titulos where chave = k[5];
  select id into t6 from public.financeiro_titulos where chave = k[6];
  select id into t7 from public.financeiro_titulos where chave = k[7];
  r := r || public.zz_ok(t1 is not null and t4 is not null and t5 is not null and t7 is not null, 'os títulos de mentira nasceram das notas');

  update public.auth_usuarios set abas_permitidas = '["financeiro"]'::jsonb, perfil = 'Almoxarifado', ver_valores = true where id = zz;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', conta_zz), true);
  perform set_config('request.jwt.claim.sub', conta_zz, true);
  execute 'set local role authenticated';

  -- ═══ 1) quem pode ═══
  s := public.zz_r(public.zz_lote(public.zz_it(t1, cacn)));
  r := r || public.zz_ok(s = 'CP160', 'o Financeiro que não aprova não registra (' || s || ')');
  perform public.zz_perfil('Gerente administrativo');
  j := public.financeiro_meu_poder();
  r := r || public.zz_ok(j ->> 'pagos_fora_ate' = '2027-01-31' and (j ->> 'gerente')::boolean and (j ->> 'limite')::numeric = 5000, 'o poder diz até quando o atalho vale e a alçada (' || j::text || ')');

  -- ═══ 2) as recusas ═══
  s := public.zz_r(jsonb_build_object('motivo', 'abc', 'itens', jsonb_build_array(public.zz_it(t1, cacn))));
  r := r || public.zz_ok(s = 'CP163', 'motivo curto é recusado (' || s || ')');
  s := public.zz_r(jsonb_build_object('motivo', 'motivo certo', 'itens', '[]'::jsonb));
  r := r || public.zz_ok(s = 'CP162', 'sem título marcado é recusado (' || s || ')');
  s := public.zz_r(public.zz_lote(public.zz_it(t1, cacn)) || jsonb_build_object('comprovante', 'privado:contas-a-pagar/outra-pasta/x.pdf'));
  r := r || public.zz_ok(s = 'CP164', 'comprovante de outra pasta é recusado (' || s || ')');
  s := public.zz_r(public.zz_lote(public.zz_it(t1, null)));
  r := r || public.zz_ok(s = 'CP054', 'sem conta é recusado (' || s || ')');
  s := public.zz_r(public.zz_lote(public.zz_it(t1, cdet)));
  r := r || public.zz_ok(s = 'CP053', 'conta de outra empresa é recusada (' || s || ')');
  s := public.zz_r(public.zz_lote(public.zz_it(t1, cacn, jsonb_build_object('pago_em', hoje + 1))));
  r := r || public.zz_ok(s = 'CP172', 'dia de pagamento no futuro é recusado (' || s || ')');
  s := public.zz_r(public.zz_lote(public.zz_it(t1, cacn, '{"pago_em":""}')));
  r := r || public.zz_ok(s = 'CP172', 'sem o dia é recusado (' || s || ')');
  s := public.zz_r(public.zz_lote(public.zz_it(t1, cacn, '{"valor_pago":"999.00"}')));
  r := r || public.zz_ok(s = 'CP174', 'valor pago diferente do título é recusado (' || s || ')');
  s := public.zz_r(public.zz_lote(public.zz_it(t1, cacn, '{"juros":"-1","valor_pago":"999.00"}')));
  r := r || public.zz_ok(s = 'CP173', 'juros negativo é recusado (' || s || ')');
  s := public.zz_r(public.zz_lote(public.zz_it(t3, cacn)));
  r := r || public.zz_ok(s = 'CP171', 'acima da alçada o gerente não registra (' || s || ')');
  s := public.zz_r(public.zz_lote(public.zz_it(t4, cacn)));
  r := r || public.zz_ok(s = 'CP170', 'título travado pela diferença nota × pedido é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'programar', 'id', t6, 'atualizado_em', public.zz_c(t6), 'programado_para', hoje + 3, 'conta_id', cacn));
  s := s || '/' || public.zz_r(public.zz_lote(public.zz_it(t6, cacn)));
  r := r || public.zz_ok(s = 'ok/CP167', 'título programado fica de fora (' || s || ')');
  s := public.zz_r(public.zz_lote(public.zz_it(t7, cacn)));
  r := r || public.zz_ok(s = 'CP168', 'título de antes do início fica de fora (' || s || ')');
  s := public.zz_r(public.zz_lote(public.zz_it(t1, cacn, '{"atualizado_em":"2020-01-01T00:00:00Z"}')));
  r := r || public.zz_ok(s = 'CP004', 'carimbo antigo é recusado (' || s || ')');
  s := public.zz_r(public.zz_lote(public.zz_it(t1, cacn), public.zz_it(t1, cacn)));
  r := r || public.zz_ok(s = 'CP165', 'o mesmo título duas vezes é recusado (' || s || ')');
  s := public.zz_r(public.zz_lote(public.zz_it(t1, cacn), public.zz_it(t3, cacn)));
  r := r || public.zz_ok(s = 'CP171' and public.zz_col(t1, 'situacao') = 'aberto', 'tudo ou nada: com um recusado, o outro continua aberto (' || s || ')');

  -- ═══ 3) registrar três: com juros, com desconto e um "a confirmar", sem comprovante ═══
  j := public.financeiro_titulos_registrar_pagos(public.zz_lote(
    public.zz_it(t1, cacn, '{"juros":"10.00","valor_pago":"1010.00"}'),
    public.zz_it(t2, cacn, '{"desconto":"5.00","valor_pago":"295.00","pago_em":"2026-12-09"}'),
    public.zz_it(t5, cacn)));
  r := r || public.zz_ok((j ->> 'ok')::boolean and (j ->> 'registrados')::int = 3 and (j ->> 'total')::numeric = 1505, 'registra os três de uma vez, sem programar nem aprovar (' || j::text || ')');
  r := r || public.zz_ok(public.zz_col(t1, 'situacao') = 'pago' and public.zz_col(t1, 'pago_fora_motivo') = 'pago pelo banco antes do sistema' and public.zz_col(t1, 'comprovante') is null
      and public.zz_col(t1, 'valor_pago') = '1010.00' and public.zz_col(t1, 'juros') = '10.00' and public.zz_col(t1, 'pago_conta_id') = cacn::text and public.zz_col(t1, 'baixa_por_id') = zz::text
      and public.zz_col(t1, 'programado_para') is null and public.zz_col(t1, 'aprovado_em') is null,
    'o primeiro ficou pago, marcado como pago fora, sem comprovante, com juros, conta e quem registrou');
  r := r || public.zz_ok(public.zz_col(t2, 'desconto') = '5.00' and public.zz_col(t2, 'pago_em') = '2026-12-09' and public.zz_col(t5, 'situacao') = 'pago', 'o desconto, o dia escolhido e o "a confirmar" entraram');
  s := public.zz_hist(t1);
  r := r || public.zz_ok(s like 'Registrado como já pago fora do sistema%' and s like '%juros e multa R$ 10,00%' and s like '%Motivo: pago pelo banco%', 'o histórico diz que foi registrado, com os juros e o motivo (' || s || ')');
  lin := (select x from jsonb_array_elements(public.financeiro_titulos_ler(array[t1]) -> 'titulos') x limit 1);
  r := r || public.zz_ok(lin ->> 'pago_fora' = 'pago pelo banco antes do sistema' and lin ->> 'situacao' = 'pago', 'a leitura traz a marca de pago fora');
  s := public.zz_r(public.zz_lote(public.zz_it(t1, cacn)));
  r := r || public.zz_ok(s = 'CP166', 'o que já está pago não se registra de novo (' || s || ')');

  -- ═══ 4) estornar tira a marca; registrar de novo com comprovante ═══
  s := public.zz_g(jsonb_build_object('acao', 'estornar', 'id', t1, 'atualizado_em', public.zz_c(t1), 'motivo', 'registrei errado'));
  r := r || public.zz_ok(s = 'ok' and public.zz_col(t1, 'situacao') = 'aberto' and public.zz_col(t1, 'pago_fora_motivo') is null and public.zz_col(t1, 'valor_pago') is null,
    'o estorno devolve a "A pagar" e tira a marca (' || s || ')');
  s := public.zz_r(public.zz_lote(public.zz_it(t1, cacn)) || jsonb_build_object('comprovante', comp, 'comprovante_nome', 'extrato.pdf'));
  r := r || public.zz_ok(s = 'ok' and public.zz_col(t1, 'comprovante') = comp and public.zz_col(t1, 'comprovante_nome') = 'extrato.pdf' and public.zz_col(t1, 'juros') is null,
    'com o comprovante do lote, ele fica no título (' || s || ')');

  -- ═══ 5) a trava liberada passa, e o pagamento da compra acompanha ═══
  s := public.zz_g(jsonb_build_object('acao', 'liberar', 'id', t4, 'atualizado_em', public.zz_c(t4), 'motivo', 'frete combinado por fora'));
  s := s || '/' || public.zz_r(public.zz_lote(public.zz_it(t4, cacn, '{"pago_em":"2026-12-11"}')));
  r := r || public.zz_ok(s = 'ok/ok' and public.zz_fat(ped) = 'pago|2026-12-11', 'liberada a trava, registra, e a compra fica paga no mesmo dia (' || s || ' ' || public.zz_fat(ped) || ')');

  -- ═══ 6) a conta sem nota vira a despesa do centro; o estorno a tira ═══
  av := (public.financeiro_titulo_avulso_gravar(jsonb_build_object('acao', 'lancar', 'empresa', 'ACN', 'credor_nome', 'ZZ IMOBILIARIA', 'descricao', 'ZZ aluguel',
    'valor', '90.00', 'vencimento', '2026-12-07', 'competencia', '2026-12-01', 'rateio', jsonb_build_array(jsonb_build_object('centro_custo_id', c1, 'percentual', 100)))) -> 'ids' ->> 0)::uuid;
  s := public.zz_r(public.zz_lote(public.zz_it(av, cacn, '{"pago_em":"2026-12-07"}')));
  r := r || public.zz_ok(s = 'ok' and public.zz_desp(av) = '1|90.00|2026-12-07', 'a conta sem nota registrada vira a despesa do centro (' || s || ' ' || public.zz_desp(av) || ')');
  s := public.zz_g(jsonb_build_object('acao', 'estornar', 'id', av, 'atualizado_em', public.zz_c(av), 'motivo', 'não era esta'));
  r := r || public.zz_ok(s = 'ok' and public.zz_desp(av) like '0|%', 'estornada, a despesa sai (' || s || ')');

  -- ═══ 7) o Admin não tem limite ═══
  perform public.zz_perfil('Admin');
  s := public.zz_r(public.zz_lote(public.zz_it(t3, cacn)));
  r := r || public.zz_ok(s = 'ok' and public.zz_col(t3, 'valor_pago') = '10000.00', 'o Admin registra acima da alçada (' || s || ')');

  -- ═══ 8) depois da data, o atalho não vale; sem a aba, nada ═══
  execute 'reset role';
  execute format($f$ create or replace function public.financeiro_pagos_fora_ate() returns date language sql immutable as $b$ select date %L $b$ $f$, hoje - 1);
  execute 'set local role authenticated';
  s := public.zz_r(public.zz_lote(public.zz_it(t2, cacn)));
  r := r || public.zz_ok(s = 'CP161', 'passada a data de corte, o atalho é recusado (' || s || ')');
  perform public.zz_perfil('Almoxarifado');
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["almoxarifado"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  s := public.zz_r(public.zz_lote(public.zz_it(t2, cacn)));
  r := r || public.zz_ok(s = 'CP001', 'sem a aba Financeiro não grava (' || s || ')');
  execute 'reset role';
  r := r || public.zz_ok(not has_function_privilege('anon', 'public.financeiro_titulos_registrar_pagos(jsonb)', 'execute'), 'a chave pública não executa o registro');

  raise exception E'TESTE PAGOS FORA (tudo desfeito)\n%', r;
end
$teste$;
