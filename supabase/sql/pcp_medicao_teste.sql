-- Conferências da medição do PCP (6.2/6.3), com OPs ZZTESTE. Termina em erro de propósito: o banco desfaz tudo; o resultado vem na mensagem.
do $$
declare
  r public.oples%rowtype; a uuid; b uuid; c uuid; d uuid; ok int := 0; f text := ''; h1 numeric; h2 numeric; t0 timestamptz; primeira timestamptz := '2026-12-01 10:00-03';
begin
  insert into public.oples (opl, tipo_projeto, status_geral) values ('ZZTESTE-PCP-1', 'Adaptação', 'Em Espera PCP') returning id into a;
  select * into r from public.oples where id = a;
  if r.pcp_entrou_em is not null and r.pcp_horas_ate_kiting is null then ok := ok + 1; else f := f || ' entrada'; end if;

  -- trocar entre Em Espera e Devolvida PCP não recomeça o trecho
  update public.oples set pcp_entrou_em = '2026-12-10 08:00-03' where id = a;
  update public.oples set status_geral = 'Devolvida PCP' where id = a;
  select * into r from public.oples where id = a;
  if r.pcp_entrou_em = '2026-12-10 08:00-03'::timestamptz then ok := ok + 1; else f := f || ' recomecou'; end if;

  -- libera o kiting: trecho 1 medido pelo banco, por cima do número que a tela mandar
  h1 := round(public.horas_uteis('2026-12-10 08:00-03', now()), 2);
  update public.oples set status_geral = 'Aguardando Almox', tempo_pcp_horas = 999, data_liberacao_pcp = primeira where id = a;
  select * into r from public.oples where id = a;
  if r.pcp_horas_ate_kiting = h1 and r.pcp_kiting_em is not null and r.tempo_pcp_horas = h1 and r.pcp_entrou_em is null then ok := ok + 1; else f := f || ' kiting=' || coalesce(r.pcp_horas_ate_kiting::text, 'nulo') || ' tempo=' || coalesce(r.tempo_pcp_horas::text, 'nulo'); end if;

  -- kit pronto até a produção: trecho 2; a data da primeira liberação fica
  update public.oples set status_geral = 'Kit OK - Aguardando PCP' where id = a;
  update public.oples set pcp_entrou_em = '2026-12-14 08:00-03' where id = a;
  h2 := round(public.horas_uteis('2026-12-14 08:00-03', now()), 2);
  update public.oples set status_geral = 'Aguardando Inicio Producao', data_liberacao_pcp = now() where id = a;
  select * into r from public.oples where id = a;
  if r.pcp_horas_ate_producao = h2 and r.pcp_producao_em is not null and r.tempo_pcp_horas = h1 + h2 then ok := ok + 1; else f := f || ' producao=' || coalesce(r.pcp_horas_ate_producao::text, 'nulo'); end if;
  if r.data_liberacao_pcp = primeira then ok := ok + 1; else f := f || ' data-sobrescrita'; end if;

  -- pausa do Comercial: não conta (10/12 08:00 entrou, pausada desde 11/12 08:00: sobra o dia 10 inteiro)
  insert into public.oples (opl, tipo_projeto, status_geral) values ('ZZTESTE-PCP-2', 'Adaptação', 'Em Espera PCP') returning id into b;
  update public.oples set pcp_entrou_em = '2026-12-10 08:00-03' where id = b;
  perform set_config('acn.pausa', '1', true);
  update public.oples set pausa_comercial_em = '2026-12-11 08:00-03', pausa_comercial_motivo = 'ZZTESTE ensaio' where id = b;
  update public.oples set pausa_comercial_em = null, pausa_comercial_motivo = null where id = b;
  perform set_config('acn.pausa', '', true);
  update public.oples set status_geral = 'Aguardando Almox' where id = b;
  select * into r from public.oples where id = b;
  if r.pcp_horas_ate_kiting = 9.75 then ok := ok + 1; else f := f || ' pausa=' || coalesce(r.pcp_horas_ate_kiting::text, 'nulo'); end if;

  -- cancelar não conta; devolver ao Comercial conta o tempo, sem "kiting liberado"
  insert into public.oples (opl, tipo_projeto, status_geral) values ('ZZTESTE-PCP-3', 'Adaptação', 'Em Espera PCP') returning id into c;
  update public.oples set status_geral = 'Cancelado' where id = c;
  select * into r from public.oples where id = c;
  if r.pcp_horas_ate_kiting is null and r.pcp_entrou_em is null then ok := ok + 1; else f := f || ' cancelada'; end if;
  insert into public.oples (opl, tipo_projeto, status_geral) values ('ZZTESTE-PCP-4', 'Adaptação', 'Em Espera PCP') returning id into d;
  update public.oples set pcp_entrou_em = '2026-12-10 08:00-03' where id = d;
  update public.oples set status_geral = 'Devolvida Comercial' where id = d;
  select * into r from public.oples where id = d;
  if r.pcp_horas_ate_kiting > 0 and r.pcp_kiting_em is null then ok := ok + 1; else f := f || ' comercial'; end if;
  -- e, reenviada, o segundo trecho soma no primeiro
  h1 := r.pcp_horas_ate_kiting;
  update public.oples set status_geral = 'Em Espera PCP' where id = d;
  update public.oples set pcp_entrou_em = '2026-12-15 08:00-03' where id = d;
  update public.oples set status_geral = 'Aguardando Almox' where id = d;
  select * into r from public.oples where id = d;
  if r.pcp_horas_ate_kiting = h1 + round(public.horas_uteis('2026-12-15 08:00-03', now()), 2) then ok := ok + 1; else f := f || ' soma=' || r.pcp_horas_ate_kiting::text; end if;

  -- gravar a mesma etapa não recomeça nada
  update public.oples set status_geral = 'Aguardando Almox' where id = d;
  if (select pcp_horas_ate_kiting from public.oples where id = d) = r.pcp_horas_ate_kiting then ok := ok + 1; else f := f || ' regravou'; end if;
  raise exception 'ENSAIO 6.3: % de 10 certas.%', ok, f;
end $$;
