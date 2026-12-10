-- Teste de financeiro_titulos_p2.sql (Contas a pagar, P2, 10/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE P2"). Notas, fornecedor, pedido, cotação e
-- contas bancárias INVENTADOS (chaves 7777…, pedido PC-99902). As gravações rodam como a conta de teste ZZTESTE, que troca de perfil pelo ajudante zz_perfil (Financeiro comum,
-- Gerente administrativo da alçada, Admin). Qualquer linha com "<< FALHA" é defeito. Gasta números TP- (a sequência não volta): rode sabendo disso.
do $teste$
declare
  r text := ''; s text; n int; j jsonb; t1 uuid; t2 uuid; t3 uuid; t4 uuid; t5 uuid; t7 uuid; t8 uuid; v text;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  conta_zz constant text := 'cf31bc23-b910-4ea5-9056-a6cb2427fad7';
  outro uuid := (select id from public.auth_usuarios where nome = 'MATHEUS SPINELLI');
  cnpjF constant text := '99999999000177';
  dest text := (select regexp_replace(cnpj, '\D', '', 'g') from public.fiscal_emitentes where codigo = 'ACN');
  fa uuid := gen_random_uuid(); ped uuid := gen_random_uuid(); cot uuid := gen_random_uuid();
  cacn uuid; cdet uuid; hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  k text[] := array[]::text[]; i int;
begin
  for i in 1..9 loop k := k || (repeat('7', 40) || lpad(i::text, 4, '0')); end loop;

  execute $f$ create function public.zz_ok(ok boolean, msg text) returns text language sql as $b$ select case when ok then 'OK    ' else '<< FALHA ' end || msg || E'\n' $b$ $f$;
  execute $f$ create function public.zz_g(p jsonb) returns text language plpgsql as $b$ begin perform public.financeiro_titulo_gravar(p); return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_a(p jsonb) returns text language plpgsql as $b$ begin perform public.financeiro_titulos_aprovar(p); return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_al(p jsonb) returns text language plpgsql as $b$ begin perform public.financeiro_alcada_gravar(p); return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_c(t uuid) returns text language sql security definer as $b$ select atualizado_em::text from public.financeiro_titulos where id = t $b$ $f$;
  execute $f$ create function public.zz_perfil(p text) returns void language sql security definer as $b$ update public.auth_usuarios set perfil = p where id = 'c399c9dc-db94-47c4-8943-5ef20aa2125d' $b$ $f$;
  execute $f$ create function public.zz_prog_por(t uuid, u uuid) returns void language sql security definer as $b$ update public.financeiro_titulos set programado_por_id = u where id = t $b$ $f$;
  execute $f$ create function public.zz_col(t uuid, c text) returns text language plpgsql security definer as $b$ declare v text; begin execute format('select (%I)::text from public.financeiro_titulos where id = $1', c) into v using t; return v; end $b$ $f$;
  execute $f$ create function public.zz_fat(p uuid) returns text language sql security definer as $b$ select status_faturamento || '|' || coalesce(data_pagamento::text, '') || '|' || (pago_por_titulos_em is not null)::text from public.pcp_pedidos_faturamento where pedido_id = p $b$ $f$;
  execute $f$ create function public.zz_evento(c text) returns void language plpgsql security definer as $b$ begin insert into public.fiscal_entradas_eventos (chave, tp_evento, cstat) values (c, '110111', '135'); set constraints all immediate; set constraints all deferred; end $b$ $f$;

  -- ═══ o fornecedor, as notas, o pedido e as contas de mentira ═══
  insert into public.compras_fornecedores (id, nome, nome_norm, cnpj_cpf) values (fa, 'ZZ P2 FORNECEDOR', 'zz p2 fornecedor', cnpjF);
  insert into public.fiscal_entradas (chave, emitente_cnpj, emitente_nome, numero, serie, emissao_dia, destinatario_doc, empresa, fornecedor_id, qtd_itens, autorizada, so_pdf) values
    (k[1], cnpjF, 'ZZ P2', 80001, 1, '2026-12-05', dest, 'ACN', fa, 1, true, false),     -- 1.000,00 em 20/12: o caminho inteiro
    (k[2], cnpjF, 'ZZ P2', 80002, 1, '2026-12-05', dest, 'ACN', fa, 1, true, false),     -- 300,00
    (k[3], cnpjF, 'ZZ P2', 80003, 1, '2026-12-05', dest, 'ACN', fa, 1, true, false),     -- 10.000,00: acima da alçada
    (k[4], cnpjF, 'ZZ P2', 80004, 1, '2026-12-05', dest, 'ACN', fa, 1, true, false),     -- 1.100,00 ligada ao pedido de 1.000,00: 10% fora da tolerância
    (k[5], cnpjF, 'ZZ P2', 80005, 1, '2026-12-05', dest, 'ACN', fa, 1, true, false),     -- sem parcela (a confirmar), 200,00
    (k[7], cnpjF, 'ZZ P2', 80007, 1, '2026-11-05', dest, 'ACN', fa, 1, true, false),     -- antes do início
    (k[8], cnpjF, 'ZZ P2', 80008, 1, '2026-12-06', dest, 'ACN', fa, 0, null, true);      -- só PDF, 400,00: pago antes de o XML chegar
  insert into public.fiscal_entradas_valores (chave, valor_nf) values (k[1], 1000), (k[2], 300), (k[3], 10000), (k[4], 1100), (k[5], 200), (k[7], 50), (k[8], 400);
  insert into public.fiscal_entradas_itens (chave, n, codigo, descricao, unidade, quantidade, cfop) values
    (k[1], 1, 'A', 'X', 'UN', 1, '5102'), (k[2], 1, 'A', 'X', 'UN', 1, '5102'), (k[3], 1, 'A', 'X', 'UN', 1, '5102'), (k[4], 1, 'A', 'X', 'UN', 1, '5102'),
    (k[5], 1, 'A', 'X', 'UN', 1, '5102'), (k[7], 1, 'A', 'X', 'UN', 1, '5102');
  insert into public.fiscal_entradas_parcelas (chave, n, numero, vencimento, valor) values
    (k[1], 1, '001', '2026-12-20', 1000), (k[2], 1, '001', '2026-12-22', 300), (k[3], 1, '001', '2026-12-25', 10000), (k[4], 1, '001', '2026-12-28', 1100), (k[7], 1, '001', '2026-11-20', 50);
  insert into public.pcp_pedidos_compra (id, numero_pedido, numero_oc, status_compra, empresa, fornecedor, descricao_material, itens, numero_nf, data_recebimento_real)
    values (ped, 'PC-99902', 'OC-ZZ-P2', 'Recebido', 'ACN', 'ZZ P2 FORNECEDOR', 'ZZ pedido P2', jsonb_build_array(jsonb_build_object('nome', 'ITEM ZZ', 'quantidade', 1, 'quantidade_comprada', 1)), '80004', '2026-12-06');
  insert into public.pcp_cotacoes_fornecedores (id, pedido_id, fornecedor_nome, fornecedor_id, valor, frete_tipo) values (cot, ped, 'ZZ P2 FORNECEDOR', fa, 1000, 'gratis');
  update public.pcp_pedidos_compra set vencedora_id = cot where id = ped;
  insert into public.pcp_pedidos_faturamento (pedido_id, numero_oc, numero_pedido, fornecedor, status_faturamento, recebimento_confirmado)
    values (ped, 'OC-ZZ-P2', 'PC-99902', 'ZZ P2 FORNECEDOR', 'liberado', true)
    on conflict (pedido_id) do update set status_faturamento = 'liberado', recebimento_confirmado = true, data_pagamento = null, pago_por_titulos_em = null;
  insert into public.compras_entregas_notas (pedido_id, cotacao_id, chave, origem) values (ped, cot, k[4], 'manual');
  insert into public.contas_bancarias (empresa, apelido, banco_codigo, banco_nome, agencia, conta) values ('ACN', 'ZZ P2 ACN', '001', 'Banco de teste', '0001', '11111-1') returning id into cacn;
  insert into public.contas_bancarias (empresa, apelido, banco_codigo, banco_nome, agencia, conta) values ('DETECH', 'ZZ P2 DETECH', '001', 'Banco de teste', '0001', '22222-2') returning id into cdet;
  set constraints all immediate; set constraints all deferred;
  select id into t1 from public.financeiro_titulos where chave = k[1];
  select id into t2 from public.financeiro_titulos where chave = k[2];
  select id into t3 from public.financeiro_titulos where chave = k[3];
  select id into t4 from public.financeiro_titulos where chave = k[4];
  select id into t5 from public.financeiro_titulos where chave = k[5];
  select id into t7 from public.financeiro_titulos where chave = k[7];
  select id into t8 from public.financeiro_titulos where chave = k[8];
  r := r || public.zz_ok(t1 is not null and t4 is not null and t5 is not null and t8 is not null, 'os títulos de mentira nasceram das notas');

  -- ═══ a pessoa: ZZTESTE com a aba Financeiro e "Ver valores", perfil comum ═══
  update public.auth_usuarios set abas_permitidas = '["financeiro"]'::jsonb, perfil = 'Almoxarifado', ver_valores = true where id = zz;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', conta_zz), true);
  perform set_config('request.jwt.claim.sub', conta_zz, true);
  execute 'set local role authenticated';

  j := public.financeiro_meu_poder();
  r := r || public.zz_ok(not (j ->> 'admin')::boolean and not (j ->> 'gerente')::boolean and (j ->> 'limite')::numeric = 5000 and (j ->> 'eu_id')::uuid = zz,
    'o poder do Financeiro comum: não é Admin nem gerente; a alçada é R$ 5.000 (' || j::text || ')');

  -- ═══ 1) programar ═══
  s := public.zz_g(jsonb_build_object('acao', 'programar', 'id', t1, 'atualizado_em', public.zz_c(t1), 'programado_para', hoje, 'conta_id', cdet));
  r := r || public.zz_ok(s = 'CP053', 'conta de outra empresa é recusada (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'programar', 'id', t1, 'atualizado_em', public.zz_c(t1), 'programado_para', hoje));
  r := r || public.zz_ok(s = 'CP054', 'sem conta é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'programar', 'id', t1, 'atualizado_em', public.zz_c(t1), 'programado_para', hoje - 1, 'conta_id', cacn));
  r := r || public.zz_ok(s = 'CP056', 'programar para ontem é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'programar', 'id', t5, 'atualizado_em', public.zz_c(t5), 'programado_para', hoje, 'conta_id', cacn));
  r := r || public.zz_ok(s = 'CP051', 'título com vencimento a confirmar não se programa (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'programar', 'id', t7, 'atualizado_em', public.zz_c(t7), 'programado_para', hoje, 'conta_id', cacn));
  r := r || public.zz_ok(s = 'CP055', 'título de antes do início não se programa (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'programar', 'id', t1, 'atualizado_em', public.zz_c(t1), 'programado_para', hoje + 3, 'conta_id', cacn));
  r := r || public.zz_ok(s = 'ok' and public.zz_col(t1, 'programado_para') = (hoje + 3)::text and public.zz_col(t1, 'programado_por_id') = zz::text,
    'programar com a conta da mesma empresa grava o dia, a conta e quem programou (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'cancelar', 'id', t1, 'atualizado_em', public.zz_c(t1), 'motivo', 'teste de cancelar'));
  r := r || public.zz_ok(s = 'CP032', 'título programado não se cancela sem tirar da programação (' || s || ')');
  for i in 1..1 loop
    s := public.zz_g(jsonb_build_object('acao', 'programar', 'id', t2, 'atualizado_em', public.zz_c(t2), 'programado_para', hoje + 3, 'conta_id', cacn));
    s := s || public.zz_g(jsonb_build_object('acao', 'programar', 'id', t3, 'atualizado_em', public.zz_c(t3), 'programado_para', hoje + 3, 'conta_id', cacn));
    s := s || public.zz_g(jsonb_build_object('acao', 'programar', 'id', t4, 'atualizado_em', public.zz_c(t4), 'programado_para', hoje + 3, 'conta_id', cacn));
  end loop;
  r := r || public.zz_ok(s = 'okokok', 'programa os outros três (' || s || ')');

  -- ═══ 2) aprovar ═══
  s := public.zz_a(jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('id', t1, 'atualizado_em', public.zz_c(t1)))));
  r := r || public.zz_ok(s = 'CP067', 'o Financeiro comum não aprova (' || s || ')');
  perform public.zz_perfil('Gerente administrativo');
  j := public.financeiro_meu_poder();
  r := r || public.zz_ok((j ->> 'gerente')::boolean and not (j ->> 'admin')::boolean, 'com o perfil Gerente administrativo vira o gerente da alçada');
  s := public.zz_a(jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('id', t1, 'atualizado_em', public.zz_c(t1)))));
  r := r || public.zz_ok(s = 'CP066', 'quem programou não aprova o próprio (' || s || ')');
  perform public.zz_prog_por(t1, outro); perform public.zz_prog_por(t2, outro); perform public.zz_prog_por(t3, outro); perform public.zz_prog_por(t4, outro);
  s := public.zz_a(jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('id', t1, 'atualizado_em', '2020-01-01T00:00:00Z'))));
  r := r || public.zz_ok(s = 'CP004', 'carimbo antigo: nada se aprova (' || s || ')');
  s := public.zz_a(jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('id', t2, 'atualizado_em', public.zz_c(t2)), jsonb_build_object('id', t3, 'atualizado_em', public.zz_c(t3)))));
  r := r || public.zz_ok(s = 'CP067' and public.zz_col(t2, 'aprovado_em') is null, 'lote com um título acima da alçada: nenhum é aprovado, nem o de 300,00 (' || s || ')');
  s := public.zz_a(jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('id', t4, 'atualizado_em', public.zz_c(t4)))));
  r := r || public.zz_ok(s = 'CP068', 'título travado pela diferença da nota com o pedido não se aprova (' || s || ')');
  j := public.financeiro_titulos_ler(array[t4]);
  r := r || public.zz_ok((j -> 'titulos' -> 0 ->> 'travado')::boolean and (j -> 'titulos' -> 0 -> 'trava' -> 'linhas' -> 0 ->> 'diferenca_pct')::numeric = 10,
    'a leitura mostra a trava e a diferença de 10% (' || coalesce(j -> 'titulos' -> 0 ->> 'trava', 'sem trava') || ')');
  s := public.zz_a(jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('id', t1, 'atualizado_em', public.zz_c(t1)), jsonb_build_object('id', t2, 'atualizado_em', public.zz_c(t2)))));
  r := r || public.zz_ok(s = 'ok' and public.zz_col(t1, 'aprovado_limite') = '5000.00' and public.zz_col(t2, 'aprovado_em') is not null, 'o gerente aprova em lote os dois de até R$ 5.000 (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'programar', 'id', t1, 'atualizado_em', public.zz_c(t1), 'programado_para', hoje + 5, 'conta_id', cacn));
  r := r || public.zz_ok(s = 'CP052', 'aprovado não se reprograma sem tirar da programação (' || s || ')');

  -- ═══ 3) a trava ═══
  perform public.zz_perfil('Almoxarifado');
  s := public.zz_g(jsonb_build_object('acao', 'liberar', 'id', t4, 'atualizado_em', public.zz_c(t4), 'motivo', 'preço combinado'));
  r := r || public.zz_ok(s = 'CP070', 'o Financeiro comum não libera a trava (' || s || ')');
  perform public.zz_perfil('Gerente administrativo');
  s := public.zz_g(jsonb_build_object('acao', 'liberar', 'id', t4, 'atualizado_em', public.zz_c(t4)));
  r := r || public.zz_ok(s = 'CP072', 'liberar sem motivo é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'liberar', 'id', t4, 'atualizado_em', public.zz_c(t4), 'motivo', 'preço reajustado e combinado com o fornecedor'));
  j := public.financeiro_titulos_ler(array[t4]);
  r := r || public.zz_ok(s = 'ok' and not (j -> 'titulos' -> 0 ->> 'travado')::boolean and (j -> 'titulos' -> 0 -> 'trava' ->> 'liberada')::boolean, 'liberada com motivo, deixa de travar (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'liberar', 'id', t4, 'atualizado_em', public.zz_c(t4), 'motivo', 'de novo, de novo'));
  r := r || public.zz_ok(s = 'CP071', 'liberar o que já está liberado é recusado (' || s || ')');
  s := public.zz_a(jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('id', t4, 'atualizado_em', public.zz_c(t4)))));
  r := r || public.zz_ok(s = 'ok', 'liberado, o título travado se aprova (' || s || ')');

  -- ═══ 4) a baixa ═══
  perform public.zz_perfil('Almoxarifado');
  s := public.zz_g(jsonb_build_object('acao', 'pagar', 'id', t3, 'atualizado_em', public.zz_c(t3), 'pago_em', hoje, 'conta_id', cacn, 'valor_pago', '10000', 'comprovante', 'privado:contas-a-pagar/' || t3 || '/c.pdf'));
  r := r || public.zz_ok(s = 'CP081', 'título não aprovado não se paga (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'pagar', 'id', t1, 'atualizado_em', public.zz_c(t1), 'pago_em', hoje, 'conta_id', cacn, 'valor_pago', '1000'));
  r := r || public.zz_ok(s = 'CP086', 'sem comprovante não se dá baixa (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'pagar', 'id', t1, 'atualizado_em', public.zz_c(t1), 'pago_em', hoje, 'conta_id', cacn, 'valor_pago', '1000', 'comprovante', 'privado:contas-a-pagar/' || t2 || '/c.pdf'));
  r := r || public.zz_ok(s = 'CP086', 'comprovante da pasta de OUTRO título é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'pagar', 'id', t1, 'atualizado_em', public.zz_c(t1), 'pago_em', hoje + 1, 'conta_id', cacn, 'valor_pago', '1000', 'comprovante', 'privado:contas-a-pagar/' || t1 || '/c.pdf'));
  r := r || public.zz_ok(s = 'CP083', 'pagamento com dia no futuro é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'pagar', 'id', t1, 'atualizado_em', public.zz_c(t1), 'pago_em', hoje, 'conta_id', cacn, 'juros', '10', 'valor_pago', '1000', 'comprovante', 'privado:contas-a-pagar/' || t1 || '/c.pdf'));
  r := r || public.zz_ok(s = 'CP085', 'valor pago que não fecha com juros é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'pagar', 'id', t1, 'atualizado_em', public.zz_c(t1), 'pago_em', hoje, 'conta_id', cdet, 'valor_pago', '1000', 'comprovante', 'privado:contas-a-pagar/' || t1 || '/c.pdf'));
  r := r || public.zz_ok(s = 'CP053', 'baixa numa conta de outra empresa é recusada (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'pagar', 'id', t1, 'atualizado_em', public.zz_c(t1), 'pago_em', hoje, 'conta_id', cacn, 'juros', '12.5', 'desconto', '2.5', 'valor_pago', '1010', 'comprovante', 'privado:contas-a-pagar/' || t1 || '/c.pdf', 'comprovante_nome', 'boleto.pdf'));
  r := r || public.zz_ok(s = 'ok' and public.zz_col(t1, 'situacao') = 'pago' and public.zz_col(t1, 'valor_pago') = '1010.00' and public.zz_col(t1, 'juros') = '12.50',
    'baixa com juros e desconto grava o pago e o valor pago (' || s || ')');
  r := r || public.zz_ok(public.zz_fat(ped) = 'liberado||false', 'o título sem pedido não mexe no pagamento da compra (' || public.zz_fat(ped) || ')');
  j := public.financeiro_titulo_gravar(jsonb_build_object('acao', 'pagar', 'id', t4, 'atualizado_em', public.zz_c(t4), 'pago_em', hoje, 'conta_id', cacn, 'valor_pago', '1100', 'comprovante', 'privado:contas-a-pagar/' || t4 || '/c.pdf'));
  r := r || public.zz_ok(public.zz_fat(ped) = 'pago|' || hoje || '|true' and j -> 'compras_pagas' ? 'PC-99902',
    'pagar o único título da nota do pedido marca o pagamento da compra como pago (' || public.zz_fat(ped) || ', ' || (j ->> 'compras_pagas') || ')');

  -- ═══ 5) estornar ═══
  s := public.zz_g(jsonb_build_object('acao', 'estornar', 'id', t4, 'atualizado_em', public.zz_c(t4), 'motivo', 'pago na conta errada'));
  r := r || public.zz_ok(s = 'CP091', 'o Financeiro comum não estorna (' || s || ')');
  perform public.zz_perfil('Gerente administrativo');
  s := public.zz_g(jsonb_build_object('acao', 'estornar', 'id', t4, 'atualizado_em', public.zz_c(t4)));
  r := r || public.zz_ok(s = 'CP092', 'estorno sem motivo é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'estornar', 'id', t4, 'atualizado_em', public.zz_c(t4), 'motivo', 'pago na conta errada'));
  r := r || public.zz_ok(s = 'ok' and public.zz_col(t4, 'situacao') = 'aberto' and public.zz_col(t4, 'aprovado_em') is null and public.zz_col(t4, 'programado_para') is null
    and public.zz_fat(ped) = 'liberado||false', 'o estorno devolve o título a "A pagar" e desfaz o pagamento da compra (' || s || ', ' || public.zz_fat(ped) || ')');

  -- ═══ 6) desaprovar e desprogramar ═══
  s := public.zz_g(jsonb_build_object('acao', 'desprogramar', 'id', t2, 'atualizado_em', public.zz_c(t2)));
  r := r || public.zz_ok(s = 'CP058', 'tirar da programação um título aprovado pede motivo (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'desaprovar', 'id', t2, 'atualizado_em', public.zz_c(t2), 'motivo', 'o fornecedor mandou outro boleto'));
  r := r || public.zz_ok(s = 'ok' and public.zz_col(t2, 'aprovado_em') is null and public.zz_col(t2, 'programado_para') is not null, 'desaprovar tira só a aprovação (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'desprogramar', 'id', t2, 'atualizado_em', public.zz_c(t2)));
  r := r || public.zz_ok(s = 'ok' and public.zz_col(t2, 'programado_para') is null, 'desprogramar o que não está aprovado não pede motivo (' || s || ')');

  -- ═══ 7) a nota sem parcela paga antes de o XML chegar ═══
  s := public.zz_g(jsonb_build_object('acao', 'vencimento', 'id', t8, 'atualizado_em', public.zz_c(t8), 'vencimento', hoje + 2));
  s := s || public.zz_g(jsonb_build_object('acao', 'programar', 'id', t8, 'atualizado_em', public.zz_c(t8), 'programado_para', hoje + 2, 'conta_id', cacn));
  s := s || public.zz_g(jsonb_build_object('acao', 'dividir', 'id', t8, 'atualizado_em', public.zz_c(t8), 'parcelas', jsonb_build_array(jsonb_build_object('vencimento', hoje + 5, 'valor', '200'), jsonb_build_object('vencimento', hoje + 9, 'valor', '200'))));
  r := r || public.zz_ok(s = 'okokCP024', 'título programado não se divide sem tirar da programação (' || s || ')');
  perform public.zz_prog_por(t8, outro);
  s := public.zz_a(jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('id', t8, 'atualizado_em', public.zz_c(t8)))));
  s := s || public.zz_g(jsonb_build_object('acao', 'pagar', 'id', t8, 'atualizado_em', public.zz_c(t8), 'pago_em', hoje, 'conta_id', cacn, 'valor_pago', '400', 'comprovante', 'privado:contas-a-pagar/' || t8 || '/c.pdf'));
  r := r || public.zz_ok(s = 'okok', 'o título do só-PDF é aprovado e pago (' || s || ')');
  execute 'reset role';
  delete from public.fiscal_entradas where chave = k[8] and so_pdf;
  insert into public.fiscal_entradas (chave, emitente_cnpj, emitente_nome, numero, serie, emissao_dia, destinatario_doc, empresa, fornecedor_id, qtd_itens, autorizada)
    values (k[8], cnpjF, 'ZZ P2', 80008, 1, '2026-12-06', dest, 'ACN', fa, 1, true);
  insert into public.fiscal_entradas_valores (chave, valor_nf) values (k[8], 400);
  insert into public.fiscal_entradas_itens (chave, n, codigo, descricao, unidade, quantidade, cfop) values (k[8], 1, 'A', 'X', 'UN', 1, '5102');
  insert into public.fiscal_entradas_parcelas (chave, n, numero, vencimento, valor) values (k[8], 1, '001', '2026-12-26', 200), (k[8], 2, '002', '2027-01-26', 200);
  set constraints all immediate; set constraints all deferred;
  execute 'set local role authenticated';
  select count(*) into n from public.financeiro_titulos where chave = k[8] and situacao = 'aberto';
  r := r || public.zz_ok(n = 0 and public.zz_col(t8, 'situacao') = 'pago', 'o XML que chega depois NÃO cria as parcelas de uma dívida já paga (' || n || ' abertos)');

  -- ═══ 8) a nota cancelada depois do pagamento ═══
  perform public.zz_evento(k[1]);
  r := r || public.zz_ok(public.zz_col(t1, 'situacao') = 'pago', 'nota cancelada depois do pagamento: o título pago fica pago');
  s := public.zz_g(jsonb_build_object('acao', 'estornar', 'id', t1, 'atualizado_em', public.zz_c(t1), 'motivo', 'teste do estorno com a nota cancelada'));
  r := r || public.zz_ok(s = 'ok' and public.zz_col(t1, 'situacao') = 'cancelado' and public.zz_col(t1, 'cancelado_origem') = 'nota',
    'estornar o título de uma nota já cancelada: ele volta e é cancelado pela nota, não fica como dívida aberta (' || s || ', ' || public.zz_col(t1, 'situacao') || ')');

  -- ═══ 9) o Admin e a alçada ═══
  s := public.zz_al(jsonb_build_object('valor_limite', '8000', 'perfis', jsonb_build_array('Gerente administrativo'), 'motivo', 'teste da alçada', 'ultimo_id', (select max(id) from public.financeiro_alcadas_pagamento)));
  r := r || public.zz_ok(s = 'CA001', 'só o Admin muda a alçada (' || s || ')');
  perform public.zz_perfil('Admin');
  s := public.zz_al(jsonb_build_object('valor_limite', '8000', 'perfis', jsonb_build_array('Gerente administrativo'), 'motivo', 'teste da alçada', 'ultimo_id', 0));
  r := r || public.zz_ok(s = 'CA005', 'alçada lida antes de outra mudança é recusada (' || s || ')');
  s := public.zz_al(jsonb_build_object('valor_limite', '8000', 'perfis', jsonb_build_array('Gerente administrativo'), 'motivo', 'abc', 'ultimo_id', (select max(id) from public.financeiro_alcadas_pagamento)));
  r := r || public.zz_ok(s = 'CA004', 'mudar a alçada sem motivo é recusado (' || s || ')');
  s := public.zz_al(jsonb_build_object('valor_limite', '8000', 'perfis', jsonb_build_array('Gerente administrativo'), 'motivo', 'teste da alçada', 'ultimo_id', (select max(id) from public.financeiro_alcadas_pagamento)));
  r := r || public.zz_ok(s = 'ok' and (public.financeiro_meu_poder() ->> 'limite')::numeric = 8000 and jsonb_array_length(public.financeiro_alcada_ler() -> 'historico') >= 2,
    'o Admin muda a alçada com motivo; a nova vale e a antiga fica no histórico (' || s || ')');
  s := public.zz_a(jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('id', t3, 'atualizado_em', public.zz_c(t3)))));
  r := r || public.zz_ok(s = 'ok' and public.zz_col(t3, 'aprovado_limite') is null, 'o Admin aprova acima da alçada (' || s || ')');
  v := public.financeiro_titulo_gravar(jsonb_build_object('acao', 'pagar', 'id', t3, 'atualizado_em', public.zz_c(t3), 'pago_em', hoje, 'conta_id', cacn, 'valor_pago', '10000', 'comprovante', 'privado:contas-a-pagar/' || t3 || '/c.pdf')) ->> 'ok';
  j := public.financeiro_titulos_ler(array[t3]);
  r := r || public.zz_ok(j -> 'titulos' -> 0 ->> 'situacao' = 'pago' and j -> 'titulos' -> 0 ->> 'pago_conta' = 'ZZ P2 ACN' and j -> 'titulos' -> 0 ->> 'baixa_por' is not null
    and jsonb_array_length(j -> 'titulos' -> 0 -> 'historico') >= 4, 'a leitura traz a baixa, a conta, quem deu baixa e o histórico completo');

  -- ═══ 10) quem não é do Financeiro ═══
  perform public.zz_perfil('Almoxarifado');
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["almoxarifado"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  j := public.financeiro_titulos_ler();
  r := r || public.zz_ok(jsonb_array_length(j -> 'titulos') = 0 and public.financeiro_titulos_travas(array[k[4]]) = '{}'::jsonb, 'sem a aba Financeiro não lê nenhum título nem trava');
  s := public.zz_g(jsonb_build_object('acao', 'programar', 'id', t2, 'atualizado_em', '2020-01-01T00:00:00Z', 'programado_para', hoje, 'conta_id', cacn));
  r := r || public.zz_ok(s = 'CP001', 'sem a aba Financeiro não grava (' || s || ')');
  execute 'reset role';

  raise exception E'TESTE P2 (tudo desfeito)\n%', r;
end
$teste$;
