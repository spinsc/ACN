-- Desfaz estoque_reservas_acompanham_a_op.sql: tira o gatilho e a função. As reservas já fechadas continuam fechadas.
set local lock_timeout = '1500ms';
drop trigger if exists oples_reservas_acompanhar on public.oples;
drop function if exists public.estoque_reservas_acompanhar_op();
