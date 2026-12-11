-- Desfaz garantia_op_de_material.sql (11/12/2026). Só antes de existir OP de garantia ou OS com quem_executa = 'terceiro':
-- apagar a coluna perde a ligação das OPs de garantia com a ficha, e a trava antiga recusa a OS 'terceiro' que existir.
set local lock_timeout = '3s';

do $$
begin
  if exists (select 1 from public.oples where garantia_id is not null) then
    raise exception 'Já existe OP de garantia ligada a uma ficha: não reverter sem decidir o que fazer com ela.';
  end if;
  if exists (select 1 from public.sac_ordens_servico where quem_executa = 'terceiro') then
    raise exception 'Já existe OS com quem_executa = terceiro: troque-a antes de reverter.';
  end if;
end $$;

alter table public.oples drop column if exists garantia_id;

alter table public.sac_ordens_servico drop constraint if exists sac_os_quem_executa_valido;
alter table public.sac_ordens_servico add constraint sac_os_quem_executa_valido
  check (quem_executa is null or quem_executa = any (array['laboratorio'::text, 'sac'::text]));
