-- Pedido de compra por e-mail ao fornecedor MARCADO (decisão do Matheus em 26/12/2026): ao confirmar a compra, o sistema envia o pedido (só os itens dele)
-- aos fornecedores com a marca ligada. Desligada para todos: nada é enviado até o Compras marcar no cadastro (quem grava o cadastro já é só a aba Compras).
alter table public.compras_fornecedores add column if not exists recebe_pedido_automatico boolean not null default false;
comment on column public.compras_fornecedores.recebe_pedido_automatico is 'Recebe o pedido de compra por e-mail, sozinho, quando a compra é confirmada.';
