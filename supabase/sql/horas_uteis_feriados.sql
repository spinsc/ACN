-- Feriados e férias coletivas contam na conta de horas úteis (item 6.1 do PLANO_PCP.md, decisão D6 do Matheus em 15/12/2026).
-- Antes, `horas_uteis` só pulava sábado e domingo: o recesso de fim de ano, o Natal e as pontes entravam como dia útil e estragavam o tempo do PCP e do Almoxarifado
-- (o relógio de uma OP parada no recesso crescia 9h45 por dia). Agora o dia que está na tabela `feriados` (de `data` até `data_fim`, as duas contam; `data_fim` vazia = um dia só)
-- também não conta. É a MESMA regra de src/utils/horasUteis.ts (o front lê a mesma tabela); as duas contas têm de andar juntas.
--
-- O que muda: só o corpo da função (a assinatura é a mesma; nada a regerar nos tipos). Quem a chama: o gatilho `oples_medir_almoxarifado` (tempo_almoxarifado_horas e almox_horas_na_fila,
-- gravados quando a OP sai da fila do Almoxarifado) e o roteiro único `almox_medicao_passado.sql`. NENHUM valor já gravado é refeito (regra 4): o tempo de OPs que já saíram da fila fica
-- como foi medido; vale daqui para frente.
-- Custo: uma consulta a uma tabela de ~20 linhas por dia do intervalo, só quando uma OP muda de etapa na fila do Almoxarifado (medido em 15/12/2026, ver o fim do arquivo).
-- Reverter: horas_uteis_feriados_reverter.sql. Conferir: horas_uteis_feriados_teste.sql (tudo desfeito).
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
    and not exists (select 1 from public.feriados fe where d::date between fe.data and greatest(fe.data, coalesce(fe.data_fim, fe.data)))
$$;
revoke all on function public.horas_uteis(timestamptz, timestamptz) from public, anon;
grant execute on function public.horas_uteis(timestamptz, timestamptz) to authenticated, service_role;
