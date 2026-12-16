-- Desfaz estoque_protege_extrato.sql (item 6.4). Nenhuma linha de dado é alterada.
-- A conferência de sessão dentro de estoque_movimentar fica: com o poder de quem chama ela só repete o que a política das tabelas já faz.
set local lock_timeout = '2s';

drop trigger if exists cadastro_itens_protege_saldo on public.cadastro_itens;
drop function if exists public.cadastro_itens_protege_saldo();

grant insert, update, delete, truncate on public.estoque_movimentos to authenticated;

alter function public.estoque_movimentar(uuid, text, numeric, text, text, text, text, text, text, text, text, text) security invoker;
alter function public.estoque_movimentar(uuid, text, numeric, text, text, text, text, text, text, text, text, text) set search_path to 'public';
