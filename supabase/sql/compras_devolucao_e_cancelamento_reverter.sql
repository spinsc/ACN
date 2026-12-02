-- Desfaz compras_devolucao_e_cancelamento.sql (02/12/2026). Só vale se nenhum pedido estiver "Devolvida" (senão ele ficaria numa etapa que o sistema não conhece):
-- antes, o Compras traz de volta cada pedido devolvido. As colunas só são apagadas se estiverem vazias; o histórico dos pedidos (devolucao, correcao, cancelamento_item) fica.
drop function if exists public.compras_cancelar_item(uuid, integer, text);
drop function if exists public.compras_corrigir_devolucao(uuid, text);
drop function if exists public.compras_devolver(uuid, text);
drop function if exists public.compras_ator();
-- alter table public.pcp_pedidos_compra drop column status_antes_devolucao, drop column motivo_devolucao, drop column devolvida_em, drop column corrigida_em;  -- só com OK do usuário
