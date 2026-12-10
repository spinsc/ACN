-- Teste de financeiro_titulos_p1.sql (Contas a pagar, P1, 10/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE P1"). Notas, fornecedor e pedido INVENTADOS
-- (chaves 8888…, pedido PC-99901, que não gasta a sequência dos pedidos). As gravações das pessoas rodam como a conta de teste ZZTESTE. Qualquer linha com "<< FALHA" é defeito.
-- Os gatilhos são ADIADOS: o teste grava cada nota inteira e só então os dispara ("set constraints all immediate"), como acontece no fim da gravação de verdade.
-- Rode ANTES da carga das notas reais: os títulos inventados gastam números TP-; a carga devolve a sequência ao lugar certo.
do $teste$
declare
  r text := ''; s text; n int; j jsonb; idt uuid; id2 uuid; id3 uuid; c text;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  conta_zz constant text := 'cf31bc23-b910-4ea5-9056-a6cb2427fad7';
  cnpjF constant text := '99999999000188';
  cnpjDetech text := (select regexp_replace(cnpj, '\D', '', 'g') from public.fiscal_emitentes where codigo = 'DETECH');
  dest text := (select regexp_replace(cnpj, '\D', '', 'g') from public.fiscal_emitentes where codigo = 'ACN');
  fa uuid := gen_random_uuid(); ped uuid := gen_random_uuid();
  k text[] := array[]::text[]; i int;
begin
  for i in 1..10 loop k := k || (repeat('8', 40) || lpad(i::text, 4, '0')); end loop;

  execute $f$ create function public.zz_ok(ok boolean, msg text) returns text language sql as $b$ select case when ok then 'OK    ' else '<< FALHA ' end || msg || E'\n' $b$ $f$;
  execute $f$ create function public.zz_t(sql text) returns text language plpgsql as $b$ begin execute sql; return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_g(p jsonb) returns text language plpgsql as $b$ begin perform public.financeiro_titulo_gravar(p); return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_del(c text) returns text language plpgsql as $b$ begin delete from public.fiscal_entradas where chave = c; set constraints all immediate; return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_c(t uuid) returns text language sql as $b$ select atualizado_em::text from public.financeiro_titulos where id = t $b$ $f$;

  -- ═══ o fornecedor, o pedido e as notas de mentira ═══
  insert into public.compras_fornecedores (id, nome, nome_norm, cnpj_cpf) values (fa, 'ZZ CP FORNECEDOR', 'zz cp fornecedor', cnpjF);
  insert into public.pcp_pedidos_compra (id, numero_pedido, status_compra, descricao_material) values (ped, 'PC-99901', 'Recebido', 'ZZ pedido de teste');
  insert into public.fiscal_entradas (chave, emitente_cnpj, emitente_nome, numero, serie, emissao_dia, destinatario_doc, empresa, fornecedor_id, qtd_itens, autorizada, so_pdf) values
    (k[1], cnpjF, 'ZZ CP EMITENTE', 70001, 1, '2026-11-10', dest, 'ACN', fa, 1, true, false),     -- 3 parcelas, a primeira antes do início
    (k[2], cnpjF, 'ZZ CP EMITENTE', 70002, 1, '2026-12-05', dest, 'ACN', fa, 1, true, false),     -- sem parcela, 500,00
    (k[3], cnpjF, 'ZZ CP EMITENTE', 70003, 1, '2026-12-05', dest, 'ACN', fa, 1, true, false),     -- sem parcela, só CFOP 5901 (remessa pela própria nota)
    (k[4], cnpjDetech, 'ZZ CP DETECH', 70004, 1, '2026-12-05', dest, 'ACN', null, 1, true, false), -- emitida pela outra empresa do grupo
    (k[5], cnpjF, 'ZZ CP EMITENTE', 70005, 1, '2026-12-05', dest, 'ACN', fa, 1, true, false),     -- uma parcela de valor zero e outra de 150
    (k[6], cnpjF, 'ZZ CP EMITENTE', 70006, 1, '2026-12-06', dest, 'ACN', fa, 1, true, false),     -- parcela sem vencimento
    (k[7], cnpjF, 'ZZ CP EMITENTE', 70007, 1, '2026-12-07', dest, 'ACN', fa, 0, null, true),      -- só PDF, 400,00
    (k[8], cnpjF, 'ZZ CP EMITENTE', 70008, 1, '2026-12-08', dest, 'ACN', fa, 1, true, false);     -- vai receber um cancelamento RECUSADO pela Fazenda
  insert into public.fiscal_entradas_valores (chave, valor_nf) values (k[1], 300.50), (k[2], 500), (k[3], 300), (k[4], 200), (k[5], 150), (k[6], 80), (k[7], 400), (k[8], 90);
  insert into public.fiscal_entradas_itens (chave, n, codigo, descricao, unidade, quantidade, cfop) values
    (k[1], 1, 'A', 'X', 'UN', 1, '5102'), (k[2], 1, 'A', 'X', 'UN', 1, '5102'), (k[3], 1, 'A', 'X', 'UN', 1, '5901'), (k[4], 1, 'A', 'X', 'UN', 1, '6102'),
    (k[5], 1, 'A', 'X', 'UN', 1, '5102'), (k[6], 1, 'A', 'X', 'UN', 1, '5102'), (k[8], 1, 'A', 'X', 'UN', 1, '5102');
  insert into public.fiscal_entradas_parcelas (chave, n, numero, vencimento, valor) values
    (k[1], 1, '001', '2026-11-20', 100.00), (k[1], 2, '002', '2026-12-20', 100.00), (k[1], 3, '003', '2027-01-20', 100.50),
    (k[4], 1, '001', '2026-12-15', 200), (k[5], 1, '001', '2026-12-10', 0), (k[5], 2, '002', '2026-12-20', 150), (k[6], 1, '001', null, 80), (k[8], 1, '001', '2026-12-28', 90);
  set constraints all immediate;   -- dispara os gatilhos adiados, como no fim da gravação de verdade
  set constraints all deferred;

  -- ═══ 1) os títulos que nascem sozinhos ═══
  select count(*) into n from public.financeiro_titulos where chave = k[1] and situacao = 'aberto' and origem = 'nota_parcela' and parcelas_total = 3 and credor_nome = 'ZZ CP FORNECEDOR';
  r := r || public.zz_ok(n = 3, 'nota com 3 parcelas gera 3 títulos abertos, com o nome do cadastro do fornecedor (' || n || ')');
  select count(*) into n from public.financeiro_titulos where chave = k[1];
  r := r || public.zz_ok(n = 3, 'os vários gatilhos da mesma nota não repetem nem cancelam título (' || n || ' linhas)');
  r := r || public.zz_ok((select sum(valor) from public.financeiro_titulos where chave = k[1]) = 300.50, 'a soma dos títulos é a das parcelas (300,50)');
  r := r || public.zz_ok((select antes_do_inicio from public.financeiro_titulos where chave = k[1] and parcela_n = 1) and not (select antes_do_inicio from public.financeiro_titulos where chave = k[1] and parcela_n = 2),
    'o que vence antes de 01/12/2026 fica "antes do início"; o de 20/12 não');
  select count(*) into n from public.financeiro_titulos where chave = k[2] and origem = 'nota_sem_parcela' and vencimento_a_confirmar and vencimento = '2026-12-05' and valor = 500 and situacao = 'aberto';
  r := r || public.zz_ok(n = 1, 'nota sem parcela: UM título, valor total, vencimento provisório no dia da emissão, a confirmar');
  select count(*) into n from public.financeiro_titulos where chave = k[3];
  r := r || public.zz_ok(n = 0, 'nota só com CFOP 5901 e sem tipo é remessa pela própria nota: nenhum título (' || n || ')');
  r := r || public.zz_ok((select entre_empresas from public.financeiro_titulos where chave = k[4]) and (select credor_nome from public.financeiro_titulos where chave = k[4]) = 'ZZ CP DETECH',
    'nota emitida pela outra empresa do grupo fica marcada "entre as empresas" (o credor sem cadastro usa o nome da nota)');
  select count(*) into n from public.financeiro_titulos where chave = k[5];
  r := r || public.zz_ok(n = 1, 'parcela de valor zero não vira título (' || n || ')');
  r := r || public.zz_ok((select vencimento_a_confirmar and vencimento = '2026-12-06' from public.financeiro_titulos where chave = k[6]), 'parcela sem vencimento no XML: vencimento provisório e a confirmar');
  select count(*) into n from public.financeiro_titulos where chave = k[7] and origem = 'nota_sem_parcela' and valor = 400;
  r := r || public.zz_ok(n = 1, 'registro só PDF gera o título a confirmar com o valor informado');
  r := r || public.zz_ok((select numero from public.financeiro_titulos where chave = k[2]) ~ '^TP-[0-9]{5}$', 'o título ganha número TP-00000');

  -- ═══ 2) a nota que muda depois ═══
  insert into public.fiscal_entradas_tipos (chave, tipo, origem) values (k[3], 'revenda', 'pessoa');
  set constraints all immediate; set constraints all deferred;
  select id into idt from public.financeiro_titulos where chave = k[3] and situacao = 'aberto';
  r := r || public.zz_ok(idt is not null, 'a remessa pelo documento classificada como revenda passa a ter título');
  update public.fiscal_entradas_tipos set tipo = 'remessa_cliente' where chave = k[3];
  set constraints all immediate; set constraints all deferred;
  r := r || public.zz_ok((select situacao = 'cancelado' and cancelado_origem = 'nota' from public.financeiro_titulos where id = idt), 'reclassificada como remessa: o título é cancelado pelo sistema');
  update public.fiscal_entradas_tipos set tipo = 'revenda' where chave = k[3];
  set constraints all immediate; set constraints all deferred;
  select count(*) into n from public.financeiro_titulos where chave = k[3];
  r := r || public.zz_ok(n = 1 and (select situacao from public.financeiro_titulos where id = idt) = 'aberto', 'de volta a revenda: o MESMO título reabre, sem criar outro (' || n || ')');
  insert into public.fiscal_entradas_eventos (chave, tp_evento, cstat) values (k[1], '110111', '135');
  set constraints all immediate; set constraints all deferred;
  select count(*) into n from public.financeiro_titulos where chave = k[1] and situacao = 'cancelado' and cancelado_origem = 'nota';
  r := r || public.zz_ok(n = 3, 'nota cancelada na Fazenda: os 3 títulos são cancelados pelo sistema (' || n || ')');
  insert into public.fiscal_entradas_eventos (chave, tp_evento, cstat) values (k[8], '110111', '573');
  set constraints all immediate; set constraints all deferred;
  r := r || public.zz_ok((select situacao from public.financeiro_titulos where chave = k[8]) = 'aberto', 'cancelamento RECUSADO pela Fazenda não cancela o título');

  -- o XML chega depois do registro só PDF (ligado a um pedido pela E7): a nota é apagada e regravada na mesma gravação
  insert into public.compras_entregas_notas (pedido_id, chave, origem) values (ped, k[7], 'manual');
  select id into id2 from public.financeiro_titulos where chave = k[7];
  delete from public.fiscal_entradas where chave = k[7] and so_pdf;
  insert into public.fiscal_entradas (chave, emitente_cnpj, emitente_nome, numero, serie, emissao_dia, destinatario_doc, empresa, fornecedor_id, qtd_itens, autorizada)
    values (k[7], cnpjF, 'ZZ CP EMITENTE', 70007, 1, '2026-12-07', dest, 'ACN', fa, 1, true);
  insert into public.fiscal_entradas_valores (chave, valor_nf) values (k[7], 400);
  insert into public.fiscal_entradas_itens (chave, n, codigo, descricao, unidade, quantidade, cfop) values (k[7], 1, 'A', 'X', 'UN', 1, '5102');
  insert into public.fiscal_entradas_parcelas (chave, n, numero, vencimento, valor) values (k[7], 1, '001', '2026-12-17', 200), (k[7], 2, '002', '2027-01-17', 200);
  s := public.zz_t('set constraints all immediate');
  r := r || public.zz_ok(s = 'ok', 'só PDF ligado a um pedido: apagar e regravar a nota na mesma gravação passa (a ligação é conferida no fim) (' || s || ')');
  set constraints all deferred;
  r := r || public.zz_ok((select situacao = 'cancelado' and cancelado_origem = 'troca' from public.financeiro_titulos where id = id2), 'o título provisório do só PDF é trocado pelas parcelas do XML');
  select count(*) into n from public.financeiro_titulos where chave = k[7] and situacao = 'aberto' and origem = 'nota_parcela';
  r := r || public.zz_ok(n = 2, 'as 2 parcelas do XML viram títulos (' || n || ')');
  s := public.zz_del(k[7]);   -- o apagar e a conferência no mesmo bloco: se a conferência recusa, o apagar é desfeito junto
  r := r || public.zz_ok(s <> 'ok', 'apagar uma nota ligada a um pedido, sem regravar, continua recusado (' || s || ')');
  set constraints all deferred;

  -- ═══ 3) as pessoas (ZZTESTE com a aba Financeiro e "Ver valores") ═══
  update public.auth_usuarios set abas_permitidas = '["financeiro"]'::jsonb, perfil = 'Almoxarifado', ver_valores = true where id = zz;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', conta_zz), true);
  perform set_config('request.jwt.claim.sub', conta_zz, true);
  execute 'set local role authenticated';

  j := public.financeiro_titulos_ler();
  r := r || public.zz_ok((select count(*) from jsonb_array_elements(j -> 'titulos') x where x ->> 'chave' = any(k)) >= 10, 'a leitura da tela traz os títulos inventados');
  r := r || public.zz_ok((select jsonb_array_length(x -> 'pedidos') from jsonb_array_elements(j -> 'titulos') x where x ->> 'chave' = k[7] and x ->> 'situacao' = 'aberto' limit 1) = 1,
    'a leitura traz o pedido ligado à nota');
  r := r || public.zz_ok((select x -> 'historico' from jsonb_array_elements(j -> 'titulos') x limit 1) = 'null'::jsonb, 'a lista não carrega o histórico (só a janela)');

  select id into idt from public.financeiro_titulos where chave = k[2];
  s := public.zz_g(jsonb_build_object('acao', 'vencimento', 'id', idt, 'atualizado_em', '2020-01-01T00:00:00Z', 'vencimento', '2026-12-10'));
  r := r || public.zz_ok(s = 'CP004', 'carimbo antigo: alguém mexeu antes (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'vencimento', 'id', idt, 'atualizado_em', public.zz_c(idt), 'vencimento', '1999-01-01'));
  r := r || public.zz_ok(s = 'CP011', 'vencimento fora da faixa é recusado (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'vencimento', 'id', idt, 'atualizado_em', public.zz_c(idt), 'vencimento', '2026-12-10'));
  r := r || public.zz_ok(s = 'ok' and (select not vencimento_a_confirmar and vencimento = '2026-12-10' and ajustado_em is not null from public.financeiro_titulos where id = idt),
    'confirmar o vencimento provisório não pede motivo (' || s || ')');
  select id into id2 from public.financeiro_titulos where chave = k[4];
  s := public.zz_g(jsonb_build_object('acao', 'vencimento', 'id', id2, 'atualizado_em', public.zz_c(id2), 'vencimento', '2026-12-18'));
  r := r || public.zz_ok(s = 'CP013', 'mudar o vencimento que veio da nota pede motivo (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'vencimento', 'id', id2, 'atualizado_em', public.zz_c(id2), 'vencimento', '2026-12-15', 'motivo', 'boleto diz outro dia'));
  r := r || public.zz_ok(s = 'CP012', 'o mesmo dia não muda nada (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'vencimento', 'id', id2, 'atualizado_em', public.zz_c(id2), 'vencimento', '2026-12-18', 'motivo', 'boleto diz outro dia'));
  r := r || public.zz_ok(s = 'ok' and (select historico -> -1 ->> 'texto' like 'Vencimento mudado de 15/12/2026 para 18/12/2026.%' from public.financeiro_titulos where id = id2),
    'com motivo, muda e fica no histórico com o dia de antes (' || s || ')');

  select id into id3 from public.financeiro_titulos where chave = k[6];
  s := public.zz_g(jsonb_build_object('acao', 'dividir', 'id', id3, 'atualizado_em', public.zz_c(id3), 'parcelas', jsonb_build_array()));
  r := r || public.zz_ok(s = 'CP020', 'só se divide o título de nota sem parcelas (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'dividir', 'id', idt, 'atualizado_em', public.zz_c(idt), 'parcelas', jsonb_build_array(jsonb_build_object('valor', 500, 'vencimento', '2026-12-10'))));
  r := r || public.zz_ok(s = 'CP021', 'dividir pede 2 parcelas ou mais (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'dividir', 'id', idt, 'atualizado_em', public.zz_c(idt), 'parcelas',
    jsonb_build_array(jsonb_build_object('valor', 200, 'vencimento', '2026-12-10'), jsonb_build_object('valor', 0, 'vencimento', '2027-01-10'))));
  r := r || public.zz_ok(s = 'CP022', 'parcela de valor zero é recusada (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'dividir', 'id', idt, 'atualizado_em', public.zz_c(idt), 'parcelas',
    jsonb_build_array(jsonb_build_object('valor', 200, 'vencimento', '2026-12-10'), jsonb_build_object('valor', 200, 'vencimento', '2027-01-10'))));
  r := r || public.zz_ok(s = 'CP023', 'a soma das parcelas tem de ser o valor do título (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'dividir', 'id', idt, 'atualizado_em', public.zz_c(idt), 'parcelas',
    jsonb_build_array(jsonb_build_object('valor', 200.01, 'vencimento', '2026-12-10'), jsonb_build_object('valor', 299.99, 'vencimento', '2027-01-10'))));
  select count(*) into n from public.financeiro_titulos where chave = k[2] and origem = 'nota_dividida' and situacao = 'aberto';
  r := r || public.zz_ok(s = 'ok' and n = 2 and (select situacao = 'cancelado' and cancelado_origem = 'pessoa' from public.financeiro_titulos where id = idt),
    'dividido em 2: nascem 2 títulos e o original é cancelado pela pessoa (' || s || ', ' || n || ')');
  s := public.zz_t('insert into public.financeiro_titulos (empresa, origem, chave, credor_nome, vencimento, valor) values (''ACN'', ''nota_parcela'', ''x'', ''x'', current_date, 1)');
  r := r || public.zz_ok(s = '42501', 'ninguém grava título direto na tabela (' || s || ')');
  s := public.zz_t('update public.financeiro_titulos set valor = 1');
  select count(*) into n from public.financeiro_titulos where valor = 1;
  r := r || public.zz_ok(s = '42501' or n = 0, 'ninguém muda título direto na tabela (' || s || ')');
  s := public.zz_t('select public.financeiro_titulos_sincronizar(''x'')');
  r := r || public.zz_ok(s = '42501', 'o acerto das notas é interno (' || s || ')');
  execute 'reset role';

  perform public.financeiro_titulos_sincronizar(k[2]);
  select count(*) into n from public.financeiro_titulos where chave = k[2] and origem = 'nota_sem_parcela';
  r := r || public.zz_ok(n = 1, 'depois de dividido, o acerto da nota não recria o título provisório (' || n || ')');

  execute 'set local role authenticated';
  select id into id2 from public.financeiro_titulos where chave = k[2] and origem = 'nota_dividida' and parcela_n = 1;
  s := public.zz_g(jsonb_build_object('acao', 'cancelar', 'id', id2, 'atualizado_em', public.zz_c(id2), 'motivo', 'erro'));
  r := r || public.zz_ok(s = 'CP031', 'cancelar pede motivo de 5 letras (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'cancelar', 'id', id2, 'atualizado_em', public.zz_c(id2), 'motivo', 'pago no cartão'));
  r := r || public.zz_ok(s = 'ok', 'cancelar com motivo (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'reabrir', 'id', idt, 'atualizado_em', public.zz_c(idt), 'motivo', 'dividi errado'));
  r := r || public.zz_ok(s = 'CP043', 'reabrir o provisório com a divisão ainda aberta é recusado: pagaria duas vezes (' || s || ')');
  s := public.zz_g(jsonb_build_object('acao', 'reabrir', 'id', id2, 'atualizado_em', public.zz_c(id2), 'motivo', 'cancelei errado'));
  r := r || public.zz_ok(s = 'ok', 'reabrir o que a pessoa cancelou (' || s || ')');
  select id into id3 from public.financeiro_titulos where chave = k[1] and parcela_n = 2;
  s := public.zz_g(jsonb_build_object('acao', 'reabrir', 'id', id3, 'atualizado_em', public.zz_c(id3), 'motivo', 'quero reabrir'));
  r := r || public.zz_ok(s = 'CP041', 'o que o sistema cancelou pela nota não se reabre à mão (' || s || ')');
  select id into id3 from public.financeiro_titulos where chave = k[5];
  s := public.zz_g(jsonb_build_object('acao', 'cancelar', 'id', id3, 'atualizado_em', public.zz_c(id3), 'motivo', 'bonificação'));
  execute 'reset role';
  insert into public.fiscal_entradas_tipos (chave, tipo, origem) values (k[5], 'remessa_cliente', 'pessoa');
  set constraints all immediate; set constraints all deferred;
  execute 'set local role authenticated';
  s := public.zz_g(jsonb_build_object('acao', 'reabrir', 'id', id3, 'atualizado_em', public.zz_c(id3), 'motivo', 'quero pagar'));
  r := r || public.zz_ok(s = 'CP044', 'não se reabre título de nota que não se paga (remessa) (' || s || ')');

  -- ═══ 4) quem não pode ═══
  execute 'reset role';
  update public.auth_usuarios set ver_valores = false where id = zz;
  execute 'set local role authenticated';
  s := public.zz_g(jsonb_build_object('acao', 'cancelar', 'id', id2, 'atualizado_em', public.zz_c(id2), 'motivo', 'sem valores'));
  r := r || public.zz_ok(s = 'CP001', 'com a aba Financeiro mas sem "Ver valores" não grava (' || s || ')');
  select count(*) into n from public.financeiro_titulos;
  r := r || public.zz_ok(n = 0, 'e não lê nenhum título (' || n || ')');
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["logistica"]'::jsonb, ver_valores = true where id = zz;
  execute 'set local role authenticated';
  select count(*) into n from public.financeiro_titulos;
  r := r || public.zz_ok(n = 0, 'sem a aba Financeiro não lê nenhum título (' || n || ')');
  j := public.financeiro_titulos_ler();
  r := r || public.zz_ok(jsonb_array_length(j -> 'titulos') = 0, 'e a leitura da tela volta vazia');
  s := public.zz_t('select public.financeiro_titulos_refazer()');
  r := r || public.zz_ok(s = 'CP001', 'nem refaz o acerto das notas (' || s || ')');
  execute 'reset role';

  raise exception E'TESTE P1 (tudo desfeito)\n%', r;
end $teste$;
