-- Desfaz roteiro_r2.sql: tira as funções. A tabela das marcas fica (nada que a equipe marcou é apagado).
drop function if exists public.roteiro_marcar(jsonb);
drop function if exists public.roteiro_marcas_da_op(uuid);
