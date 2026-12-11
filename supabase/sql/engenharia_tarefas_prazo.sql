-- Prazo nas tarefas da Engenharia (Horas/Tarefas) e a data dele no Calendário.
-- Pedido da Engenharia, levado pelo Matheus Spinelli em 11/12/2026: um quadro com tudo o que a Engenharia tem para fazer, para planejar o tempo (muita coisa atropelando os prazos), e o
-- Calendário mostrando as datas das etapas e dos processos da Engenharia. Decidido com ele no mesmo dia: a tarefa ganha um PRAZO OPCIONAL (as tarefas que já existem ficam sem prazo; nenhuma linha
-- é mexida). Sem prazo a tarefa aparece no quadro pela situação, mas não na Agenda.
--
-- 1) A coluna: só uma data (dia), nula = ninguém informou.
alter table public.engenharia_horas_tarefas add column if not exists prazo date;
comment on column public.engenharia_horas_tarefas.prazo is 'Prazo da tarefa (dia). Opcional; nulo = sem prazo. Usado pelo quadro da Engenharia e pelo Calendário (11/12/2026).';

-- 2) O Calendário: o ramo `tarefa_engenharia` de `calendario_eventos_base_1` passava a tarefa aberta no dia em que foi criada ou iniciada. Com prazo, ela vai para o dia do PRAZO
--    ("prazo neste dia"); sem prazo, continua como antes. O resto da função não muda: o ramo é trocado por texto e a troca confere que achou o trecho uma vez só.
--    A tarefa com prazo entra mesmo se foi criada há mais de 62 dias (a janela de 62 dias é só para a que aparece pela criação). Continua sem alerta (alerta = false), como antes.
do $$
declare
  d text := pg_get_functiondef('public.calendario_eventos_base_1(date, date)'::regprocedure);
  ini text := 'select ''tarefa_engenharia'', t.id::text, (coalesce(t.data_inicio, t.criado_em) at time zone ''America/Sao_Paulo'')::date,';
  fim text := 'and t.criado_em >= (p_inicio - 62)';
  i int; j int; novo text;
begin
  i := position(ini in d);
  if i = 0 then raise exception 'Não achei o começo do ramo tarefa_engenharia.'; end if;
  if position(ini in substr(d, i + 1)) > 0 then raise exception 'O começo do ramo tarefa_engenharia aparece mais de uma vez.'; end if;
  j := position(fim in substr(d, i));
  if j = 0 then raise exception 'Não achei o fim do ramo tarefa_engenharia.'; end if;
  j := i + j - 1;
  novo := 'select ''tarefa_engenharia'', t.id::text, coalesce(t.prazo, (coalesce(t.data_inicio, t.criado_em) at time zone ''America/Sao_Paulo'')::date),
         case when t.prazo is not null or t.data_inicio is null then null else (t.data_inicio at time zone ''America/Sao_Paulo'')::time end,
         t.titulo, ''Tarefa da Engenharia · '' || case when t.prazo is not null then ''prazo neste dia'' when t.data_inicio is null then ''criada neste dia'' else ''iniciada neste dia'' end || coalesce('' · OP '' || nullif(trim(t.numero_opl), ''''), ''''),
         t.responsavel_nome, cal_participantes(t.participantes, ''email''),
         array_remove(array[cal_nome(t.responsavel_nome)], null) || cal_participantes(t.participantes, ''nome''),
         ''{}''::text[], ''engenharia'', false, false, null::jsonb
    from engenharia_horas_tarefas t
   where coalesce(t.status, '''') <> ''concluida''
     and coalesce(t.prazo, (coalesce(t.data_inicio, t.criado_em) at time zone ''America/Sao_Paulo'')::date) between p_inicio and p_fim
     and (t.prazo is not null or t.criado_em >= (p_inicio - 62))';
  d := substr(d, 1, i - 1) || novo || substr(d, j + length(fim));
  execute d;
end $$;
