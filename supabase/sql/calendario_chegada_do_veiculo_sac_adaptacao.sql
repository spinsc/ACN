-- Previsão de recebimento do veículo no Calendário do SAC e da Adaptação (07/12/2026, pedido do Matheus).
-- Antes: o evento "Chega o veículo" ia só ao Almoxarifado e ao vendedor, e SUMIA quando o chassi era lançado (muitas OPs já nascem com o chassi, então não aparecia).
-- Agora: "Previsão de recebimento do veículo <modelo> — OP <número>", para quem tem a aba SAC ou Adaptação (sem o Admin, que já vê tudo), enquanto o veículo não for
-- marcado como chegado ("Veículo chegou à matriz") e a OP não tiver passado da fila de início. Fluxos de envio continuam de fora.
-- Os ALERTAS (painel Avisos) ficam como eram: só Almoxarifado e vendedor, e só sem chassi nas mesmas quatro etapas; SAC e Adaptação veem no calendário, sem aviso diário.
set local lock_timeout = '4s';

do $ajuste$
declare
  d text := pg_get_functiondef('public.calendario_eventos_base_1(date,date)'::regprocedure);
  a text := pg_get_functiondef('public.calendario_alvos(date)'::regprocedure);
  i int; j int; novo text;
begin
  i := position('select ''op_chegada_veiculo''' in d);
  j := position('select ''op_entrega''' in d);
  if i = 0 or j = 0 or j < i then raise exception 'calendario_eventos_base_1 mudou: ajustar à mão'; end if;
  novo := $ramo$select 'op_chegada_veiculo', o.id::text, o.data_chegada_veiculo, null::time,
         'Previsão de recebimento do veículo ' || coalesce(nullif(trim(v.nome_exibicao), ''), nullif(trim(o.modelo), ''), '(modelo não informado)') || ' — OP ' || o.opl || coalesce(' · ' || nullif(trim(o.cliente_nome), ''), ''),
         'Recebimento do veículo · ' || o.status_geral || coalesce(' · placa ' || nullif(trim(o.placa), ''), '') || coalesce(' · chassi ' || nullif(trim(o.chassi), ''), ''),
         coalesce(nullif(trim(o.responsavel_comercial), ''), nullif(trim(o.vendedor), '')),
         q.emails, array_remove(array[cal_nome(o.responsavel_comercial), cal_nome(o.vendedor)], null),
         array['Almoxarifado'], 'almoxarifado', false,
         coalesce(trim(o.chassi), '') = '' and o.status_geral in ('Em Espera PCP', 'Aguardando Almox', 'Aguardando Inicio Producao', 'Devolvida PCP'),
         null::jsonb
    from oples o
    left join veiculos v on v.id = o.veiculo_id
    cross join (select coalesce(array_agg(lower(trim(u.email))), '{}'::text[]) as emails from auth_usuarios u
                 where coalesce(u.ativo, false) and u.perfil <> 'Admin' and (u.abas_permitidas ? 'sac' or u.abas_permitidas ? 'producao')) q
   where o.excluida_em is null and o.data_chegada_veiculo between p_inicio and p_fim and o.veiculo_chegou_em is null
     and o.status_geral in ('Em Espera Engenharia', 'Em Analise Engenharia', 'Devolvida para Engenharia', 'Em Espera PCP', 'Devolvida PCP', 'Devolvida Comercial',
                            'Aguardando Almox', 'Kit OK - Aguardando PCP', 'Aguardando Inicio Producao', 'Aguardando Servico de Terceiro')
     and coalesce(o.fluxo_entrega, '') not like 'envio%'

  union all
  $ramo$;
  execute substr(d, 1, i - 1) || novo || substr(d, j);

  if position('(b.fonte <> ''op_chegada_veiculo'' and' in a) = 0 then
    if position('and (lower(trim(u.email)) = any (b.emails) or' in a) = 0 then raise exception 'calendario_alvos mudou: ajustar à mão'; end if;
    execute replace(a, 'and (lower(trim(u.email)) = any (b.emails) or', 'and ((b.fonte <> ''op_chegada_veiculo'' and lower(trim(u.email)) = any (b.emails)) or');
  end if;
end $ajuste$;
