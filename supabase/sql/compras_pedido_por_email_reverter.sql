-- Desfaz compras_pedido_por_email.sql. A coluna só guarda a marca de cada fornecedor; rodar apaga essas marcas (só com o OK do Matheus).
alter table public.compras_fornecedores drop column if exists recebe_pedido_automatico;
