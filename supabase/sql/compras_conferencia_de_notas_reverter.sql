-- Desfaz compras_conferencia_de_notas.sql (E7, 09/12/2026). As funções saem; o que elas já gravaram NÃO volta sozinho: cada ligação de nota a pedido (compras_entregas_notas) guarda quem ligou, quando e,
-- se foi desligada, quem desligou e por quê, e o histórico de tolerâncias é a própria tabela. As DUAS tabelas só se apagam com o OK do usuário (nada do usuário se apaga sem pedir).
-- Nenhuma tabela, política, gatilho ou índice que já existia foi tocado pelo SQL de ida, então não há nada a restaurar nelas.
drop function if exists public.compras_tolerancia_gravar(numeric, text);
drop function if exists public.compras_tolerancia_ler();
drop function if exists public.compras_notas_ligar_sozinhas(uuid[], date);
drop function if exists public.compras_nota_ligar(jsonb);
drop function if exists public.compras_notas_candidatas(uuid, uuid);
drop function if exists public.compras_conferencia(uuid[], date);
drop function if exists public.compras_conferir_linhas(uuid[], date);
drop function if exists public.compras_entregas_base(uuid[], date);
drop function if exists public.compras_nota_valida(text);
drop function if exists public.compras_conferencia_pode();
drop function if exists public.compras_num(text);
drop function if exists public.compras_nf_numero(text);
-- drop table public.compras_entregas_notas;              -- só com o OK do usuário, e só se estiver vazia ou se as ligações já foram copiadas
-- drop table public.compras_conferencia_tolerancias;     -- idem
