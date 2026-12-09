-- Desfaz fiscal_custo_das_entradas.sql. É só uma função de leitura: nada se perde.
drop function if exists public.fiscal_custo_das_entradas(uuid[], integer);
