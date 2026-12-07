-- Teste de op_pausa_comercial.sql (07/12/2026): TUDO DESFEITO no fim (o relatório volta na mensagem de erro "TESTE PAUSA DA OP"). Conta ZZTESTE, OPs INVENTADAS.
-- Qualquer linha com "<< FALHA" é defeito.
do $teste$
declare
  r text := ''; n int; m text; v_op uuid; v_op2 uuid; v_frete uuid; d date; dias int; st text; porque text;
  zz constant uuid := 'c399c9dc-db94-47c4-8943-5ef20aa2125d';
begin
  set local lock_timeout = '4s';
  select count(*) into n from pg_proc where proname = 'pessoa_trg_oples' and prosrc ilike '%pausa_comercial_por%';
  r := r || (case when n = 1 then 'OK    o autor da pausa acompanha o ID da pessoa' else '<< FALHA gatilho de pessoas sem a coluna' end) || E'\n';

  insert into public.oples (opl, status_geral, fluxo_entrega, data_prevista_entrega) values ('ZZTESTE-P1', 'Aguardando Almox', 'adaptacao_matriz', '2026-12-20') returning id into v_op;
  insert into public.oples (opl, status_geral, fluxo_entrega) values ('ZZTESTE-P2', 'Aguardando Cotacao Frete', 'envio_material') returning id into v_op2;
  insert into public.pcp_fretes (direcao, descricao, status, vinculo_tipo, vinculo_id) values ('outbound', 'ZZTESTE', 'Cotação', 'op_os', v_op2) returning id into v_frete;

  perform set_config('request.jwt.claims', '{"sub":"cf31bc23-b910-4ea5-9056-a6cb2427fad7","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', 'cf31bc23-b910-4ea5-9056-a6cb2427fad7', true);

  update public.auth_usuarios set perfil = 'Almoxarifado' where id = zz;
  execute 'set local role authenticated';
  begin perform public.op_pausar(array[v_op], 'aguardando o cliente'); r := r || '<< FALHA Almoxarifado pausou' || E'\n';
  exception when sqlstate 'PA000' then r := r || 'OK    quem não é do Comercial não pausa' || E'\n'; end;
  execute 'reset role';

  update public.auth_usuarios set perfil = 'Comercial' where id = zz;
  execute 'set local role authenticated';
  begin perform public.op_pausar(array[v_op], '  ok '); r := r || '<< FALHA pausou sem justificativa' || E'\n';
  exception when sqlstate 'PA001' then r := r || 'OK    sem justificativa não pausa' || E'\n'; end;
  n := public.op_pausar(array[v_op, v_op2], 'aguardando resposta do cliente');
  r := r || (case when n = 2 then 'OK    o Comercial pausa (adaptação e envio com o frete ainda em cotação)' else '<< FALHA pausou ' || n end) || E'\n';
  begin perform public.op_pausar(array[v_op], 'de novo outra vez'); r := r || '<< FALHA pausou duas vezes' || E'\n';
  exception when sqlstate 'PA003' then r := r || 'OK    não pausa o que já está pausado' || E'\n'; end;

  begin update public.oples set status_geral = 'Aguardando Inicio Producao' where id = v_op; r := r || '<< FALHA a OP pausada mudou de etapa' || E'\n';
  exception when sqlstate 'PA011' then r := r || 'OK    pausada não muda de etapa' || E'\n'; end;
  begin update public.oples set data_inicio_producao = now() where id = v_op; r := r || '<< FALHA iniciou a produção' || E'\n';
  exception when sqlstate 'PA011' then r := r || 'OK    pausada não inicia a produção' || E'\n'; end;
  begin update public.oples set pausa_comercial_em = null where id = v_op; r := r || '<< FALHA tirou a pausa na mão' || E'\n';
  exception when sqlstate 'PA010' then r := r || 'OK    a pausa só sai pelo botão Retomar' || E'\n'; end;
  update public.oples set cliente_nome = 'ZZTESTE cliente' where id = v_op;
  r := r || 'OK    dados da OP pausada continuam editáveis' || E'\n';
  begin insert into public.op_remessas (opl_id, numero, unidades) values (v_op2, 1, 1); r := r || '<< FALHA registrou remessa de OP pausada' || E'\n';
  exception when sqlstate 'PA011' then r := r || 'OK    pausada não registra remessa' || E'\n'; when others then r := r || '<< FALHA remessa: ' || sqlerrm || E'\n'; end;
  begin update public.pcp_fretes set status = 'Em Trânsito' where id = v_frete; r := r || '<< FALHA o frete saiu com a OP pausada' || E'\n';
  exception when sqlstate 'PA011' then r := r || 'OK    o frete não sai da cotação' || E'\n'; end;

  -- retomar 3 dias depois: o prazo soma 3
  execute 'reset role';
  perform set_config('acn.pausa', '1', true);
  update public.oples set pausa_comercial_em = now() - interval '3 days' where id = v_op;
  perform set_config('acn.pausa', '', true);
  execute 'set local role authenticated';
  n := public.op_retomar(array[v_op, v_op2]);
  select data_prevista_entrega, status_geral into d, st from public.oples where id = v_op;
  r := r || (case when n = 2 and d = date '2026-12-23' then 'OK    retomar soma os dias parados ao prazo (20/12 + 3 = 23/12)' else '<< FALHA prazo: ' || coalesce(d::text, 'nulo') end) || E'\n';
  update public.oples set status_geral = 'Aguardando Inicio Producao' where id = v_op;
  r := r || 'OK    retomada, a OP anda' || E'\n';
  begin perform public.op_retomar(array[v_op]); r := r || '<< FALHA retomou o que não estava pausado' || E'\n';
  exception when sqlstate 'PA005' then r := r || 'OK    não retoma o que não está pausado' || E'\n'; end;
  select count(*) into n from public.logs_movimentacao_opl where opl_id = v_op and evento like 'OP %pelo Comercial%';
  r := r || (case when n = 2 then 'OK    pausa e retomada ficam no histórico' else '<< FALHA histórico: ' || n end) || E'\n';

  -- limites
  update public.oples set data_inicio_producao = now() where id = v_op;
  begin perform public.op_pausar(array[v_op], 'depois de iniciar'); r := r || '<< FALHA pausou depois de a Adaptação iniciar' || E'\n';
  exception when sqlstate 'PA003' then get stacked diagnostics m = message_text; r := r || (case when m like '%já iniciou%' then 'OK    depois de a Adaptação iniciar não pausa' else '<< FALHA motivo: ' || m end) || E'\n'; end;
  update public.pcp_fretes set status = 'Aguardando Aprovação' where id = v_frete;
  begin perform public.op_pausar(array[v_op2], 'depois do frete cotado'); r := r || '<< FALHA pausou com o frete cotado' || E'\n';
  exception when sqlstate 'PA003' then get stacked diagnostics m = message_text; r := r || (case when m like '%frete já foi cotado%' then 'OK    com o frete cotado não pausa' else '<< FALHA motivo: ' || m end) || E'\n'; end;

  execute 'reset role';
  raise exception E'TESTE PAUSA DA OP (tudo desfeito)\n%', r;
end $teste$;
