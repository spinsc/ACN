-- Desfaz horas_uteis_feriados.sql: a função volta a pular só sábado e domingo (o corpo de antes, de almox_medicao.sql). Nenhum dado é mexido.
set local lock_timeout = '3s';

create or replace function public.horas_uteis(p_inicio timestamptz, p_fim timestamptz)
returns numeric
language sql
stable
set search_path = public
as $$
  select (coalesce(sum(greatest(extract(epoch from (least(t.f, d::date + time '17:45') - greatest(t.i, d::date + time '08:00'))), 0)), 0) / 3600)::numeric
  from (select p_inicio at time zone 'America/Sao_Paulo' as i, p_fim at time zone 'America/Sao_Paulo' as f) t
  cross join lateral generate_series(date_trunc('day', t.i), date_trunc('day', t.f), interval '1 day') as d
  where p_inicio is not null and p_fim is not null and p_fim > p_inicio and extract(isodow from d) < 6
$$;
revoke all on function public.horas_uteis(timestamptz, timestamptz) from public, anon;
grant execute on function public.horas_uteis(timestamptz, timestamptz) to authenticated, service_role;
