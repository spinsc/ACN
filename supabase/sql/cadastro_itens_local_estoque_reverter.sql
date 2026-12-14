-- Desfaz cadastro_itens_local_estoque.sql.
-- ATENÇÃO: apaga os endereços já anotados. Só rodar com OK do Matheus, depois de conferir quantos existem:
--   select count(*) from public.cadastro_itens where local_estoque is not null;

set local lock_timeout = '2s';

alter table public.cadastro_itens drop column if exists local_estoque;
