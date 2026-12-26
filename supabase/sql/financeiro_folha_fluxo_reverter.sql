-- Desfaz o financeiro_folha_fluxo.sql. As colunas novas de financeiro_fluxo_config FICAM (guardam a configuração; apagar coluna só com pedido).
drop function if exists public.financeiro_folha_gravar(jsonb);
drop function if exists public.financeiro_folha_prevista();
drop function if exists public.financeiro_folha_pode();
