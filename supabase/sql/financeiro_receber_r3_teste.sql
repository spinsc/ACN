-- Teste de financeiro_receber_r3.sql (Contas a receber, R3: borderô de antecipação, 24/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE CR3"). Notas INVENTADAS
-- (chaves 9999…); as contas bancárias são as cadastradas (só lidas). As gravações das pessoas rodam como a conta de teste ZZTESTE. Qualquer linha "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; s text; n int; j jsonb; bid uuid; bid2 uuid; t1 uuid; t2 uuid; t3 uuid; t4 uuid; tv uuid; to_ uuid; te uuid; td uuid; ta uuid; tn uuid; bx uuid; antes int;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  conta_zz constant text := 'cf31bc23-b910-4ea5-9056-a6cb2427fad7';
  acn text := (select regexp_replace(cnpj, '\D', '', 'g') from public.fiscal_emitentes where codigo = 'ACN');
  det text := (select regexp_replace(cnpj, '\D', '', 'g') from public.fiscal_emitentes where codigo = 'DETECH');
  cta_acn uuid := (select id from public.contas_bancarias where empresa = 'ACN' and ativo limit 1);
  cta_det uuid := (select id from public.contas_bancarias where empresa = 'DETECH' and ativo limit 1);
  cli constant text := '99999999000191';
  k text[] := array[]::text[]; i int;
begin
  for i in 1..12 loop k := k || (repeat('9', 40) || lpad(i::text, 4, '0')); end loop;

  execute $f$ create function public.zz_ok(ok boolean, msg text) returns text language sql as $b$ select case when coalesce(ok, false) then 'OK    ' else '<< FALHA ' end || msg || E'\n' $b$ $f$;
  execute $f$ create function public.zz_b(p jsonb) returns text language plpgsql as $b$ begin perform public.financeiro_bordero_gravar(p); return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_g(p jsonb) returns text language plpgsql as $b$ begin perform public.financeiro_receber_gravar(p); return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_cb(t uuid) returns text language sql as $b$ select atualizado_em::text from public.financeiro_borderos where id = t $b$ $f$;
  execute $f$ create function public.zz_c(t uuid) returns text language sql as $b$ select atualizado_em::text from public.financeiro_receber where id = t $b$ $f$;
  execute $f$ create function public.zz_nota(chave text, emit text, num int, dia date, dest text, valor text, venc text) returns void language sql as $b$
    insert into public.fiscal_notas (chave, emitente_cnpj, emitente_nome, modelo, serie, numero, emissao_dia, autorizada) values (chave, emit, 'ZZ EMITENTE', '55', 9, num, dia, true);
    insert into public.fiscal_arquivos (ref, tipo, xml, tamanho) values (chave, 'nota',
      '<?xml version="1.0" encoding="UTF-8"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><NFe><infNFe><ide><tpNF>1</tpNF><finNFe>1</finNFe></ide><dest><CNPJ>' || dest || '</CNPJ><xNome>ZZ R3</xNome></dest>'
      || '<det nItem="1"><prod><CFOP>5102</CFOP><vProd>' || valor || '</vProd></prod></det><total><ICMSTot><vNF>' || valor || '</vNF></ICMSTot></total>'
      || coalesce('<cobr><dup><nDup>001</nDup><dVenc>' || venc || '</dVenc><vDup>' || valor || '</vDup></dup></cobr>', '') || '</infNFe></NFe></nfeProc>', 100) $b$ $f$;

  perform public.zz_nota(k[1], acn, 91001, '2026-12-02', cli, '1000.00', '2027-01-10');
  perform public.zz_nota(k[2], acn, 91002, '2026-12-02', cli, '500.00', '2027-01-11');
  perform public.zz_nota(k[3], acn, 91003, '2026-12-02', cli, '333.33', '2027-01-12');
  perform public.zz_nota(k[4], acn, 91004, '2026-12-02', cli, '70.00', '2027-01-13');
  perform public.zz_nota(k[5], acn, 91005, '2026-12-02', cli, '80.00', '2027-01-14');   -- valor a confirmar
  perform public.zz_nota(k[6], acn, 91006, '2026-12-02', cli, '90.00', '2026-12-20');   -- vencida
  perform public.zz_nota(k[7], acn, 91007, '2026-12-02', det, '60.00', '2027-01-15');   -- entre as empresas
  perform public.zz_nota(k[8], det, 91008, '2026-12-02', cli, '40.00', '2027-01-16');   -- da DETECH
  perform public.zz_nota(k[9], acn, 91009, '2026-11-02', cli, '30.00', '2026-11-20');   -- antes do início
  perform public.zz_nota(k[10], acn, 91010, '2026-12-02', cli, '20.00', '2027-01-17');  -- nota cancelada depois
  set constraints all immediate; set constraints all deferred;
  select id into t1 from public.financeiro_receber where chave = k[1];
  select id into t2 from public.financeiro_receber where chave = k[2];
  select id into t3 from public.financeiro_receber where chave = k[3];
  select id into t4 from public.financeiro_receber where chave = k[4];
  select id into tv from public.financeiro_receber where chave = k[5];
  select id into to_ from public.financeiro_receber where chave = k[6];
  select id into te from public.financeiro_receber where chave = k[7];
  select id into td from public.financeiro_receber where chave = k[8];
  select id into ta from public.financeiro_receber where chave = k[9];
  select id into tn from public.financeiro_receber where chave = k[10];
  update public.financeiro_receber set valor_a_confirmar = true where id = tv;

  update public.auth_usuarios set abas_permitidas = '["financeiro"]'::jsonb, perfil = 'Almoxarifado', ver_valores = true where id = zz;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', conta_zz), true);
  perform set_config('request.jwt.claim.sub', conta_zz, true);
  execute 'set local role authenticated';

  -- a segunda em cobrança: depois de desfazer tem de voltar para lá
  s := public.zz_g(jsonb_build_object('acao', 'onde', 'id', t2, 'atualizado_em', public.zz_c(t2), 'onde', 'cobranca', 'conta_id', cta_acn));
  r := r || public.zz_ok(s = 'ok', 'a segunda conta fica em cobrança (' || s || ')');

  -- ═══ 1) montar: as recusas ═══
  s := public.zz_b(jsonb_build_object('acao', 'montar', 'empresa', 'ACN', 'conta_id', cta_acn, 'titulos', '[]'::jsonb));
  r := r || public.zz_ok(s = 'BO006', 'sem contas não monta (' || s || ')');
  s := public.zz_b(jsonb_build_object('acao', 'montar', 'empresa', 'ACN', 'conta_id', cta_det, 'titulos', jsonb_build_array(t1)));
  r := r || public.zz_ok(s = 'BO009', 'conta bancária de outra empresa é recusada (' || s || ')');
  s := public.zz_b(jsonb_build_object('acao', 'montar', 'empresa', 'ACN', 'conta_id', cta_acn, 'titulos', jsonb_build_array(t1, td)));
  r := r || public.zz_ok(s = 'BO011', 'conta da outra empresa é recusada (' || s || ')');
  s := public.zz_b(jsonb_build_object('acao', 'montar', 'empresa', 'ACN', 'conta_id', cta_acn, 'titulos', jsonb_build_array(t1, to_)));
  r := r || public.zz_ok(s = 'BO017', 'vencida não se antecipa (' || s || ')');
  s := public.zz_b(jsonb_build_object('acao', 'montar', 'empresa', 'ACN', 'conta_id', cta_acn, 'titulos', jsonb_build_array(te)));
  r := r || public.zz_ok(s = 'BO014', 'entre as duas empresas não se antecipa (' || s || ')');
  s := public.zz_b(jsonb_build_object('acao', 'montar', 'empresa', 'ACN', 'conta_id', cta_acn, 'titulos', jsonb_build_array(tv)));
  r := r || public.zz_ok(s = 'BO020', 'valor a confirmar não se antecipa (' || s || ')');
  s := public.zz_b(jsonb_build_object('acao', 'montar', 'empresa', 'ACN', 'conta_id', cta_acn, 'titulos', jsonb_build_array(ta)));
  r := r || public.zz_ok(s = 'BO013', 'antes do início não se antecipa (' || s || ')');
  select count(*) into antes from public.financeiro_borderos;
  r := r || public.zz_ok(antes = 0 and (select bordero_id is null from public.financeiro_receber where id = t1), 'montagem recusada não deixa nada pela metade (' || antes || ')');

  -- ═══ 2) montar e reservar ═══
  s := public.zz_b(jsonb_build_object('acao', 'montar', 'empresa', 'ACN', 'conta_id', cta_acn, 'observacao', 'ZZ R3', 'titulos', jsonb_build_array(t1, t2, t3)));
  select id into bid from public.financeiro_borderos where observacao = 'ZZ R3';
  r := r || public.zz_ok(s = 'ok' and (select numero ~ '^BA-[0-9]{5}$' and situacao = 'montado' from public.financeiro_borderos where id = bid), 'monta com 3 contas (' || s || ')');
  r := r || public.zz_ok((select count(*) from public.financeiro_receber where bordero_id = bid) = 3 and (select onde = 'carteira' from public.financeiro_receber where id = t1), 'as contas ficam reservadas, ainda no mesmo lugar');
  s := public.zz_b(jsonb_build_object('acao', 'montar', 'empresa', 'ACN', 'conta_id', cta_acn, 'titulos', jsonb_build_array(t1)));
  r := r || public.zz_ok(s = 'BO016', 'conta reservada não entra em outro (' || s || ')');

  -- ═══ 3) conta reservada não se mexe ═══
  s := public.zz_g(jsonb_build_object('acao', 'receber', 'id', t1, 'atualizado_em', public.zz_c(t1), 'dia', '2026-12-20', 'conta_id', cta_acn, 'recebido', 100));
  r := r || public.zz_ok(s = 'CR090', 'não se recebe (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'cancelar', 'id', t1, 'atualizado_em', public.zz_c(t1), 'motivo', 'quero cancelar'));
  r := r || public.zz_ok(s = 'CR090', 'não se cancela (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'onde', 'id', t1, 'atualizado_em', public.zz_c(t1), 'onde', 'carteira'));
  r := r || public.zz_ok(s = 'CR090', 'não muda de lugar (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'valor', 'id', t1, 'atualizado_em', public.zz_c(t1), 'valor', 1100, 'motivo', 'quero mudar'));
  r := r || public.zz_ok(s = 'CR090', 'não muda de valor (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'vencimento', 'id', t1, 'atualizado_em', public.zz_c(t1), 'vencimento', '2027-01-20', 'motivo', 'cliente adiou'));
  r := r || public.zz_ok(s = 'ok', 'o vencimento ainda se ajusta (' || s || ')');

  -- ═══ 4) incluir e tirar ═══
  s := public.zz_b(jsonb_build_object('acao', 'incluir', 'id', bid, 'atualizado_em', '2020-01-01T00:00:00Z', 'titulos', jsonb_build_array(t4)));
  r := r || public.zz_ok(s = 'BO004', 'carimbo antigo é recusado (' || s || ')');
  s := public.zz_b(jsonb_build_object('acao', 'incluir', 'id', bid, 'atualizado_em', public.zz_cb(bid), 'titulos', jsonb_build_array(t4)));
  r := r || public.zz_ok(s = 'ok' and (select bordero_id = bid from public.financeiro_receber where id = t4), 'inclui mais uma (' || s || ')');
  s := public.zz_b(jsonb_build_object('acao', 'tirar', 'id', bid, 'atualizado_em', public.zz_cb(bid), 'titulo_id', t4));
  r := r || public.zz_ok(s = 'ok' and (select bordero_id is null from public.financeiro_receber where id = t4), 'tira e solta a conta (' || s || ')');
  s := public.zz_b(jsonb_build_object('acao', 'tirar', 'id', bid, 'atualizado_em', public.zz_cb(bid), 'titulo_id', t4));
  r := r || public.zz_ok(s = 'BO021', 'tirar de novo é recusado (' || s || ')');

  -- ═══ 5) leitura do borderô montado ═══
  j := public.financeiro_bordero_ler();
  r := r || public.zz_ok((select (x ->> 'qtd')::int = 3 and (x ->> 'a_creditar')::numeric = 1833.33 and x ->> 'historico' is null from jsonb_array_elements(j -> 'borderos') x where x ->> 'id' = bid::text), 'a lista diz 3 contas e R$ 1.833,33 a creditar');
  j := public.financeiro_bordero_ler(bid);
  r := r || public.zz_ok(jsonb_array_length(j -> 'itens') = 3 and jsonb_array_length(j -> 'borderos') = 1 and (j -> 'borderos' -> 0 -> 'historico') <> 'null'::jsonb and (select bool_and((x ->> 'neste')::boolean and x ->> 'chave' = any(k)) from jsonb_array_elements(j -> 'itens') x), 'a janela traz as contas com a chave da nota e o histórico');
  j := public.financeiro_receber_ler();
  r := r || public.zz_ok((select x ->> 'bordero' ~ '^BA-' and x ->> 'bordero_situacao' = 'montado' and x ->> 'bordero_id' = bid::text from jsonb_array_elements(j -> 'titulos') x where x ->> 'id' = t1::text), 'a lista de contas diz o borderô de cada uma');

  -- ═══ 6) o crédito ═══
  s := public.zz_b(jsonb_build_object('acao', 'creditar', 'id', bid, 'atualizado_em', public.zz_cb(bid), 'dia', (current_date + 1)::text, 'liquido', 1800));
  r := r || public.zz_ok(s = 'BO030', 'crédito no futuro é recusado (' || s || ')');
  s := public.zz_b(jsonb_build_object('acao', 'creditar', 'id', bid, 'atualizado_em', public.zz_cb(bid), 'dia', '2026-12-23', 'liquido', 1833.34));
  r := r || public.zz_ok(s = 'BO033', 'líquido maior que o total é recusado (' || s || ')');
  s := public.zz_b(jsonb_build_object('acao', 'creditar', 'id', bid, 'atualizado_em', public.zz_cb(bid), 'dia', '2026-12-23', 'liquido', 0));
  r := r || public.zz_ok(s = 'BO033', 'líquido zero é recusado (' || s || ')');
  s := public.zz_b(jsonb_build_object('acao', 'creditar', 'id', bid, 'atualizado_em', public.zz_cb(bid), 'dia', '2026-12-23', 'liquido', 1800));
  r := r || public.zz_ok(s = 'ok' and (select situacao = 'creditado' and bruto = 1833.33 and liquido = 1800 from public.financeiro_borderos where id = bid), 'credita R$ 1.800,00 de R$ 1.833,33 (' || s || ')');
  -- custo 33,33 dividido pelo valor: 18,18 + 9,09 + 6,06 (os centavos que sobram vão para o maior resto)
  r := r || public.zz_ok((select antecipacao_taxa = 18.18 and antecipacao_liquido = 981.82 and onde = 'antecipado' and conta_id = cta_acn and antecipado_em = date '2026-12-23' from public.financeiro_receber where id = t1), 'a 1ª conta: custo 18,18, líquido 981,82');
  r := r || public.zz_ok((select antecipacao_taxa = 9.09 and antecipacao_liquido = 490.91 from public.financeiro_receber where id = t2) and (select antecipacao_taxa = 6.06 and antecipacao_liquido = 327.27 from public.financeiro_receber where id = t3), 'as outras: 9,09/490,91 e 6,06/327,27');
  r := r || public.zz_ok((select sum(antecipacao_taxa) = 33.33 and sum(antecipacao_liquido) = 1800 from public.financeiro_receber where bordero_id = bid), 'o custo e o líquido fecham ao centavo');

  -- ═══ 7) o cliente paga o banco; desfazer ═══
  s := public.zz_b(jsonb_build_object('acao', 'desfazer', 'id', bid, 'atualizado_em', public.zz_cb(bid)));
  r := r || public.zz_ok(s = 'BO022', 'desfazer pede motivo (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'receber', 'id', t1, 'atualizado_em', public.zz_c(t1), 'dia', '2026-12-24', 'conta_id', cta_acn, 'recebido', 1000));
  r := r || public.zz_ok(s = 'ok' and (select situacao = 'recebido' from public.financeiro_receber where id = t1), 'antecipada se recebe como sempre (' || s || ')');
  s := public.zz_b(jsonb_build_object('acao', 'desfazer', 'id', bid, 'atualizado_em', public.zz_cb(bid), 'motivo', 'lançado errado'));
  r := r || public.zz_ok(s = 'BO040', 'com recebimento depois do crédito não desfaz (' || s || ')');
  select id into bx from public.financeiro_receber_baixas where titulo_id = t1;
  s := public.zz_g(jsonb_build_object('acao', 'estornar', 'id', t1, 'atualizado_em', public.zz_c(t1), 'baixa_id', bx, 'motivo', 'caiu errado'));
  s := public.zz_b(jsonb_build_object('acao', 'desfazer', 'id', bid, 'atualizado_em', public.zz_cb(bid), 'motivo', 'lançado errado'));
  r := r || public.zz_ok(s = 'ok' and (select situacao = 'montado' and liquido is null and creditado_dia is null from public.financeiro_borderos where id = bid), 'estornado o recebimento, desfaz e volta a montado (' || s || ')');
  r := r || public.zz_ok((select onde = 'carteira' and conta_id is null and antecipacao_liquido is null and bordero_id = bid from public.financeiro_receber where id = t1) and (select onde = 'cobranca' and conta_id = cta_acn from public.financeiro_receber where id = t2), 'cada conta volta para onde estava (carteira ou cobrança), ainda reservada');

  -- ═══ 8) o banco cobra de volta ═══
  s := public.zz_b(jsonb_build_object('acao', 'creditar', 'id', bid, 'atualizado_em', public.zz_cb(bid), 'dia', '2026-12-23', 'liquido', 1833.33));
  r := r || public.zz_ok(s = 'ok' and (select sum(antecipacao_taxa) = 0 from public.financeiro_receber where bordero_id = bid), 'sem custo também se credita (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'onde', 'id', t3, 'atualizado_em', public.zz_c(t3), 'onde', 'carteira', 'motivo', 'banco cobrou de volta'));
  r := r || public.zz_ok(s = 'ok' and (select bordero_id is null and onde = 'carteira' from public.financeiro_receber where id = t3), 'voltou para a carteira e sai do borderô (' || s || ')');
  s := public.zz_b(jsonb_build_object('acao', 'desfazer', 'id', bid, 'atualizado_em', public.zz_cb(bid), 'motivo', 'quero desfazer'));
  r := r || public.zz_ok(s = 'BO040', 'depois que uma voltou, não desfaz o lote inteiro (' || s || ')');

  -- ═══ 9) cancelar e a nota cancelada ═══
  s := public.zz_b(jsonb_build_object('acao', 'montar', 'empresa', 'ACN', 'conta_id', cta_acn, 'observacao', 'ZZ R3 2', 'titulos', jsonb_build_array(t3, t4, tn)));
  select id into bid2 from public.financeiro_borderos where observacao = 'ZZ R3 2';
  r := r || public.zz_ok(s = 'ok', 'a que voltou entra num novo (' || s || ')');
  execute 'reset role';
  insert into public.fiscal_eventos (chave, tp_evento, sequencia, cstat) values (k[10], '110111', 1, '135');
  set constraints all immediate; set constraints all deferred;
  execute 'set local role authenticated';
  s := public.zz_b(jsonb_build_object('acao', 'creditar', 'id', bid2, 'atualizado_em', public.zz_cb(bid2), 'dia', '2026-12-23', 'liquido', 100));
  r := r || public.zz_ok(s = 'BO032', 'conta cancelada pela nota impede o crédito (' || s || ')');
  s := public.zz_b(jsonb_build_object('acao', 'tirar', 'id', bid2, 'atualizado_em', public.zz_cb(bid2), 'titulo_id', tn));
  r := r || public.zz_ok(s = 'ok', 'tira a cancelada (' || s || ')');
  s := public.zz_b(jsonb_build_object('acao', 'cancelar', 'id', bid2, 'atualizado_em', public.zz_cb(bid2), 'motivo', 'x'));
  r := r || public.zz_ok(s = 'BO022', 'cancelar pede motivo (' || s || ')');
  s := public.zz_b(jsonb_build_object('acao', 'cancelar', 'id', bid2, 'atualizado_em', public.zz_cb(bid2), 'motivo', 'banco não aceitou'));
  r := r || public.zz_ok(s = 'ok' and (select bordero_id is null from public.financeiro_receber where id = t3) and (select situacao = 'cancelado' from public.financeiro_borderos where id = bid2), 'cancelar solta as contas (' || s || ')');
  s := public.zz_b(jsonb_build_object('acao', 'cancelar', 'id', bid2, 'atualizado_em', public.zz_cb(bid2), 'motivo', 'de novo'));
  r := r || public.zz_ok(s = 'BO005', 'cancelado não se mexe (' || s || ')');

  -- ═══ 10) direto na tabela e sem permissão ═══
  begin
    insert into public.financeiro_borderos (empresa, conta_id) values ('ACN', cta_acn);
    s := 'ok';
  exception when others then s := sqlstate; end;
  r := r || public.zz_ok(s = '42501', 'ninguém grava direto na tabela (' || s || ')');
  execute 'reset role';
  update public.auth_usuarios set ver_valores = false where id = zz;
  execute 'set local role authenticated';
  select count(*) into n from public.financeiro_borderos;
  r := r || public.zz_ok(n = 0, 'sem "Ver valores" a tabela vem vazia (' || n || ')');
  s := public.zz_b(jsonb_build_object('acao', 'montar', 'empresa', 'ACN', 'conta_id', cta_acn, 'titulos', jsonb_build_array(t4)));
  r := r || public.zz_ok(s = 'BO001', 'não monta (' || s || ')');
  begin perform public.financeiro_bordero_ler(); s := 'ok'; exception when others then s := sqlstate; end;
  r := r || public.zz_ok(s = 'BO001', 'não lê (' || s || ')');
  execute 'reset role';

  raise exception E'TESTE CR3\n%', r;
end $teste$;
