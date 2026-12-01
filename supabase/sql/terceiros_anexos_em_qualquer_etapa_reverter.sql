-- Desfaz terceiros_anexos_em_qualquer_etapa.sql: tira a função nova. Os anexos já gravados ficam como estão (a lista é a mesma coluna `anexos`).
drop function if exists public.terceiros_anexos_alterar(uuid, jsonb);
