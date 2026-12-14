-- Desfaz estoque_carregar_saldo.sql: tira só a função. Os saldos, endereços e movimentos que ela gravou ficam (são contagens de verdade).
-- Publicar antes a versão do sistema sem o botão "Carregar planilha".
drop function if exists public.estoque_carregar_saldo(jsonb, text, text);
