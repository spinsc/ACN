-- Teste de comercial_data_prometida.sql. Rodar numa transação: begin; <migração>; <este arquivo> — o raise do fim desfaz tudo.
-- Só OPs ZZT inventadas; nenhum dado de verdade é mexido.
do $teste$
declare
  g uuid; g_auth uuid; v uuid; v_auth uuid; w_auth uuid; v_nome text; ok int := 0; falhas text := ''; a uuid; b uuid; h uuid; r jsonb; n int; d date; dd int;
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  select id, auth_id into g, g_auth from public.auth_usuarios where ativo and auth_id is not null and perfil = 'Admin' order by nome limit 1;
  select id, auth_id, nome into v, v_auth, v_nome from public.auth_usuarios where ativo and auth_id is not null and perfil <> 'Admin' and perfil not ilike 'gerente%' and email not like '%@teste.acn.invalid' order by nome limit 1;
  select auth_id into w_auth from public.auth_usuarios where ativo and auth_id is not null and perfil <> 'Admin' and perfil not ilike 'gerente%' and id <> v order by nome desc limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', g_auth::text, 'role', 'authenticated')::text, true);

  -- 1: envio (data) nasce com a data prometida igual à previsão
  insert into public.oples (opl, status_geral, data_prevista_entrega, vendedor) values ('ZZT9201.2612', 'Aguardando Almox', hoje + 20, v_nome) returning id into a;
  select count(*) into n from public.oples where id = a and data_prometida = hoje + 20 and prometida_dias is null and vendedor_pessoa_id = v;
  if n = 1 then ok := ok + 1; else falhas := falhas || ' | 1 envio: ' || n; end if;
  -- 2: adaptação em dias: sem data até o carro chegar; chega, vira data
  insert into public.oples (opl, status_geral, prazo_dias_apos_chegada) values ('ZZT9202.2612', 'Em Espera PCP', 30) returning id into b;
  select count(*) into n from public.oples where id = b and data_prometida is null and prometida_dias = 30;
  if n = 1 then ok := ok + 1; else falhas := falhas || ' | 2 dias: ' || n; end if;
  update public.oples set veiculo_chegou_em = now() where id = b;
  select data_prometida into d from public.oples where id = b;
  if d = hoje + 30 then ok := ok + 1; else falhas := falhas || ' | 3 chegada: ' || coalesce(d::text, 'nula'); end if;
  -- 4: garantia não tem data prometida
  insert into public.oples (opl, status_geral, tipo_projeto, data_prevista_entrega) values ('ZZT9203.2612', 'Aguardando Almox', 'Garantia', hoje + 5) returning id into h;
  select count(*) into n from public.oples where id = h and data_prometida is null and prometida_dias is null;
  if n = 1 then ok := ok + 1; else falhas := falhas || ' | 4 garantia'; end if;
  -- 5: mudar direto é barrado; mudar a previsão não mexe na promessa
  begin update public.oples set data_prometida = hoje + 99 where id = a; falhas := falhas || ' | 5 mudou direto';
  exception when sqlstate 'PR010' then ok := ok + 1; end;
  update public.oples set data_prevista_entrega = hoje + 25 where id = a;
  select data_prometida into d from public.oples where id = a;
  if d = hoje + 20 then ok := ok + 1; else falhas := falhas || ' | 6 previsão mexeu na promessa'; end if;
  -- 7: a função exige motivo, um dos dois, o que a tela viu
  begin perform public.op_prometida_gravar(a, hoje + 22, null, 'oi', hoje + 20, null); falhas := falhas || ' | 7 sem motivo'; exception when sqlstate 'PR001' then ok := ok + 1; end;
  begin perform public.op_prometida_gravar(a, hoje + 22, 5, 'Cliente pediu', hoje + 20, null); falhas := falhas || ' | 8 os dois'; exception when sqlstate 'PR002' then ok := ok + 1; end;
  begin perform public.op_prometida_gravar(a, hoje + 22, null, 'Cliente pediu', hoje + 21, null); falhas := falhas || ' | 9 viu errado'; exception when sqlstate 'PR004' then ok := ok + 1; end;
  -- 10: quem não é o vendedor nem gerente não muda; o vendedor muda e fica o histórico
  perform set_config('request.jwt.claims', json_build_object('sub', w_auth::text, 'role', 'authenticated')::text, true);
  begin perform public.op_prometida_gravar(a, hoje + 22, null, 'Cliente pediu', hoje + 20, null); falhas := falhas || ' | 10 outro mudou'; exception when sqlstate 'PR000' then ok := ok + 1; end;
  perform set_config('request.jwt.claims', json_build_object('sub', v_auth::text, 'role', 'authenticated')::text, true);
  r := public.op_prometida_gravar(a, hoje + 22, null, 'Cliente pediu', hoje + 20, null);
  select count(*) into n from public.logs_movimentacao_opl where opl_id = a and evento like 'Data prometida ao cliente:%Motivo: Cliente pediu';
  if (r->>'data_prometida')::date = hoje + 22 and n = 1 then ok := ok + 1; else falhas := falhas || ' | 11 vendedor: ' || r::text || ' ' || n; end if;
  begin perform public.op_prometida_gravar(a, hoje + 22, null, 'Cliente pediu', hoje + 22, null); falhas := falhas || ' | 12 mesma data'; exception when sqlstate 'PR005' then ok := ok + 1; end;
  -- 13: em dias, com o carro já chegado, a data sai na hora
  perform set_config('request.jwt.claims', json_build_object('sub', g_auth::text, 'role', 'authenticated')::text, true);
  r := public.op_prometida_gravar(b, null, 45, 'Peça atrasou', hoje + 30, 30);
  if (r->>'data_prometida')::date = hoje + 45 and (r->>'prometida_dias')::int = 45 then ok := ok + 1; else falhas := falhas || ' | 13 dias com carro: ' || r::text; end if;

  -- 14: retomar sem somar mantém a promessa; somando, anda os dias parados
  perform set_config('acn.pausa', '1', true);
  update public.oples set pausa_comercial_em = now() - interval '3 days', pausa_comercial_motivo = 'ZZT', pausa_comercial_por = 'ZZT' where id = a;
  perform set_config('acn.pausa', '', true);
  perform public.op_retomar(array[a], 'ZZT');
  select data_prometida into d from public.oples where id = a;
  if d = hoje + 22 then ok := ok + 1; else falhas := falhas || ' | 14 retomou somando sem pedir: ' || d; end if;
  perform set_config('acn.pausa', '1', true);
  update public.oples set pausa_comercial_em = now() - interval '3 days', pausa_comercial_motivo = 'ZZT', pausa_comercial_por = 'ZZT' where id = a;
  perform set_config('acn.pausa', '', true);
  perform public.op_retomar(array[a], 'ZZT', true);
  select data_prometida into d from public.oples where id = a;
  if d = hoje + 25 then ok := ok + 1; else falhas := falhas || ' | 15 somar: ' || d; end if;

  -- 16: calendário: a OP com promessa aparece na data prometida; a em dias sem carro não avisa
  update public.oples set data_prevista_entrega = hoje + 40 where id = a;
  select count(*) into n from public.calendario_eventos_base_1(hoje, hoje + 60) e where e.ref_id = a::text and e.fonte = 'op_entrega' and e.dia = hoje + 25 and e.alerta and e.detalhe like 'Prometida ao cliente · previsão da fábrica%';
  if n = 1 then ok := ok + 1; else falhas := falhas || ' | 16 calendário: ' || n; end if;
  insert into public.oples (opl, status_geral, prazo_dias_apos_chegada, data_chegada_veiculo) values ('ZZT9204.2612', 'Em Espera PCP', 10, hoje + 3) returning id into h;
  select count(*) into n from public.calendario_eventos_base_1(hoje, hoje + 60) e where e.ref_id = h::text and e.fonte = 'op_entrega' and e.alerta and e.dia = hoje + 13;
  if n = 1 then ok := ok + 1; else falhas := falhas || ' | 17 em dias sem carro segue avisando: ' || n; end if;
  -- 18: risco: previsão depois da prometida futura avisa o vendedor, uma vez, com a chave #risco
  select count(*) into n from public.calendario_alvos(hoje) x where x.ref_id = a::text || '#risco' and x.usuario_id = v and x.dia = hoje + 25 and x.texto_pronto like 'OP ZZT9201.2612: a previsão%';
  if n = 1 then ok := ok + 1; else falhas := falhas || ' | 18 risco: ' || n; end if;
  update public.oples set data_prevista_entrega = hoje + 24 where id = a;
  select count(*) into n from public.calendario_alvos(hoje) x where x.ref_id = a::text || '#risco';
  if n = 0 then ok := ok + 1; else falhas := falhas || ' | 19 sem risco e avisou'; end if;

  -- 20: um aviso de risco por venda, não por unidade
  insert into public.oples (opl, status_geral, data_prevista_entrega, vendedor) values ('ZZT9205.2612/01', 'Em Producao', hoje + 30, v_nome), ('ZZT9205.2612/02', 'Em Producao', hoje + 30, v_nome);
  update public.oples set data_prevista_entrega = hoje + 45 where opl like 'ZZT9205.2612/%';
  select count(*) into n from public.calendario_alvos(hoje) x where x.usuario_id = v and x.texto_pronto like 'Venda ZZT9205.2612 (2 OPs): a previsão%';
  if n = 1 then ok := ok + 1; else falhas := falhas || ' | 20 lote num aviso só: ' || n; end if;
  -- 21: data que já passou não vira promessa
  insert into public.oples (opl, status_geral, data_prevista_entrega) values ('ZZT9206.2612', 'Aguardando Almox', hoje - 3) returning id into h;
  select count(*) into n from public.oples where id = h and data_prometida is null and prometida_dias is null;
  if n = 1 then ok := ok + 1; else falhas := falhas || ' | 21 data passada virou promessa'; end if;
  -- 22: a OP que passa a envio troca os dias pela data da previsão
  insert into public.oples (opl, status_geral, fluxo_entrega, prazo_dias_apos_chegada, data_chegada_veiculo) values ('ZZT9207.2612', 'Em Espera PCP', 'adaptacao_matriz', 10, hoje + 5) returning id into h;
  update public.oples set fluxo_entrega = 'envio_material' where id = h;
  select count(*) into n from public.oples where id = h and prometida_dias is null and data_prometida = data_prevista_entrega;
  if n = 1 then ok := ok + 1; else falhas := falhas || ' | 22 virou envio e ficou em dias'; end if;

  raise exception 'TESTE PROMETIDA: % certas. Falhas:%', ok, coalesce(nullif(falhas, ''), ' nenhuma');
end
$teste$;
