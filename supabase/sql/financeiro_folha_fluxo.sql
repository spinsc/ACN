-- Folha (CLT) na previsão do Fluxo de caixa (decisão do Matheus de 26/12/2026: só quem tem o Financeiro, "Ver valores" E a aba RH, ou o Admin, vê a linha).
-- O navegador nunca recebe salário de ninguém: a função devolve só o TOTAL por empresa e a data de cada pagamento. Terceiro fica de fora (já entra pela nota de serviço).
-- Pagamento: o N-ésimo dia útil de cada mês (segunda a sábado, sem feriado; férias coletivas não mudam a data), configurável; encargos em percentual, vazio = só salários.

alter table public.financeiro_fluxo_config add column if not exists folha_dia_util integer not null default 5;
alter table public.financeiro_fluxo_config add column if not exists folha_encargos_pct numeric;
alter table public.financeiro_fluxo_config drop constraint if exists financeiro_fluxo_config_folha_check;
alter table public.financeiro_fluxo_config add constraint financeiro_fluxo_config_folha_check
  check (folha_dia_util between 1 and 15 and (folha_encargos_pct is null or folha_encargos_pct between 0 and 200));

create or replace function public.financeiro_folha_pode()
 returns boolean language sql stable security definer set search_path to 'public', 'pg_temp'
as $f$
  select (select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()) and (select public.tem_alguma_aba(array['rh']));
$f$;
revoke all on function public.financeiro_folha_pode() from public, anon;
grant execute on function public.financeiro_folha_pode() to authenticated;

create or replace function public.financeiro_folha_prevista()
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to 'public', 'pg_temp'
as $f$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_dia_util integer; v_pct numeric; v_por text; v_em timestamptz;
  v_pagamentos jsonb; v_sem integer; v_pessoas integer;
begin
  if not (select public.financeiro_folha_pode()) then return jsonb_build_object('pode', false); end if;
  select folha_dia_util, folha_encargos_pct, atualizado_por_nome, atualizado_em into v_dia_util, v_pct, v_por, v_em from public.financeiro_fluxo_config where unico;

  with pessoas as (
    select coalesce(public.empresa_codigo(f.empresa), '') as empresa,
           coalesce(f.salario, 0) > 0 as tem,
           coalesce(f.salario, 0) + case when f.cargo_confianca then coalesce(f.adicional_cargo_confianca, 0) else 0 end
             + coalesce(f.insalubridade_valor, 0) + coalesce(f.ajuda_custo, 0) + coalesce(f.alimentacao, 0) as custo
      from public.rh_funcionarios f
     where f.ativo and f.data_desligamento is null and coalesce(f.tipo_colaborador, '') <> 'Terceiro'
  ), por_empresa as (
    select empresa, coalesce(sum(custo) filter (where tem), 0) as total, count(*) filter (where tem) as pessoas from pessoas group by empresa
  ), meses as (
    select (date_trunc('month', v_hoje)::date + make_interval(months => g))::date as m from generate_series(0, 12) as g
  ), dias as (
    select x.m, d::date as dia, row_number() over (partition by x.m order by d) as n
      from meses x, generate_series(x.m::timestamp, (x.m + interval '1 month - 1 day')::timestamp, interval '1 day') d
     where extract(isodow from d) <> 7
       and not exists (select 1 from public.feriados h where coalesce(h.abrangencia, '') <> 'ferias' and d::date between h.data and coalesce(h.data_fim, h.data))
  ), pagamento as (
    select m, dia from dias where n = v_dia_util and dia >= v_hoje
  )
  select coalesce(jsonb_agg(jsonb_build_object('dia', g.dia, 'empresa', e.empresa, 'total', round(e.total * (1 + coalesce(v_pct, 0) / 100), 2), 'pessoas', e.pessoas,
                                              'mes', to_char((g.m - interval '1 month')::date, 'YYYY-MM')) order by g.dia, e.empresa), '[]'::jsonb),
         (select count(*) from public.rh_funcionarios f where f.ativo and f.data_desligamento is null and coalesce(f.tipo_colaborador, '') <> 'Terceiro' and coalesce(f.salario, 0) <= 0),
         (select count(*) from public.rh_funcionarios f where f.ativo and f.data_desligamento is null and coalesce(f.tipo_colaborador, '') <> 'Terceiro')
    into v_pagamentos, v_sem, v_pessoas
    from pagamento g join por_empresa e on e.total > 0;

  return jsonb_build_object('pode', true, 'hoje', v_hoje, 'dia_util', v_dia_util, 'encargos_pct', v_pct, 'atualizado_por', v_por,
                            'pagamentos', v_pagamentos, 'sem_salario', v_sem, 'pessoas', v_pessoas);
end
$f$;
revoke all on function public.financeiro_folha_prevista() from public, anon;
grant execute on function public.financeiro_folha_prevista() to authenticated;

create or replace function public.financeiro_folha_gravar(p jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $f$
declare
  v_dia integer; v_pct numeric; v_ator uuid; v_nome text; v_vazio boolean;
begin
  if not (select public.financeiro_folha_pode()) then raise exception 'Sem permissão: a folha no fluxo é de quem tem o Financeiro, "Ver valores" e o RH.' using errcode = 'FO001'; end if;
  begin v_dia := nullif(btrim(p ->> 'dia_util'), '')::integer; exception when others then v_dia := null; end;
  if v_dia is null or v_dia < 1 or v_dia > 15 then raise exception 'Informe o dia útil do pagamento, de 1 a 15.' using errcode = 'FO002'; end if;
  v_vazio := nullif(btrim(p ->> 'encargos_pct'), '') is null;
  begin v_pct := nullif(btrim(p ->> 'encargos_pct'), '')::numeric; exception when others then v_pct := -1; end;
  if not v_vazio and (v_pct is null or v_pct < 0 or v_pct > 200) then raise exception 'Informe os encargos em porcentagem, de 0 a 200 (ou deixe em branco).' using errcode = 'FO003'; end if;
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = auth.uid();
  update public.financeiro_fluxo_config set folha_dia_util = v_dia, folha_encargos_pct = case when v_vazio then null else v_pct end,
         atualizado_em = now(), atualizado_por_id = v_ator, atualizado_por_nome = coalesce(v_nome, 'Usuário') where unico;
  return jsonb_build_object('ok', true);
end
$f$;
revoke all on function public.financeiro_folha_gravar(jsonb) from public, anon;
grant execute on function public.financeiro_folha_gravar(jsonb) to authenticated;
