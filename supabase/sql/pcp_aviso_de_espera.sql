-- PCP, Onda 1, item 1.5 (15/12/2026, decisão D4 do Matheus): um aviso POR DIA no painel Avisos quando há OP esperando o PCP acima da tolerância (48 h úteis).
-- É uma fonte nova do Calendário integrado: o evento é sempre "hoje", então a rotina calendario_avisar (dias úteis, 8h) cria um aviso por dia, resolve sozinha o de ontem
-- e, se a pessoa clicar "Já cuidei", só cala o daquele dia. Um aviso só, qualquer que seja o número de OPs (um lote de 40 é um aviso).
-- Quem recebe: os responsáveis cadastrados para o perfil PCP e quem tem a aba PCP (o Admin não entra só por ter a aba); nunca a conta de teste.
-- A conta de "quem espera o PCP" e a do tempo são as mesmas da tela (PcpSeguro.precisaDoPcp e RelogioDoPcp.tempoDoPcp): mudou lá, mudar aqui.
-- Aditivo: cria uma função e acrescenta um ramo em calendario_eventos_base e uma linha em calendario_alvos. Desfazer: pcp_aviso_de_espera_reverter.sql.

create or replace function public.calendario_eventos_pcp(p_inicio date, p_fim date)
returns table(fonte text, ref_id text, dia date, hora time without time zone, titulo text, detalhe text, responsavel text, emails text[], nomes text[], perfis text[], aba_destino text, concluido boolean, alerta boolean, extra jsonb)
language sql stable security definer set search_path to 'public', 'pg_temp'
as $function$
  with hoje as (select (now() at time zone 'America/Sao_Paulo')::date as d),
  op as (
    select o.status_geral, coalesce(o.data_chegada_pcp, o.data_liberacao_bom) as inicio, o.data_liberacao_almox as entrou,
           o.data_recebimento_almox as saiu, o.almox_horas_na_fila as somadas,
           (o.status_geral in ('Aguardando Almox', 'Aguardando Embalagem')) as na_fila
      from public.oples o, hoje
     where hoje.d between p_inicio and p_fim
       and o.excluida_em is null and o.pausa_comercial_em is null
       and (o.status_geral in ('Em Espera PCP', 'Kit OK - Aguardando PCP')
            or (o.status_geral = 'Aguardando Almox' and o.status_almox = 'Liberado com Pendencia'
                and not (coalesce(o.tipo_projeto, '') = 'Venda para Envio' or coalesce(o.fluxo_entrega, '') in ('envio_material', 'envio_adaptacao_terceiro'))))
  ),
  t as (
    select greatest(0, public.horas_uteis(op.inicio, now()) - case
             when op.somadas is not null then op.somadas + case when op.na_fila and op.entrou is not null then public.horas_uteis(op.entrou, now()) else 0 end
             when op.entrou is not null and op.entrou >= op.inicio and coalesce(op.saiu, case when op.na_fila then now() end) is not null
               then public.horas_uteis(op.entrou, coalesce(op.saiu, now()))
             else 0 end) as horas
      from op where op.inicio is not null
  ),
  r as (select count(*) as paradas_total, count(*) filter (where horas > 48) as paradas, max(horas) as maior from t),
  esperando as (select count(*) as n from op),
  quem as (
    select array_agg(lower(trim(u.email))) as emails
      from public.auth_usuarios u
     where coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid'
       and (exists (select 1 from public.notificacoes_responsaveis n where n.perfil = 'PCP' and n.usuario_id = u.id)
            or (u.perfil <> 'Admin' and u.abas_permitidas ? 'pcp'))
  )
  select 'pcp_espera'::text, 'fila'::text, hoje.d, null::time,
         'PCP: ' || esperando.n || case when esperando.n = 1 then ' OP esperando, ' else ' OPs esperando, ' end
           || r.paradas || case when r.paradas = 1 then ' parada há mais de 48 h úteis' else ' paradas há mais de 48 h úteis' end,
         'a mais antiga há ' || floor(r.maior / 9.75) || ' dias úteis; abra o PCP e ordene por "Mais antigas no PCP"',
         null::text, quem.emails, null::text[], null::text[], 'pcp'::text, false, true, null::jsonb
    from r, esperando, quem, hoje
   where r.paradas > 0 and quem.emails is not null
$function$;

revoke all on function public.calendario_eventos_pcp(date, date) from public, anon, authenticated;

do $do$
declare
  corpo text;
  antes text;
begin
  select pg_get_functiondef('public.calendario_eventos_base(date,date)'::regprocedure) into corpo;
  if position('calendario_eventos_pcp' in corpo) = 0 then
    antes := corpo;
    corpo := replace(corpo, 'select * from public.calendario_eventos_contratos(p_inicio, p_fim)',
      'select * from public.calendario_eventos_contratos(p_inicio, p_fim)' || E'\n  union all\n  select * from public.calendario_eventos_pcp(p_inicio, p_fim)');
    if corpo = antes then raise exception 'calendario_eventos_base mudou: não achei o ramo dos contratos'; end if;
    execute corpo;
  end if;

  select pg_get_functiondef('public.calendario_alvos(date)'::regprocedure) into corpo;
  if position('pcp_espera' in corpo) = 0 then
    antes := corpo;
    corpo := replace(corpo, 'when ''terceiro_servico'' then ''terceiros'' when ''ponto_dia'' then ''rh''',
      'when ''terceiro_servico'' then ''terceiros'' when ''ponto_dia'' then ''rh'' when ''pcp_espera'' then ''pcp''');
    if corpo = antes then raise exception 'calendario_alvos mudou: não achei a lista das abas'; end if;
    execute corpo;
  end if;
end
$do$;
