-- Desfaz estoque_sobra_de_op.sql. As entradas já feitas ficam no extrato (são movimentos de verdade) e a marca "sobra" fica na separação salva, sem efeito.
drop function if exists public.estoque_sobra_decidir(uuid, jsonb, text, text);
drop function if exists public.estoque_sobras_de_op();
