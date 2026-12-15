-- Devolução da OP com categoria (Onda 2 do PLANO_ALMOXARIFADO.md, item 2.5, decisão D5 do Matheus): cada devolução vira uma linha (para o PCP ver o motivo, o "devolvida N×" e o
-- relatório por veículo). E o relógio do PCP passa a descontar TODA passagem pela fila do Almoxarifado, porque a data da chegada ao PCP não recomeça mais na devolução.
set local lock_timeout = '3s';

create table if not exists public.op_devolucoes (
  id uuid primary key default gen_random_uuid(),
  opl_id uuid not null references public.oples(id) on delete cascade,
  opl text not null,
  origem text not null check (btrim(origem) <> ''),                   -- setor que devolveu
  destino text not null check (destino in ('pcp', 'comercial')),
  categoria text check (categoria in ('quantidade', 'item_faltando', 'item_a_mais', 'chicote', 'regra_veiculo', 'venda', 'radio_telecom', 'outro')),
  motivo text not null check (btrim(motivo) <> ''),
  veiculo_id uuid,
  veiculo text,
  criado_em timestamptz not null default now(),
  criado_por_nome text,
  criado_por_nome_pessoa_id uuid
);
comment on table public.op_devolucoes is 'Devoluções de OP ao PCP (e do Telecom ao Comercial): categoria e motivo. Histórico: nunca se altera nem se apaga.';
create index if not exists op_devolucoes_opl on public.op_devolucoes (opl_id);
create index if not exists op_devolucoes_quando on public.op_devolucoes (criado_em desc);

alter table public.op_devolucoes enable row level security;
drop policy if exists etapa17_le on public.op_devolucoes;
create policy etapa17_le on public.op_devolucoes for select to authenticated using ((select public.esta_logado()));
drop policy if exists etapa17_grava_i on public.op_devolucoes;
create policy etapa17_grava_i on public.op_devolucoes for insert to authenticated with check ((select public.esta_logado()));
revoke all on public.op_devolucoes from anon, public, authenticated;
grant select, insert on public.op_devolucoes to authenticated;

-- pessoa por ID (renomear o usuário leva o nome novo)
insert into public.pessoa_colunas (tabela, coluna, id_coluna, tipo)
select 'op_devolucoes', 'criado_por_nome', 'criado_por_nome_pessoa_id', 'nome'
where not exists (select 1 from public.pessoa_colunas where tabela = 'op_devolucoes' and coluna = 'criado_por_nome');
select public.pessoa_aplicar_lote(array['op_devolucoes']);

alter table public.oples add column if not exists almox_horas_na_fila numeric;   -- horas úteis na fila do Almoxarifado desde a chegada ao PCP (todas as passagens)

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
  -- o relógio do PCP recomeçou (reenvio ao PCP): o que já foi descontado não vale mais
  if tg_op = 'UPDATE' and new.data_chegada_pcp is distinct from old.data_chegada_pcp then
    new.almox_horas_na_fila := null;
  end if;
  entrou := coalesce(new.status_geral = any (fila), false) and (tg_op = 'INSERT' or not coalesce(old.status_geral = any (fila), false));
  saiu := tg_op = 'UPDATE' and coalesce(old.status_geral = any (fila), false) and not coalesce(new.status_geral = any (fila), false);
  if entrou then
    -- nova passagem pela fila: a espera recomeça e o motivo antigo não vale mais
    new.data_liberacao_almox := now();
    new.data_recebimento_almox := null;
    new.almox_motivo_espera := null;
    new.almox_motivo_obs := null;
  elsif saiu then
    -- OP que já estava na fila antes desta regra: a entrada é a última do histórico (a liberação do PCP pode ser de uma volta anterior)
    inicio := coalesce(old.data_liberacao_almox,
      (select max(l.data_hora) from public.logs_movimentacao_opl l where l.opl_id = new.id and l.status_novo = any (fila) and not coalesce(l.status_anterior = any (fila), false)),
      old.data_liberacao_pcp);
    if inicio is not null then
      -- relógio do PCP: desconta a passagem, seja para a frente ou de volta
      new.almox_horas_na_fila := round(coalesce(new.almox_horas_na_fila, 0) + public.horas_uteis(inicio, now()), 2);
      -- indicador do Almoxarifado: voltar atrás (devolvida ou cancelada) não é kit feito; rádio é do Telecom
      if coalesce(new.status_geral, '') not in ('Em Espera PCP', 'Devolvida PCP', 'Devolvida Comercial', 'Devolvida para Engenharia', 'Cancelado', 'Cancelada')
         and coalesce(new.tipo_projeto, '') <> 'Radio' then
        new.data_liberacao_almox := inicio;
        new.data_recebimento_almox := now();
        -- soma as passagens: a OP que volta para refazer o kit acumula
        new.tempo_almoxarifado_horas := round(coalesce(old.tempo_almoxarifado_horas, 0) + public.horas_uteis(inicio, now()), 2);
      end if;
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
