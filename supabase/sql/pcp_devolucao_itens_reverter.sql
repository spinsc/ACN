-- Desfaz pcp_devolucao_itens.sql (PCP 3.5): tira a coluna dos itens apontados nas devoluções. ATENÇÃO: apaga o que já foi informado nela; só rodar com o OK do Matheus.
set local lock_timeout = '3s';

alter table public.op_devolucoes drop constraint if exists op_devolucoes_itens_lista;
alter table public.op_devolucoes drop column if exists itens;
