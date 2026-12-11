-- Teste de financeiro_titulos_p4.sql (P4 das contas a pagar, 11/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE P4").
-- Antes de aplicar a P4: rode numa transação só "begin; set local lock_timeout = '3s'; <financeiro_titulos_p4.sql inteiro> <este arquivo> rollback;".
-- Depois de aplicada, rode só este arquivo. Pedidos de terceiro, conta bancária, conhecimentos de frete (chaves 4226129988877…) e viagens são INVENTADOS (ZZ…);
-- as gravações rodam como a conta de teste ZZTESTE. O pagamento é simulado direto na tabela (a porta de gravação, com a aprovação por outra pessoa, já é testada na P2):
-- o que se prova aqui é o que os gatilhos fazem com ele. Qualquer linha com "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; s text; j jsonb; lin jsonb; n int; v_t uuid; v_t2 uuid; v_t3 uuid; v_carimbo text; v_num text; v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  conta_zz constant text := 'cf31bc23-b910-4ea5-9056-a6cb2427fad7';
  cb uuid := gen_random_uuid(); g1 uuid := gen_random_uuid(); g2 uuid := gen_random_uuid(); g3 uuid := gen_random_uuid(); g4 uuid := gen_random_uuid(); g5 uuid := gen_random_uuid();
  vg1 uuid := gen_random_uuid(); vg2 uuid := gen_random_uuid();
  ch1 constant text := '42261299888777000166570010000123451123456789';
  ch2 constant text := '42261299888777000166570010000123461123456789';
  ch3 constant text := '42261299888777000166570010000123471123456789';
  cnpj_acn text; cte jsonb; notas_abertos_antes int;
begin
  if length(ch1) <> 44 or length(ch2) <> 44 or length(ch3) <> 44 then raise exception 'chave de teste com tamanho errado'; end if;
  execute $f$ create function public.zz_ok(ok boolean, msg text) returns text language sql as $b$ select case when coalesce(ok, false) then 'OK    ' else '<< FALHA ' end || msg || E'\n' $b$ $f$;
  execute $f$ create function public.zz_mv(i uuid, de text, para text, d jsonb) returns text language plpgsql as $b$ begin perform public.terceiros_pagamento_mover(i, de, para, d); return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_tg(p jsonb) returns text language plpgsql as $b$ begin perform public.financeiro_titulo_gravar(p); return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_perfil(p text) returns void language sql security definer as $b$ update public.auth_usuarios set perfil = p where id = 'c399c9dc-db94-47c4-8943-5ef20aa2125d' $b$ $f$;
  execute $f$ create function public.zz_t(j jsonb, i uuid) returns jsonb language sql as $b$ select x from jsonb_array_elements(j -> 'titulos') x where (x ->> 'id')::uuid = i limit 1 $b$ $f$;
  execute $f$ create function public.zz_carimbo(i uuid) returns text language sql security definer as $b$ select atualizado_em::text from public.financeiro_titulos where id = i $b$ $f$;

  -- ═══ 0) a passagem dos pedidos programados (dados reais, dentro desta transação) ═══
  r := r || public.zz_ok(not exists (select 1 from public.terceiros_pagamentos where status = 'programado' and titulo_id is null and empresa is not null),
    'nenhum pedido programado com empresa ficou sem título');
  r := r || public.zz_ok(not exists (select 1 from public.terceiros_pagamentos g where g.status = 'aceito'
      and not exists (select 1 from public.financeiro_titulos t where t.id = g.titulo_id and t.origem = 'terceiro' and t.situacao = 'aberto' and t.programado_para is null and t.valor = g.valor and t.empresa = g.empresa)),
    'cada pedido aceito tem o seu título "A pagar", com o mesmo valor e a mesma empresa, fora da programação');
  r := r || public.zz_ok((select count(*) from public.terceiros_pagamentos where status = 'pago' and titulo_id is not null) = 0, 'os pedidos já pagos continuam sem título');
  select string_agg(numero || '=' || status, ' ' order by numero) into s from public.terceiros_pagamentos where numero in ('PT-00009', 'PT-00010', 'PT-00011');
  r := r || public.zz_ok(true, 'situação dos três pedidos que estavam abertos: ' || coalesce(s, 'nenhum'));
  select count(*) into notas_abertos_antes from public.financeiro_titulos where origem like 'nota%' and situacao = 'aberto';

  -- ═══ o mundo de mentira ═══
  select regexp_replace(cnpj, '\D', '', 'g') into cnpj_acn from public.fiscal_emitentes where codigo = 'ACN';
  insert into public.contas_bancarias (id, empresa, apelido, banco_nome, tipo, ativo) values (cb, 'ACN', 'ZZ conta P4', 'ZZ banco', 'corrente', true);
  -- número próprio (ZZ-PT-…): a sequência dos PT não volta atrás com o desfazer, e o teste não pode deixar buraco na numeração real
  insert into public.terceiros_pagamentos (id, numero, favorecido, documento, valor, vencimento, nota_fiscal, solicitante_nome) values
    (g1, 'ZZ-PT-1', 'ZZ PRESTADOR P4', '11222333000181', 150, '2027-03-10', '77', 'ZZ'),
    (g2, 'ZZ-PT-2', 'ZZ PRESTADOR DOIS', null, 80, '2027-03-15', null, 'ZZ'),
    (g3, 'ZZ-PT-3', 'ZZ SEM VENCIMENTO', null, 60, null, null, 'ZZ'),
    (g4, 'ZZ-PT-4', 'ZZ VENCIMENTO ANTIGO', null, 70, '2026-11-20', null, 'ZZ');
  insert into public.terceiros_pagamentos (id, numero, favorecido, valor, vencimento, status, pago_em, solicitante_nome) values (g5, 'ZZ-PT-5', 'ZZ PAGO ANTIGO', 90, '2026-12-02', 'pago', '2026-12-02', 'ZZ');
  update public.auth_usuarios set abas_permitidas = '["financeiro", "fiscal", "compras"]'::jsonb, perfil = 'Almoxarifado', ver_valores = true where id = zz;
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', conta_zz), true);
  perform set_config('request.jwt.claim.sub', conta_zz, true);
  execute 'set local role authenticated';

  -- ═══ 1) pagamento de terceiro: aceitar cria o título ═══
  s := public.zz_mv(g1, 'solicitado', 'aceito', '{}'::jsonb);
  r := r || public.zz_ok(s = 'TP006', 'aceitar sem dizer quem paga é recusado (' || s || ')');
  s := public.zz_mv(g1, 'solicitado', 'programado', '{"programado_para":"2027-03-01","empresa":"ACN"}'::jsonb);
  r := r || public.zz_ok(s = 'TP003', 'o quadro não programa mais (' || s || ')');
  s := public.zz_mv(g1, 'solicitado', 'pago', '{"empresa":"ACN"}'::jsonb);
  r := r || public.zz_ok(s = 'TP003', 'nem marca como pago (' || s || ')');
  j := public.terceiros_pagamento_mover(g1, 'solicitado', 'aceito', '{"empresa":"ACN"}'::jsonb);
  v_t := (j ->> 'titulo_id')::uuid;
  r := r || public.zz_ok(j ->> 'status' = 'aceito' and v_t is not null and j ->> 'titulo_numero' like 'TP-%' and j ->> 'empresa' = 'ACN', 'aceitar com a empresa leva o pedido a "aceito" e liga o título');
  lin := public.zz_t(public.financeiro_titulos_ler(array[v_t]), v_t);
  r := r || public.zz_ok(lin ->> 'origem' = 'terceiro' and (lin ->> 'valor')::numeric = 150 and lin ->> 'vencimento' = '2027-03-10' and not (lin ->> 'vencimento_a_confirmar')::boolean
    and lin ->> 'credor_nome' = 'ZZ PRESTADOR P4' and lin ->> 'credor_doc' = '11222333000181' and lin ->> 'empresa' = 'ACN' and lin ->> 'situacao' = 'aberto'
    and lin ->> 'descricao' = 'Pagamento de terceiro ZZ-PT-1 · NF 77' and lin -> 'pedido_terceiro' ->> 'id' = g1::text and lin -> 'pedido_terceiro' -> 'servicos' is not null,
    'o título tem o valor, o vencimento, o favorecido, a empresa e a ligação com o pedido');
  s := public.zz_mv(g1, 'aceito', 'programado', '{"programado_para":"2027-03-01"}'::jsonb);
  r := r || public.zz_ok(s = 'TP008', 'com título, o quadro não programa (' || s || ')');
  s := public.zz_mv(g1, 'aceito', 'solicitado', '{}'::jsonb);
  r := r || public.zz_ok(s = 'TP008', 'nem volta o pedido para Solicitado (' || s || ')');

  -- ═══ 2) o pedido acompanha o título ═══
  s := public.zz_tg(jsonb_build_object('acao', 'programar', 'id', v_t, 'atualizado_em', public.zz_carimbo(v_t), 'programado_para', '2027-03-01', 'conta_id', cb));
  select status || '@' || coalesce(programado_para::text, '-') into s from public.terceiros_pagamentos where id = g1;
  r := r || public.zz_ok(s = 'programado@2027-03-01', 'programar o título leva o pedido a "programado" com o dia (' || s || ')');
  s := public.zz_mv(g1, 'programado', 'devolvido', '{"motivo":"ZZ motivo do teste"}'::jsonb);
  r := r || public.zz_ok(s = 'TP007', 'não se devolve pelo quadro com o título programado (' || s || ')');
  s := public.zz_tg(jsonb_build_object('acao', 'desprogramar', 'id', v_t, 'atualizado_em', public.zz_carimbo(v_t)));
  select status || '@' || coalesce(programado_para::text, '-') into s from public.terceiros_pagamentos where id = g1;
  r := r || public.zz_ok(s = 'aceito@-', 'tirar da programação volta o pedido a "aceito" (' || s || ')');
  execute 'reset role';
  update public.financeiro_titulos set programado_para = '2027-03-01', programado_conta_id = cb, aprovado_em = now(), aprovado_por_id = zz, situacao = 'pago', pago_em = v_hoje,
         pago_conta_id = cb, valor_pago = 150, comprovante = 'privado:contas-a-pagar/' || v_t::text || '/zz.pdf', baixa_em = now(), baixa_por_id = zz where id = v_t;
  execute 'set local role authenticated';
  select status || '@' || coalesce(pago_em::text, '-') || '@' || coalesce(pago_por, '-') into s from public.terceiros_pagamentos where id = g1;
  r := r || public.zz_ok(s like 'pago@' || v_hoje::text || '@%' and s not like '%@-', 'a baixa do título leva o pedido a "pago", com o dia e quem pagou (' || s || ')');
  perform public.zz_perfil('Admin');
  s := public.zz_tg(jsonb_build_object('acao', 'estornar', 'id', v_t, 'atualizado_em', public.zz_carimbo(v_t), 'motivo', 'ZZ estorno do teste'));
  perform public.zz_perfil('Almoxarifado');
  select status || '@' || coalesce(pago_em::text, '-') into s from public.terceiros_pagamentos where id = g1;
  r := r || public.zz_ok(s = 'aceito@-', 'estornar a baixa volta o pedido a "aceito" (' || s || ')');
  s := public.zz_mv(g1, 'aceito', 'devolvido', '{"motivo":"x"}'::jsonb);
  r := r || public.zz_ok(s = 'TP004', 'devolver pede o motivo (' || s || ')');
  s := public.zz_mv(g1, 'aceito', 'devolvido', '{"motivo":"ZZ faltou a nota fiscal"}'::jsonb);
  select status || '@' || coalesce(motivo_retorno, '-') into s from public.terceiros_pagamentos where id = g1;
  r := r || public.zz_ok(s = 'devolvido@ZZ faltou a nota fiscal', 'devolver pelo quadro devolve o pedido, com o motivo (' || s || ')');
  select situacao || '@' || coalesce(cancelado_origem, '-') into s from public.financeiro_titulos where id = v_t;
  r := r || public.zz_ok(s = 'cancelado@pessoa', 'e cancela o título, como cancelado por uma pessoa (' || s || ')');
  s := public.zz_tg(jsonb_build_object('acao', 'reabrir', 'id', v_t, 'atualizado_em', public.zz_carimbo(v_t), 'motivo', 'ZZ reabrir do teste'));
  r := r || public.zz_ok(s = 'CP045', 'o título do pedido devolvido não se reabre: pede-se de novo (' || s || ')');

  j := public.terceiros_pagamento_mover(g2, 'solicitado', 'em_analise', '{}'::jsonb);
  j := public.terceiros_pagamento_mover(g2, 'em_analise', 'aceito', '{"empresa":"DETECH"}'::jsonb);
  v_t2 := (j ->> 'titulo_id')::uuid;
  s := public.zz_tg(jsonb_build_object('acao', 'cancelar', 'id', v_t2, 'atualizado_em', public.zz_carimbo(v_t2), 'motivo', 'ZZ cancelado nas contas'));
  select status || '@' || coalesce(motivo_retorno, '-') || '@' || coalesce(empresa, '-') into s from public.terceiros_pagamentos where id = g2;
  r := r || public.zz_ok(s = 'devolvido@ZZ cancelado nas contas@DETECH', 'cancelar o título nas Contas a pagar devolve o pedido, com o motivo (' || s || ')');

  j := public.terceiros_pagamento_mover(g3, 'solicitado', 'aceito', '{"empresa":"ACN"}'::jsonb);
  select vencimento || '@' || vencimento_a_confirmar into s from public.financeiro_titulos where id = (j ->> 'titulo_id')::uuid;
  r := r || public.zz_ok(s = v_hoje::text || '@true', 'pedido sem vencimento: o título vence hoje, "a confirmar" (' || s || ')');
  j := public.terceiros_pagamento_mover(g4, 'solicitado', 'aceito', '{"empresa":"ACN"}'::jsonb);
  select vencimento || '@' || vencimento_a_confirmar || '@' || vencimento_original || '@' || antes_do_inicio into s from public.financeiro_titulos where id = (j ->> 'titulo_id')::uuid;
  r := r || public.zz_ok(s = v_hoje::text || '@true@2026-11-20@false', 'pedido com vencimento de antes de 01/12: vence hoje, "a confirmar", guarda o original (' || s || ')');

  s := public.zz_mv(g5, 'pago', 'programado', '{"motivo":"ZZ reabrir antigo"}'::jsonb);
  r := r || public.zz_ok(s = 'TP003', 'o pago de antes não volta para Programado (' || s || ')');
  s := public.zz_mv(g5, 'pago', 'em_analise', '{"motivo":"ZZ reabrir antigo"}'::jsonb);
  select status into v_num from public.terceiros_pagamentos where id = g5;
  r := r || public.zz_ok(s = 'ok' and v_num = 'em_analise', 'o pago de antes, sem título, reabre para Em análise com o motivo (' || s || ', ' || v_num || ')');
  execute 'reset role';
  update public.auth_usuarios set ver_valores = false where id = zz;
  execute 'set local role authenticated';
  s := public.zz_mv(g5, 'em_analise', 'aceito', '{"empresa":"ACN"}'::jsonb);
  r := r || public.zz_ok(s = 'TP009', 'sem "Ver valores" não se aceita (' || s || ')');
  execute 'reset role';
  update public.auth_usuarios set ver_valores = true where id = zz;
  execute 'set local role authenticated';

  -- ═══ 3) conhecimento de frete (CT-e) ═══
  cte := jsonb_build_object('chave', ch1, 'emitente_cnpj', '99888777000166', 'emitente_nome', 'ZZ TRANSPORTES P4', 'emitente_uf', 'SC', 'modelo', '57', 'serie', '1', 'numero', '12345',
    'emissao_dia', '2026-12-05', 'tp_cte', '0', 'natureza', 'ZZ frete', 'cfop', '5353', 'tomador_doc', cnpj_acn, 'tomador_nome', 'ACN', 'tomador_papel', 'remetente',
    'partes', jsonb_build_array(cnpj_acn), 'nfe_chaves', '[]'::jsonb, 'autorizada', true, 'cstat', '100', 'bloqueios', 0, 'alertas', 0, 'regras', '[]'::jsonb,
    'arquivo', 'zz1.xml', 'valores', jsonb_build_object('valor_prestacao', 300, 'valor_receber', 300), 'xml', '<cteProc>zz1</cteProc>',
    'parcelas', jsonb_build_array(jsonb_build_object('numero', '001', 'vencimento', '2027-01-10', 'valor', 100), jsonb_build_object('numero', '002', 'vencimento', '2027-02-10', 'valor', 200)));
  execute 'set constraints all deferred';
  j := public.fiscal_cte_guardar(jsonb_build_array(cte), '[]'::jsonb);
  execute 'set constraints all immediate';
  r := r || public.zz_ok((select count(*) from public.fiscal_ctes_parcelas where chave = ch1) = 2, 'guardar o CT-e guarda as duas parcelas do XML');
  select string_agg(origem || ':' || vencimento || '=' || valor || '#' || parcela_n || '/' || parcelas_total, ' ' order by parcela_n) into s
    from public.financeiro_titulos where chave = ch1 and situacao = 'aberto';
  r := r || public.zz_ok(s = 'cte_parcela:2027-01-10=100.00#1/2 cte_parcela:2027-02-10=200.00#2/2', 'um título por parcela do CT-e pago por nós (' || coalesce(s, 'nenhum') || ')');
  select id into v_t3 from public.financeiro_titulos where chave = ch1 and parcela_n = 1;
  lin := public.zz_t(public.financeiro_titulos_ler(array[v_t3]), v_t3);
  r := r || public.zz_ok(lin ->> 'credor_nome' = 'ZZ TRANSPORTES P4' and lin ->> 'empresa' = 'ACN' and lin ->> 'nota_numero' = '12345' and lin -> 'cte' ->> 'numero' = '12345'
    and (lin -> 'cte' ->> 'valor_prestacao')::numeric = 300, 'o título do frete tem a transportadora, a empresa e o CT-e na leitura');

  execute 'set constraints all deferred';
  j := public.fiscal_cte_guardar(jsonb_build_array(cte || jsonb_build_object('chave', ch2, 'numero', '12346', 'arquivo', 'zz2.xml', 'xml', '<cteProc>zz2</cteProc>',
    'valores', jsonb_build_object('valor_prestacao', 250, 'valor_receber', 240), 'parcelas', '[]'::jsonb)), '[]'::jsonb);
  execute 'set constraints all immediate';
  select string_agg(origem || ':' || vencimento || '=' || valor || '@' || vencimento_a_confirmar, ' ') into s from public.financeiro_titulos where chave = ch2 and situacao = 'aberto';
  r := r || public.zz_ok(s = 'cte_sem_parcela:2026-12-05=240.00@true', 'CT-e sem parcelas: um título com o valor a receber, vencimento a confirmar (' || coalesce(s, 'nenhum') || ')');
  select id into v_t3 from public.financeiro_titulos where chave = ch2 and situacao = 'aberto';
  s := public.zz_tg(jsonb_build_object('acao', 'dividir', 'id', v_t3, 'atualizado_em', public.zz_carimbo(v_t3),
    'parcelas', jsonb_build_array(jsonb_build_object('valor', '120.00', 'vencimento', '2027-01-05'), jsonb_build_object('valor', '120.00', 'vencimento', '2027-02-05'))));
  select string_agg(origem || '=' || valor, ' ' order by parcela_n) into v_num from public.financeiro_titulos where chave = ch2 and situacao = 'aberto';
  r := r || public.zz_ok(s = 'ok' and v_num = 'cte_dividida=120.00 cte_dividida=120.00', 'o título do CT-e sem parcelas se divide (' || s || ', ' || coalesce(v_num, '-') || ')');

  execute 'set constraints all deferred';
  j := public.fiscal_cte_guardar(jsonb_build_array(cte || jsonb_build_object('chave', ch3, 'numero', '12347', 'arquivo', 'zz3.xml', 'xml', '<cteProc>zz3</cteProc>',
    'tomador_doc', '11222333000181', 'tomador_nome', 'ZZ CLIENTE', 'tomador_papel', 'destinatario', 'parcelas', '[]'::jsonb)), '[]'::jsonb);
  execute 'set constraints all immediate';
  r := r || public.zz_ok((select pago_por_nos from public.fiscal_ctes where chave = ch3) = false and not exists (select 1 from public.financeiro_titulos where chave = ch3),
    'o frete pago pelo outro lado não vira título');

  execute 'set constraints all deferred';
  j := public.fiscal_cte_guardar('[]'::jsonb, jsonb_build_array(jsonb_build_object('chave', ch1, 'tp_evento', '110111', 'sequencia', '1', 'data_dia', '2026-12-06', 'texto', 'Cancelamento',
    'cstat', '135', 'arquivo', 'zzev.xml', 'xml', '<procEventoCTe>zz</procEventoCTe>')));
  execute 'set constraints all immediate';
  select string_agg(situacao || '@' || coalesce(cancelado_origem, '-'), ' ') into s from public.financeiro_titulos where chave = ch1;
  r := r || public.zz_ok(s = 'cancelado@cte cancelado@cte', 'o cancelamento do CT-e na Fazenda cancela os títulos dele (' || coalesce(s, '-') || ')');
  select id into v_t3 from public.financeiro_titulos where chave = ch1 and parcela_n = 1;
  s := public.zz_tg(jsonb_build_object('acao', 'reabrir', 'id', v_t3, 'atualizado_em', public.zz_carimbo(v_t3), 'motivo', 'ZZ reabrir do teste'));
  r := r || public.zz_ok(s = 'CP041', 'o título cancelado pelo sistema por causa do CT-e não se reabre à mão (' || s || ')');

  -- ═══ 4) verba de viagem ═══
  insert into public.viagens (id, titulo, status, verba_total, verba_empresa, data_saida, equipe)
  values (vg1, 'ZZTESTE-P4 viagem', 'provisionamento', 500, 'ACN', '2027-02-10', '[{"nome":"ZZ JOAO"},{"nome":"ZZ MARIA"}]'::jsonb);
  r := r || public.zz_ok(not exists (select 1 from public.financeiro_titulos where chave = 'viagem:' || vg1::text), 'viagem com verba, ainda não liberada: sem título');
  update public.viagens set verba_liberada_em = now(), verba_liberada_valor = 500, verba_liberada_por = 'ZZ' where id = vg1;
  select id into v_t from public.financeiro_titulos where chave = 'viagem:' || vg1::text and situacao = 'aberto';
  lin := public.zz_t(public.financeiro_titulos_ler(array[v_t]), v_t);
  r := r || public.zz_ok(lin ->> 'origem' = 'viagem_verba' and (lin ->> 'valor')::numeric = 500 and lin ->> 'vencimento' = '2027-02-10' and lin ->> 'credor_nome' = 'ZZ JOAO, ZZ MARIA'
    and lin ->> 'empresa' = 'ACN' and lin -> 'viagem' ->> 'titulo' = 'ZZTESTE-P4 viagem', 'liberar a verba cria o título: valor, dia da saída, equipe, empresa');
  update public.viagens set data_saida = '2027-02-12' where id = vg1;
  select id || '@' || vencimento into s from public.financeiro_titulos where chave = 'viagem:' || vg1::text and situacao = 'aberto';
  r := r || public.zz_ok(s = v_t::text || '@2027-02-12', 'mudar o dia da saída muda o vencimento do mesmo título');
  s := public.zz_tg(jsonb_build_object('acao', 'cancelar', 'id', v_t, 'atualizado_em', public.zz_carimbo(v_t), 'motivo', 'ZZ cancelar verba'));
  r := r || public.zz_ok(s = 'CP033', 'o título da verba não se cancela à mão (' || s || ')');
  update public.viagens set verba_total = 600 where id = vg1;
  select situacao || '@' || coalesce(cancelado_origem, '-') into s from public.financeiro_titulos where id = v_t;
  r := r || public.zz_ok(s = 'cancelado@viagem' and not exists (select 1 from public.financeiro_titulos where chave = 'viagem:' || vg1::text and situacao = 'aberto'),
    'mudar a verba depois da liberação cancela o título e não cria outro (' || s || ')');
  update public.viagens set verba_liberada_em = now() + interval '1 second', verba_liberada_valor = 600 where id = vg1;
  select id into v_t2 from public.financeiro_titulos where chave = 'viagem:' || vg1::text and situacao = 'aberto';
  r := r || public.zz_ok(v_t2 is not null and v_t2 <> v_t and (select valor from public.financeiro_titulos where id = v_t2) = 600, 'liberar de novo cria um título novo com a verba nova');
  update public.viagens set status = 'nao_aprovada' where id = vg1;
  r := r || public.zz_ok((select situacao from public.financeiro_titulos where id = v_t2) = 'cancelado', 'a viagem que sai do provisionamento cancela o título');
  update public.viagens set status = 'provisionamento' where id = vg1;
  r := r || public.zz_ok((select situacao from public.financeiro_titulos where id = v_t2) = 'aberto', 'voltando ao provisionamento, o mesmo título reabre sozinho');
  execute 'reset role';
  update public.financeiro_titulos set programado_para = '2027-02-12', programado_conta_id = cb, aprovado_em = now(), aprovado_por_id = zz, situacao = 'pago', pago_em = v_hoje,
         pago_conta_id = cb, valor_pago = 600, comprovante = 'privado:contas-a-pagar/' || v_t2::text || '/zz.pdf', baixa_em = now(), baixa_por_id = zz where id = v_t2;
  execute 'set local role authenticated';
  update public.viagens set verba_total = 800, verba_liberada_em = now() + interval '2 second', verba_liberada_valor = 800 where id = vg1;
  select string_agg(situacao || '=' || valor, ' ' order by criado_em) into s from public.financeiro_titulos where chave = 'viagem:' || vg1::text and situacao <> 'cancelado';
  r := r || public.zz_ok(s = 'pago=600.00 aberto=200.00', 'verba aumentada depois de paga: o título novo é só a diferença (' || coalesce(s, '-') || ')');
  j := public.viagem_titulos_da_verba(vg1);
  r := r || public.zz_ok(jsonb_array_length(j) = 3 and j -> 0 ->> 'numero' like 'TP-%', 'a viagem lê os títulos da verba dela (' || jsonb_array_length(j) || ')');

  insert into public.viagens (id, titulo, status, verba_total, verba_empresa, data_saida, verba_liberada_em, verba_liberada_valor, verba_liberada_por)
  values (vg2, 'ZZTESTE-P4 viagem antiga', 'provisionamento', 300, 'ACN', '2027-02-20', now() - interval '1 day', 300, 'ZZ');
  update public.viagens set data_saida = '2027-02-21', titulo = 'ZZTESTE-P4 viagem antiga (mudou)' where id = vg2;
  r := r || public.zz_ok(not exists (select 1 from public.financeiro_titulos where chave = 'viagem:' || vg2::text), 'viagem liberada antes da P4 não ganha título num acerto qualquer');

  -- ═══ 5) a conferência geral ═══
  j := public.financeiro_titulos_refazer();
  r := r || public.zz_ok((j ->> 'ctes')::int >= 3 and (j ->> 'viagens')::int >= 1, 'o "Conferir com as notas" passa também pelos CT-e e pelas viagens (' || j::text || ')');
  r := r || public.zz_ok((select count(*) from public.financeiro_titulos where chave = 'viagem:' || vg1::text and situacao = 'aberto') = 1
    and (select count(*) from public.financeiro_titulos where chave = ch2 and situacao = 'aberto') = 2, 'e não muda nada que já estava certo');
  r := r || public.zz_ok((select count(*) from public.financeiro_titulos where origem like 'nota%' and situacao = 'aberto') = notas_abertos_antes, 'os títulos de nota em aberto não mudaram');

  raise exception E'TESTE P4 (tudo desfeito)\n%\n%', r, coalesce(current_setting('zz.ensaio', true), '(o ensaio de custo não rodou junto)');
end
$teste$;
