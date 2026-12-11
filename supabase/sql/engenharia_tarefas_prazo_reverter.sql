-- Desfaz `engenharia_tarefas_prazo.sql` (11/12/2026): o ramo `tarefa_engenharia` do Calendário volta a usar só o dia da criação ou do início.
-- A coluna `prazo` NÃO é apagada aqui (apagaria os prazos que a Engenharia já digitou). Para apagar, só com o OK do usuário:
--   alter table public.engenharia_horas_tarefas drop column prazo;
do $$
declare
  d text := pg_get_functiondef('public.calendario_eventos_base_1(date, date)'::regprocedure);
  ini text := 'select ''tarefa_engenharia'', t.id::text, coalesce(t.prazo,';
  fim text := 'and (t.prazo is not null or t.criado_em >= (p_inicio - 62))';
  i int; j int; antigo text;
begin
  i := position(ini in d);
  if i = 0 then raise exception 'Não achei o ramo novo de tarefa_engenharia (já foi revertido?).'; end if;
  j := position(fim in substr(d, i));
  if j = 0 then raise exception 'Não achei o fim do ramo novo de tarefa_engenharia.'; end if;
  j := i + j - 1;
  antigo := 'select ''tarefa_engenharia'', t.id::text, (coalesce(t.data_inicio, t.criado_em) at time zone ''America/Sao_Paulo'')::date,
         case when t.data_inicio is null then null else (t.data_inicio at time zone ''America/Sao_Paulo'')::time end,
         t.titulo, ''Tarefa da Engenharia · '' || case when t.data_inicio is null then ''criada neste dia'' else ''iniciada neste dia'' end || coalesce('' · OP '' || nullif(trim(t.numero_opl), ''''), ''''),
         t.responsavel_nome, cal_participantes(t.participantes, ''email''),
         array_remove(array[cal_nome(t.responsavel_nome)], null) || cal_participantes(t.participantes, ''nome''),
         ''{}''::text[], ''engenharia'', false, false, null::jsonb
    from engenharia_horas_tarefas t
   where coalesce(t.status, '''') <> ''concluida''
     and (coalesce(t.data_inicio, t.criado_em) at time zone ''America/Sao_Paulo'')::date between p_inicio and p_fim
     and t.criado_em >= (p_inicio - 62)';
  d := substr(d, 1, i - 1) || antigo || substr(d, j + length(fim));
  execute d;
end $$;
