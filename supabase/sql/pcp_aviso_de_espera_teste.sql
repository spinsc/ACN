-- Ensaio do aviso diário do PCP (pcp_aviso_de_espera.sql): tudo é desfeito no fim; o relatório vem na mensagem de erro que começa com "ENSAIO PCP ESPERA".
begin;
set local lock_timeout = '2s';
set local statement_timeout = '30s';
create temp table _antes on commit drop as
  select (select count(*) from public.calendario_eventos_base(current_date - 30, current_date + 30)) as base,
         (select count(*) from public.calendario_alvos((now() at time zone 'America/Sao_Paulo')::date)) as alvos;

-- >>> MIGRAÇÃO EM ENSAIO <<<
create or replace function public.calendario_eventos_pcp(p_inicio date, p_fim date)
returns table(fonte text, ref_id text, dia date, hora time without time zone, titulo text, detalhe text, responsavel text, emails text[], nomes text[], perfis text[], aba_destino text, concluido boolean, alerta boolean, extra jsonb)
language sql stable security definer set search_path to 'public', 'pg_temp'
as $function$
  with hoje as (select (now() at time zone 'America/Sao_Paulo')::date as d),
  op as (
    select o.status_geral, coalesce(o.data_chegada_pcp, o.data_liberacao_bom) as inicio, o.data_liberacao_almox as entrou,
           o.data_recebimento_almox as saiu, o.almox_horas_na_fila as somadas,
           (o.status_geral in ('Aguardando Almox', 'Aguardando Embalagem')) as na_fila
      from public.oples o, hoje
     where hoje.d between p_inicio and p_fim
       and o.excluida_em is null and o.pausa_comercial_em is null
       and (o.status_geral in ('Em Espera PCP', 'Kit OK - Aguardando PCP')
            or (o.status_geral = 'Aguardando Almox' and o.status_almox = 'Liberado com Pendencia'
                and not (coalesce(o.tipo_projeto, '') = 'Venda para Envio' or coalesce(o.fluxo_entrega, '') in ('envio_material', 'envio_adaptacao_terceiro'))))
  ),
  t as (
    select greatest(0, public.horas_uteis(op.inicio, now()) - case
             when op.somadas is not null then op.somadas + case when op.na_fila and op.entrou is not null then public.horas_uteis(op.entrou, now()) else 0 end
             when op.entrou is not null and op.entrou >= op.inicio and coalesce(op.saiu, case when op.na_fila then now() end) is not null
               then public.horas_uteis(op.entrou, coalesce(op.saiu, now()))
             else 0 end) as horas
      from op where op.inicio is not null
  ),
  r as (select count(*) as paradas_total, count(*) filter (where horas > 48) as paradas, max(horas) as maior from t),
  esperando as (select count(*) as n from op),
  quem as (
    select array_agg(lower(trim(u.email))) as emails
      from public.auth_usuarios u
     where coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid'
       and (exists (select 1 from public.notificacoes_responsaveis n where n.perfil = 'PCP' and n.usuario_id = u.id)
            or (u.perfil <> 'Admin' and u.abas_permitidas ? 'pcp'))
  )
  select 'pcp_espera'::text, 'fila'::text, hoje.d, null::time,
         'PCP: ' || esperando.n || case when esperando.n = 1 then ' OP esperando, ' else ' OPs esperando, ' end
           || r.paradas || case when r.paradas = 1 then ' parada há mais de 48 h úteis' else ' paradas há mais de 48 h úteis' end,
         'a mais antiga há ' || floor(r.maior / 9.75) || ' dias úteis; abra o PCP e ordene por "Mais antigas no PCP"',
         null::text, quem.emails, null::text[], null::text[], 'pcp'::text, false, true, null::jsonb
    from r, esperando, quem, hoje
   where r.paradas > 0 and quem.emails is not null
$function$;

revoke all on function public.calendario_eventos_pcp(date, date) from public, anon, authenticated;

do $do$
declare
  corpo text;
  antes text;
begin
  select pg_get_functiondef('public.calendario_eventos_base(date,date)'::regprocedure) into corpo;
  if position('calendario_eventos_pcp' in corpo) = 0 then
    antes := corpo;
    corpo := replace(corpo, 'select * from public.calendario_eventos_contratos(p_inicio, p_fim)',
      'select * from public.calendario_eventos_contratos(p_inicio, p_fim)' || E'\n  union all\n  select * from public.calendario_eventos_pcp(p_inicio, p_fim)');
    if corpo = antes then raise exception 'calendario_eventos_base mudou: não achei o ramo dos contratos'; end if;
    execute corpo;
  end if;

  select pg_get_functiondef('public.calendario_alvos(date)'::regprocedure) into corpo;
  if position('pcp_espera' in corpo) = 0 then
    antes := corpo;
    corpo := replace(corpo, 'when ''terceiro_servico'' then ''terceiros'' when ''ponto_dia'' then ''rh''',
      'when ''terceiro_servico'' then ''terceiros'' when ''ponto_dia'' then ''rh'' when ''pcp_espera'' then ''pcp''');
    if corpo = antes then raise exception 'calendario_alvos mudou: não achei a lista das abas'; end if;
    execute corpo;
  end if;
end
$do$;

do $teste$
declare
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  ok int := 0; falhas text := ''; rel text := '';
  a record; t0 timestamptz; n0 int; p0 int; n1 int; p1 int; e record; destinos int; q int;
begin
  t0 := clock_timestamp();
  select * into e from public.calendario_eventos_pcp(hoje, hoje);
  rel := rel || format(E'evento: %s | %s\ncusto da fonte: %s ms\n', e.titulo, e.detalhe, round(extract(epoch from clock_timestamp() - t0) * 1000));
  if e.fonte = 'pcp_espera' and e.dia = hoje and e.alerta and e.aba_destino = 'pcp' then ok := ok + 1; else falhas := falhas || ' evento'; end if;
  if (select count(*) from public.calendario_eventos_pcp(hoje - 10, hoje - 1)) = 0 then ok := ok + 1; else falhas := falhas || ' passado'; end if;

  select count(*) into q from unnest(e.emails) m(email) where m.email like '%@teste.acn.invalid';
  if q = 0 then ok := ok + 1; else falhas := falhas || ' conta-de-teste'; end if;
  select count(*) into q from public.notificacoes_responsaveis n join public.auth_usuarios u on u.id = n.usuario_id
   where n.perfil = 'PCP' and coalesce(u.ativo, false) and not (lower(trim(u.email)) = any (e.emails));
  if q = 0 then ok := ok + 1; else falhas := falhas || ' responsavel-fora'; end if;
  select count(*) into q from public.auth_usuarios u where u.perfil = 'Admin' and lower(trim(u.email)) = any (e.emails)
     and not exists (select 1 from public.notificacoes_responsaveis n where n.perfil = 'PCP' and n.usuario_id = u.id);
  if q = 0 then ok := ok + 1; else falhas := falhas || ' admin-so-com-a-aba'; end if;
  destinos := coalesce(array_length(e.emails, 1), 0);
  rel := rel || format(E'destinatários: %s\n', destinos);

  select count(*) into q from public.calendario_alvos(hoje) x where x.fonte = 'pcp_espera' and x.aba_destino = 'pcp' and x.dia = hoje and x.dias_atraso = 0 and x.ref_id = 'fila';
  if q = destinos and destinos > 0 then ok := ok + 1; else falhas := falhas || ' alvos(' || q || ')'; end if;
  select * into a from _antes;
  select count(*) into q from public.calendario_alvos(hoje) x where x.fonte <> 'pcp_espera';
  if q = a.alvos then ok := ok + 1; else falhas := falhas || ' outros-alvos(' || a.alvos || '->' || q || ')'; end if;
  t0 := clock_timestamp();
  select count(*) into q from public.calendario_eventos_base(current_date - 30, current_date + 30);
  rel := rel || format(E'base do calendário (2 meses): %s eventos (antes %s), %s ms\n', q, a.base, round(extract(epoch from clock_timestamp() - t0) * 1000));
  if q = a.base + 1 then ok := ok + 1; else falhas := falhas || ' base'; end if;
  if not has_function_privilege('authenticated', 'public.calendario_eventos_pcp(date,date)', 'execute')
     and not has_function_privilege('anon', 'public.calendario_eventos_pcp(date,date)', 'execute') then ok := ok + 1; else falhas := falhas || ' direitos'; end if;

  -- a conta, com OPs de teste: antes e depois de 5 OPs ZZTESTE
  n0 := (regexp_match(e.titulo, 'PCP: (\d+) OP'))[1]::int; p0 := (regexp_match(e.titulo, ', (\d+) parada'))[1]::int;
  insert into public.oples (opl, tipo_projeto, status_geral, data_chegada_pcp) values ('ZZTESTE-ESP-VELHA', 'Adaptação', 'Em Espera PCP', now() - interval '60 days');
  insert into public.oples (opl, tipo_projeto, status_geral, data_chegada_pcp) values ('ZZTESTE-ESP-NOVA', 'Adaptação', 'Em Espera PCP', now() - interval '1 hour');
  insert into public.oples (opl, tipo_projeto, status_geral, data_chegada_pcp, pausa_comercial_em, pausa_comercial_motivo) values ('ZZTESTE-ESP-PAUSADA', 'Adaptação', 'Em Espera PCP', now() - interval '60 days', now(), 'ensaio do aviso');
  insert into public.oples (opl, tipo_projeto, status_geral, status_almox, data_chegada_pcp, fluxo_entrega) values ('ZZTESTE-ESP-ENVIO', 'Adaptação', 'Aguardando Almox', 'Liberado com Pendencia', now() - interval '60 days', 'envio_material');
  insert into public.oples (opl, tipo_projeto, status_geral, status_almox, data_chegada_pcp, fluxo_entrega) values ('ZZTESTE-ESP-FILA', 'Adaptação', 'Aguardando Almox', 'Liberado com Pendencia', now() - interval '60 days', 'adaptacao_matriz');
  update public.oples set almox_horas_na_fila = 100000 where opl = 'ZZTESTE-ESP-FILA';
  select * into e from public.calendario_eventos_pcp(hoje, hoje);
  n1 := (regexp_match(e.titulo, 'PCP: (\d+) OP'))[1]::int; p1 := (regexp_match(e.titulo, ', (\d+) parada'))[1]::int;
  rel := rel || format(E'esperando %s->%s, paradas %s->%s\n', n0, n1, p0, p1);
  if n1 = n0 + 3 then ok := ok + 1; else falhas := falhas || ' quem-espera'; end if;
  if p1 = p0 + 1 then ok := ok + 1; else falhas := falhas || ' tolerancia'; end if;

  raise exception E'ENSAIO PCP ESPERA: % certas, falhas:%\n%', ok, coalesce(nullif(falhas, ''), ' nenhuma'), rel;
end
$teste$;
rollback;
