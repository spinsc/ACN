-- Teste de financeiro_previsoes_p3a.sql (P3a das contas a pagar, 10/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE P3A").
-- Pedidos, cotações, entregas e a nota são INVENTADOS (PC-99903 comprado com dois fornecedores, PC-99904 recebido em dezembro, PC-99905 recebido em novembro).
-- As leituras e gravações rodam como a conta de teste ZZTESTE. Qualquer linha com "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; s text; j jsonb; lin jsonb; n int; v_id uuid;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  conta_zz constant text := 'cf31bc23-b910-4ea5-9056-a6cb2427fad7';
  p3 uuid := gen_random_uuid(); p4 uuid := gen_random_uuid(); p5 uuid := gen_random_uuid();
  ca uuid := gen_random_uuid(); cb uuid := gen_random_uuid(); c4 uuid := gen_random_uuid(); c5 uuid := gen_random_uuid();
  k constant text := repeat('6', 40) || '0001';
  dest text := (select regexp_replace(cnpj, '\D', '', 'g') from public.fiscal_emitentes where codigo = 'ACN');
  antes int;
begin
  execute $f$ create function public.zz_ok(ok boolean, msg text) returns text language sql as $b$ select case when ok then 'OK    ' else '<< FALHA ' end || msg || E'\n' $b$ $f$;
  execute $f$ create function public.zz_d(p jsonb) returns text language plpgsql as $b$ begin perform public.financeiro_previsao_dispensar(p); return 'ok'; exception when others then return sqlstate; end $b$ $f$;
  execute $f$ create function public.zz_linha(j jsonb, ped uuid, cot uuid) returns jsonb language sql as $b$
    select x from jsonb_array_elements(j -> 'previsoes') x where (x ->> 'pedido_id')::uuid = ped and (x ->> 'cotacao_id')::uuid is not distinct from cot limit 1 $b$ $f$;

  -- ═══ os pedidos de mentira ═══
  insert into public.pcp_pedidos_compra (id, numero_pedido, numero_oc, status_compra, empresa, fornecedor, descricao_material, itens, vencedoras, data_prevista_recebimento, centro_custo) values
    (p3, 'PC-99903', 'OC-ZZ-P3A', 'Comprado', 'ACN', 'ZZ A', 'ZZ pedido de dois fornecedores',
       jsonb_build_array(jsonb_build_object('nome', 'ITEM A', 'quantidade', 1), jsonb_build_object('nome', 'ITEM B', 'quantidade', 1)),
       jsonb_build_array(jsonb_build_object('cotacao_id', ca, 'itens', jsonb_build_array(0)), jsonb_build_object('cotacao_id', cb, 'itens', jsonb_build_array(1))), '2026-12-20T12:00:00Z', 'ZZ CENTRO'),
    (p4, 'PC-99904', 'OC-ZZ-P3B', 'Recebido', null, 'ZZ C', 'ZZ pedido recebido em dezembro', jsonb_build_array(jsonb_build_object('nome', 'ITEM C', 'quantidade', 1)), null, null, null),
    (p5, 'PC-99905', 'OC-ZZ-P3C', 'Recebido', 'ACN', 'ZZ D', 'ZZ pedido recebido em novembro', jsonb_build_array(jsonb_build_object('nome', 'ITEM D', 'quantidade', 1)), null, null, null);
  insert into public.pcp_cotacoes_fornecedores (id, pedido_id, fornecedor_nome, valor, frete_tipo, frete_valor, condicao_pagamento) values
    (ca, p3, 'ZZ A', 1000, 'gratis', null, '28/56 dd'),
    (cb, p3, 'ZZ B', 550, 'pago', 50, null),
    (c4, p4, 'ZZ C', 300, 'gratis', null, ' 30 dd '),
    (c5, p5, 'ZZ D', 999, 'gratis', null, 'a vista');
  update public.pcp_pedidos_compra set data_recebimento_real = '2026-12-06T15:00:00Z', vencedora_id = c4 where id = p4;
  update public.pcp_pedidos_compra set data_recebimento_real = '2026-11-20T15:00:00Z', vencedora_id = c5 where id = p5;
  insert into public.compras_entregas (pedido_id, cotacao_id, fornecedor, data_prevista) values (p3, ca, 'ZZ A', '2026-12-18'), (p3, cb, 'ZZ B', '2026-12-22');

  update public.auth_usuarios set ver_valores = true where id = zz;   -- a conta de teste não vê valores; aqui precisa (tudo é desfeito no fim)
  perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', conta_zz), true);
  perform set_config('request.jwt.claim.sub', conta_zz, true);
  execute 'set local role authenticated';

  -- ═══ 1) a leitura ═══
  j := public.financeiro_previsoes_ler();
  r := r || public.zz_ok((j ->> 'pode')::boolean and j ->> 'inicio' = '2026-12-01' and jsonb_typeof(j -> 'previsoes') = 'array', 'quem vê as contas a pagar lê as previsões');
  lin := public.zz_linha(j, p3, ca);
  r := r || public.zz_ok(lin is not null and (lin ->> 'valor')::numeric = 1000 and lin ->> 'condicao' = '28/56 dd' and lin ->> 'data_prevista' = '2026-12-18' and lin ->> 'data_recebimento' is null
    and lin ->> 'status_compra' = 'Comprado' and lin ->> 'empresa' = 'ACN' and lin ->> 'centro_custo' = 'ZZ CENTRO', 'o pedido comprado entra por fornecedor, com o valor, a condição e o dia previsto DELE');
  lin := public.zz_linha(j, p3, cb);
  r := r || public.zz_ok(lin is not null and (lin ->> 'valor')::numeric = 500 and lin ->> 'condicao' is null and lin ->> 'data_prevista' = '2026-12-22', 'o segundo fornecedor tem a sua linha, sem o frete cobrado à parte e sem condição');
  lin := public.zz_linha(j, p4, c4);
  r := r || public.zz_ok(lin is not null and lin ->> 'data_recebimento' = '2026-12-06' and lin ->> 'condicao' = '30 dd' and lin ->> 'empresa' is null, 'o recebido em dezembro entra com o dia do recebimento; condição sem espaços; sem empresa vem nula (nunca ACN)');
  r := r || public.zz_ok(public.zz_linha(j, p5, c5) is null, 'o recebido antes de 01/12 não entra (o Focco pagou)');

  -- ═══ 2) a nota ligada tira a previsão; cancelada na Fazenda, a previsão volta ═══
  execute 'reset role';
  insert into public.fiscal_entradas (chave, emitente_cnpj, emitente_nome, numero, serie, emissao_dia, destinatario_doc, empresa, qtd_itens, autorizada, so_pdf)
    values (k, '99999999000166', 'ZZ C', 90001, 1, '2026-12-06', dest, 'ACN', 1, true, false);
  insert into public.compras_entregas_notas (pedido_id, cotacao_id, chave, origem) values (p4, c4, k, 'manual');
  execute 'set local role authenticated';
  j := public.financeiro_previsoes_ler();
  r := r || public.zz_ok(public.zz_linha(j, p4, c4) is null and public.zz_linha(j, p3, ca) is not null, 'a nota ligada ao fornecedor tira a previsão dele (e só dele)');
  execute 'reset role';
  insert into public.fiscal_entradas_eventos (chave, tp_evento, cstat) values (k, '110111', '135');
  execute 'set local role authenticated';
  j := public.financeiro_previsoes_ler();
  r := r || public.zz_ok(public.zz_linha(j, p4, c4) is not null, 'a nota ligada que foi cancelada na Fazenda não vale: a previsão volta');
  execute 'reset role';
  update public.compras_entregas_notas set desligada_em = clock_timestamp(), desligada_motivo = 'teste zz' where chave = k;
  execute 'set local role authenticated';

  -- ═══ 3) dispensar e voltar a prever ═══
  s := public.zz_d(jsonb_build_object('acao', 'dispensar', 'pedido_id', p3, 'cotacao_id', cb, 'motivo', 'abc'));
  r := r || public.zz_ok(s = 'PV002', 'dispensar sem motivo de 5 letras é recusado (' || s || ')');
  s := public.zz_d(jsonb_build_object('acao', 'dispensar', 'pedido_id', gen_random_uuid(), 'cotacao_id', cb, 'motivo', 'pedido que não existe'));
  r := r || public.zz_ok(s = 'PV003', 'pedido que não existe é recusado (' || s || ')');
  antes := (select count(*) from public.financeiro_previsoes_dispensas);
  s := public.zz_d(jsonb_build_object('acao', 'dispensar', 'pedido_id', p3, 'cotacao_id', cb, 'motivo', 'pago no cartão pelo Compras'));
  r := r || public.zz_ok(s = 'ok' and (select count(*) from public.financeiro_previsoes_dispensas) = antes + 1, 'dispensar com motivo grava a dispensa');
  j := public.financeiro_previsoes_ler();
  lin := public.zz_linha(j, p3, cb);
  r := r || public.zz_ok(lin -> 'dispensa' ->> 'motivo' = 'pago no cartão pelo Compras' and lin -> 'dispensa' ->> 'por' is not null and public.zz_linha(j, p3, ca) -> 'dispensa' = 'null'::jsonb,
    'a leitura traz a dispensa (motivo e quem) só no fornecedor dispensado');
  s := public.zz_d(jsonb_build_object('acao', 'dispensar', 'pedido_id', p3, 'cotacao_id', cb, 'motivo', 'de novo, outra pessoa'));
  r := r || public.zz_ok(s = 'PV004', 'dispensar o que já está dispensado é recusado (' || s || ')');
  v_id := (lin -> 'dispensa' ->> 'id')::uuid;
  s := public.zz_d(jsonb_build_object('acao', 'voltar', 'id', v_id, 'motivo', 'dispensado por engano'));
  r := r || public.zz_ok(s = 'ok' and public.zz_linha(public.financeiro_previsoes_ler(), p3, cb) -> 'dispensa' = 'null'::jsonb, '"Voltar a prever" desfaz a dispensa');
  r := r || public.zz_ok((select desfeita_em is not null and desfeita_motivo = 'dispensado por engano' and desfeita_por_id = zz from public.financeiro_previsoes_dispensas where id = v_id),
    'nada se apaga: a dispensa fica, marcada como desfeita, com o motivo e quem desfez');
  s := public.zz_d(jsonb_build_object('acao', 'voltar', 'id', v_id, 'motivo', 'outra vez'));
  r := r || public.zz_ok(s = 'PV005', 'desfazer o que já foi desfeito é recusado (' || s || ')');
  s := public.zz_d(jsonb_build_object('acao', 'dispensar', 'pedido_id', p3, 'cotacao_id', cb, 'motivo', 'agora sim, pago no cartão'));
  r := r || public.zz_ok(s = 'ok', 'depois de desfeita, dá para dispensar de novo');
  s := public.zz_d(jsonb_build_object('acao', 'outra', 'motivo', 'qualquer coisa'));
  r := r || public.zz_ok(s = 'PV006', 'ação desconhecida é recusada (' || s || ')');

  -- ═══ 4) a tabela não aceita gravação direta ═══
  begin
    insert into public.financeiro_previsoes_dispensas (pedido_id, motivo) values (p3, 'gravação direta');
    r := r || public.zz_ok(false, 'gravação direta na tabela foi aceita');
  exception when others then
    r := r || public.zz_ok(sqlstate = '42501', 'gravação direta na tabela é recusada (' || sqlstate || ')');
  end;

  -- ═══ 5) quem não é do Financeiro ═══
  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["almoxarifado"]'::jsonb, perfil = 'Almoxarifado' where id = zz;
  execute 'set local role authenticated';
  j := public.financeiro_previsoes_ler();
  r := r || public.zz_ok(not (j ->> 'pode')::boolean and jsonb_array_length(j -> 'previsoes') = 0, 'sem a aba Financeiro não lê nenhuma previsão');
  s := public.zz_d(jsonb_build_object('acao', 'dispensar', 'pedido_id', p3, 'cotacao_id', ca, 'motivo', 'sem permissão'));
  r := r || public.zz_ok(s = 'PV001', 'sem a aba Financeiro não dispensa (' || s || ')');
  r := r || public.zz_ok((select count(*) from public.financeiro_previsoes_dispensas) = 0, 'sem a aba Financeiro não vê as dispensas');
  execute 'reset role';

  raise exception E'TESTE P3A (tudo desfeito)\n%', r;
end
$teste$;
