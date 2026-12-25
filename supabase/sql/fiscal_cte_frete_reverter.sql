-- Desfaz fiscal_cte_frete.sql. As ligações guardadas ficam na tabela (nada se apaga); só as funções saem.
drop function if exists public.fiscal_cte_frete_gravar(jsonb);
drop function if exists public.fiscal_cte_fretes_ler();
