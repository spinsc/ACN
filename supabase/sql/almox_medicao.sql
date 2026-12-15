-- Medir o Almoxarifado (Onda 3 do PLANO_ALMOXARIFADO.md, 14/12/2026, autorizado pelo Matheus). O tempo do Almoxarifado nunca era gravado (indicador vazio desde sempre) e
-- o relógio do PCP contava junto o tempo em que o kit estava sendo separado (decisão D3: ele para). Gravar pela tela seria esquecer algum caminho (kit, lote, embalagem,
-- parte de venda composta, rádio que nasce direto): por isso é o banco que anota quando a OP entra e sai da fila.
set local lock_timeout = '3s';

alter table public.oples add column if not exists almox_motivo_espera text;   -- por que o kit está parado (lista fixa em AlmoxFila.ts)
alter table public.oples add column if not exists almox_motivo_obs text;

-- Horas úteis (seg a sex, 8h às 17h45, horário de Brasília): a MESMA conta de src/utils/horasUteis.ts, usada nos outros indicadores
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

create or replace function public.oples_medir_almoxarifado()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  fila constant text[] := array['Aguardando Almox', 'Aguardando Embalagem'];
  entrou boolean;
  saiu boolean;
  inicio timestamptz;
begin
  entrou := coalesce(new.status_geral = any (fila), false) and (tg_op = 'INSERT' or not coalesce(old.status_geral = any (fila), false));
  saiu := tg_op = 'UPDATE' and coalesce(old.status_geral = any (fila), false) and not coalesce(new.status_geral = any (fila), false);
  if entrou then
    -- nova passagem pela fila: a espera recomeça e o motivo antigo não vale mais
    new.data_liberacao_almox := now();
    new.data_recebimento_almox := null;
    new.almox_motivo_espera := null;
    new.almox_motivo_obs := null;
  elsif saiu
    -- voltar atrás (devolvida ou cancelada) não é kit feito; rádio é do Telecom
    and coalesce(new.status_geral, '') not in ('Em Espera PCP', 'Devolvida PCP', 'Devolvida Comercial', 'Devolvida para Engenharia', 'Cancelado', 'Cancelada')
    and coalesce(new.tipo_projeto, '') <> 'Radio' then
    -- OP que já estava na fila antes desta regra: a entrada é a última do histórico (a liberação do PCP pode ser de uma volta anterior)
    inicio := coalesce(old.data_liberacao_almox,
      (select max(l.data_hora) from public.logs_movimentacao_opl l where l.opl_id = new.id and l.status_novo = any (fila) and not coalesce(l.status_anterior = any (fila), false)),
      old.data_liberacao_pcp);
    if inicio is not null then
      new.data_liberacao_almox := inicio;
      new.data_recebimento_almox := now();
      -- soma as passagens: a OP que volta para refazer o kit acumula
      new.tempo_almoxarifado_horas := round(coalesce(old.tempo_almoxarifado_horas, 0) + public.horas_uteis(inicio, now()), 2);
    end if;
  end if;
  return new;
exception when others then
  -- medir nunca pode impedir a OP de andar
  raise warning 'oples_medir_almoxarifado: %', sqlerrm;
  return new;
end
$$;
revoke all on function public.oples_medir_almoxarifado() from public, anon, authenticated;

create or replace trigger oples_medir_almoxarifado
  before insert or update of status_geral on public.oples
  for each row execute function public.oples_medir_almoxarifado();
