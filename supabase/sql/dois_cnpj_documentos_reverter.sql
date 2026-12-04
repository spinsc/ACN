-- Desfaz dois_cnpj_documentos.sql (04/12/2026). ATENÇÃO: apaga o que tiver sido gravado nas colunas novas e no cadastro de contas bancárias.
-- Só reverter antes de o Financeiro e o Compras usarem; depois disso, copie antes o que foi gravado (empresa dos pedidos, dos pagamentos, contas).
-- A função terceiros_pagamento_mover volta ao que era rodando de novo o trecho dela em supabase/sql/terceiros_pagamentos_kanban.sql (a versão sem a empresa).
set local lock_timeout = '4s';
drop trigger if exists frete_empresa on public.pcp_fretes;
drop function if exists public.frete_empresa();
drop trigger if exists estoque_movimento_empresa on public.estoque_movimentos;
drop function if exists public.estoque_movimento_empresa();
alter table public.oples drop column if exists faturamento_empresa_servico;
alter table public.estoque_movimentos drop column if exists empresa;
alter table public.conciliacao_lancamentos drop column if exists conta_id;
alter table public.conciliacao_extratos drop column if exists conta_id;
drop trigger if exists conta_bancaria_renomeada on public.contas_bancarias;
drop function if exists public.conta_bancaria_renomeada();
drop table if exists public.contas_bancarias;
alter table public.viagens drop column if exists verba_empresa;
alter table public.centro_custo_recorrencias drop column if exists empresa;
alter table public.centro_custo_despesas drop column if exists empresa;
alter table public.pcp_fretes drop column if exists empresa;
alter table public.terceiros_pagamentos drop column if exists empresa;
alter table public.pcp_pedidos_compra drop column if exists empresa;
