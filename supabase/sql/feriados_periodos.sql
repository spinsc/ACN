-- Feriados com PERÍODO (02/12/2026, pedido do usuário): férias coletivas, feriados prolongados e trocas de feriado.
-- Um feriado vale de `data` até `data_fim` (as duas contam); `data_fim` nula = feriado de um dia só, como sempre foi,
-- então nenhuma linha existente muda e o código antigo, que só lê `data`, continua certo.
-- Também entra o tipo "ferias" (Férias coletivas). A unicidade de `data` continua: dois feriados não começam no mesmo dia;
-- sobreposição de períodos é conferida na tela (e não faz mal ao relógio das tarefas, que une os dias).
-- Tabela pequena de configuração (21 linhas), sem gatilho novo nem política nova.

alter table public.feriados add column if not exists data_fim date;

alter table public.feriados drop constraint if exists feriados_periodo_check;
alter table public.feriados add constraint feriados_periodo_check
  check (data_fim is null or (data_fim > data and data_fim - data < 120));

alter table public.feriados drop constraint if exists feriados_abrangencia_check;
alter table public.feriados add constraint feriados_abrangencia_check
  check (abrangencia = any (array['nacional','estadual','municipal','ponte','ferias']));

comment on column public.feriados.data_fim is 'Último dia do período (inclusive). Nulo = feriado de um dia só (data). Máximo de 120 dias.';
