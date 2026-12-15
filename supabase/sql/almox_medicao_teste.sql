-- Conferências da medição do Almoxarifado, com OPs ZZTESTE. Termina em erro de propósito: o banco desfaz tudo; o resultado vem na mensagem.
do $$
declare
  r public.oples%rowtype; id1 uuid; id2 uuid; id3 uuid; ok int := 0; falhas text := '';
  antes numeric;
begin
  -- horas úteis (2026-12-11 é sexta)
  if public.horas_uteis('2026-12-11 16:00-03', '2026-12-14 09:00-03') = 2.75 then ok := ok + 1; else falhas := falhas || ' sexta→segunda=' || public.horas_uteis('2026-12-11 16:00-03', '2026-12-14 09:00-03'); end if;
  if public.horas_uteis('2026-12-12 10:00-03', '2026-12-13 12:00-03') = 0 then ok := ok + 1; else falhas := falhas || ' fim-de-semana'; end if;
  if public.horas_uteis('2026-12-10 07:00-03', '2026-12-10 19:00-03') = 9.75 then ok := ok + 1; else falhas := falhas || ' dia-inteiro'; end if;
  if public.horas_uteis('2026-12-10 10:00-03', '2026-12-10 09:00-03') = 0 and public.horas_uteis(null, now()) = 0 then ok := ok + 1; else falhas := falhas || ' invertido/nulo'; end if;

  -- entra na fila: anota a entrada
  insert into public.oples (opl, tipo_projeto, status_geral) values ('ZZTESTE-ALMOX-1', 'Adaptação', 'Aguardando Almox') returning id into id1;
  select * into r from public.oples where id = id1;
  if r.data_liberacao_almox is not null and r.data_recebimento_almox is null and r.tempo_almoxarifado_horas is null then ok := ok + 1; else falhas := falhas || ' entrada'; end if;

  -- sai com o kit: tempo em horas úteis desde a entrada
  update public.oples set data_liberacao_almox = now() - interval '10 days' where id = id1;
  update public.oples set status_geral = 'Kit OK - Aguardando PCP' where id = id1;
  select * into r from public.oples where id = id1;
  if r.data_recebimento_almox is not null and r.tempo_almoxarifado_horas = round(public.horas_uteis(r.data_liberacao_almox, r.data_recebimento_almox), 2) and r.tempo_almoxarifado_horas > 0 then ok := ok + 1; else falhas := falhas || ' saida=' || coalesce(r.tempo_almoxarifado_horas::text, 'nulo'); end if;
  antes := r.tempo_almoxarifado_horas;

  -- volta para refazer: a espera recomeça; motivo antigo some; o tempo acumula na próxima saída
  update public.oples set status_geral = 'Aguardando Almox' where id = id1;
  update public.oples set almox_motivo_espera = 'material', almox_motivo_obs = 'ZZ' where id = id1;
  update public.oples set status_geral = 'Aguardando Almox' where id = id1;   -- gravar a mesma etapa não recomeça nada
  select * into r from public.oples where id = id1;
  if r.data_recebimento_almox is null and r.almox_motivo_espera = 'material' and r.data_liberacao_almox > now() - interval '1 minute' then ok := ok + 1; else falhas := falhas || ' volta'; end if;
  update public.oples set data_liberacao_almox = now() - interval '4 days' where id = id1;
  update public.oples set status_geral = 'Aguardando Embalagem' where id = id1;   -- continua na fila: nada muda
  update public.oples set status_geral = 'Aguardando Cotacao Frete' where id = id1;
  select * into r from public.oples where id = id1;
  if r.tempo_almoxarifado_horas > antes and r.almox_motivo_espera = 'material' then ok := ok + 1; else falhas := falhas || ' acumula=' || coalesce(r.tempo_almoxarifado_horas::text, 'nulo'); end if;
  antes := r.tempo_almoxarifado_horas;

  -- entra de novo e é devolvida ao PCP: não conta
  update public.oples set status_geral = 'Aguardando Almox' where id = id1;
  select * into r from public.oples where id = id1;
  if r.almox_motivo_espera is null then ok := ok + 1; else falhas := falhas || ' motivo-ficou'; end if;
  update public.oples set data_liberacao_almox = now() - interval '4 days' where id = id1;
  update public.oples set status_geral = 'Em Espera PCP' where id = id1;
  select * into r from public.oples where id = id1;
  if r.tempo_almoxarifado_horas = antes and r.data_recebimento_almox is null then ok := ok + 1; else falhas := falhas || ' devolvida'; end if;

  -- rádio é do Telecom: não entra no indicador do Almoxarifado
  insert into public.oples (opl, tipo_projeto, status_geral) values ('ZZTESTE-ALMOX-2', 'Radio', 'Aguardando Almox') returning id into id2;
  update public.oples set data_liberacao_almox = now() - interval '4 days' where id = id2;
  update public.oples set status_geral = 'Kit OK - Aguardando PCP' where id = id2;
  select * into r from public.oples where id = id2;
  if r.tempo_almoxarifado_horas is null then ok := ok + 1; else falhas := falhas || ' radio'; end if;

  -- OP que já estava na fila antes da regra (sem a entrada anotada): usa o histórico e, sem ele, a liberação do PCP
  insert into public.oples (opl, tipo_projeto, status_geral) values ('ZZTESTE-ALMOX-3', 'Adaptação', 'Aguardando Almox') returning id into id3;
  update public.oples set data_liberacao_almox = null, data_liberacao_pcp = now() - interval '30 days' where id = id3;
  insert into public.logs_movimentacao_opl (opl_id, numero_opl, setor, evento, status_anterior, status_novo, usuario_nome, data_hora)
    values (id3, 'ZZTESTE-ALMOX-3', 'PCP', 'ZZ volta', 'Aguardando Inicio Producao', 'Aguardando Almox', 'ZZTESTE', now() - interval '7 days');
  update public.oples set status_geral = 'Kit OK - Aguardando PCP' where id = id3;
  select * into r from public.oples where id = id3;
  if abs(extract(epoch from (r.data_liberacao_almox - (now() - interval '7 days')))) < 5 and r.tempo_almoxarifado_horas > 0 then ok := ok + 1; else falhas := falhas || ' antiga=' || coalesce(r.data_liberacao_almox::text, 'nulo'); end if;

  -- quem pode executar
  if not has_function_privilege('anon', 'public.horas_uteis(timestamptz, timestamptz)', 'execute') and has_function_privilege('authenticated', 'public.horas_uteis(timestamptz, timestamptz)', 'execute')
     and not has_function_privilege('authenticated', 'public.oples_medir_almoxarifado()', 'execute') then ok := ok + 1; else falhas := falhas || ' direitos'; end if;

  raise exception 'CONFERÊNCIA DA MEDIÇÃO: % certas; falhas:%', ok, case when falhas = '' then ' nenhuma' else falhas end;
end
$$;
