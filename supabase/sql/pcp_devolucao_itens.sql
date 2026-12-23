-- PCP 3.5 (Matheus Spinelli, 23/12/2026): "BOM certa de primeira" — a devolução ao PCP passa a poder dizer QUAIS itens da lista estavam errados (opcional), para o relatório
-- mensal por veículo e por item mostrar onde a estrutura precisa ser corrigida.
-- Só acrescenta uma coluna vazia (nenhuma devolução existente é mexida); o código antigo não envia nem lê a coluna, então a migração vai ANTES do código.
-- Formato: lista [{ "chave": "id:<item>|<unidade>", "item_id": "<uuid ou null>", "nome": "...", "codigo": "... ou null" }]. Nula = ninguém informou.
set local lock_timeout = '3s';

alter table public.op_devolucoes
  add column if not exists itens jsonb;

alter table public.op_devolucoes
  drop constraint if exists op_devolucoes_itens_lista;
alter table public.op_devolucoes
  add constraint op_devolucoes_itens_lista check (itens is null or jsonb_typeof(itens) = 'array');

comment on column public.op_devolucoes.itens is 'Itens da lista que a pessoa apontou como errados na devolução (opcional): lista de {chave, item_id, nome, codigo}. Nula = não informado.';
