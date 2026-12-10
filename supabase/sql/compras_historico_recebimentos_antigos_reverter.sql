-- Desfaz compras_historico_recebimentos_antigos.sql (10/12/2026): tira do histórico das requisições SÓ as linhas acrescentadas pelo preenchimento
-- (marca dados.caminho = 'preenchimento_10_12_2026'). As linhas que o sistema grava a cada recebimento (dados.caminho = 'janela' ou 'novo_registro') ficam.
-- Apagar linha do histórico não mexe no pedido (o gatilho de movimentação só roda ao inserir).
delete from public.pcp_pedidos_compra_historico
where dados ->> 'caminho' = 'preenchimento_10_12_2026';
