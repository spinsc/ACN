-- Ensaio do financeiro_folha_fluxo.sql: rodar numa transação que se DESFAZ (depende de pode_ver_saldos não; só das funções de sempre).
-- begin; set local lock_timeout='3s'; <financeiro_folha_fluxo.sql>; <este arquivo>; rollback;  Nada de salário aparece no relatório: só contagens e "OK/FALHA".
do $t$
declare
  r text := ''; v_admin uuid; v_fin uuid; j jsonb; n int; v_soma numeric; v_esp numeric; v_primeiro date; v_outro date; v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  select u.auth_id into v_admin from public.auth_usuarios u where u.perfil = 'Admin' and u.ativo and u.auth_id is not null limit 1;
  select u.auth_id into v_fin from public.auth_usuarios u
   where u.ativo and u.auth_id is not null and u.perfil <> 'Admin' and coalesce(u.ver_valores, true)
     and coalesce(to_jsonb(u.abas_permitidas), '[]'::jsonb) ? 'financeiro' and not (coalesce(to_jsonb(u.abas_permitidas), '[]'::jsonb) ? 'rh') and jsonb_array_length(coalesce(to_jsonb(u.abas_permitidas), '[]'::jsonb)) > 0 limit 1;
  if v_admin is null or v_fin is null then raise exception 'ENSAIO: faltam usuários (admin %, financeiro sem rh %)', v_admin is not null, v_fin is not null; end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_fin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  j := public.financeiro_folha_prevista();
  r := r || E'\n1 financeiro sem RH: pode=' || (j ->> 'pode') || case when (j ->> 'pode') = 'false' and not (j ? 'pagamentos') then ' OK' else ' FALHA' end;
  begin perform public.financeiro_folha_gravar('{"dia_util":5}'::jsonb); r := r || E'\n2 sem RH grava: PASSOU FALHA';
  exception when sqlstate 'FO001' then r := r || E'\n2 sem RH grava: recusado OK'; end;
  reset role;

  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  set local role authenticated;
  j := public.financeiro_folha_prevista();
  select count(distinct x ->> 'dia'), coalesce(sum((x ->> 'total')::numeric), 0) into n, v_soma from jsonb_array_elements(j -> 'pagamentos') x;
  r := r || E'\n3 Admin: pode=' || (j ->> 'pode') || ' datas=' || n || ' CLT=' || (j ->> 'pessoas') || ' sem salario=' || (j ->> 'sem_salario') || case when (j ->> 'pode') = 'true' and n between 11 and 13 then ' OK' else ' FALHA' end;
  r := r || E'\n4 primeira data de hoje em diante: ' || case when (select min((x ->> 'dia')::date) from jsonb_array_elements(j -> 'pagamentos') x) >= v_hoje then 'OK' else 'FALHA' end;
  r := r || E'\n5 nenhum pagamento no domingo: ' || case when not exists (select 1 from jsonb_array_elements(j -> 'pagamentos') x where extract(isodow from (x ->> 'dia')::date) = 7) then 'OK' else 'FALHA' end;
  -- a soma do primeiro mês com as duas empresas e sem empresa = a folha dos CLT com salário, contada à parte
  select min((x ->> 'dia')::date) into v_primeiro from jsonb_array_elements(j -> 'pagamentos') x;
  reset role;
  select round(sum(coalesce(f.salario, 0) + case when f.cargo_confianca then coalesce(f.adicional_cargo_confianca, 0) else 0 end + coalesce(f.insalubridade_valor, 0) + coalesce(f.ajuda_custo, 0) + coalesce(f.alimentacao, 0)), 2)
    into v_esp from public.rh_funcionarios f where f.ativo and f.data_desligamento is null and coalesce(f.tipo_colaborador, '') <> 'Terceiro' and coalesce(f.salario, 0) > 0;
  select coalesce(sum((x ->> 'total')::numeric), 0) into v_soma from jsonb_array_elements(j -> 'pagamentos') x where (x ->> 'dia')::date = v_primeiro;
  r := r || E'\n6 total do primeiro mês confere com a conta à parte: ' || case when abs(v_soma - v_esp) < 0.05 then 'OK' else 'FALHA (dif ' || abs(v_soma - v_esp)::text || ')' end;

  -- encargos de 10% sobem o total; um feriado no dia do primeiro pagamento empurra a data; férias coletivas não empurram
  set local role authenticated;
  perform public.financeiro_folha_gravar('{"dia_util":5,"encargos_pct":"10"}'::jsonb);
  j := public.financeiro_folha_prevista();
  select coalesce(sum((x ->> 'total')::numeric), 0) into v_soma from jsonb_array_elements(j -> 'pagamentos') x where (x ->> 'dia')::date = v_primeiro;
  r := r || E'\n7 com 10% de encargos: ' || case when abs(v_soma - v_esp * 1.1) < 1 then 'OK' else 'FALHA' end;
  begin perform public.financeiro_folha_gravar('{"dia_util":20}'::jsonb); r := r || E'\n8 dia útil 20: PASSOU FALHA';
  exception when sqlstate 'FO002' then r := r || E'\n8 dia útil 20: recusado OK'; end;
  begin perform public.financeiro_folha_gravar('{"dia_util":5,"encargos_pct":"abc"}'::jsonb); r := r || E'\n9 encargos ruins: PASSOU FALHA';
  exception when sqlstate 'FO003' then r := r || E'\n9 encargos ruins: recusado OK'; end;
  reset role;
  insert into public.feriados (data, nome, abrangencia) values (v_primeiro, 'ZZENSAIO', 'nacional');
  set local role authenticated;
  j := public.financeiro_folha_prevista();
  select min((x ->> 'dia')::date) into v_outro from jsonb_array_elements(j -> 'pagamentos') x;
  r := r || E'\n10 feriado empurra: ' || case when v_outro > v_primeiro then 'OK' else 'FALHA' end;
  reset role;
  update public.feriados set abrangencia = 'ferias' where nome = 'ZZENSAIO';
  set local role authenticated;
  j := public.financeiro_folha_prevista();
  select min((x ->> 'dia')::date) into v_outro from jsonb_array_elements(j -> 'pagamentos') x;
  r := r || E'\n11 férias coletivas não empurram: ' || case when v_outro = v_primeiro then 'OK' else 'FALHA' end;
  reset role;
  r := r || E'\n12 anon executa: ' || (has_function_privilege('anon', 'public.financeiro_folha_prevista()', 'execute') or has_function_privilege('anon', 'public.financeiro_folha_gravar(jsonb)', 'execute'))::text
    || case when not has_function_privilege('anon', 'public.financeiro_folha_prevista()', 'execute') and not has_function_privilege('anon', 'public.financeiro_folha_gravar(jsonb)', 'execute') then ' OK' else ' FALHA' end;
  raise exception 'ENSAIO (tudo desfeito):%', r;
end
$t$;
