-- Conferências de op_puxar_para_o_pcp (4.1), com OPs ZZTESTE. Termina em erro de propósito: o banco desfaz tudo; o resultado vem na mensagem.
-- Rodar DEPOIS de pcp_puxar_de_volta.sql (ou colado junto, para o ensaio antes de aplicar).
do $$
declare
  ok int := 0; rel text := ''; falhas int := 0;
  pcp_auth text; sem_auth text; item uuid; r jsonb; o public.oples%rowtype; res public.estoque_reservas%rowtype;
  op1 uuid; op2 uuid; op3 uuid; op4 uuid; op5 uuid; op6 uuid; n int;
begin
  select auth_id::text into pcp_auth from public.auth_usuarios where coalesce(ativo, false) and perfil <> 'Admin' and abas_permitidas::jsonb ? 'pcp' and auth_id is not null limit 1;
  select auth_id::text into sem_auth from public.auth_usuarios where coalesce(ativo, false) and perfil <> 'Admin' and not coalesce(abas_permitidas::jsonb, '[]'::jsonb) ? 'pcp'
    and coalesce(jsonb_array_length(abas_permitidas::jsonb), 0) > 0 and auth_id is not null limit 1;
  select id into item from public.cadastro_itens where coalesce(ativo, false) limit 1;
  if pcp_auth is null or sem_auth is null or item is null then raise exception 'CONFERÊNCIA: faltam dados para o teste (pcp=%, sem=%, item=%)', pcp_auth is not null, sem_auth is not null, item is not null; end if;

  insert into public.oples (opl, tipo_projeto, status_geral, status_bom, bom_itens) values ('ZZTESTE-PX-1', 'Adaptação', 'Aguardando Almox', 'BOM Liberado', '[]') returning id into op1;
  insert into public.oples (opl, tipo_projeto, status_geral, kit_conferencia) values ('ZZTESTE-PX-2', 'Adaptação', 'Aguardando Almox', '{"linhas":[{"nome":"x","planejado":2,"separado":1}]}') returning id into op2;
  insert into public.oples (opl, tipo_projeto, status_geral, status_almox) values ('ZZTESTE-PX-3', 'Adaptação', 'Aguardando Almox', 'Falta de Material') returning id into op3;
  insert into public.oples (opl, tipo_projeto, status_geral) values ('ZZTESTE-PX-4', 'Adaptação', 'Aguardando Almox') returning id into op4;
  insert into public.oples (opl, tipo_projeto, status_geral) values ('ZZTESTE-PX-5', 'Adaptação', 'Aguardando Almox') returning id into op5;
  insert into public.oples (opl, tipo_projeto, status_geral, pausa_comercial_em, pausa_comercial_motivo) values ('ZZTESTE-PX-6', 'Adaptação', 'Aguardando Almox', now(), 'ZZ teste') returning id into op6;
  insert into public.estoque_reservas (item_id, opl_id, numero_opl, quantidade, situacao, criado_por_nome) values (item, op1, 'ZZTESTE-PX-1', 2, 'reservada', 'ZZTESTE (conta de teste)');
  insert into public.estoque_movimentos (item_id, tipo, quantidade, saldo_anterior, saldo_depois, vinculo_tipo, vinculo_id) values (item, 'saida', 1, 5, 4, 'op', op4::text);
  insert into public.estoque_movimentos (item_id, tipo, quantidade, saldo_anterior, saldo_depois, vinculo_tipo, vinculo_id) values (item, 'saida', 3, 9, 6, 'op', op5::text);
  insert into public.estoque_movimentos (item_id, tipo, quantidade, saldo_anterior, saldo_depois, vinculo_tipo, vinculo_id) values (item, 'entrada', 3, 6, 9, 'op', op5::text);

  -- 1) sem a aba PCP não
  perform set_config('request.jwt.claims', json_build_object('sub', sem_auth, 'role', 'authenticated')::text, true);
  begin perform public.op_puxar_para_o_pcp(op1, 'motivo de teste'); falhas := falhas + 1; rel := rel || ' 1-sem-aba-passou';
  exception when others then if sqlstate = 'PX000' then ok := ok + 1; else falhas := falhas + 1; rel := rel || ' 1=' || sqlstate || ':' || sqlerrm; end if; end;

  perform set_config('request.jwt.claims', json_build_object('sub', pcp_auth, 'role', 'authenticated')::text, true);
  -- 2) motivo curto
  begin perform public.op_puxar_para_o_pcp(op1, ' ab '); falhas := falhas + 1; rel := rel || ' 2-motivo-curto-passou';
  exception when others then if sqlstate = 'PX001' then ok := ok + 1; else falhas := falhas + 1; rel := rel || ' 2=' || sqlstate; end if; end;
  -- 3) puxa: volta ao PCP, BOM a rever, reserva solta, devolução e histórico
  r := public.op_puxar_para_o_pcp(op1, '  item errado na lista  ');
  select * into o from public.oples where id = op1;
  select * into res from public.estoque_reservas where opl_id = op1;
  if r ->> 'resultado' = 'puxada' and o.status_geral = 'Em Espera PCP' and o.status_bom is null then ok := ok + 1; else falhas := falhas + 1; rel := rel || ' 3-etapa=' || r::text || o.status_geral; end if;
  if res.situacao = 'liberada' and res.encerrada_por is not null and res.motivo_encerramento ilike '%item errado na lista' then ok := ok + 1; else falhas := falhas + 1; rel := rel || ' 3-reserva=' || res.situacao; end if;
  select count(*) into n from public.op_devolucoes where opl_id = op1 and categoria = 'pcp_corrigiu' and origem = 'PCP' and destino = 'pcp' and motivo = 'item errado na lista' and criado_por_nome_pessoa_id is not null;
  if n = 1 then ok := ok + 1; else falhas := falhas + 1; rel := rel || ' 3-devolucao=' || n; end if;
  select count(*) into n from public.logs_movimentacao_opl where opl_id = op1 and status_novo = 'Em Espera PCP' and evento ilike 'O PCP puxou%item errado%';
  if n = 1 then ok := ok + 1; else falhas := falhas + 1; rel := rel || ' 3-log=' || n; end if;
  -- 4) de novo: a OP já saiu do Almoxarifado
  begin perform public.op_puxar_para_o_pcp(op1, 'de novo aqui'); falhas := falhas + 1; rel := rel || ' 4-duas-vezes';
  exception when others then if sqlstate = 'PX003' then ok := ok + 1; else falhas := falhas + 1; rel := rel || ' 4=' || sqlstate; end if; end;
  -- 5) kit começado não muda nada
  r := public.op_puxar_para_o_pcp(op2, 'motivo de teste');
  select status_geral into o.status_geral from public.oples where id = op2;
  if r ->> 'resultado' = 'comecou' and r ->> 'porque' ilike '%separados%' and o.status_geral = 'Aguardando Almox' then ok := ok + 1; else falhas := falhas + 1; rel := rel || ' 5=' || r::text; end if;
  r := public.op_puxar_para_o_pcp(op3, 'motivo de teste');
  if r ->> 'resultado' = 'comecou' and r ->> 'porque' ilike '%Falta de Material%' then ok := ok + 1; else falhas := falhas + 1; rel := rel || ' 6=' || r::text; end if;
  r := public.op_puxar_para_o_pcp(op4, 'motivo de teste');
  if r ->> 'resultado' = 'comecou' and r ->> 'porque' ilike '%saiu material%' then ok := ok + 1; else falhas := falhas + 1; rel := rel || ' 7=' || r::text; end if;
  -- 8) material que saiu e voltou não trava
  r := public.op_puxar_para_o_pcp(op5, 'motivo de teste');
  if r ->> 'resultado' = 'puxada' then ok := ok + 1; else falhas := falhas + 1; rel := rel || ' 8=' || r::text; end if;
  -- 9) pausada
  begin perform public.op_puxar_para_o_pcp(op6, 'motivo de teste'); falhas := falhas + 1; rel := rel || ' 9-pausada';
  exception when others then if sqlstate = 'PX004' then ok := ok + 1; else falhas := falhas + 1; rel := rel || ' 9=' || sqlstate; end if; end;
  -- 10) direitos
  if has_function_privilege('authenticated', 'public.op_puxar_para_o_pcp(uuid,text)', 'execute') and not has_function_privilege('anon', 'public.op_puxar_para_o_pcp(uuid,text)', 'execute')
     and not has_function_privilege('authenticated', 'public.op_kit_comecou(uuid)', 'execute') and not has_function_privilege('anon', 'public.op_kit_comecou(uuid)', 'execute') then ok := ok + 1;
  else falhas := falhas + 1; rel := rel || ' 10-direitos'; end if;

  raise exception 'CONFERÊNCIA DO PUXAR DE VOLTA: % certas, % falhas:%', ok, falhas, case when rel = '' then ' nenhuma' else rel end;
end
$$;
