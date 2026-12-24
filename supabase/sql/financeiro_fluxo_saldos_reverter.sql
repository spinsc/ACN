-- Desfaz financeiro_fluxo_saldos.sql. Só antes de o Financeiro usar (a tabela é apagada com o que foi informado). Volte o código antes.
delete from public.pessoa_colunas where tabela = 'financeiro_saldos_informados';
drop table if exists public.financeiro_saldos_informados;
drop function if exists public.financeiro_saldo_informado_preparar();
drop function if exists public.pessoa_trg_financeiro_saldos_informados() cascade;
