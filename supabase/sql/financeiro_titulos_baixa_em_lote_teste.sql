-- Teste de financeiro_titulos_baixa_em_lote.sql (15/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE BAIXA EM LOTE").
-- Notas, fornecedor e conta INVENTADOS (chaves 7777…). As gravações rodam como a conta de teste ZZTESTE. Qualquer linha com "<< FALHA" é defeito.
-- Gasta números TP- (a sequência não volta). Antes de aplicar, rode junto com a migração: o erro do fim desfaz as duas.
do $teste$
declare
  r text := ''; s text; j jsonb; t1 uuid; t2 uuid; t3 uuid; t4 uuid; t5 uuid;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  conta_zz constant text := 'cf31bc23-b910-4ea5-9056-a6cb2427fad7';
  cnpjF constant text := '99999999000166';
  dest text := (select regexp_replace(cnpj, '\D', '', 'g') from public.fiscal_emitentes where codigo = 'ACN');
  fa uuid := gen_random_uuid(); cacn uuid; hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  comp constant text := 'privado:contas-a-pagar/pagos-fora/zz-lote.pdf';
  comp2 constant text := 'privado:contas-a-pagar/pagos-fora/zz-linha.pdf';
  c1 text; c2 text; c4 text;
  k text[] := array[]::text[]; i int;
begin
  for i in 1..5 loop k := k || (repeat('7', 40) || lpad(i::text, 4, '0')); end loop;

  execute $f$ create function public.zz_ok(ok boolean, msg text) returns text language sql as $b$ select case when ok then 'OK    ' else '<< FALHA ' end || msg || E'\n' $b$ $f$;
  execute $f$ create function public.zz_r(p jsonb) returns text language plpgsql as $b$ begin perform public.financeiro_titulos_registrar_pagos(p); return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_p(p jsonb) returns text language plpgsql as $b$ begin perform public.financeiro_titulos_pagar_lote(p); return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_m(p jsonb) returns text language plpgsql as $b$ begin perform public.financeiro_titulos_pagar_lote(p); return 'ok'; exception when others then return sqlerrm; end $b$ $f$;
  execute $f$ create function public.zz_g(p jsonb) returns text language plpgsql as $b$ begin perform public.financeiro_titulo_gravar(p); return 'ok'; exception when others then return sqlstate || ' ' || sqlerrm; end $b$ $f$;
  execute $f$ create function public.zz_c(t uuid) returns text language sql security definer as $b$ select atualizado_em::text from public.financeiro_titulos where id = t $b$ $f$;
  execute $f$ create function public.zz_perfil(p text) returns void language sql security definer as $b$ update public.auth_usuarios set perfil = p where id = 'c399c9dc-db94-47c4-8943-5ef20aa2125d' $b$ $f$;
  execute $f$ create function public.zz_col(t uuid, c text) returns text language plpgsql security definer as $b$ declare v text; begin execute format('select (%I)::text from public.financeiro_titulos where id = $1', c) into v using t; return v; end $b$ $f$;
  execute $f$ create function public.zz_hist(t uuid) returns text language sql security definer as $b$ select historico -> -1 ->> 'texto' from public.financeiro_titulos where id = t $b$ $f$;
  -- um item da baixa em lote e um do "já pago", com o carimbo de agora; "extra" troca o que o teste quiser
  execute $f$ create function public.zz_b(t uuid, conta uuid, comp text, extra jsonb default '{}'::jsonb) returns jsonb language sql security definer as $b$
    select jsonb_build_object('id', x.id, 'atualizado_em', x.atualizado_em, 'conta_id', conta, 'pago_em', (now() at time zone 'America/Sao_Paulo')::date::text, 'juros', '', 'multa', '', 'desconto', '',
      'valor_pago', x.valor::text, 'comprovante', comp, 'comprovante_nome', 'zz.pdf') || extra from public.financeiro_titulos x where x.id = t $b$ $f$;
  execute $f$ create function public.zz_it(t uuid, conta uuid, extra jsonb default '{}'::jsonb) returns jsonb language sql security definer as $b$
    select jsonb_build_object('id', x.id, 'atualizado_em', x.atualizado_em, 'conta_id', conta, 'pago_em', '2026-12-10', 'juros', '', 'desconto', '', 'valor_pago', x.valor::text) || extra
      from public.financeiro_titulos x where x.id = t $b$ $f$;

  -- ═══ o mundo de mentira ═══
  insert into public.compras_fornecedores (id, nome, nome_norm, cnpj_cpf) values (fa, 'ZZ BL FORNECEDOR', 'zz bl fornecedor', cnpjF);
  insert into public.fiscal_entradas (chave, emitente_cnpj, emitente_nome, numero, serie, emissao_dia, destinatario_doc, empresa, fornecedor_id, qtd_itens, autorizada, so_pdf)
    select k[n], cnpjF, 'ZZ BL', 80000 + n, 1, date '2026-12-02', dest, 'ACN', fa, 1, true, false from generate_series(1, 5) n;
  insert into public.fiscal_entradas_valores (chave, valor_nf) values (k[1], 1000), (k[2], 300), (k[3], 500), (k[4], 200), (k[5], 90);
  insert into public.fiscal_entradas_itens (chave, n, codigo, descricao, unidade, quantidade, cfop) select k[n], 1, 'A', 'X', 'UN', 1, '5102' from generate_series(1, 5) n;
  insert into public.fiscal_entradas_parcelas (chave, n, numero, vencimento, valor) values
    (k[1], 1, '001', '2026-12-05', 1000), (k[2], 1, '001', '2026-12-08', 300), (k[3], 1, '001', '2026-12-09', 500), (k[4], 1, '001', '2026-12-10', 200), (k[5], 1, '001', '2026-12-11', 90);
  insert into public.contas_bancarias (empresa, apelido, banco_codigo, banco_nome, agencia, conta) values ('ACN', 'ZZ BL ACN', '001', 'Banco de teste', '0001', '55555-5') returning id into cacn;
  set constraints all immediate; set constraints all deferred;
  select id into t1 from public.financeiro_titulos where chave = k[1];
  select id into t2 from public.financeiro_titulos where chave = k[2];
  select id into t3 from public.financeiro_titulos where chave = k[3];
  select id into t4 from public.financeiro_titulos where chave = k[4];
  select id into t5 from public.financeiro_titulos where chave = k[5];
  r := r || public.zz_ok(t1 is not null and t2 is not null and t3 is not null and t4 is not null and t5 is not null, 'os títulos de mentira nasceram das notas');

  update public.auth_usuarios set abas_permitidas = '["financeiro"]'::jsonb, perfil = 'Admin', ver_valores = true where id = zz;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', conta_zz), true);
  perform set_config('request.jwt.claim.sub', conta_zz, true);
  execute 'set local role authenticated';

  -- ═══ programar e aprovar t1 e t2 (a aprovação é posta direto, como se outra pessoa tivesse aprovado) ═══
  s := public.zz_g(jsonb_build_object('acao', 'programar', 'id', t1, 'atualizado_em', public.zz_c(t1), 'programado_para', hoje, 'conta_id', cacn))
    || ' / ' || public.zz_g(jsonb_build_object('acao', 'programar', 'id', t2, 'atualizado_em', public.zz_c(t2), 'programado_para', hoje, 'conta_id', cacn));
  r := r || public.zz_ok(s = 'ok / ok', 'programados (' || s || ')');
  execute 'reset role';
  update public.financeiro_titulos set aprovado_em = now(), aprovado_por_id = zz, atualizado_em = clock_timestamp() where id in (t1, t2);
  execute 'set local role authenticated';
  c1 := 'privado:contas-a-pagar/' || t1::text || '/zz.pdf';
  c2 := 'privado:contas-a-pagar/' || t2::text || '/zz.pdf';
  c4 := 'privado:contas-a-pagar/' || t4::text || '/zz.pdf';

  -- ═══ baixa em lote: recusas ═══
  s := public.zz_p(jsonb_build_object('itens', '[]'::jsonb));
  r := r || public.zz_ok(s = 'CP180', 'lote vazio é recusado (' || s || ')');
  s := public.zz_p(jsonb_build_object('itens', jsonb_build_array(public.zz_b(t1, cacn, c1), public.zz_b(t1, cacn, c1))));
  r := r || public.zz_ok(s = 'CP181', 'o mesmo título duas vezes é recusado (' || s || ')');
  r := r || public.zz_ok(public.zz_col(t1, 'situacao') = 'aberto', 'e nada fica gravado');
  s := public.zz_p(jsonb_build_object('itens', jsonb_build_array(public.zz_b(t1, cacn, c1), public.zz_b(t2, cacn, c1))));
  r := r || public.zz_ok(s = 'CP086' and public.zz_col(t1, 'situacao') = 'aberto', 'comprovante da pasta de outro título: recusa, e o primeiro NÃO fica pago (' || s || ')');
  s := public.zz_p(jsonb_build_object('itens', jsonb_build_array(public.zz_b(t1, cacn, c1), public.zz_b(t4, cacn, c4))));
  r := r || public.zz_ok(s <> 'ok' and public.zz_col(t1, 'situacao') = 'aberto', 'um não aprovado no meio desfaz o lote inteiro (' || s || ')');
  s := public.zz_m(jsonb_build_object('itens', jsonb_build_array(public.zz_b(t1, cacn, c1), public.zz_b(t4, cacn, c4))));
  r := r || public.zz_ok(s like 'TP-%: %Nenhum título recebeu baixa.', 'a recusa diz qual título barrou (' || s || ')');
  s := public.zz_p(jsonb_build_object('itens', jsonb_build_array(public.zz_b(t1, cacn, c1, '{"valor_pago":"1.00"}'))));
  r := r || public.zz_ok(s = 'CP085', 'valor pago diferente é recusado como na baixa de um (' || s || ')');

  -- ═══ baixa em lote: os dois de uma vez ═══
  j := public.financeiro_titulos_pagar_lote(jsonb_build_object('itens', jsonb_build_array(public.zz_b(t1, cacn, c1), public.zz_b(t2, cacn, c2))));
  r := r || public.zz_ok((j ->> 'ok')::boolean and (j ->> 'pagos')::int = 2 and (j ->> 'total')::numeric = 1300, 'dá baixa nos dois de uma vez (' || j::text || ')');
  r := r || public.zz_ok(public.zz_col(t1, 'situacao') = 'pago' and public.zz_col(t2, 'situacao') = 'pago' and public.zz_col(t1, 'comprovante') = c1 and public.zz_col(t2, 'comprovante') = c2
      and public.zz_col(t1, 'pago_fora_motivo') is null, 'cada um com o seu comprovante e sem a marca de pago fora');

  -- ═══ já pago: sem observação e com comprovante por linha; com observação ═══
  s := public.zz_r(jsonb_build_object('itens', jsonb_build_array(public.zz_it(t3, cacn, jsonb_build_object('comprovante', 'privado:contas-a-pagar/outra/x.pdf')))));
  r := r || public.zz_ok(s = 'CP164' and public.zz_col(t3, 'situacao') = 'aberto', 'comprovante de linha fora da pasta é recusado (' || s || ')');
  s := public.zz_r(jsonb_build_object('motivo', '', 'comprovante', comp, 'comprovante_nome', 'lote.pdf', 'itens', jsonb_build_array(
    public.zz_it(t3, cacn, jsonb_build_object('comprovante', comp2, 'comprovante_nome', 'cartao.pdf')), public.zz_it(t4, cacn))));
  r := r || public.zz_ok(s = 'ok', 'registra sem observação (' || s || ')');
  r := r || public.zz_ok(public.zz_col(t3, 'comprovante') = comp2 and public.zz_col(t3, 'comprovante_nome') = 'cartao.pdf' and public.zz_col(t4, 'comprovante') = comp and public.zz_col(t4, 'comprovante_nome') = 'lote.pdf',
    'o comprovante da linha vale sobre o do lote; quem não tem usa o do lote');
  r := r || public.zz_ok(public.zz_col(t3, 'pago_fora_motivo') = 'Sem observação' and public.zz_hist(t3) not like '%Observação%' and public.zz_hist(t3) like 'Registrado como já pago fora do sistema%',
    'sem observação: a marca de pago fora continua e o histórico não inventa observação (' || public.zz_hist(t3) || ')');
  s := public.zz_r(jsonb_build_object('motivo', 'ok', 'itens', jsonb_build_array(public.zz_it(t5, cacn))));
  r := r || public.zz_ok(s = 'ok' and public.zz_col(t5, 'pago_fora_motivo') = 'ok' and public.zz_hist(t5) like '%Observação: ok' and public.zz_col(t5, 'comprovante') is null,
    'observação curta vale, e sem comprovante nenhum também (' || s || ')');

  -- ═══ permissões ═══
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["almoxarifado"]'::jsonb, perfil = 'Almoxarifado' where id = zz;
  execute 'set local role authenticated';
  s := public.zz_p(jsonb_build_object('itens', jsonb_build_array(jsonb_build_object('id', t4, 'atualizado_em', now()))));
  r := r || public.zz_ok(s = 'CP001', 'sem a aba Financeiro não dá baixa (' || s || ')');
  execute 'reset role';
  r := r || public.zz_ok(not has_function_privilege('anon', 'public.financeiro_titulos_pagar_lote(jsonb)', 'execute')
    and has_function_privilege('authenticated', 'public.financeiro_titulos_pagar_lote(jsonb)', 'execute'), 'a chave pública não executa a baixa em lote');

  -- o total vai na frente: a mensagem de erro chega cortada quando é comprida (as falhas vêm antes da lista inteira)
  raise exception E'TESTE BAIXA EM LOTE (tudo desfeito): % OK, % FALHA\n%\n%',
    (select count(*) from regexp_matches(r, '(^|\n)OK ', 'g')), (select count(*) from regexp_matches(r, '<< FALHA', 'g')),
    coalesce((select string_agg(l, E'\n') from regexp_split_to_table(r, E'\n') l where l like '<< FALHA%'), 'sem falhas'), right(r, 700);
end
$teste$;
