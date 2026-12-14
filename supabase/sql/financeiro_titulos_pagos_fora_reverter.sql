-- Desfaz financeiro_titulos_pagos_fora.sql. Só vale enquanto NENHUM título foi registrado como já pago (estorne-os antes): senão a trava antiga do "pago" recusaria as linhas.
do $$
begin
  if exists (select 1 from public.financeiro_titulos where pago_fora_motivo is not null) then
    raise exception 'Há títulos registrados como já pagos: estorne a baixa deles antes de reverter.';
  end if;
end $$;

do $$
declare
  d text := pg_get_functiondef('public.financeiro_titulos_ler(uuid[])'::regprocedure);
begin
  if position(' ''pago_fora'', t.pago_fora_motivo,' in d) > 0 then execute replace(d, ' ''pago_fora'', t.pago_fora_motivo,', ''); end if;
end $$;

drop function if exists public.financeiro_titulos_registrar_pagos(jsonb);
drop trigger if exists financeiro_titulos_pago_fora_limpa on public.financeiro_titulos;
drop function if exists public.financeiro_titulos_pago_fora_limpa();
alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_pago_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_pago_check
  check ((situacao = 'pago') = (pago_em is not null and comprovante is not null and pago_conta_id is not null and valor_pago is not null));
alter table public.financeiro_titulos drop column if exists pago_fora_motivo;

create or replace function public.financeiro_meu_poder()
returns jsonb
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  with a as (select valor_limite, perfis from public.financeiro_alcadas_pagamento order by definida_em desc, id desc limit 1)
  select jsonb_build_object(
    'admin', coalesce((select public.eh_admin()), false),
    'gerente', coalesce((select public.perfil_atual()) = any (a.perfis) and (select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()), false),
    'limite', a.valor_limite,
    'perfis', to_jsonb(a.perfis),
    'eu_id', (select u.id from public.auth_usuarios u where u.auth_id = auth.uid()))
  from (select 1) x left join a on true;
$$;
drop function if exists public.financeiro_pagos_fora_ate();
