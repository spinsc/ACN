-- Desfaz a função de baixa do kit (estoque_baixar_kit.sql, 11/12/2026). Seguro a qualquer momento: a função não tem dado próprio; os movimentos que ela gravou são movimentos de
-- estoque comuns (motivo 'kiting') e ficam como estão. Depois de reverter, a tela (se já usar a função) volta a baixar item por item só com o código antigo de `baixarKitDaOp`.
drop function if exists public.estoque_baixar_kit(uuid, text, jsonb, text, text);
