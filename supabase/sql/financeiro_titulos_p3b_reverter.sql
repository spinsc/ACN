-- Desfaz financeiro_titulos_p3b.sql (P3b das contas a pagar, 11/12/2026). SÓ antes de haver conta avulsa ou conta fixa: as colunas e a tabela saem e o que
-- estiver nelas se perde (o arquivo recusa se houver). As despesas dos centros que nasceram de pagamento de conta avulsa também precisariam sair: recusa se houver.
do $$
begin
  if exists (select 1 from public.financeiro_titulos where origem in ('avulso', 'conta_fixa')) or exists (select 1 from public.financeiro_contas_fixas)
     or exists (select 1 from public.centro_custo_despesas where titulo_id is not null) then
    raise exception 'Já há conta avulsa, conta fixa ou despesa nascida delas: este arquivo não desfaz (perderia dados).';
  end if;
end $$;

select cron.unschedule('financeiro-contas-fixas') where exists (select 1 from cron.job where jobname = 'financeiro-contas-fixas');

drop trigger if exists financeiro_titulos_despesa_da_baixa on public.financeiro_titulos;
drop trigger if exists financeiro_titulos_avulso_guarda on public.financeiro_titulos;
drop trigger if exists centro_custo_despesa_do_titulo_guarda on public.centro_custo_despesas;
drop function if exists public.financeiro_titulos_despesa_da_baixa();
drop function if exists public.financeiro_titulos_avulso_guarda();
drop function if exists public.centro_custo_despesa_do_titulo_guarda();
drop function if exists public.financeiro_titulo_avulso_gravar(jsonb);
drop function if exists public.financeiro_conta_fixa_gravar(jsonb);
drop function if exists public.financeiro_contas_fixas_gerar(date, uuid);
drop function if exists public.financeiro_contas_fixas_ler();
drop function if exists public.centro_custo_contas_a_pagar();

-- as duas leituras voltam ao que eram antes da P3b
create or replace function public.financeiro_titulos_ler(p_ids uuid[] default null::uuid[])
returns jsonb
language plpgsql
stable
set search_path to 'public', 'pg_temp'
as $$
declare
  v_tr jsonb;
begin
  v_tr := public.financeiro_titulos_travas(array(
    select distinct t.chave from public.financeiro_titulos t
     where t.situacao = 'aberto' and (p_ids is null or t.id = any (p_ids))
       and exists (select 1 from public.compras_entregas_notas l where l.chave = t.chave and l.desligada_em is null)));
  return (
    select jsonb_build_object(
      'hoje', (now() at time zone 'America/Sao_Paulo')::date,
      'inicio', date '2026-12-01',
      'eu', public.financeiro_meu_poder(),
      'titulos', coalesce(jsonb_agg(jsonb_build_object(
        'id', t.id, 'numero', t.numero, 'empresa', t.empresa, 'origem', t.origem, 'chave', t.chave, 'parcela_n', t.parcela_n, 'parcela_numero', t.parcela_numero,
        'parcelas_total', t.parcelas_total, 'fornecedor_id', t.fornecedor_id, 'credor_nome', coalesce(nullif(btrim(f.nome), ''), t.credor_nome), 'credor_doc', t.credor_doc,
        'entre_empresas', t.entre_empresas, 'nota_numero', t.nota_numero, 'nota_serie', t.nota_serie, 'emissao_dia', t.emissao_dia, 'vencimento', t.vencimento,
        'vencimento_original', t.vencimento_original, 'vencimento_a_confirmar', t.vencimento_a_confirmar, 'valor', t.valor, 'situacao', t.situacao,
        'antes_do_inicio', t.antes_do_inicio, 'ajustado_em', t.ajustado_em, 'cancelado_em', t.cancelado_em, 'cancelado_motivo', t.cancelado_motivo,
        'cancelado_origem', t.cancelado_origem, 'criado_em', t.criado_em, 'atualizado_em', t.atualizado_em, 'tipo_nota', ti.tipo,
        'programado_para', t.programado_para, 'programado_conta_id', t.programado_conta_id, 'programado_conta', cp.apelido, 'programado_em', t.programado_em,
        'programado_por_id', t.programado_por_id, 'programado_por', up.nome,
        'aprovado_em', t.aprovado_em, 'aprovado_por', ua.nome, 'aprovado_limite', t.aprovado_limite
      ) || jsonb_build_object(   -- dividido em partes: uma chamada só aceita 100 argumentos (50 campos)
        'travado', coalesce(v_tr ? t.chave and t.situacao = 'aberto' and t.trava_liberada_assinatura is distinct from (v_tr -> t.chave ->> 'assinatura'), false),
        'trava', case when v_tr ? t.chave and t.situacao = 'aberto' then jsonb_build_object(
                   'linhas', v_tr -> t.chave -> 'linhas',
                   'liberada', t.trava_liberada_assinatura is not distinct from (v_tr -> t.chave ->> 'assinatura'),
                   'liberada_em', t.trava_liberada_em, 'liberada_por', ul.nome, 'liberada_motivo', t.trava_liberada_motivo) end,
        'pago_em', t.pago_em, 'pago_conta_id', t.pago_conta_id, 'pago_conta', cg.apelido, 'valor_pago', t.valor_pago, 'juros', t.juros, 'multa', t.multa, 'desconto', t.desconto,
        'comprovante', t.comprovante, 'comprovante_nome', t.comprovante_nome, 'baixa_em', t.baixa_em, 'baixa_por', ub.nome,
        'pedidos', coalesce((select jsonb_agg(distinct jsonb_build_object('id', pc.id, 'numero', pc.numero_pedido))
                               from public.compras_entregas_notas l join public.pcp_pedidos_compra pc on pc.id = l.pedido_id
                              where l.chave = t.chave and l.desligada_em is null), '[]'::jsonb),
        'historico', case when p_ids is null then null else t.historico end,
        'nota', case when p_ids is null then null else (
          select jsonb_build_object('emitente_nome', n.emitente_nome, 'natureza', n.natureza, 'emissao_dia', n.emissao_dia, 'so_pdf', n.so_pdf, 'valor_nf', v.valor_nf)
            from public.fiscal_entradas n left join public.fiscal_entradas_valores v on v.chave = n.chave where n.chave = t.chave) end
      ) order by t.vencimento, t.numero), '[]'::jsonb))
    from public.financeiro_titulos t
    left join public.fiscal_entradas_tipos ti on ti.chave = t.chave
    left join public.compras_fornecedores f on f.id = t.fornecedor_id
    left join public.contas_bancarias cp on cp.id = t.programado_conta_id
    left join public.contas_bancarias cg on cg.id = t.pago_conta_id
    left join public.auth_usuarios up on up.id = t.programado_por_id
    left join public.auth_usuarios ua on ua.id = t.aprovado_por_id
    left join public.auth_usuarios ul on ul.id = t.trava_liberada_por_id
    left join public.auth_usuarios ub on ub.id = t.baixa_por_id
    where p_ids is null or t.id = any (p_ids));
end;
$$;


create or replace function public.centro_aviso_saldo(p_centro uuid, p_ano integer default null::integer, p_mes integer default null::integer)
returns jsonb
language plpgsql
stable security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_ano int := coalesce(p_ano, extract(year from v_hoje)::int);
  v_mes int := coalesce(p_mes, extract(month from v_hoje)::int);
  v_codigo text;
  o_mes numeric; o_ano numeric; u_mes numeric; u_ano numeric;
  f_mes text; f_ano text; pct_mes numeric; pct_ano numeric;
begin
  select c.codigo into v_codigo from public.centros_custo c where c.id = p_centro;
  if not found then return null; end if;
  with recursive contrib(id, trilha) as (
    select c.id, array[c.id] from public.centros_custo c where c.id = p_centro
    union all
    select f.id, k.trilha || f.id
      from contrib k
      join public.centros_custo p on p.id = k.id and p.orcamento_modo = 'soma_filhos'
      join public.centros_custo f on f.parent_id = p.id and f.ativo is not false and not (f.id = any (k.trilha))
  ), proprio as (
    select distinct on (o.centro_id, o.mes) o.centro_id, o.mes, o.valor
      from public.centros_custo_orcamento o
     where o.ano = v_ano and o.mes between 1 and 12
     order by o.centro_id, o.mes, o.id desc
  )
  select coalesce(sum(p.valor) filter (where p.mes = v_mes), 0), coalesce(sum(p.valor), 0)
    into o_mes, o_ano
    from proprio p
    join contrib k on k.id = p.centro_id
    join public.centros_custo c on c.id = k.id
   where c.orcamento_modo is distinct from 'soma_filhos';
  with recursive sub(id) as (
    select c.id from public.centros_custo c where c.id = p_centro
    union
    select c.id from public.centros_custo c join sub s on c.parent_id = s.id
  ), pago as (
    select f.pedido_id, sum(coalesce(fv.valor, 0)) as pago
      from public.pcp_pedidos_faturamento f
      left join public.pcp_pedidos_faturamento_valores fv on fv.faturamento_id = f.id
     where f.data_pagamento is not null
     group by f.pedido_id
  ), medido as (
    select d.despesa_pai_id, sum(coalesce(d.valor, 0)) as medido
      from public.centro_custo_despesas d
     where d.despesa_pai_id is not null
     group by d.despesa_pai_id
  ), itens as (
    select extract(month from x.dt)::int as mes,
           case when x.st in ('Aprovado', 'Comprado', 'Recebido') then round(x.pg, 2) else 0 end as realizado,
           case when x.st in ('Aprovado', 'Comprado', 'Recebido') then round(greatest(0, x.val - x.pg), 2) else 0 end as comprometido
      from (select p.status_compra as st,
                   (p.data_criacao at time zone 'America/Sao_Paulo')::date as dt,
                   coalesce(v.valor_compra, 0) as val,
                   coalesce(g.pago, 0) as pg
              from public.pcp_pedidos_compra p
              left join public.pcp_pedidos_compra_valores v on v.pedido_id = p.id
              left join pago g on g.pedido_id = p.id
             where p.centro_custo_id in (select id from sub)
               and p.status_compra is distinct from 'Descartada') x
     where extract(year from x.dt) = v_ano
    union all
    select extract(month from y.ref)::int,
           case when y.parcelado then 0 else round(coalesce(y.valor, 0), 2) end,
           case when y.parcelado then round(greatest(0, coalesce(y.valor_total_negociado, 0) - coalesce(m.medido, 0)), 2) else 0 end
      from (select d.id, d.parcelado, d.valor, d.valor_total_negociado, coalesce(d.competencia, d.data) as ref
              from public.centro_custo_despesas d
             where d.centro_custo_id in (select id from sub)) y
      left join medido m on m.despesa_pai_id = y.id
     where extract(year from y.ref) = v_ano
  )
  select coalesce(sum(realizado + comprometido) filter (where mes = v_mes), 0), coalesce(sum(realizado + comprometido), 0)
    into u_mes, u_ano
    from itens;
  o_mes := round(o_mes, 2); o_ano := round(o_ano, 2); u_mes := round(u_mes, 2); u_ano := round(u_ano, 2);
  f_mes := case when round(o_mes * 100) <= 0 then 'sem' when round(u_mes * 100) >= round(o_mes * 100) then 'estouro'
                when round(u_mes * 100) * 100 >= round(o_mes * 100) * 80 then 'atencao' else 'ok' end;
  f_ano := case when round(o_ano * 100) <= 0 then 'sem' when round(u_ano * 100) >= round(o_ano * 100) then 'estouro'
                when round(u_ano * 100) * 100 >= round(o_ano * 100) * 80 then 'atencao' else 'ok' end;
  pct_mes := case when f_mes in ('atencao', 'estouro') then floor(u_mes / o_mes * 1000 + 0.000000001) / 10 end;
  pct_ano := case when f_ano in ('atencao', 'estouro') then floor(u_ano / o_ano * 1000 + 0.000000001) / 10 end;
  return jsonb_build_object('codigo', v_codigo, 'ano', v_ano, 'mes', v_mes,
                            'faixa_mes', f_mes, 'pct_mes', pct_mes, 'faixa_ano', f_ano, 'pct_ano', pct_ano);
end
$$;


drop function if exists public.financeiro_rateio_validar(jsonb);
drop function if exists public.financeiro_rateio_partes(jsonb, numeric);
drop function if exists public.centro_custo_mes_fechado(date);

drop index if exists public.centro_custo_despesas_titulo_idx;
alter table public.centro_custo_despesas drop column if exists titulo_id;

alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_avulso_check;
alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_conta_fixa_check;
alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_referente_check;
drop index if exists public.financeiro_titulos_conta_fixa_idx;
drop index if exists public.financeiro_titulos_avulso_aberto_idx;
alter table public.financeiro_titulos
  drop column if exists descricao, drop column if exists categoria_id, drop column if exists competencia, drop column if exists rateio,
  drop column if exists referente_tipo, drop column if exists referente_id, drop column if exists referente_descricao, drop column if exists conta_fixa_id,
  drop column if exists valor_a_confirmar, drop column if exists anexo, drop column if exists anexo_nome, drop column if exists criado_por_id;
alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_origem_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_origem_check check (origem in ('nota_parcela', 'nota_sem_parcela', 'nota_dividida'));

drop table if exists public.financeiro_contas_fixas;
drop sequence if exists public.financeiro_contas_fixas_seq;
