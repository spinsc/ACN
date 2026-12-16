-- PCP, Onda 1.7 (15/12/2026): o motivo da espera da OP no PCP e quem/quando liberou a BOM por último.
-- Por quê: a mediana no PCP é de 77 h úteis e 24% das OPs passam de 7 dias sem nenhum motivo registrado; a passagem de turno não sabe quem montou a BOM.
-- * pcp_motivo_espera / pcp_motivo_obs: por que a OP está parada no PCP (lista fixa na tela, PcpFila.ts). Valem para a etapa atual: o gatilho apaga quando a OP muda de etapa,
--   por qualquer caminho (tela do PCP, Almoxarifado, Comercial, devolução).
-- * bom_liberada_em: a última liberação da BOM (o par de usuario_liberacao_bom, que já existe e acompanha renome). data_liberacao_bom continua sendo a PRIMEIRA, porque o relógio do PCP a usa.
-- Nenhuma linha existente é preenchida (CLAUDE.md, regra 4). Reverter: pcp_motivo_espera_reverter.sql. Conferir: pcp_motivo_espera_teste.sql (tudo desfeito).
set local lock_timeout = '3s';

alter table public.oples add column if not exists pcp_motivo_espera text;
alter table public.oples add column if not exists pcp_motivo_obs text;
alter table public.oples add column if not exists bom_liberada_em timestamptz;

create or replace function public.oples_limpar_motivo_pcp()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.pcp_motivo_espera := null;
  new.pcp_motivo_obs := null;
  return new;
end $$;
revoke all on function public.oples_limpar_motivo_pcp() from public, anon, authenticated;

create or replace trigger oples_pcp_motivo_limpa
  before update of status_geral on public.oples
  for each row
  when (old.status_geral is distinct from new.status_geral and new.pcp_motivo_espera is not null)
  execute function public.oples_limpar_motivo_pcp();
