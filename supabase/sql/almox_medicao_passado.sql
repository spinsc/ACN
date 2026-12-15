-- Preenche o passado do indicador do Almoxarifado pelo histórico das OPs (90 dias; autorizado pelo Matheus em 14/12/2026). Grava só o tempo e as duas datas; rádio (Telecom)
-- fica de fora e nada que já tenha tempo é regravado. O que havia antes fica em almox_medicao_passado_antes (para desfazer: voltar os três campos a partir dela).
set local lock_timeout = '3s';

create table if not exists public.almox_medicao_passado_antes (
  id uuid primary key,
  data_liberacao_almox timestamptz,
  data_recebimento_almox timestamptz,
  tempo_almoxarifado_horas numeric,
  gravado_em timestamptz not null default now()
);
revoke all on public.almox_medicao_passado_antes from anon, authenticated, public;

with fila(s) as (values ('Aguardando Almox'), ('Aguardando Embalagem')),
ev as (
  select l.opl_id, l.data_hora as quando, l.status_novo as para,
         coalesce(l.status_anterior, '') in (select s from fila) as de_fila, coalesce(l.status_novo, '') in (select s from fila) as para_fila
  from public.logs_movimentacao_opl l
),
entradas as (select opl_id, quando from ev where para_fila and not de_fila),
saidas as (
  select opl_id, quando from ev
  where de_fila and not para_fila and quando >= now() - interval '90 days'
    and coalesce(para, '') not in ('Em Espera PCP', 'Devolvida PCP', 'Devolvida Comercial', 'Devolvida para Engenharia', 'Cancelado', 'Cancelada')
),
pares as (select s.opl_id, s.quando as fim, (select max(e.quando) from entradas e where e.opl_id = s.opl_id and e.quando <= s.quando) as ini from saidas s),
por_op as (
  select opl_id, round(sum(public.horas_uteis(ini, fim)), 2) as horas, (array_agg(ini order by fim desc))[1] as ult_ini, max(fim) as ult_fim
  from pares where ini is not null group by opl_id
),
alvo as (
  select o.id, p.horas, p.ult_ini, p.ult_fim, coalesce(o.status_geral, '') in (select s from fila) as na_fila
  from por_op p join public.oples o on o.id = p.opl_id
  where o.excluida_em is null and coalesce(o.tipo_projeto, '') <> 'Radio' and o.tempo_almoxarifado_horas is null
),
guardado as (
  insert into public.almox_medicao_passado_antes (id, data_liberacao_almox, data_recebimento_almox, tempo_almoxarifado_horas)
  select o.id, o.data_liberacao_almox, o.data_recebimento_almox, o.tempo_almoxarifado_horas from public.oples o join alvo a on a.id = o.id
  on conflict (id) do nothing
  returning id
)
update public.oples o
set tempo_almoxarifado_horas = a.horas,
    -- na OP que está na fila agora, as datas são da passagem atual: não mexer
    data_liberacao_almox = case when a.na_fila then o.data_liberacao_almox else a.ult_ini end,
    data_recebimento_almox = case when a.na_fila then o.data_recebimento_almox else a.ult_fim end
from alvo a
where o.id = a.id;
