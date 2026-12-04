-- Teste de dois_cnpj_documentos.sql (04/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE DOIS CNPJ"). Roda como a conta de teste ZZTESTE,
-- com registros INVENTADOS. Qualquer linha com "<< FALHA" é defeito. Rodar fora do horário de uso (mexe, e desfaz, em tabelas vivas).
do $teste$
declare
  r text := ''; n int; m text; j jsonb; e text;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
  v_op_a uuid; v_op_d uuid; v_item uuid; v_ped uuid; v_pag uuid; v_conta uuid;
begin
  set local lock_timeout = '4s';
  select id into v_op_a from public.oples where public.empresa_codigo(faturamento_empresa) = 'ACN' and excluida_em is null limit 1;
  select id into v_op_d from public.oples where public.empresa_codigo(faturamento_empresa) = 'DETECH' and excluida_em is null limit 1;
  select id into v_item from public.cadastro_itens limit 1;

  -- ── estoque: o dono do material é derivado na inclusão ──
  insert into public.estoque_movimentos (item_id, item_nome, tipo, quantidade, saldo_anterior, saldo_depois, vinculo_tipo, vinculo_id) values (v_item, 'ZZTESTE', 'saida', 1, 1, 0, 'op', v_op_a::text) returning empresa into e;
  r := r || (case when e = 'ACN' then 'OK    estoque: saída para OP da ACN fica com o dono ACN' else '<< FALHA estoque ACN: ' || coalesce(e, '(vazio)') end) || E'\n';
  insert into public.estoque_movimentos (item_id, item_nome, tipo, quantidade, saldo_anterior, saldo_depois, vinculo_tipo, vinculo_id) values (v_item, 'ZZTESTE', 'entrada', 1, 0, 1, 'op', v_op_d::text) returning empresa into e;
  r := r || (case when e = 'DETECH' then 'OK    estoque: devolução de OP da DETECH fica com o dono DETECH' else '<< FALHA estoque DETECH: ' || coalesce(e, '(vazio)') end) || E'\n';
  insert into public.estoque_movimentos (item_id, item_nome, tipo, quantidade, saldo_anterior, saldo_depois, vinculo_tipo, vinculo_id) values (v_item, 'ZZTESTE', 'contagem', 1, 1, 1, null, null) returning empresa into e;
  r := r || (case when e is null then 'OK    estoque: contagem sem vínculo fica sem dono (não se chuta)' else '<< FALHA contagem: ' || e end) || E'\n';
  insert into public.estoque_movimentos (item_id, item_nome, tipo, quantidade, saldo_anterior, saldo_depois, vinculo_tipo, vinculo_id) values (v_item, 'ZZTESTE', 'entrada', 1, 0, 1, 'fabricacao', gen_random_uuid()::text) returning empresa into e;
  r := r || (case when e is null then 'OK    estoque: entrada de fabricação interna fica sem dono (a decidir com a contabilidade)' else '<< FALHA fabricação: ' || e end) || E'\n';
  insert into public.estoque_movimentos (item_id, item_nome, tipo, quantidade, saldo_anterior, saldo_depois, vinculo_tipo, vinculo_id) values (v_item, 'ZZTESTE', 'saida', 1, 1, 0, 'op', 'isto-nao-e-codigo') returning empresa into e;
  r := r || (case when e is null then 'OK    estoque: vínculo que não é código não trava o movimento' else '<< FALHA vínculo ruim: ' || e end) || E'\n';
  insert into public.pcp_pedidos_compra (numero_pedido, descricao_material, quantidade, status_compra, empresa) values ('PC-ZZTESTE-E', 'ZZTESTE dois CNPJ', 1, 'Comprado', 'DETECH') returning id into v_ped;
  insert into public.estoque_movimentos (item_id, item_nome, tipo, quantidade, saldo_anterior, saldo_depois, vinculo_tipo, vinculo_id) values (v_item, 'ZZTESTE', 'entrada', 1, 0, 1, 'compra', v_ped::text) returning empresa into e;
  r := r || (case when e = 'DETECH' then 'OK    estoque: entrada de compra fica com o dono de quem comprou' else '<< FALHA estoque compra: ' || coalesce(e, '(vazio)') end) || E'\n';
  insert into public.estoque_movimentos (item_id, item_nome, tipo, quantidade, saldo_anterior, saldo_depois, vinculo_tipo, vinculo_id, empresa) values (v_item, 'ZZTESTE', 'saida', 1, 1, 0, 'op', v_op_a::text, 'DETECH') returning empresa into e;
  r := r || (case when e = 'DETECH' then 'OK    estoque: o dono dito na inclusão não é trocado pela derivação' else '<< FALHA dono dito: ' || coalesce(e, '(vazio)') end) || E'\n';

  -- ── frete: a nossa empresa vem do que o frete está ligado ──
  insert into public.pcp_fretes (direcao, descricao, status, vinculo_tipo, vinculo_id) values ('outbound', 'ZZTESTE', 'Cotação', 'op_os', v_op_d) returning empresa into e;
  r := r || (case when e = 'DETECH' then 'OK    frete: ligado a uma OP da DETECH nasce DETECH' else '<< FALHA frete OP: ' || coalesce(e, '(vazio)') end) || E'\n';
  insert into public.pcp_fretes (direcao, descricao, status, pedido_compra_id) values ('inbound', 'ZZTESTE', 'Cotação', v_ped) returning empresa into e;
  r := r || (case when e = 'DETECH' then 'OK    frete: de um pedido de compra herda quem comprou' else '<< FALHA frete compra: ' || coalesce(e, '(vazio)') end) || E'\n';
  insert into public.pcp_fretes (direcao, descricao, status) values ('outbound', 'ZZTESTE', 'Cotação') returning empresa into e;
  r := r || (case when e is null then 'OK    frete: sem ligação nasce sem empresa' else '<< FALHA frete solto: ' || e end) || E'\n';

  -- ── a empresa tem de existir no perfil ──
  begin update public.pcp_pedidos_compra set empresa = 'OUTRA' where id = v_ped; r := r || '<< FALHA aceitou empresa que não existe no pedido' || E'\n';
  exception when foreign_key_violation then r := r || 'OK    pedido de compra: empresa fora do perfil é recusada' || E'\n'; end;
  begin update public.oples set faturamento_empresa_servico = 'Detech' where id = v_op_a; r := r || '<< FALHA aceitou grafia livre na empresa do serviço' || E'\n';
  exception when foreign_key_violation then r := r || 'OK    OP: a empresa da nota de serviço só aceita o código (grafia livre é recusada)' || E'\n'; end;

  -- ── pagamento de terceiros ──
  insert into public.terceiros_pagamentos (favorecido, valor, status) values ('ZZTESTE FAVORECIDO', 10, 'solicitado') returning id into v_pag;
  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);
  update public.auth_usuarios set abas_permitidas = '["financeiro"]'::jsonb where id = zz;
  execute 'set local role authenticated';

  j := public.terceiros_pagamento_mover(v_pag, 'solicitado', 'em_analise', '{}'::jsonb);
  j := public.terceiros_pagamento_mover(v_pag, 'em_analise', 'programado', jsonb_build_object('programado_para', '2026-12-20'));
  r := r || (case when j->>'status' = 'programado' and j->>'empresa' is null then 'OK    pagamento: a tela antiga (sem a chave "empresa") programa como antes' else '<< FALHA compatibilidade: ' || j::text end) || E'\n';
  j := public.terceiros_pagamento_mover(v_pag, 'programado', 'em_analise', '{}'::jsonb);
  begin perform public.terceiros_pagamento_mover(v_pag, 'em_analise', 'programado', jsonb_build_object('programado_para', '2026-12-20', 'empresa', '')); r := r || '<< FALHA programou sem dizer quem paga' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when sqlstate = 'TP006' then 'OK    pagamento: a tela nova não programa sem dizer quem paga (TP006)' else '<< FALHA sem empresa: ' || m end) || E'\n'; end;
  begin perform public.terceiros_pagamento_mover(v_pag, 'em_analise', 'pago', jsonb_build_object('empresa', 'OUTRA')); r := r || '<< FALHA pagou com empresa que não existe' || E'\n';
  exception when others then get stacked diagnostics m = message_text; r := r || (case when sqlstate = 'TP006' then 'OK    pagamento: empresa fora do perfil é recusada (TP006)' else '<< FALHA empresa inválida: ' || m end) || E'\n'; end;
  j := public.terceiros_pagamento_mover(v_pag, 'em_analise', 'programado', jsonb_build_object('programado_para', '2026-12-20', 'empresa', 'DETECH'));
  r := r || (case when j->>'empresa' = 'DETECH' and (j->'historico'->-1->>'detalhe') like '%quem paga: DETECH%' then 'OK    pagamento: programar grava quem paga e o histórico diz' else '<< FALHA programar com empresa: ' || j::text end) || E'\n';
  j := public.terceiros_pagamento_mover(v_pag, 'programado', 'pago', jsonb_build_object('empresa', ''));
  r := r || (case when j->>'status' = 'pago' and j->>'empresa' = 'DETECH' then 'OK    pagamento: pagar sem repetir a empresa mantém a que já foi dita' else '<< FALHA pagar: ' || j::text end) || E'\n';
  j := public.terceiros_pagamento_mover(v_pag, 'pago', 'programado', jsonb_build_object('motivo', 'teste de reabertura', 'empresa', ''));
  r := r || (case when j->>'status' = 'programado' and j->>'empresa' = 'DETECH' then 'OK    pagamento: reabrir um pago não pergunta a empresa de novo nem a apaga' else '<< FALHA reabrir: ' || j::text end) || E'\n';

  -- ── contas bancárias: só o Financeiro ──
  insert into public.contas_bancarias (empresa, apelido, banco_codigo, banco_nome, agencia, conta) values ('ACN', 'ZZTESTE conta', '001', 'Banco de teste', '0001', '12345-6') returning id into v_conta;
  r := r || (case when v_conta is not null then 'OK    conta bancária: o Financeiro cadastra' else '<< FALHA cadastro de conta' end) || E'\n';
  begin insert into public.contas_bancarias (empresa, apelido, banco_nome) values ('DETECH', '  zzteste CONTA ', 'Outro'); r := r || '<< FALHA aceitou apelido repetido' || E'\n';
  exception when unique_violation then r := r || 'OK    conta bancária: apelido repetido (sem caixa e espaço) é recusado' || E'\n'; end;
  begin insert into public.contas_bancarias (empresa, apelido, banco_codigo, banco_nome, agencia, conta) values ('ACN', 'ZZTESTE outra', '001', 'Banco de teste', '0001', '12345-6'); r := r || '<< FALHA aceitou a mesma conta duas vezes' || E'\n';
  exception when unique_violation then r := r || 'OK    conta bancária: a mesma conta da mesma empresa não entra duas vezes' || E'\n'; end;
  begin insert into public.contas_bancarias (apelido, banco_nome) values ('ZZTESTE sem empresa', 'Banco'); r := r || '<< FALHA aceitou conta sem empresa' || E'\n';
  exception when not_null_violation then r := r || 'OK    conta bancária: conta sem empresa é recusada' || E'\n'; end;
  begin delete from public.contas_bancarias where id = v_conta; get diagnostics n = row_count; r := r || (case when n = 0 then 'OK    conta bancária: não se apaga (0 linhas)' else '<< FALHA apagou conta' end) || E'\n';
  exception when insufficient_privilege then r := r || 'OK    conta bancária: não se apaga (sem direito de apagar)' || E'\n'; end;

  execute 'reset role';
  update public.auth_usuarios set abas_permitidas = '["logistica"]'::jsonb where id = zz;
  execute 'set local role authenticated';
  select count(*) into n from public.contas_bancarias;
  r := r || (case when n = 0 then 'OK    conta bancária: quem não tem a aba Financeiro não lê nenhuma' else '<< FALHA a Logística leu ' || n || ' conta(s)' end) || E'\n';
  begin insert into public.contas_bancarias (empresa, apelido, banco_nome) values ('ACN', 'ZZTESTE logistica', 'Banco'); r := r || '<< FALHA a Logística cadastrou conta' || E'\n';
  exception when others then r := r || 'OK    conta bancária: quem não tem a aba Financeiro não cadastra' || E'\n'; end;
  execute 'set local role anon';
  begin select count(*) into n from public.contas_bancarias; r := r || '<< FALHA a chave pública leu contas' || E'\n';
  exception when insufficient_privilege then r := r || 'OK    conta bancária: a chave pública não lê' || E'\n'; end;
  execute 'reset role';

  raise exception 'TESTE DOIS CNPJ (desfeito):%', E'\n' || r;
end
$teste$;
