-- Desfaz fiscal_entradas.sql (03/12/2026). APAGA as notas de entrada, itens, parcelas, eventos e XMLs guardados: só rode com o OK do usuário
-- e depois de conferir as contagens (se não forem zero, há nota guardada; os XMLs originais continuam onde a pessoa os pegou).
--   select (select count(*) from public.fiscal_entradas) notas, (select count(*) from public.fiscal_entradas_eventos) eventos, (select count(*) from public.fiscal_entradas_arquivos) arquivos;
set local lock_timeout = '3s';
drop function if exists public.fiscal_entrada_guardar(jsonb, jsonb);
drop table if exists public.fiscal_entradas_arquivos;
drop table if exists public.fiscal_entradas_eventos;
drop table if exists public.fiscal_entradas_parcelas;
drop table if exists public.fiscal_entradas_itens_valores;
drop table if exists public.fiscal_entradas_itens;
drop table if exists public.fiscal_entradas_valores;
drop table if exists public.fiscal_entradas;
