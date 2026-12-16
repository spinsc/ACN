-- Preenche o passado do indicador do PCP pelo histórico das OPs (90 dias; o Matheus escolheu preencher em 16/12/2026). Grava SÓ as colunas novas, que estavam vazias; o
-- tempo_pcp_horas antigo não muda. As pausas do Comercial (recurso novo) não são descontadas no passado. Desfazer: voltar as colunas pcp_* a nulo.
set local lock_timeout = '3s';

with ev as (
  select l.opl_id, l.data_hora as quando, coalesce(l.status_anterior, '') as de, coalesce(l.status_novo, '') as para from public.logs_movimentacao_opl l where l.opl_id is not null
), trechos(trecho, dentro, fim) as (
  values (1, array['Em Espera PCP', 'Devolvida PCP'], array['Aguardando Almox', 'Aguardando Embalagem']),
         (2, array['Kit OK - Aguardando PCP'], array['Aguardando Inicio Producao', 'Aguardando Embalagem'])
), saidas as (
  select t.trecho, t.dentro, t.fim, e.opl_id, e.quando, e.para from trechos t join ev e on e.de = any(t.dentro) and not e.para = any(t.dentro) and e.para not in ('', 'Cancelado', 'Cancelada')
  where e.quando >= now() - interval '90 days'
), pares as (
  select s.*, coalesce((select max(x.quando) from ev x where x.opl_id = s.opl_id and x.quando <= s.quando and x.para = any(s.dentro) and not x.de = any(s.dentro)),
                       case when s.trecho = 1 then o.data_chegada_pcp end) as ini
  from saidas s join public.oples o on o.id = s.opl_id
  where o.excluida_em is null and o.pcp_horas_ate_kiting is null and o.pcp_horas_ate_producao is null
), por_op as (
  select opl_id,
    round(sum(public.horas_uteis(ini, quando)) filter (where trecho = 1), 2) as h1, max(quando) filter (where trecho = 1 and para = any(fim)) as f1,
    round(sum(public.horas_uteis(ini, quando)) filter (where trecho = 2), 2) as h2, max(quando) filter (where trecho = 2 and para = any(fim)) as f2
  from pares where ini is not null group by opl_id
)
update public.oples o set pcp_horas_ate_kiting = p.h1, pcp_kiting_em = p.f1, pcp_horas_ate_producao = p.h2, pcp_producao_em = p.f2 from por_op p where o.id = p.opl_id;

-- as OPs que estão com o PCP agora: desde quando (a última entrada no trecho; sem registro, a chegada ou o kit pronto)
update public.oples o set pcp_pausa_horas = 0, pcp_entrou_em = coalesce(
  (select max(l.data_hora) from public.logs_movimentacao_opl l where l.opl_id = o.id
     and l.status_novo = any(case when o.status_geral = 'Kit OK - Aguardando PCP' then array['Kit OK - Aguardando PCP'] else array['Em Espera PCP', 'Devolvida PCP'] end)
     and not coalesce(l.status_anterior = any(case when o.status_geral = 'Kit OK - Aguardando PCP' then array['Kit OK - Aguardando PCP'] else array['Em Espera PCP', 'Devolvida PCP'] end), false)),
  case when o.status_geral = 'Kit OK - Aguardando PCP' then o.data_recebimento_almox else o.data_chegada_pcp end,
  now())
where o.status_geral in ('Em Espera PCP', 'Devolvida PCP', 'Kit OK - Aguardando PCP') and o.excluida_em is null and o.pcp_entrou_em is null;
