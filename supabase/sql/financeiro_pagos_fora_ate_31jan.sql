-- "Registrar como já pago" passa a valer até 31/01/2027 (decisão do Matheus Spinelli em 24/12/2026: havia 92 contas a pagar vencidas da ACN em aberto
-- e as férias coletivas vão até 01/01). Só a data muda; nada é registrado sozinho. Aplicado em 24/12/2026 (migração financeiro_pagos_fora_ate_31jan).
-- Desfazer: rodar o mesmo com date '2026-12-31'.
create or replace function public.financeiro_pagos_fora_ate()
returns date
language sql
stable
set search_path to 'public', 'pg_temp'
as $$ select date '2027-01-31' $$;
revoke all on function public.financeiro_pagos_fora_ate() from public, anon, authenticated;
