-- Desfaz fiscal_ctes.sql. APAGA os fretes guardados: só com o pedido do dono, e de preferência antes de haver dado.
drop function if exists public.fiscal_cte_guardar(jsonb, jsonb);
delete from public.fiscal_entradas_arquivos where tipo in ('cte', 'cte_evento');
alter table public.fiscal_entradas_arquivos drop constraint if exists fiscal_entradas_arquivos_tipo_check;
alter table public.fiscal_entradas_arquivos add constraint fiscal_entradas_arquivos_tipo_check check (tipo in ('nota', 'evento'));
drop table if exists public.fiscal_ctes_eventos;
drop table if exists public.fiscal_ctes_valores;
drop table if exists public.fiscal_ctes;
