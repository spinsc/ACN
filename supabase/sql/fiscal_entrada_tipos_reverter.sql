-- Desfaz fiscal_entrada_tipos.sql. APAGA as classificações das notas de entrada: só com o OK do usuário.
drop trigger if exists fiscal_entrada_ler_chassis on public.fiscal_entradas_arquivos;
drop function if exists public.fiscal_entrada_ler_chassis();
drop function if exists public.fiscal_entrada_classificar(jsonb);
drop function if exists public.fiscal_entradas_cfops();
drop table if exists public.fiscal_entradas_tipos;
drop table if exists public.fiscal_entradas_veiculos;
