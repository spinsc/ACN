-- Desfaz calendario_chegada_do_veiculo_sac_adaptacao.sql: volta o evento "Chega o veículo" (Almoxarifado e vendedor, some com o chassi lançado).
set local lock_timeout = '4s';
do $reverter$
declare
  d text := pg_get_functiondef('public.calendario_eventos_base_1(date,date)'::regprocedure);
  a text := pg_get_functiondef('public.calendario_alvos(date)'::regprocedure);
  i int := position('select ''op_chegada_veiculo''' in pg_get_functiondef('public.calendario_eventos_base_1(date,date)'::regprocedure));
  j int := position('select ''op_entrega''' in pg_get_functiondef('public.calendario_eventos_base_1(date,date)'::regprocedure));
begin
  if i = 0 or j = 0 or j < i then raise exception 'calendario_eventos_base_1 mudou: ajustar à mão'; end if;
  execute substr(d, 1, i - 1) || $ramo$select 'op_chegada_veiculo', o.id::text, o.data_chegada_veiculo, null::time,
         'Chega o veículo — OP ' || o.opl || coalesce(' · ' || nullif(trim(o.cliente_nome), ''), ''), 'Recebimento do veículo · ' || o.status_geral,
         coalesce(nullif(trim(o.responsavel_comercial), ''), nullif(trim(o.vendedor), '')),
         '{}'::text[], array_remove(array[cal_nome(o.responsavel_comercial), cal_nome(o.vendedor)], null),
         array['Almoxarifado'], 'almoxarifado', false, true, null::jsonb
    from oples o
   where o.excluida_em is null and o.data_chegada_veiculo between p_inicio and p_fim
     and o.status_geral in ('Em Espera PCP', 'Aguardando Almox', 'Aguardando Inicio Producao', 'Devolvida PCP')
     and coalesce(trim(o.chassi), '') = '' and coalesce(o.fluxo_entrega, '') not like 'envio%'

  union all
  $ramo$ || substr(d, j);
  execute replace(a, 'and ((b.fonte <> ''op_chegada_veiculo'' and lower(trim(u.email)) = any (b.emails)) or', 'and (lower(trim(u.email)) = any (b.emails) or');
end $reverter$;
