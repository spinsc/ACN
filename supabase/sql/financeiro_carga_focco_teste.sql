-- Teste de financeiro_carga_focco.sql (carga das contas do Focco, 24/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE CG"). Fornecedores, notas e clientes
-- INVENTADOS (chaves 6666… nas entradas e 7777… nas emitidas); as contas bancárias são as cadastradas (só lidas). As gravações das pessoas rodam como a conta de teste ZZTESTE.
-- Qualquer linha "<< FALHA" é defeito. Os gatilhos das notas são ADIADOS: cada leva é gravada inteira e só então eles disparam ("set constraints all immediate").
do $teste$
declare
  r text := ''; s text; n int; j jsonb; a uuid; b uuid; c uuid; v numeric; antes int; antes_r int;
  conta_zz constant text := 'cf31bc23-b910-4ea5-9056-a6cb2427fad7';
  acn text := (select regexp_replace(cnpj, '\D', '', 'g') from public.fiscal_emitentes where codigo = 'ACN');
  det text := (select regexp_replace(cnpj, '\D', '', 'g') from public.fiscal_emitentes where codigo = 'DETECH');
  cta uuid := (select id from public.contas_bancarias where empresa = 'ACN' and ativo limit 1);
  fa constant uuid := '00000000-0000-4000-8000-0000000000f1';
  f1 constant text := '11222333000181';
  f4 constant text := '11222333000262';
  cli constant text := '99999999000191';
  cli2 constant text := '99999999000272';
  k text[] := array[]::text[]; kr text[] := array[]::text[]; i int; arq jsonb; carga1 uuid; cargad uuid;
begin
  for i in 1..20 loop k := k || (repeat('6', 40) || lpad(i::text, 4, '0')); kr := kr || (repeat('7', 40) || lpad(i::text, 4, '0')); end loop;

  execute $f$ create function public.zz_ok(ok boolean, msg text) returns text language sql as $b$ select case when coalesce(ok, false) then 'OK    ' else '<< FALHA ' end || msg || E'\n' $b$ $f$;
  execute $f$ create function public.zz_carga(p jsonb) returns text language plpgsql as $b$ declare j jsonb; begin j := public.financeiro_carga_focco(p); return (j ->> 'criadas') || '/' || (j ->> 'repetidas'); exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_desfaz(i uuid, m text) returns text language plpgsql as $b$ declare j jsonb; begin j := public.financeiro_carga_focco_desfazer(i, m); return (j ->> 'desfeitas') || '/' || (j ->> 'ficaram'); exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_l(linha int, nome text, doc text, numero text, parcela int, venc text, valor numeric) returns jsonb language sql as $b$
    select jsonb_build_object('linha', linha, 'nome', nome, 'doc', doc, 'numero', numero, 'parcela', parcela, 'parcela_texto', parcela::text, 'vencimento', venc, 'valor', valor) $b$ $f$;
  execute $f$ create function public.zz_entrada(chave text, cnpj text, nome text, num int, dest text, total numeric, parcelas jsonb) returns void language plpgsql as $b$
    begin
      insert into public.fiscal_entradas (chave, emitente_cnpj, emitente_nome, numero, serie, emissao_dia, destinatario_doc, empresa, fornecedor_id, qtd_itens, autorizada, so_pdf)
        values (chave, cnpj, nome, num, 1, '2026-12-10', dest, 'ACN', null, 1, true, false);
      insert into public.fiscal_entradas_valores (chave, valor_nf) values (chave, total);
      insert into public.fiscal_entradas_itens (chave, n, codigo, descricao, unidade, quantidade, cfop) values (chave, 1, 'A', 'X', 'UN', 1, '5102');
      insert into public.fiscal_entradas_parcelas (chave, n, numero, vencimento, valor)
        select chave, x.ord, lpad(x.ord::text, 3, '0'), (x.value ->> 'venc')::date, (x.value ->> 'valor')::numeric from jsonb_array_elements(parcelas) with ordinality x(value, ord);
      set constraints all immediate; set constraints all deferred;
    end $b$ $f$;
  execute $f$ create function public.zz_saida(chave text, emit text, num int, dest text, nome text, dups jsonb, total numeric) returns void language plpgsql as $b$
    declare x text;
    begin
      x := '<?xml version="1.0" encoding="UTF-8"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><NFe><infNFe><ide><tpNF>1</tpNF><finNFe>1</finNFe></ide><dest><CNPJ>' || dest || '</CNPJ><xNome>' || nome || '</xNome></dest>'
        || '<det nItem="1"><prod><CFOP>5102</CFOP><vProd>' || total || '</vProd></prod></det><total><ICMSTot><vNF>' || total || '</vNF></ICMSTot></total><cobr>'
        || (select string_agg('<dup><nDup>' || (d ->> 'n') || '</nDup><dVenc>' || (d ->> 'venc') || '</dVenc><vDup>' || (d ->> 'valor') || '</vDup></dup>', '') from jsonb_array_elements(dups) d)
        || '</cobr></infNFe></NFe></nfeProc>';
      insert into public.fiscal_notas (chave, emitente_cnpj, emitente_nome, modelo, serie, numero, emissao_dia, autorizada) values (chave, emit, 'ZZ EMITENTE', '55', 9, num, '2026-12-10', true);
      insert into public.fiscal_arquivos (ref, tipo, xml, tamanho) values (chave, 'nota', x, length(x));
      set constraints all immediate; set constraints all deferred;
    end $b$ $f$;

  insert into public.compras_fornecedores (id, nome, nome_norm, cnpj_cpf) values (fa, 'ZZ CG FORNECEDOR', 'zz cg fornecedor', f1);

  -- ═══ 1) quem pode ═══
  r := r || public.zz_ok(not has_function_privilege('anon', 'public.financeiro_carga_focco(jsonb)', 'execute')
                     and not has_function_privilege('anon', 'public.financeiro_carga_focco_desfazer(uuid,text)', 'execute'), 'a chave pública não executa a carga nem desfaz');
  r := r || public.zz_ok(not has_function_privilege('authenticated', 'public.financeiro_carga_mesmo_credor(text,text,text,text,numeric,numeric)', 'execute')
                     and not has_function_privilege('authenticated', 'public.financeiro_carga_substituivel(uuid)', 'execute'), 'as funções internas ninguém executa de fora');
  r := r || public.zz_ok(not has_table_privilege('authenticated', 'public.financeiro_cargas', 'insert') and not has_table_privilege('anon', 'public.financeiro_cargas', 'select'), 'o registro das cargas não se grava por fora');
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000dead","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-00000000dead', true);
  execute 'set local role authenticated';
  s := public.zz_carga(jsonb_build_object('tipo', 'pagar', 'empresa', 'ACN', 'itens', jsonb_build_array(public.zz_l(2, 'X', null, '1', 1, '2026-12-20', 10))));
  execute 'reset role';
  r := r || public.zz_ok(s = 'FC001', 'quem não é do Financeiro não carrega (' || s || ')');

  update public.auth_usuarios set ver_valores = true where auth_id = conta_zz::uuid;   -- só dentro deste ensaio (desfeito no fim)
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', conta_zz), true);
  perform set_config('request.jwt.claim.sub', conta_zz, true);

  -- ═══ 2) conferências: tudo ou nada ═══
  select count(*) into antes from public.financeiro_titulos;
  execute 'set local role authenticated';
  r := r || public.zz_ok(public.zz_carga('{"tipo":"x","empresa":"ACN","itens":[{}]}') = 'FC002', 'tipo desconhecido');
  r := r || public.zz_ok(public.zz_carga('{"tipo":"pagar","empresa":"XXX","itens":[{}]}') = 'FC003', 'empresa que não existe');
  r := r || public.zz_ok(public.zz_carga('{"tipo":"pagar","empresa":"ACN","itens":[]}') = 'FC004', 'planilha vazia');
  arq := jsonb_build_object('tipo', 'pagar', 'empresa', 'ACN', 'itens', jsonb_build_array(public.zz_l(2, 'ZZ BOA', null, '1', 1, '2026-12-20', 10), public.zz_l(3, 'ZZ VELHA', null, '2', 1, '2026-11-30', 10)));
  r := r || public.zz_ok(public.zz_carga(arq) = 'FC013', 'vencimento antes de 01/12 barra');
  r := r || public.zz_ok(public.zz_carga(jsonb_build_object('tipo', 'pagar', 'empresa', 'ACN', 'itens', jsonb_build_array(public.zz_l(2, 'ZZ', null, '1', 1, '2026-12-20', 0)))) = 'FC012', 'valor zero barra');
  r := r || public.zz_ok(public.zz_carga(jsonb_build_object('tipo', 'pagar', 'empresa', 'ACN', 'itens', jsonb_build_array(public.zz_l(2, '', null, '1', 1, '2026-12-20', 1)))) = 'FC011', 'sem nome barra');
  r := r || public.zz_ok(public.zz_carga(jsonb_build_object('tipo', 'pagar', 'empresa', 'ACN', 'itens', jsonb_build_array(public.zz_l(2, 'ZZ', null, '1', 1, '31/12/2026', 1)))) = 'FC010', 'data que não se entende barra');
  execute 'reset role';
  select count(*) into n from public.financeiro_titulos;
  r := r || public.zz_ok(n = antes, 'linha com erro = nada gravado, nem as boas');
  r := r || public.zz_ok((select count(*) from public.financeiro_cargas) = 0, 'nem o registro da carga fica');

  -- ═══ 3) carga a pagar ═══
  arq := jsonb_build_object('tipo', 'pagar', 'empresa', 'ACN', 'arquivo', 'pagar.xlsx', 'itens', jsonb_build_array(
    public.zz_l(2, 'ZZ CG FORNECEDOR', f1, '90001', 1, '2026-12-20', 100),
    public.zz_l(3, 'ZZ CG FORNECEDOR', f1, '90001', 2, '2027-01-20', 100),
    public.zz_l(4, 'ZZ SEM NOTA', null, '', 0, '2026-12-28', 55.5),
    public.zz_l(5, 'ZZ SEM NOTA', null, '', 0, '2026-12-28', 55.5),
    public.zz_l(6, 'DETECH', det, '90002', 1, '2026-12-29', 10)));
  execute 'set local role authenticated';
  s := public.zz_carga(arq);
  execute 'reset role';
  r := r || public.zz_ok(s = '5/0', 'entram as 5 (duas linhas iguais são duas contas): ' || s);
  select id into carga1 from public.financeiro_cargas order by criado_em desc limit 1;
  r := r || public.zz_ok((select numero ~ '^CG-[0-9]{4}$' and criadas = 5 and criado_por_nome is not null and arquivo_nome = 'pagar.xlsx' from public.financeiro_cargas where id = carga1), 'a carga fica registrada com número, autor e arquivo');
  r := r || public.zz_ok((select count(*) = 5 and bool_and(origem = 'carga_focco' and empresa = 'ACN' and situacao = 'aberto' and not vencimento_a_confirmar and not antes_do_inicio and numero like 'TP-%') from public.financeiro_titulos where carga_id = carga1), 'origem carga_focco, abertas, do período');
  r := r || public.zz_ok((select fornecedor_id = fa from public.financeiro_titulos where carga_id = carga1 and nota_numero = 90001 and parcela_n = 1), 'liga ao fornecedor do cadastro pelo CNPJ');
  r := r || public.zz_ok((select entre_empresas from public.financeiro_titulos where carga_id = carga1 and nota_numero = 90002), 'fornecedor que é a outra empresa fica "entre as empresas"');
  execute 'set local role authenticated';
  s := public.zz_carga(arq);
  execute 'reset role';
  r := r || public.zz_ok(s = 'FC020', 'a mesma planilha de novo não entra (' || s || ')');
  -- conferir sem gravar: diz quais já estão (com o número) e não cria nada
  select count(*) into antes from public.financeiro_titulos;
  execute 'set local role authenticated';
  j := public.financeiro_carga_focco(jsonb_set(arq, '{itens}', (arq -> 'itens') || jsonb_build_array(public.zz_l(8, 'ZZ NOVA', null, '93001', 1, '2026-12-28', 9))) || '{"simular":true}');
  execute 'reset role';
  r := r || public.zz_ok(j ->> 'criadas' = '1' and j ->> 'repetidas' = '5' and (j -> 'linhas' -> 0 ->> 'numero') like 'TP-%' and j -> 'linhas' -> 5 ->> 'situacao' = 'entra', 'conferir: 1 entraria, 5 já estão (com o número)');
  r := r || public.zz_ok((select count(*) from public.financeiro_titulos) = antes and (select count(*) from public.financeiro_cargas) = 1, 'conferir não grava nada');
  arq := jsonb_set(arq, '{itens}', (arq -> 'itens') || jsonb_build_array(public.zz_l(7, 'ZZ SEM NOTA', null, '', 0, '2026-12-28', 55.5)));
  execute 'set local role authenticated';
  s := public.zz_carga(arq);
  execute 'reset role';
  r := r || public.zz_ok(s = '1/5', 'só a linha a mais entra, as 5 são reconhecidas (' || s || ')');

  -- a conta que já nasceu da nota não entra de novo
  perform public.zz_entrada(k[1], f4, 'ZZ F4 LTDA', 90010, acn, 77, '[{"venc":"2026-12-22","valor":"77"}]');
  execute 'set local role authenticated';
  s := public.zz_carga(jsonb_build_object('tipo', 'pagar', 'empresa', 'ACN', 'itens', jsonb_build_array(public.zz_l(2, 'ZZ F4', null, '90010', 1, '2026-12-22', 77), public.zz_l(3, 'ZZ F4', f4, '90010', 1, '2026-12-22', 78))));
  execute 'reset role';
  r := r || public.zz_ok(s = '1/1', 'mesma nota e valor = já existe; valor diferente entra (' || s || ')');

  -- ═══ 4) a nota substitui (a pagar) ═══
  perform public.zz_entrada(k[2], f1, 'ZZ CG FORNECEDOR', 90001, acn, 200, '[{"venc":"2026-12-21","valor":"100"},{"venc":"2027-01-21","valor":"100"}]');
  r := r || public.zz_ok((select count(*) = 2 and bool_and(situacao = 'cancelado' and cancelado_origem = 'nota') from public.financeiro_titulos where carga_id = carga1 and nota_numero = 90001), 'as duas do Focco saem, canceladas "a nota chegou"');
  r := r || public.zz_ok((select count(*) = 2 and sum(valor) = 200 from public.financeiro_titulos where chave = k[2] and situacao = 'aberto'), 'ficam as duas da nota (R$ 200)');

  -- paga no Focco antes de a nota chegar
  execute 'set local role authenticated';
  perform public.zz_carga(jsonb_build_object('tipo', 'pagar', 'empresa', 'ACN', 'itens', jsonb_build_array(public.zz_l(2, 'ZZ F5', f1, '90003', 1, '2026-12-23', 100), public.zz_l(3, 'ZZ F5', f1, '90003', 2, '2027-01-23', 100))));
  execute 'reset role';
  select id into a from public.financeiro_titulos where nota_numero = 90003 and parcela_n = 1 and carga_id is not null;
  update public.financeiro_titulos set situacao = 'pago', pago_em = '2026-12-23', pago_conta_id = cta, valor_pago = 100, pago_fora_motivo = 'ensaio' where id = a;
  perform public.zz_entrada(k[3], f1, 'ZZ F5', 90003, acn, 200, '[{"venc":"2026-12-23","valor":"100"},{"venc":"2027-01-23","valor":"100"}]');
  r := r || public.zz_ok((select situacao = 'cancelado' and cancelado_origem = 'troca' and cancelado_motivo like '%TP-%' from public.financeiro_titulos where chave = k[3] and parcela_n = 1), 'a parcela 1 da nota sai: já estava paga pela carga');
  r := r || public.zz_ok((select situacao = 'aberto' from public.financeiro_titulos where chave = k[3] and parcela_n = 2), 'a parcela 2 da nota fica');
  r := r || public.zz_ok((select situacao = 'pago' from public.financeiro_titulos where id = a)
                     and (select situacao = 'cancelado' and cancelado_origem = 'nota' from public.financeiro_titulos where nota_numero = 90003 and parcela_n = 2 and carga_id is not null), 'a paga fica, a aberta do Focco sai');
  r := r || public.zz_ok((select coalesce(sum(valor), 0) = 100 from public.financeiro_titulos where nota_numero = 90003 and situacao = 'aberto'), 'em aberto sobra só o que falta pagar (R$ 100)');

  -- programada
  execute 'set local role authenticated';
  perform public.zz_carga(jsonb_build_object('tipo', 'pagar', 'empresa', 'ACN', 'itens', jsonb_build_array(public.zz_l(2, 'ZZ F6', f1, '90004', 1, '2026-12-23', 40))));
  execute 'reset role';
  update public.financeiro_titulos set programado_para = '2026-12-23', programado_conta_id = cta, programado_em = now() where nota_numero = 90004 and carga_id is not null;
  perform public.zz_entrada(k[4], f1, 'ZZ F6', 90004, acn, 40, '[{"venc":"2026-12-23","valor":"40"}]');
  r := r || public.zz_ok((select situacao = 'aberto' from public.financeiro_titulos where nota_numero = 90004 and carga_id is not null)
                     and (select situacao = 'cancelado' and cancelado_origem = 'troca' from public.financeiro_titulos where chave = k[4]), 'a programada fica; a da nota é que sai');

  -- o número da nota se repete entre fornecedores
  execute 'set local role authenticated';
  perform public.zz_carga(jsonb_build_object('tipo', 'pagar', 'empresa', 'ACN', 'itens', jsonb_build_array(
    public.zz_l(2, 'ZZ F7', f1, '90005', 1, '2026-12-23', 70), public.zz_l(3, 'ZZ SEM DOC', null, '90006', 1, '2026-12-23', 33), public.zz_l(4, 'ZZ SEM DOC 2', null, '90008', 1, '2026-12-23', 44))));
  execute 'reset role';
  perform public.zz_entrada(k[5], f4, 'ZZ OUTRO', 90005, acn, 70, '[{"venc":"2026-12-24","valor":"70"}]');
  perform public.zz_entrada(k[6], f4, 'ZZ OUTRO', 90006, acn, 99, '[{"venc":"2026-12-24","valor":"99"}]');
  perform public.zz_entrada(k[7], f4, 'ZZ OUTRO', 90008, acn, 44, '[{"venc":"2026-12-24","valor":"44"}]');
  r := r || public.zz_ok((select situacao = 'aberto' from public.financeiro_titulos where nota_numero = 90005 and carga_id is not null) and (select situacao = 'aberto' from public.financeiro_titulos where chave = k[5]), 'CNPJ diferente: são duas dívidas');
  r := r || public.zz_ok((select situacao = 'aberto' from public.financeiro_titulos where nota_numero = 90006 and carga_id is not null), 'sem CNPJ, nome e valor diferentes: não apaga a do outro');
  r := r || public.zz_ok((select situacao = 'cancelado' from public.financeiro_titulos where nota_numero = 90008 and carga_id is not null), 'sem CNPJ, mesmo número e valor: é a mesma nota');

  -- nota sem parcela aproveita o vencimento do Focco
  execute 'set local role authenticated';
  perform public.zz_carga(jsonb_build_object('tipo', 'pagar', 'empresa', 'ACN', 'itens', jsonb_build_array(public.zz_l(2, 'ZZ F8', f1, '90007', 0, '2027-01-15', 400))));
  execute 'reset role';
  perform public.zz_entrada(k[8], f1, 'ZZ F8', 90007, acn, 400, '[]');
  r := r || public.zz_ok((select vencimento = '2027-01-15' and not vencimento_a_confirmar and situacao = 'aberto' from public.financeiro_titulos where chave = k[8]), 'nota sem parcela fica com o vencimento do Focco, sem "a confirmar"');

  -- ═══ 5) desfazer ═══
  arq := jsonb_build_object('tipo', 'pagar', 'empresa', 'ACN', 'itens', jsonb_build_array(
    public.zz_l(2, 'ZZ DESF', null, '91001', 1, '2026-12-23', 1), public.zz_l(3, 'ZZ DESF', null, '91002', 1, '2026-12-23', 2), public.zz_l(4, 'ZZ DESF', null, '91003', 1, '2026-12-23', 3)));
  execute 'set local role authenticated';
  perform public.zz_carga(arq);
  execute 'reset role';
  select carga_id into cargad from public.financeiro_titulos where nota_numero = 91001 and carga_id is not null;
  update public.financeiro_titulos set programado_para = '2026-12-23', programado_conta_id = cta, programado_em = now() where carga_id = cargad and nota_numero = 91003;
  execute 'set local role authenticated';
  r := r || public.zz_ok(public.zz_desfaz(cargad, 'x') = 'FC030', 'desfazer pede motivo');
  s := public.zz_desfaz(cargad, 'planilha errada');
  r := r || public.zz_ok(s = '2/1', 'desfaz 2, a programada fica (' || s || ')');
  r := r || public.zz_ok(public.zz_desfaz(cargad, 'de novo') = 'FC032', 'nada mais a desfazer');
  s := public.zz_carga(arq);
  execute 'reset role';
  r := r || public.zz_ok(s = '2/1', 'depois de desfeita, a planilha corrigida entra de novo (' || s || ')');
  r := r || public.zz_ok((select desfeitas = 2 and desfeita_por_nome is not null and desfeita_motivo = 'planilha errada' from public.financeiro_cargas where id = cargad), 'o registro guarda quem desfez e por quê');

  -- ═══ 6) carga a receber ═══
  select count(*) into antes_r from public.financeiro_receber;
  arq := jsonb_build_object('tipo', 'receber', 'empresa', 'ACN', 'itens', jsonb_build_array(
    public.zz_l(2, 'ZZ CG CLIENTE', cli, '92001', 1, '2026-12-20', 100), public.zz_l(3, 'ZZ CG CLIENTE', cli, '92001', 2, '2027-01-20', 100),
    public.zz_l(4, 'ZZ CG CLIENTE', cli, '92002', 1, '2026-12-20', 50), public.zz_l(5, 'ZZ CG CLIENTE', cli, '92002', 2, '2027-01-20', 50),
    public.zz_l(6, 'ZZ OUTRO CLIENTE', cli2, '92003', 1, '2026-12-20', 30)));
  execute 'set local role authenticated';
  s := public.zz_carga(arq);
  r := r || public.zz_ok(s = '5/0', 'entram 5 a receber (' || s || ')');
  r := r || public.zz_ok(public.zz_carga(arq) = 'FC020', 'a mesma de novo não entra');
  execute 'reset role';
  r := r || public.zz_ok((select count(*) = 5 and bool_and(origem = 'manual' and carga_id is not null and situacao = 'aberto' and not vencimento_a_confirmar) from public.financeiro_receber where nota_numero between 92001 and 92003), 'a receber entram como lançadas à mão, marcadas com a carga');
  select id into b from public.financeiro_receber where nota_numero = 92002 and parcela_n = 1 and carga_id is not null;
  if b is not null then insert into public.financeiro_receber_baixas (titulo_id, dia, conta_id, recebido) values (b, '2026-12-20', cta, 5); end if;
  perform public.zz_saida(kr[1], acn, 92001, cli, 'ZZ CG CLIENTE', '[{"n":"001","venc":"2026-12-20","valor":"100.00"},{"n":"002","venc":"2027-01-20","valor":"100.00"}]', 200);
  perform public.zz_saida(kr[2], acn, 92002, cli, 'ZZ CG CLIENTE', '[{"n":"001","venc":"2026-12-20","valor":"50.00"},{"n":"002","venc":"2027-01-20","valor":"50.00"}]', 100);
  perform public.zz_saida(kr[3], acn, 92003, cli, 'ZZ CG CLIENTE', '[{"n":"001","venc":"2026-12-20","valor":"30.00"}]', 30);
  r := r || public.zz_ok((select count(*) = 2 and bool_and(situacao = 'cancelado' and cancelado_origem = 'nota') from public.financeiro_receber where nota_numero = 92001 and carga_id is not null)
                     and (select count(*) = 2 from public.financeiro_receber where chave = kr[1] and situacao = 'aberto'), 'a receber: a nota substitui');
  r := r || public.zz_ok((select count(*) from public.financeiro_receber where chave = kr[2]) = 0
                     and (select count(*) = 2 from public.financeiro_receber where nota_numero = 92002 and carga_id is not null and situacao = 'aberto')
                     and exists (select 1 from public.financeiro_receber x, jsonb_array_elements(x.historico) h where x.id = b and h ->> 'acao' = 'xml'), 'com dinheiro recebido fica a do Focco e a nota não cria outra');
  r := r || public.zz_ok((select situacao = 'aberto' from public.financeiro_receber where nota_numero = 92003 and carga_id is not null)
                     and (select count(*) = 1 from public.financeiro_receber where chave = kr[3]), 'mesmo número e outro cliente: são duas contas');

  -- ═══ 7) as leituras ═══
  execute 'set local role authenticated';
  j := public.financeiro_titulos_ler(null);
  r := r || public.zz_ok(j::text like '%carga_focco%', 'a leitura das contas a pagar traz as do Focco');
  j := public.financeiro_receber_ler(null);
  r := r || public.zz_ok(j::text like '%"do_focco": true%', 'a leitura das contas a receber diz quais vieram do Focco');
  r := r || public.zz_ok((select count(*) from public.financeiro_cargas) >= 8, 'quem é do Financeiro lê o registro das cargas');
  execute 'reset role';

  raise exception E'TESTE CG (tudo desfeito): % OK, % FALHA\n%',
    (length(r) - length(replace(r, 'OK    ', ''))) / 6, (length(r) - length(replace(r, '<< FALHA', ''))) / 8, r;
end
$teste$;
