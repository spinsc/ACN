-- Conferências da devolução com categoria, com OPs ZZTESTE. Termina em erro de propósito: o banco desfaz tudo; o resultado vem na mensagem.
do $$
declare
  r public.oples%rowtype; id1 uuid; ok int := 0; falhas text := ''; antes numeric; pid uuid; dev public.op_devolucoes%rowtype;
begin
  insert into public.oples (opl, tipo_projeto, status_geral, data_chegada_pcp) values ('ZZTESTE-DEV-1', 'Adaptação', 'Aguardando Almox', now() - interval '20 days') returning id into id1;
  -- devolvida ao PCP: não conta no indicador, mas conta no relógio do PCP
  update public.oples set data_liberacao_almox = now() - interval '7 days' where id = id1;
  update public.oples set status_geral = 'Em Espera PCP' where id = id1;
  select * into r from public.oples where id = id1;
  if r.tempo_almoxarifado_horas is null and r.data_recebimento_almox is null and r.almox_horas_na_fila > 0 then ok := ok + 1; else falhas := falhas || ' volta=' || coalesce(r.almox_horas_na_fila::text, 'nulo'); end if;
  antes := r.almox_horas_na_fila;
  -- nova passagem e kit feito: acumula no relógio do PCP; o indicador leva só esta passagem
  update public.oples set status_geral = 'Aguardando Almox' where id = id1;
  update public.oples set data_liberacao_almox = now() - interval '4 days' where id = id1;
  update public.oples set status_geral = 'Kit OK - Aguardando PCP' where id = id1;
  select * into r from public.oples where id = id1;
  if r.almox_horas_na_fila > antes and r.tempo_almoxarifado_horas > 0 and r.tempo_almoxarifado_horas < r.almox_horas_na_fila then ok := ok + 1; else falhas := falhas || ' acumula=' || coalesce(r.almox_horas_na_fila::text, 'nulo'); end if;
  -- reenvio ao PCP (chegada nova): zera o acumulado
  update public.oples set status_geral = 'Devolvida Comercial' where id = id1;
  update public.oples set status_geral = 'Em Espera PCP', data_chegada_pcp = now() where id = id1;
  select * into r from public.oples where id = id1;
  if r.almox_horas_na_fila is null then ok := ok + 1; else falhas := falhas || ' reenvio'; end if;

  -- o registro da devolução: pessoa por ID e categorias fechadas
  select id into pid from public.auth_usuarios where nome = 'ZZTESTE (conta de teste)' limit 1;
  insert into public.op_devolucoes (opl_id, opl, origem, destino, categoria, motivo, criado_por_nome) values (id1, 'ZZTESTE-DEV-1', 'Almoxarifado', 'pcp', 'item_faltando', 'ZZ', 'ZZTESTE (conta de teste)') returning * into dev;
  if pid is not null and dev.criado_por_nome_pessoa_id = pid then ok := ok + 1; else falhas := falhas || ' pessoa'; end if;
  begin
    insert into public.op_devolucoes (opl_id, opl, origem, destino, categoria, motivo) values (id1, 'x', 'Almoxarifado', 'pcp', 'inventada', 'ZZ');
    falhas := falhas || ' aceitou-categoria';
  exception when check_violation then ok := ok + 1; end;
  begin
    insert into public.op_devolucoes (opl_id, opl, origem, destino, motivo) values (id1, 'x', 'Almoxarifado', 'pcp', '   ');
    falhas := falhas || ' aceitou-motivo-vazio';
  exception when check_violation then ok := ok + 1; end;

  -- direitos: quem entrou lê e grava; ninguém altera nem apaga; a chave pública não toca
  if has_table_privilege('authenticated', 'public.op_devolucoes', 'select') and has_table_privilege('authenticated', 'public.op_devolucoes', 'insert')
     and not has_table_privilege('authenticated', 'public.op_devolucoes', 'update') and not has_table_privilege('authenticated', 'public.op_devolucoes', 'delete')
     and not has_table_privilege('anon', 'public.op_devolucoes', 'select') and not has_table_privilege('anon', 'public.op_devolucoes', 'insert') then ok := ok + 1; else falhas := falhas || ' direitos'; end if;
  if (select relrowsecurity from pg_class where oid = 'public.op_devolucoes'::regclass) and (select count(*) from pg_policies where tablename = 'op_devolucoes') = 2 then ok := ok + 1; else falhas := falhas || ' politicas'; end if;

  raise exception 'CONFERÊNCIA DA DEVOLUÇÃO: % certas; falhas:%', ok, case when falhas = '' then ' nenhuma' else falhas end;
end
$$;
