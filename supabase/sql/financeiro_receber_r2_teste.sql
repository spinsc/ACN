-- Teste de financeiro_receber_r2.sql (Contas a receber, R2: o órgão público, 24/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE CR2"). Notas, clientes e arquivos INVENTADOS
-- (chaves 8888…), emitidas pelo CNPJ da ACN; a conta bancária é a cadastrada (só lida). As gravações das pessoas rodam como a conta de teste ZZTESTE. Qualquer linha "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; s text; n int; j jsonb; m jsonb; idt uuid; id2 uuid; idm uuid; bx uuid; bx2 uuid;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  conta_zz constant text := 'cf31bc23-b910-4ea5-9056-a6cb2427fad7';
  acn text := (select regexp_replace(cnpj, '\D', '', 'g') from public.fiscal_emitentes where codigo = 'ACN');
  cta_acn uuid := (select id from public.contas_bancarias where empresa = 'ACN' and ativo limit 1);
  orgao constant text := '99999999000353';   -- marcado no prazo do cliente
  outro constant text := '99999999000434';   -- órgão pelo cadastro fiscal
  comum constant text := '99999999000515';
  k text[] := array[]::text[]; i int; cli_id uuid;
begin
  for i in 1..8 loop k := k || (repeat('8', 40) || lpad(i::text, 4, '0')); end loop;

  execute $f$ create function public.zz_ok(ok boolean, msg text) returns text language sql as $b$ select case when coalesce(ok, false) then 'OK    ' else '<< FALHA ' end || msg || E'\n' $b$ $f$;
  execute $f$ create function public.zz_g(p jsonb) returns text language plpgsql as $b$ begin perform public.financeiro_receber_gravar(p); return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_c(t uuid) returns text language sql as $b$ select atualizado_em::text from public.financeiro_receber where id = t $b$ $f$;
  execute $f$ create function public.zz_nota(chave text, emit text, num int, dia date, dest text, valor text, venc text) returns void language sql as $b$
    insert into public.fiscal_notas (chave, emitente_cnpj, emitente_nome, modelo, serie, numero, emissao_dia, autorizada) values (chave, emit, 'ZZ EMITENTE', '55', 9, num, dia, true);
    insert into public.fiscal_arquivos (ref, tipo, xml, tamanho) values (chave, 'nota',
      '<?xml version="1.0" encoding="UTF-8"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00"><NFe><infNFe><ide><tpNF>1</tpNF><finNFe>1</finNFe></ide><dest><CNPJ>' || dest || '</CNPJ><xNome>ZZ R2</xNome></dest>'
      || '<det nItem="1"><prod><CFOP>5102</CFOP><vProd>' || valor || '</vProd></prod></det><total><ICMSTot><vNF>' || valor || '</vNF></ICMSTot></total>'
      || coalesce('<cobr><dup><nDup>001</nDup><dVenc>' || venc || '</dVenc><vDup>' || valor || '</vDup></dup></cobr>', '') || '</infNFe></NFe></nfeProc>', 100) $b$ $f$;

  insert into public.clientes (nome, documento) values ('ZZ R2 ORGAO PELO CADASTRO', '99.999.999/0004-34') returning id into cli_id;
  insert into public.fiscal_clientes (cliente_id, tipo_orgao) values (cli_id, 'municipal');

  perform public.zz_nota(k[1], acn, 81001, '2026-12-02', orgao, '1000.00', null);
  perform public.zz_nota(k[2], acn, 81002, '2026-12-02', orgao, '500.00', '2026-12-10');
  perform public.zz_nota(k[3], acn, 81003, '2026-12-03', outro, '300.00', null);
  perform public.zz_nota(k[4], acn, 81004, '2026-12-03', comum, '200.00', '2026-12-28');
  set constraints all immediate; set constraints all deferred;
  select id into idt from public.financeiro_receber where chave = k[1];
  select id into id2 from public.financeiro_receber where chave = k[2];

  update public.auth_usuarios set abas_permitidas = '["financeiro"]'::jsonb, perfil = 'Almoxarifado', ver_valores = true where id = zz;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', conta_zz), true);
  perform set_config('request.jwt.claim.sub', conta_zz, true);
  execute 'set local role authenticated';

  -- ═══ 1) o aceite sem prazo ═══
  s := public.zz_g(jsonb_build_object('acao', 'aceite', 'id', idt, 'atualizado_em', public.zz_c(idt), 'dia', '2026-12-01'));
  r := r || public.zz_ok(s = 'CR074', 'aceite antes da emissão é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'aceite', 'id', idt, 'atualizado_em', public.zz_c(idt), 'dia', (current_date + 1)::text));
  r := r || public.zz_ok(s = 'CR074', 'aceite no futuro é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'aceite', 'id', idt, 'atualizado_em', public.zz_c(idt), 'dia', ''));
  r := r || public.zz_ok(s = 'CR071', 'não há aceite para desfazer (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'liquidacao', 'id', idt, 'atualizado_em', public.zz_c(idt), 'dia', '2026-12-20'));
  r := r || public.zz_ok(s = 'CR082', 'liquidação sem aceite é recusada (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'aceite', 'id', idt, 'atualizado_em', public.zz_c(idt), 'dia', '2026-12-10'));
  r := r || public.zz_ok(s = 'ok' and (select aceite_dia = date '2026-12-10' and vencimento is null and vencimento_a_confirmar from public.financeiro_receber where id = idt), 'aceite sem prazo do cliente: anota o dia e a data segue sem definir (' || s || ')');

  -- ═══ 2) o prazo de órgão público ═══
  s := public.zz_g(jsonb_build_object('acao', 'prazo', 'documento', orgao, 'cliente_nome', 'ZZ ORGAO', 'prazo_dias', 30, 'orgao_publico', true));
  r := r || public.zz_ok(s = 'ok' and (select orgao_publico and sobrepoe_nota from public.financeiro_prazos_clientes where documento = orgao), 'prazo de órgão público passa por cima da data da nota (' || s || ')');
  r := r || public.zz_ok((select vencimento = date '2027-01-09' and not vencimento_a_confirmar from public.financeiro_receber where id = idt), 'a conta com aceite conta do aceite (10/12 + 30) e a data está certa');
  r := r || public.zz_ok((select vencimento = date '2027-01-01' and vencimento_a_confirmar from public.financeiro_receber where id = id2), 'a sem aceite é só previsão pela emissão (02/12 + 30), por cima da data da nota');

  -- ═══ 3) o aceite com prazo ═══
  s := public.zz_g(jsonb_build_object('acao', 'aceite', 'id', id2, 'atualizado_em', public.zz_c(id2), 'dia', '2026-12-15'));
  r := r || public.zz_ok(s = 'ok' and (select vencimento = date '2027-01-14' and not vencimento_a_confirmar and ajustado_em is null from public.financeiro_receber where id = id2), 'o aceite recalcula o vencimento (15/12 + 30) (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'aceite', 'id', id2, 'atualizado_em', public.zz_c(id2), 'dia', '2026-12-15'));
  r := r || public.zz_ok(s = 'CR076', 'o mesmo dia de novo não grava (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'aceite', 'id', id2, 'atualizado_em', public.zz_c(id2), 'dia', '2026-12-16'));
  r := r || public.zz_ok(s = 'CR073', 'mudar o dia do aceite pede motivo (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'aceite', 'id', id2, 'atualizado_em', '2020-01-01T00:00:00Z', 'dia', '2026-12-16', 'motivo', 'data errada'));
  r := r || public.zz_ok(s = 'CR004', 'carimbo antigo é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'aceite', 'id', id2, 'atualizado_em', public.zz_c(id2), 'dia', '2026-12-16', 'motivo', 'data errada'));
  r := r || public.zz_ok(s = 'ok' and (select vencimento = date '2027-01-15' from public.financeiro_receber where id = id2), 'com motivo, muda e recalcula (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'aceite', 'id', id2, 'atualizado_em', public.zz_c(id2), 'dia', ''));
  r := r || public.zz_ok(s = 'CR073', 'desfazer o aceite pede motivo (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'aceite', 'id', id2, 'atualizado_em', public.zz_c(id2), 'dia', '', 'motivo', 'não foi aceito'));
  r := r || public.zz_ok(s = 'ok' and (select aceite_dia is null and vencimento = date '2027-01-01' and vencimento_a_confirmar from public.financeiro_receber where id = id2), 'desfeito: volta à previsão pela emissão (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'aceite', 'id', id2, 'atualizado_em', public.zz_c(id2), 'dia', '2026-12-15'));

  -- ═══ 4) a liquidação ═══
  s := public.zz_g(jsonb_build_object('acao', 'liquidacao', 'id', id2, 'atualizado_em', public.zz_c(id2), 'dia', '2026-12-14'));
  r := r || public.zz_ok(s = 'CR083', 'liquidação antes do aceite é recusada (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'liquidacao', 'id', id2, 'atualizado_em', public.zz_c(id2), 'dia', (current_date + 1)::text));
  r := r || public.zz_ok(s = 'CR083', 'liquidação no futuro é recusada (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'liquidacao', 'id', id2, 'atualizado_em', public.zz_c(id2), 'dia', '2026-12-18'));
  r := r || public.zz_ok(s = 'ok' and (select liquidacao_dia = date '2026-12-18' and vencimento = date '2027-01-14' from public.financeiro_receber where id = id2), 'liquidação anotada, o vencimento não muda (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'aceite', 'id', id2, 'atualizado_em', public.zz_c(id2), 'dia', '', 'motivo', 'desfazer tudo'));
  r := r || public.zz_ok(s = 'CR072', 'com liquidação não se desfaz o aceite (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'aceite', 'id', id2, 'atualizado_em', public.zz_c(id2), 'dia', '2026-12-19', 'motivo', 'data errada'));
  r := r || public.zz_ok(s = 'CR075', 'aceite depois da liquidação é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'liquidacao', 'id', id2, 'atualizado_em', public.zz_c(id2), 'dia', '2026-12-18'));
  r := r || public.zz_ok(s = 'CR084', 'a mesma liquidação não grava de novo (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'liquidacao', 'id', id2, 'atualizado_em', public.zz_c(id2), 'dia', '2026-12-19'));
  r := r || public.zz_ok(s = 'CR073', 'mudar a liquidação pede motivo (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'liquidacao', 'id', id2, 'atualizado_em', public.zz_c(id2), 'dia', '', 'motivo', 'não liquidou'));
  r := r || public.zz_ok(s = 'ok' and (select liquidacao_dia is null from public.financeiro_receber where id = id2), 'liquidação desfeita (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'liquidacao', 'id', id2, 'atualizado_em', public.zz_c(id2), 'dia', '2026-12-18'));

  -- ═══ 5) a conta lançada à mão também conta do aceite ═══
  s := public.zz_g(jsonb_build_object('acao', 'manual', 'empresa', 'ACN', 'cliente_nome', 'ZZ ORGAO', 'cliente_doc', orgao, 'valor', 70, 'vencimento', '2026-12-30', 'nota_numero', '81009', 'servico', true));
  select id into idm from public.financeiro_receber where cliente_doc = orgao and origem = 'manual';
  r := r || public.zz_ok(s = 'ok' and (select vencimento = date '2026-12-30' from public.financeiro_receber where id = idm), 'a lançada à mão nasce com a data informada (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'aceite', 'id', idm, 'atualizado_em', public.zz_c(idm), 'dia', '2026-12-10'));
  r := r || public.zz_ok(s = 'ok' and (select vencimento = date '2027-01-09' from public.financeiro_receber where id = idm), 'com o aceite, passa a contar do aceite (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'prazo', 'documento', orgao, 'prazo_dias', 20, 'orgao_publico', true));
  r := r || public.zz_ok((select vencimento = date '2026-12-30' from public.financeiro_receber where id = idm) and (select vencimento = date '2027-01-04' from public.financeiro_receber where id = id2), 'o prazo novo recalcula pelo aceite (10/12 + 20 e 15/12 + 20), à mão também');

  -- ═══ 6) conta cancelada ═══
  s := public.zz_g(jsonb_build_object('acao', 'cancelar', 'id', idm, 'atualizado_em', public.zz_c(idm), 'motivo', 'não vai cobrar'));
  s := public.zz_g(jsonb_build_object('acao', 'aceite', 'id', idm, 'atualizado_em', public.zz_c(idm), 'dia', '2026-12-11', 'motivo', 'data errada'));
  r := r || public.zz_ok(s = 'CR070', 'conta cancelada não recebe aceite (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'liquidacao', 'id', idm, 'atualizado_em', public.zz_c(idm), 'dia', '2026-12-12'));
  r := r || public.zz_ok(s = 'CR080', 'nem liquidação (' || s || ')');

  -- ═══ 7) a leitura ═══
  j := public.financeiro_receber_ler();
  r := r || public.zz_ok((select (x ->> 'orgao')::boolean and x ->> 'aceite_dia' = '2026-12-15' and x ->> 'liquidacao_dia' = '2026-12-18' from jsonb_array_elements(j -> 'titulos') x where x ->> 'id' = id2::text), 'a leitura traz o órgão, o aceite e a liquidação');
  r := r || public.zz_ok((select (x ->> 'orgao')::boolean from jsonb_array_elements(j -> 'titulos') x where x ->> 'chave' = k[3]), 'órgão também pelo "tipo de órgão" do cadastro fiscal');
  r := r || public.zz_ok((select not (x ->> 'orgao')::boolean from jsonb_array_elements(j -> 'titulos') x where x ->> 'chave' = k[4]), 'cliente comum não é órgão');
  r := r || public.zz_ok((select (x ->> 'orgao_publico')::boolean from jsonb_array_elements(j -> 'prazos') x where x ->> 'documento' = orgao), 'o prazo diz que é órgão público');

  -- ═══ 8) o comprovante ═══
  s := public.zz_g(jsonb_build_object('acao', 'receber', 'id', id2, 'atualizado_em', public.zz_c(id2), 'dia', '2026-12-22', 'conta_id', cta_acn, 'recebido', 200, 'comprovante', 'privado:contas-a-pagar/x/a.pdf'));
  r := r || public.zz_ok(s = 'CR046', 'comprovante de outra pasta é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'receber', 'id', id2, 'atualizado_em', public.zz_c(id2), 'dia', '2026-12-22', 'conta_id', cta_acn, 'recebido', 200, 'comprovante', 'privado:contas-a-receber/' || idt::text || '/a.pdf'));
  r := r || public.zz_ok(s = 'CR046', 'comprovante de outra conta é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'receber', 'id', id2, 'atualizado_em', public.zz_c(id2), 'dia', '2026-12-22', 'conta_id', cta_acn, 'recebido', 200, 'comprovante', 'privado:contas-a-receber/' || id2::text || '/a.pdf', 'comprovante_nome', 'a.pdf'));
  r := r || public.zz_ok(s = 'ok' and (select comprovante_nome = 'a.pdf' from public.financeiro_receber_baixas where titulo_id = id2), 'comprovante gravado com o recebimento (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'receber', 'id', id2, 'atualizado_em', public.zz_c(id2), 'dia', '2026-12-23', 'conta_id', cta_acn, 'recebido', 300));
  r := r || public.zz_ok(s = 'ok' and (select situacao = 'recebido' from public.financeiro_receber where id = id2), 'o resto quita (' || s || ')');
  select x.id into bx from public.financeiro_receber_baixas x where x.titulo_id = id2 and x.comprovante is null;
  s := public.zz_g(jsonb_build_object('acao', 'anexar', 'id', id2, 'atualizado_em', public.zz_c(id2), 'baixa_id', bx, 'comprovante', 'privado:contas-a-receber/' || id2::text || '/b.pdf', 'comprovante_nome', 'b.pdf'));
  r := r || public.zz_ok(s = 'ok' and (select comprovante_nome = 'b.pdf' from public.financeiro_receber_baixas where id = bx), 'anexar depois (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'anexar', 'id', id2, 'atualizado_em', public.zz_c(id2), 'baixa_id', bx, 'comprovante', 'privado:contas-a-receber/' || id2::text || '/c.pdf'));
  r := r || public.zz_ok(s = 'CR047', 'não troca o comprovante que já existe (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'anexar', 'id', id2, 'atualizado_em', public.zz_c(id2), 'baixa_id', bx, 'comprovante', 'privado:contas-a-receber/' || idt::text || '/c.pdf'));
  r := r || public.zz_ok(s = 'CR046', 'nem de outra conta (' || s || ')');
  j := public.financeiro_receber_ler(array[id2]);
  r := r || public.zz_ok((select count(*) = 2 from jsonb_array_elements(j -> 'titulos' -> 0 -> 'baixas') x where x ->> 'comprovante' like 'privado:contas-a-receber/%'), 'a janela traz os dois comprovantes');

  -- ═══ 9) o prazo médio ═══
  select x into m from jsonb_array_elements(public.financeiro_receber_ler() -> 'medias') x where x ->> 'documento' = orgao;
  r := r || public.zz_ok((m ->> 'contas')::int = 1 and (m ->> 'dias_emissao')::int = 21 and (m ->> 'dias_aceite')::int = 8, 'média do órgão: 1 conta, 21 dias da emissão e 8 do aceite (' || coalesce(m::text, 'sem média') || ')');
  r := r || public.zz_ok(public.financeiro_receber_ler(array[id2]) -> 'medias' = '[]'::jsonb, 'a janela não carrega as médias');

  -- ═══ 10) a pasta dos comprovantes e a permissão ═══
  begin
    insert into storage.objects (bucket_id, name) values ('acn-privado', 'contas-a-receber/' || id2::text || '/zz.pdf');
    s := 'ok';
  exception when others then s := sqlstate; end;
  r := r || public.zz_ok(s = 'ok', 'com a aba e "Ver valores" grava na pasta privada (' || s || ')');
  execute 'reset role';
  update public.auth_usuarios set ver_valores = false where id = zz;
  execute 'set local role authenticated';
  select count(*) into n from storage.objects where bucket_id = 'acn-privado' and name like 'contas-a-receber/%';
  r := r || public.zz_ok(n = 0, 'sem "Ver valores" não lê a pasta (' || n || ')');
  begin
    insert into storage.objects (bucket_id, name) values ('acn-privado', 'contas-a-receber/' || id2::text || '/zz2.pdf');
    s := 'ok';
  exception when others then s := sqlstate; end;
  r := r || public.zz_ok(s = '42501', 'nem grava nela (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'aceite', 'id', idt, 'atualizado_em', public.zz_c(idt), 'dia', '2026-12-11', 'motivo', 'sem poder'));
  r := r || public.zz_ok(s = 'CR001', 'nem anota aceite (' || s || ')');
  execute 'reset role';

  raise exception E'TESTE CR2\n%', r;
end $teste$;
