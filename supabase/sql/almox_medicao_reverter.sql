-- Desfaz almox_medicao.sql: o banco para de anotar. As colunas e o que já foi gravado FICAM (apagar coluna com dado só com pedido).
drop trigger if exists oples_medir_almoxarifado on public.oples;
drop function if exists public.oples_medir_almoxarifado();
drop function if exists public.horas_uteis(timestamptz, timestamptz);
