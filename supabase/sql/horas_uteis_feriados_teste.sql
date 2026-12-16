-- Conferências de horas_uteis com feriados e férias coletivas (item 6.1 do PLANO_PCP.md, 15/12/2026). Termina em erro de propósito: o banco desfaz tudo (inclusive as linhas
-- ZZTESTE da tabela feriados); o resultado vem na mensagem ("RESULTADO: N conferências certas"). As datas são de 2030, longe de qualquer feriado real.
-- Calendário de janeiro de 2030: 1 = terça; logo 7 = segunda, 8 = terça, 9 = quarta, 11 = sexta, 12 = sábado, 14 = segunda, 18 = sexta, 21 = segunda. Dia útil = 9,75 h (8h às 17h45).
do $$
declare
  ok int := 0; falhas text := '';
  v numeric;
begin
  delete from public.feriados where nome like 'ZZTESTE%';

  -- 1) sem feriado a conta é a de sempre: segunda 8h até quarta 17h45 = 3 dias = 29,25
  v := public.horas_uteis('2030-01-07 08:00-03', '2030-01-09 17:45-03');
  if v = 29.25 then ok := ok + 1; else falhas := falhas || ' sem-feriado=' || v; end if;

  -- 2) um feriado de um dia no meio (terça 8): sobram segunda e quarta = 19,5
  insert into public.feriados (data, nome, abrangencia) values ('2030-01-08', 'ZZTESTE um dia', 'nacional');
  v := public.horas_uteis('2030-01-07 08:00-03', '2030-01-09 17:45-03');
  if v = 19.5 then ok := ok + 1; else falhas := falhas || ' feriado-no-meio=' || v; end if;

  -- 3) começa no feriado e termina no dia útil seguinte: só a quarta, das 8h às 9h = 1
  v := public.horas_uteis('2030-01-08 10:00-03', '2030-01-09 09:00-03');
  if v = 1 then ok := ok + 1; else falhas := falhas || ' comeca-no-feriado=' || v; end if;

  -- 4) o intervalo inteiro dentro do feriado não conta nada
  v := public.horas_uteis('2030-01-08 09:00-03', '2030-01-08 16:00-03');
  if v = 0 then ok := ok + 1; else falhas := falhas || ' dentro-do-feriado=' || v; end if;

  -- 5) o dia é o de Brasília, não o de Londres: terça 21h30 (já quarta 00h30 em UTC) até quarta 9h = só a quarta das 8h às 9h
  v := public.horas_uteis('2030-01-08 21:30-03', '2030-01-09 09:00-03');
  if v = 1 then ok := ok + 1; else falhas := falhas || ' dia-de-brasilia=' || v; end if;

  -- 6) feriado num sábado não tira nada (o fim de semana já não conta): sexta 16h até segunda 9h = 1,75 + 1 = 2,75
  delete from public.feriados where nome like 'ZZTESTE%';
  insert into public.feriados (data, nome, abrangencia) values ('2030-01-12', 'ZZTESTE sabado', 'nacional');
  v := public.horas_uteis('2030-01-11 16:00-03', '2030-01-14 09:00-03');
  if v = 2.75 then ok := ok + 1; else falhas := falhas || ' feriado-no-sabado=' || v; end if;

  -- 7) período (férias coletivas) de segunda 14 a sexta 18, as duas pontas contam: sexta 11 às 16h até segunda 21 às 9h = 1,75 (sexta 11) + 1 (segunda 21) = 2,75
  delete from public.feriados where nome like 'ZZTESTE%';
  insert into public.feriados (data, data_fim, nome, abrangencia) values ('2030-01-14', '2030-01-18', 'ZZTESTE ferias', 'ferias');
  v := public.horas_uteis('2030-01-11 16:00-03', '2030-01-21 09:00-03');
  if v = 2.75 then ok := ok + 1; else falhas := falhas || ' periodo=' || v; end if;
  v := public.horas_uteis('2030-01-14 08:00-03', '2030-01-14 17:45-03') + public.horas_uteis('2030-01-18 08:00-03', '2030-01-18 17:45-03');
  if v = 0 then ok := ok + 1; else falhas := falhas || ' pontas-do-periodo=' || v; end if;
  -- o dia antes e o dia depois do período continuam úteis: sexta 11 inteira e segunda 21 inteira
  v := public.horas_uteis('2030-01-11 08:00-03', '2030-01-11 17:45-03') + public.horas_uteis('2030-01-21 08:00-03', '2030-01-21 17:45-03');
  if v = 19.5 then ok := ok + 1; else falhas := falhas || ' vizinhos-do-periodo=' || v; end if;

  -- 8) o que já era regra segue igual: nulo, invertido e igual valem zero
  if public.horas_uteis(null, now()) = 0 and public.horas_uteis(now(), null) = 0
     and public.horas_uteis('2030-01-09 10:00-03', '2030-01-09 09:00-03') = 0
     and public.horas_uteis('2030-01-09 10:00-03', '2030-01-09 10:00-03') = 0 then ok := ok + 1; else falhas := falhas || ' nulo-invertido'; end if;

  -- 9) fora de 2030 nada muda: uma segunda a quarta de 2029 (nenhum feriado cadastrado) tem a conta de sempre
  delete from public.feriados where nome like 'ZZTESTE%';
  v := public.horas_uteis('2029-03-05 08:00-03', '2029-03-07 17:45-03');
  if v = 29.25 then ok := ok + 1; else falhas := falhas || ' 2029=' || v; end if;

  -- 10) o dado real de hoje (Natal na sexta, 25/12/2026): quinta 16h até segunda 9h = 1,75 + 1 = 2,75; vale só se o Natal ainda estiver na tabela
  if exists (select 1 from public.feriados where data = '2026-12-25') then
    v := public.horas_uteis('2026-12-24 16:00-03', '2026-12-28 09:00-03');
    if v = 2.75 then ok := ok + 1; else falhas := falhas || ' natal-2026=' || v; end if;
  end if;

  raise exception 'RESULTADO: % conferências certas%', ok, case when falhas = '' then ', nenhuma falha' else ', FALHAS:' || falhas end;
end $$;
