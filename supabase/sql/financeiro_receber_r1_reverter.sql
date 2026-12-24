-- Desfaz financeiro_receber_r1.sql (contas a receber, R1). APAGA as contas a receber, os recebimentos e os prazos: só antes de o Financeiro usar, e com o OK do usuário.
-- O arquivo de notas emitidas não é tocado (só perde os três gatilhos).
set local lock_timeout = '3s';
drop trigger if exists financeiro_receber_arquivo on public.fiscal_arquivos;
drop trigger if exists financeiro_receber_nota on public.fiscal_notas;
drop trigger if exists financeiro_receber_evento on public.fiscal_eventos;
drop function if exists public.financeiro_receber_da_nota();
drop function if exists public.financeiro_receber_refazer();
drop function if exists public.financeiro_receber_gravar(jsonb);
drop function if exists public.financeiro_receber_ler(uuid[]);
drop function if exists public.financeiro_receber_sincronizar(text);
drop function if exists public.financeiro_receber_ler_nota(text);
drop function if exists public.financeiro_receber_cfop_de_venda(text);
drop function if exists public.financeiro_xml_numero(xml[]);
drop function if exists public.financeiro_xml_texto(xml[]);
drop table if exists public.financeiro_receber_baixas;
drop table if exists public.financeiro_receber;
drop table if exists public.financeiro_prazos_clientes;
drop sequence if exists public.financeiro_receber_seq;
