-- Ensaio de comercial_cancelamento.sql. Como usar (execute_sql): cole `begin;`, o comercial_cancelamento.sql e este arquivo, nesta ordem. Tudo é desfeito: o relatório vem na
-- mensagem de erro ("TESTE CANCELAMENTO ..."). Usa só OPs ZZT; do cadastro de usuários só lê o id de um gerente/Admin e de alguém que não é.
do $teste$
declare
  g uuid; g_auth uuid; v_auth uuid; ok int := 0; falhas text := ''; a uuid; b uuid; c uuid; r jsonb; s text; n int;
begin
  select id, auth_id into g, g_auth from public.auth_usuarios where ativo and auth_id is not null and perfil = 'Admin' order by nome limit 1;
  select auth_id into v_auth from public.auth_usuarios where ativo and auth_id is not null and perfil <> 'Admin' and perfil not ilike 'gerente%' order by nome limit 1;
  insert into public.oples (opl, status_geral) values ('ZZT9101.2612', 'Aguardando Almox') returning id into a;
  insert into public.oples (opl, status_geral, data_inicio_producao) values ('ZZT9102.2612', 'Em Producao', now()) returning id into b;
  insert into public.oples (opl, status_geral, data_emissao_nf) values ('ZZT9103.2612', 'Aguarda Emissao NF', now()) returning id into c;
  insert into public.demandas_setoriais (setor_destino, descricao, opl_id, numero_opl, status) values ('Chicotes', 'ZZT', a, 'ZZT9101.2612', 'Pendente');
  -- o app grava 'outbound' nos fretes de OP (o padrão do banco é 'inbound'); o de entrada não pode ser cancelado junto
  insert into public.pcp_fretes (descricao, vinculo_tipo, vinculo_id, status, direcao) values ('ZZT', 'op_os', a, 'Cotação', 'outbound'), ('ZZT entrada', 'op_os', a, 'Cotação', 'inbound');

  perform set_config('request.jwt.claims', json_build_object('sub', g_auth::text, 'role', 'authenticated')::text, true);
  r := public.op_pedir_cancelamento(array[a, b], 'Cliente desistiu');
  if jsonb_array_length(r->'pedidos') = 2 and jsonb_array_length(r->'sem_pausa') = 1 then ok := ok + 1; else falhas := falhas || ' | 1 pedido: ' || r::text; end if;
  select count(*) into n from public.oples where id = a and pausa_comercial_em is not null and cancel_pedido_em is not null and cancel_pedido_por_id = g;
  if n = 1 then ok := ok + 1; else falhas := falhas || ' | 2 pausa e pedido: ' || n; end if;
  r := public.op_pedir_cancelamento(array[a], 'de novo mesmo');
  if jsonb_array_length(r->'pedidos') = 0 then ok := ok + 1; else falhas := falhas || ' | 3 não pede duas vezes'; end if;

  perform public.op_negar_cancelamento(a, 'O cliente voltou');
  select count(*) into n from public.oples where id = a and pausa_comercial_em is null and cancel_pedido_em is null and status_geral = 'Aguardando Almox';
  if n = 1 then ok := ok + 1; else falhas := falhas || ' | 4 negar retoma: ' || n; end if;

  perform public.op_retirar_cancelamento(array[b], 'O card voltou');
  select count(*) into n from public.oples where id = b and cancel_pedido_em is null;
  if n = 1 then ok := ok + 1; else falhas := falhas || ' | 4b retirar o pedido'; end if;

  perform public.op_pedir_cancelamento(array[a, c], 'Cliente desistiu mesmo');
  begin update public.oples set status_geral = 'Faturado' where id = c; falhas := falhas || ' | 4c faturou com pedido pendente';
  exception when sqlstate 'CA007' then ok := ok + 1; end;
  perform set_config('request.jwt.claims', json_build_object('sub', v_auth::text, 'role', 'authenticated')::text, true);
  begin perform public.op_cancelar_venda(a, 'Sem poder', 'Aguardando Almox'); falhas := falhas || ' | 5 quem não é gerente cancelou';
  exception when sqlstate 'CA000' then ok := ok + 1; end;
  if public.op_cancelar_conferir(a) ? 'erro' then ok := ok + 1; else falhas := falhas || ' | 5b quem não é gerente leu a conferência'; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', g_auth::text, 'role', 'authenticated')::text, true);
  begin perform public.op_cancelar_venda(c, 'Com nota', 'Aguarda Emissao NF'); falhas := falhas || ' | 6 cancelou com nota';
  exception when sqlstate 'CA006' then ok := ok + 1; end;
  begin perform public.op_cancelar_venda(a, 'Etapa errada', 'Em Producao'); falhas := falhas || ' | 7 cancelou com etapa errada';
  exception when sqlstate 'CA004' then ok := ok + 1; end;
  r := public.op_cancelar_venda(a, 'Desistência confirmada', 'Aguardando Almox');
  select status_geral into s from public.oples where id = a;
  if s = 'Cancelado' and jsonb_array_length(r->'desligados') >= 2 then ok := ok + 1; else falhas := falhas || ' | 8 cancelar: ' || s || ' ' || r::text; end if;
  select count(*) into n from public.demandas_setoriais where opl_id = a and status = 'Cancelada';
  if n = 1 then ok := ok + 1; else falhas := falhas || ' | 9 demanda: ' || n; end if;
  select count(*) into n from public.pcp_fretes where vinculo_id = a and status = 'Cancelado' and direcao = 'outbound';
  if n = 1 then ok := ok + 1; else falhas := falhas || ' | 10 frete: ' || n; end if;
  select count(*) into n from public.pcp_fretes where vinculo_id = a and status = 'Cotação' and direcao = 'inbound';
  if n = 1 then ok := ok + 1; else falhas := falhas || ' | 10b frete de entrada cancelado: ' || n; end if;
  select count(*) into n from public.oples where id = a and pausa_comercial_em is null;
  if n = 1 then ok := ok + 1; else falhas := falhas || ' | 11 pausa ficou'; end if;
  begin perform public.op_cancelar_venda(a, 'Outra vez', 'Cancelado'); falhas := falhas || ' | 12 cancelou duas vezes';
  exception when sqlstate 'CA006' or sqlstate 'CA005' then ok := ok + 1; end;

  insert into public.pcp_fretes (descricao, vinculo_tipo, vinculo_id, status, direcao) values ('ZZT', 'op_os', b, 'Em Trânsito', 'inbound');
  if jsonb_array_length(public.op_cancelar_conferir(b)->'bloqueios') = 0 then ok := ok + 1; else falhas := falhas || ' | 13 frete de entrada bloqueou'; end if;
  insert into public.op_retiradas (opl_id, opl, retirada_em, retirou_nome) values (b, 'ZZT9102.2612', now(), 'ZZT');
  if jsonb_array_length(public.op_cancelar_conferir(b)->'bloqueios') = 1 then ok := ok + 1; else falhas := falhas || ' | 14 retirada não bloqueou'; end if;

  raise exception 'TESTE CANCELAMENTO: % certas. Falhas:%', ok, coalesce(nullif(falhas, ''), ' nenhuma');
end
$teste$;
