-- Desfaz fiscal_custo_aplicar.sql. As funções saem; o que elas já gravaram no cadastro de itens (custo, IPI, ST, NCM, CEST e origem) NÃO volta sozinho: cada linha de
-- fiscal_custo_aplicacoes guarda o "antes" de cada campo, então dá para devolver à mão. A tabela do histórico só se apaga com o OK do usuário (nada do usuário se apaga sem pedir).
drop function if exists public.fiscal_custo_aplicacoes_do_item(uuid, integer);
drop function if exists public.fiscal_custo_aplicar(jsonb);
drop function if exists public.fiscal_item_em_ops_com_nota(uuid);
-- drop table public.fiscal_custo_aplicacoes;   -- só com o OK do usuário, e só se estiver vazia ou se o histórico já foi copiado
