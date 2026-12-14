-- Endereço de prateleira do item (plano do Almoxarifado, item 5.2; Matheus Spinelli, 14/12/2026).
-- Onde o item fica, para a conferência do kit e a lista de separação saírem na ordem do caminho e para a contagem do início de 2027.
--
-- Coluna nova e VAZIA: nada existente muda. Sem política, gatilho nem índice.
-- O lock_timeout evita segurar o cadastro de itens (lido por muitas telas) se houver gravação em andamento: se não der, falha e tenta-se de novo.

set local lock_timeout = '2s';

alter table public.cadastro_itens add column if not exists local_estoque text;

comment on column public.cadastro_itens.local_estoque is
  'Endereço de prateleira (ex.: A-03-02). Texto livre em maiúsculas; vazio = ainda não anotado. Almoxarifado, 14/12/2026.';
