-- Conferências do motivo da espera do PCP (pcp_motivo_espera.sql), com OPs ZZTESTE. Termina em erro de propósito: o banco desfaz tudo; o resultado vem na mensagem.
do $$
declare
  id1 uuid; r public.oples%rowtype; ok int := 0; falhas text := '';
begin
  insert into public.oples (opl, tipo_projeto, status_geral) values ('ZZTESTE-PCP-MOTIVO', 'Adaptação', 'Em Espera PCP') returning id into id1;

  update public.oples set pcp_motivo_espera = 'carro', pcp_motivo_obs = 'ZZ' where id = id1;
  select * into r from public.oples where id = id1;
  if r.pcp_motivo_espera = 'carro' and r.pcp_motivo_obs = 'ZZ' then ok := ok + 1; else falhas := falhas || ' gravar'; end if;

  -- outra coluna não apaga
  update public.oples set cliente_nome = 'ZZTESTE' where id = id1;
  -- gravar a MESMA etapa não apaga
  update public.oples set status_geral = 'Em Espera PCP' where id = id1;
  select * into r from public.oples where id = id1;
  if r.pcp_motivo_espera = 'carro' then ok := ok + 1; else falhas := falhas || ' mesma-etapa'; end if;

  -- mudar de etapa apaga os dois
  update public.oples set status_geral = 'Aguardando Almox' where id = id1;
  select * into r from public.oples where id = id1;
  if r.pcp_motivo_espera is null and r.pcp_motivo_obs is null then ok := ok + 1; else falhas := falhas || ' mudou-etapa'; end if;

  -- o motivo gravado junto com a mudança de etapa também não sobrevive (vale para a etapa nova só depois)
  update public.oples set status_geral = 'Em Espera PCP', pcp_motivo_espera = 'material' where id = id1;
  select * into r from public.oples where id = id1;
  if r.pcp_motivo_espera is null then ok := ok + 1; else falhas := falhas || ' junto-da-mudanca'; end if;

  -- e pode gravar de novo na etapa nova
  update public.oples set pcp_motivo_espera = 'comercial' where id = id1;
  select * into r from public.oples where id = id1;
  if r.pcp_motivo_espera = 'comercial' then ok := ok + 1; else falhas := falhas || ' regravar'; end if;

  -- a última liberação da BOM grava o par
  update public.oples set usuario_liberacao_bom = 'ZZTESTE (conta de teste)', bom_liberada_em = now() where id = id1;
  select * into r from public.oples where id = id1;
  if r.usuario_liberacao_bom = 'ZZTESTE (conta de teste)' and r.bom_liberada_em is not null then ok := ok + 1; else falhas := falhas || ' bom'; end if;

  raise exception 'RESULTADO: % conferências certas%', ok, case when falhas = '' then ', nenhuma falha' else ', FALHAS:' || falhas end;
end $$;
