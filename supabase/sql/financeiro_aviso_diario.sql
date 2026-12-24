-- Aviso diário do Financeiro (24/12/2026; pedido do Matheus Spinelli: "Um resumo por dia"): um só aviso no painel Avisos, a cada dia útil às 8h (a rotina `calendario-avisar`, que já existe),
-- dizendo quantas contas vencem hoje e nos próximos 3 dias, quantas estão vencidas e se o saldo LANÇADO de alguma empresa fica negativo nos próximos 30 dias. NUNCA leva valor em reais.
-- O saldo lançado é a mesma conta da aba Fluxo de caixa (FluxoDeCaixa.ts): saldo de partida (o mais novo entre o digitado e o extrato, mais o que o sistema registrou depois); saem os títulos
-- abertos (o vencido sai hoje) e as faturas de cartão ainda abertas; entram as contas a receber não vencidas e não antecipadas e as notas de licitação ainda sem conta. Mudou lá, muda aqui.
-- Quem recebe: os responsáveis do perfil "Financeiro" (Admin › Responsáveis por perfil); sem nenhum, o Gerente administrativo que tem a aba Financeiro. Nada de dado existente é mexido.

create or replace function public.financeiro_resumo_destinatarios()
returns setof uuid
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  with r as (
    select u.id from public.notificacoes_responsaveis n join public.auth_usuarios u on u.id = n.usuario_id
     where n.perfil = 'Financeiro' and coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid'
  )
  select id from r
  union
  select u.id from public.auth_usuarios u
   where not exists (select 1 from r)
     and coalesce(u.ativo, false) and lower(u.email) not like '%@teste.acn.invalid' and u.perfil = 'Gerente administrativo'
     and (to_jsonb(u.abas_permitidas) ? 'financeiro' or coalesce(jsonb_array_length(to_jsonb(u.abas_permitidas)), 0) = 0);
$$;
revoke all on function public.financeiro_resumo_destinatarios() from public, anon, authenticated;

-- O primeiro dia, nos próximos 30, em que o saldo lançado da empresa fica negativo. sem_saldo = não há saldo informado nem extrato de nenhuma conta dela.
create or replace function public.financeiro_saldo_lancado(p_empresa text, p_hoje date)
returns table (sem_saldo boolean, tem_saida boolean, dia_negativo date)
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  with base as (
    select c.id as conta_id,
           case when e.dia is not null and (s.dia is null or e.dia > s.dia) then e.dia else s.dia end as dia,
           case when e.dia is not null and (s.dia is null or e.dia > s.dia) then e.saldo else s.saldo end as saldo
      from public.contas_bancarias c
      left join lateral (select f.dia, f.saldo from public.financeiro_fluxo_saldos f where f.conta_id = c.id order by f.dia desc, f.criado_em desc limit 1) s on true
      left join lateral (select x.periodo_fim as dia, x.saldo_final as saldo from public.conciliacao_extratos x
                          where x.conta_id = c.id and x.saldo_final is not null and x.periodo_fim is not null order by x.periodo_fim desc, x.importado_em desc limit 1) e on true
     where c.ativo and c.empresa = p_empresa
  ), mov as (
    select t.pago_conta_id as conta_id, t.pago_em as dia, -t.valor_pago as valor from public.financeiro_titulos t
     where t.situacao = 'pago' and t.pago_conta_id is not null and t.pago_em >= date '2026-12-01' and t.valor_pago is not null
    union all
    select b.conta_id, b.dia, b.recebido from public.financeiro_receber_baixas b join public.financeiro_receber r on r.id = b.titulo_id
     where b.estornada_em is null and b.conta_id is not null and b.dia >= date '2026-12-01' and b.recebido <> 0
       and not (r.onde = 'antecipado' and r.antecipado_em is not null and b.dia >= r.antecipado_em)
    union all
    select r.conta_id, r.antecipado_em, r.antecipacao_liquido from public.financeiro_receber r
     where r.onde = 'antecipado' and r.situacao <> 'cancelado' and r.conta_id is not null and r.antecipado_em >= date '2026-12-01' and r.antecipacao_liquido is not null
  ), partida as (
    select count(b.dia) as com,
           coalesce(sum(b.saldo + coalesce((select sum(m.valor) from mov m where m.conta_id = b.conta_id and m.dia > b.dia and m.dia <= p_hoje), 0)) filter (where b.dia is not null), 0) as valor
      from base b
  ), fluxo as (
    select greatest(coalesce(t.programado_para, t.vencimento), p_hoje) as dia, -t.valor as valor
      from public.financeiro_titulos t where t.situacao = 'aberto' and not t.antes_do_inicio and t.empresa = p_empresa
    union all
    select greatest(f.venc, p_hoje), -f.total from (
      select c.id as cartao_id, pp.fatura_mes, min(pp.vencimento) as venc, sum(v.parcelas_valores[pp.n]) as total
        from public.compras_pagamentos p
        join public.cartoes c on c.id = p.cartao_id
        join public.compras_pagamentos_parcelas pp on pp.pagamento_id = p.id
        join public.compras_pagamentos_valores v on v.pagamento_id = p.id
       where p.cancelado_em is null and c.empresa = p_empresa and pp.vencimento >= date '2026-12-01'
         and not exists (select 1 from public.financeiro_titulos t where t.origem = 'cartao_fatura' and t.situacao <> 'cancelado'
                          and t.chave = 'cartao:' || c.id || ':' || pp.fatura_mes)
       group by c.id, pp.fatura_mes
    ) f where f.total > 0
    union all
    select r.vencimento, r.valor + coalesce(b.juros, 0) - coalesce(b.abatido, 0)
      from public.financeiro_receber r
      left join lateral (select sum(juros) as juros, sum(recebido + retido + desconto) as abatido from public.financeiro_receber_baixas x where x.titulo_id = r.id and x.estornada_em is null) b on true
     where r.situacao = 'aberto' and not coalesce(r.antes_do_inicio, false) and r.onde <> 'antecipado' and r.empresa = p_empresa and r.vencimento >= p_hoje
    union all
    select coalesce(n.pagamento_previsto_em, n.data_emissao + coalesce((select prazo_padrao_dias from public.financeiro_fluxo_config limit 1), 30)), vl.valor_total
      from public.licitacao_notas n join public.licitacao_notas_valores vl on vl.nota_id = n.id
     where n.situacao = 'ativa' and n.pago_em is null and public.empresa_codigo(n.empresa) = p_empresa and vl.valor_total is not null
       and not exists (select 1 from public.financeiro_receber r where r.situacao <> 'cancelado' and r.empresa = p_empresa
                        and r.nota_numero::text = ltrim(regexp_replace(n.numero, '\D', '', 'g'), '0'))
       and coalesce(n.pagamento_previsto_em, n.data_emissao + coalesce((select prazo_padrao_dias from public.financeiro_fluxo_config limit 1), 30)) >= p_hoje
  ), diario as (
    select d.dia, sum(d.valor) as valor from (select dia, valor from fluxo where dia <= p_hoje + 30 union all select p_hoje, 0) d group by d.dia
  ), corre as (
    select dia, (select valor from partida) + sum(valor) over (order by dia) as saldo from diario
  )
  select (select com = 0 from partida),
         exists (select 1 from fluxo where valor < 0 and dia <= p_hoje + 30),
         case when (select com > 0 from partida) then (select min(dia) from corre where saldo < 0) end;
$$;
revoke all on function public.financeiro_saldo_lancado(text, date) from public, anon, authenticated;

-- O texto do dia. Nulo = não há o que avisar. "alerta" quando há conta vencida ou saldo que fica negativo.
create or replace function public.financeiro_resumo_do_dia(p_hoje date)
returns table (ref text, texto text)
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  ph int; pp int; pv int; rh int; rp int; rv int;
  v_partes text[] := '{}'; v_saldo text[] := '{}'; v_sem text[] := '{}'; e record; s record; v_alerta boolean;
begin
  select count(*) filter (where t.vencimento = p_hoje), count(*) filter (where t.vencimento > p_hoje and t.vencimento <= p_hoje + 3), count(*) filter (where t.vencimento < p_hoje)
    into ph, pp, pv from public.financeiro_titulos t where t.situacao = 'aberto' and not t.antes_do_inicio;
  select count(*) filter (where r.vencimento = p_hoje), count(*) filter (where r.vencimento > p_hoje and r.vencimento <= p_hoje + 3), count(*) filter (where r.vencimento < p_hoje)
    into rh, rp, rv from public.financeiro_receber r where r.situacao = 'aberto' and not coalesce(r.antes_do_inicio, false) and r.onde <> 'antecipado';
  v_alerta := pv > 0 or rv > 0;
  if ph + pp + pv > 0 then
    v_partes := v_partes || ('A pagar: ' || concat_ws(', ',
      case when ph > 0 then ph || case when ph = 1 then ' vence hoje' else ' vencem hoje' end end,
      case when pp > 0 then pp || ' nos próximos 3 dias' end,
      case when pv > 0 then pv || case when pv = 1 then ' vencida' else ' vencidas' end end) || '.');
  end if;
  if rh + rp + rv > 0 then
    v_partes := v_partes || ('A receber: ' || concat_ws(', ',
      case when rh > 0 then rh || case when rh = 1 then ' vence hoje' else ' vencem hoje' end end,
      case when rp > 0 then rp || ' nos próximos 3 dias' end,
      case when rv > 0 then rv || case when rv = 1 then ' vencida' else ' vencidas' end end) || '.');
  end if;
  for e in select codigo from public.fiscal_emitentes order by codigo loop
    select * into s from public.financeiro_saldo_lancado(e.codigo, p_hoje);
    if s.dia_negativo is not null then
      v_saldo := v_saldo || ('O saldo lançado da ' || e.codigo || ' fica negativo ' || case when s.dia_negativo = p_hoje then 'hoje' else 'em ' || to_char(s.dia_negativo, 'DD/MM') end || '.');
      v_alerta := true;
    elsif s.sem_saldo and s.tem_saida then
      v_sem := v_sem || e.codigo::text;
    end if;
  end loop;
  if cardinality(v_partes) = 0 and cardinality(v_saldo) = 0 then return; end if;
  if cardinality(v_sem) > 0 then
    v_saldo := v_saldo || ('Saldo não conferido (' || array_to_string(v_sem, ' e ') || '): informe o saldo no Fluxo de caixa.');
  end if;
  ref := case when v_alerta then 'alerta' else 'dia' end;
  texto := 'Contas de ' || to_char(p_hoje, 'DD/MM') || '. ' || array_to_string(v_partes || v_saldo, ' ');
  return next;
end;
$$;
revoke all on function public.financeiro_resumo_do_dia(date) from public, anon, authenticated;

-- O ramo novo no calendário (remendo com a âncora conferida: nunca recriar a função, que outras sessões também mudam)
do $$
declare d text; a text;
begin
  d := pg_get_functiondef('public.calendario_alvos(date)'::regprocedure);
  if d like '%financeiro_resumo_do_dia%' then return; end if;
  a := 'where e.certificado_valido_ate between p_hoje - 15 and p_hoje + 60';
  if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'calendario_alvos mudou: não achei o ponto de encaixe'; end if;
  execute replace(d, a, a || E'\n' || $ramo$  union all
  select u.id, u.nome, 'financeiro_resumo'::text, r.ref, p_hoje, 'Financeiro: contas do dia'::text, null::text, 'financeiro'::text, 0, r.texto
    from (select * from public.financeiro_resumo_do_dia(p_hoje) offset 0) r
    join public.auth_usuarios u on u.id in (select public.financeiro_resumo_destinatarios())$ramo$);
end $$;
