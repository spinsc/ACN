-- PCP, Onda 6, itens 6.2 e 6.3 do PLANO_PCP.md (decisão D6 do Matheus, 16/12/2026). O tempo do PCP era calculado pela tela, num número só, da chegada até a produção; pelo histórico
-- isso media principalmente o Almoxarifado e a espera do carro. Passa a ser medido pelo banco (como o do Almoxarifado), em dois trechos: 1) chegada ao PCP até liberar o kiting;
-- 2) kit pronto até liberar a produção ou a embalagem. A pausa do Comercial não conta (R2) e a data da primeira liberação do PCP deixa de ser escrita por cima.
-- Aplicado em duas partes (colunas primeiro, gatilho depois), para não segurar a tabela das OPs no horário de uso. Desfazer: pcp_medicao_reverter.sql.

-- ── parte 1: colunas (vazias) ──
set local lock_timeout = '3s';
alter table public.oples
  add column if not exists pcp_entrou_em timestamptz,          -- início do trecho que a OP está agora no PCP (nulo = não está com o PCP)
  add column if not exists pcp_pausa_horas numeric,            -- horas úteis pausadas pelo Comercial dentro desse trecho
  add column if not exists pcp_horas_ate_kiting numeric,       -- trecho 1, somando as passagens
  add column if not exists pcp_kiting_em timestamptz,          -- quando o trecho 1 terminou pela última vez
  add column if not exists pcp_horas_ate_producao numeric,     -- trecho 2, somando as passagens
  add column if not exists pcp_producao_em timestamptz;        -- quando o trecho 2 terminou pela última vez

-- ── parte 2: gatilho ──
create or replace function public.oples_medir_pcp()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  era_antes boolean;
  era_kit boolean;
  vai_antes boolean;
  vai_kit boolean;
  horas numeric;
begin
  vai_antes := coalesce(new.status_geral in ('Em Espera PCP', 'Devolvida PCP'), false);
  vai_kit := coalesce(new.status_geral = 'Kit OK - Aguardando PCP', false);
  if tg_op = 'INSERT' then
    if vai_antes or vai_kit then new.pcp_entrou_em := now(); new.pcp_pausa_horas := 0; end if;
    return new;
  end if;

  -- a pausa do Comercial não conta: ao retomar, soma o que ficou parado neste trecho (com a OP pausada a etapa não muda)
  if old.pausa_comercial_em is not null and new.pausa_comercial_em is null and old.pcp_entrou_em is not null then
    new.pcp_pausa_horas := coalesce(old.pcp_pausa_horas, 0) + public.horas_uteis(greatest(old.pausa_comercial_em, old.pcp_entrou_em), now());
  end if;
  if new.status_geral is not distinct from old.status_geral then return new; end if;

  era_antes := coalesce(old.status_geral in ('Em Espera PCP', 'Devolvida PCP'), false);
  era_kit := coalesce(old.status_geral = 'Kit OK - Aguardando PCP', false);
  if (era_antes and vai_antes) or (era_kit and vai_kit) then return new; end if;   -- o mesmo trecho continua

  -- saiu de um trecho: soma o tempo dele (cancelar não é trabalho do PCP concluído)
  if (era_antes or era_kit) and old.pcp_entrou_em is not null and coalesce(new.status_geral, '') not in ('Cancelado', 'Cancelada') then
    horas := greatest(0, round(public.horas_uteis(old.pcp_entrou_em, now()) - coalesce(new.pcp_pausa_horas, 0), 2));
    if era_antes then
      new.pcp_horas_ate_kiting := coalesce(old.pcp_horas_ate_kiting, 0) + horas;
      if new.status_geral in ('Aguardando Almox', 'Aguardando Embalagem') then new.pcp_kiting_em := now(); end if;
    else
      new.pcp_horas_ate_producao := coalesce(old.pcp_horas_ate_producao, 0) + horas;
      if new.status_geral in ('Aguardando Inicio Producao', 'Aguardando Embalagem') then new.pcp_producao_em := now(); end if;
    end if;
    -- o total continua na coluna de sempre (o dossiê da OP a mostra); vale o do banco, não o que a tela mandar
    new.tempo_pcp_horas := coalesce(new.pcp_horas_ate_kiting, 0) + coalesce(new.pcp_horas_ate_producao, 0);
    if old.data_liberacao_pcp is not null and new.status_geral in ('Aguardando Almox', 'Aguardando Embalagem', 'Aguardando Inicio Producao') then
      new.data_liberacao_pcp := old.data_liberacao_pcp;
    end if;
  end if;

  new.pcp_entrou_em := case when vai_antes or vai_kit then now() end;
  new.pcp_pausa_horas := case when vai_antes or vai_kit then 0 end;
  return new;
exception when others then
  -- medir nunca pode impedir a OP de andar
  raise warning 'oples_medir_pcp: %', sqlerrm;
  return new;
end
$$;
revoke all on function public.oples_medir_pcp() from public, anon, authenticated;

create or replace trigger oples_medir_pcp
  before insert or update of status_geral, pausa_comercial_em on public.oples
  for each row execute function public.oples_medir_pcp();
