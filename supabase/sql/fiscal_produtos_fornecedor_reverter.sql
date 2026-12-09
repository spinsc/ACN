-- Desfaz fiscal_produtos_fornecedor.sql. APAGA as ligações feitas entre produto de fornecedor e item: só com o OK do usuário.
drop function if exists public.fiscal_produto_ligar(jsonb);
drop function if exists public.fiscal_produtos_das_notas();
drop table if exists public.fiscal_produtos_fornecedor;
