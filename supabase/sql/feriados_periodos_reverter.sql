-- Desfaz feriados_periodos.sql. Perde a data final e o tipo "ferias" (as linhas desse tipo precisam sair antes).
-- Só rode se nenhum período tiver sido cadastrado, ou depois de copiar o que existe.
delete from public.feriados where abrangencia = 'ferias';
alter table public.feriados drop constraint if exists feriados_periodo_check;
alter table public.feriados drop constraint if exists feriados_abrangencia_check;
alter table public.feriados add constraint feriados_abrangencia_check
  check (abrangencia = any (array['nacional','estadual','municipal','ponte']));
alter table public.feriados drop column if exists data_fim;
