-- Desfaz financeiro_previsoes_p3a.sql (P3a das contas a pagar, 10/12/2026). As dispensas registradas pelo Financeiro se perdem: confira antes (select count(*) from public.financeiro_previsoes_dispensas).
drop function if exists public.financeiro_previsao_dispensar(jsonb);
drop function if exists public.financeiro_previsoes_ler();
drop table if exists public.financeiro_previsoes_dispensas;
