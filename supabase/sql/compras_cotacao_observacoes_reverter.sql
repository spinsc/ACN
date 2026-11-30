-- Desfaz compras_cotacao_observacoes.sql: tira a coluna de observações das cotações de fornecedor.
-- ATENÇÃO: apaga o que os compradores tiverem escrito nela. Só com o OK do usuário, e depois de publicar
-- o código que não lê nem grava mais a coluna (a tela de agora grava `observacoes` em toda cotação).
set local lock_timeout = '3s';

alter table public.pcp_cotacoes_fornecedores drop column if exists observacoes;
