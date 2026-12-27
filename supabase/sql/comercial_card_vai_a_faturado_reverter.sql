-- Desfaz o card que vai sozinho a "Faturado" (comercial_card_vai_a_faturado.sql). Os cards já movidos ficam onde estão; para voltar um,
-- arraste-o no quadro.
drop trigger if exists oples_card_vai_a_faturado on public.oples;
drop function if exists public.oples_card_vai_a_faturado();
