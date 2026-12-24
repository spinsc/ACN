-- Fluxo de caixa previsto (R4 das contas a receber, 24/12/2026; plano local MODULO_FISCAL/PLANO_CONTAS_A_RECEBER.md). Pedido e decisões do Matheus Spinelli:
--   1) saldo de partida: digitado por conta (com a data) ou o do extrato importado, o que for MAIS NOVO; ao que veio depois somam-se os pagamentos e recebimentos registrados no sistema;
--   2) entram, além de contas a pagar e a receber e faturas de cartão: pedidos de compra sem nota, contas fixas futuras, vendas sem nota (OPs) e empenhos sem nota;
--      e as notas já emitidas sem o XML guardado, como estimativa;
--   3) vencidos e vendas atrasadas ficam numa linha à parte, fora do saldo;
--   4) o custo da antecipação só aparece no fluxo (não vira despesa de centro de custo);
--   5) o prazo de recebimento das vendas sem prazo cadastrado é um número ajustável na tela (começa em 30 dias).
-- A função de leitura foi ajustada no mesmo dia por uma segunda migração (financeiro_fluxo_r4_nota_de_ata); este arquivo é o texto final.
-- Só leitura de dados existentes; duas tabelas novas (saldo informado e prazo padrão). Nada de dado existente é mexido.

-- ═══ Saldo informado (só se acrescenta; vale o mais novo de cada conta) ═══
create table if not exists public.financeiro_fluxo_saldos (
  id uuid primary key default gen_random_uuid(),
  conta_id uuid not null references public.contas_bancarias(id),
  empresa text not null references public.fiscal_emitentes(codigo) on update cascade,
  dia date not null,
  saldo numeric(15,2) not null,
  observacao text,
  criado_em timestamptz not null default now(),
  criado_por_id uuid,
  criado_por_nome text
);
create index if not exists financeiro_fluxo_saldos_conta_idx on public.financeiro_fluxo_saldos (conta_id, dia desc, criado_em desc);

-- ═══ O prazo das vendas sem prazo cadastrado (uma linha só) ═══
create table if not exists public.financeiro_fluxo_config (
  unico boolean primary key default true check (unico),
  prazo_padrao_dias integer not null default 30 check (prazo_padrao_dias between 0 and 365),
  atualizado_em timestamptz,
  atualizado_por_id uuid,
  atualizado_por_nome text
);
insert into public.financeiro_fluxo_config (unico) values (true) on conflict (unico) do nothing;

alter table public.financeiro_fluxo_saldos enable row level security;
alter table public.financeiro_fluxo_config enable row level security;
drop policy if exists etapa17_valores on public.financeiro_fluxo_saldos;
create policy etapa17_valores on public.financeiro_fluxo_saldos for select to authenticated
  using ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()));
drop policy if exists etapa17_valores on public.financeiro_fluxo_config;
create policy etapa17_valores on public.financeiro_fluxo_config for select to authenticated
  using ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()));
revoke all on public.financeiro_fluxo_saldos, public.financeiro_fluxo_config from anon, public;
revoke insert, update, delete, truncate, references, trigger on public.financeiro_fluxo_saldos, public.financeiro_fluxo_config from authenticated;

-- ═══ A leitura da tela ═══
create or replace function public.financeiro_fluxo_ler()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_inicio constant date := date '2026-12-01';
  v_contas jsonb; v_saldos jsonb; v_extratos jsonb; v_mov jsonb; v_lic jsonb; v_emp jsonb; v_ops jsonb; v_cfg jsonb;
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: o fluxo de caixa é do Financeiro (com "Ver valores") e do Admin.' using errcode = 'FL001';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'empresa', c.empresa, 'apelido', c.apelido, 'ativo', c.ativo) order by c.empresa, c.apelido), '[]'::jsonb)
    into v_contas from public.contas_bancarias c;

  select coalesce(jsonb_agg(jsonb_build_object('conta_id', s.conta_id, 'dia', s.dia, 'saldo', s.saldo, 'observacao', s.observacao, 'por', s.criado_por_nome, 'criado_em', s.criado_em)), '[]'::jsonb)
    into v_saldos
    from (select distinct on (conta_id) * from public.financeiro_fluxo_saldos order by conta_id, dia desc, criado_em desc) s;

  select coalesce(jsonb_agg(jsonb_build_object('conta_id', e.conta_id, 'dia', e.periodo_fim, 'saldo', e.saldo_final)), '[]'::jsonb)
    into v_extratos
    from (select distinct on (conta_id) conta_id, periodo_fim, saldo_final from public.conciliacao_extratos
           where conta_id is not null and saldo_final is not null and periodo_fim is not null
           order by conta_id, periodo_fim desc, importado_em desc) e;

  -- o que o sistema registrou de dinheiro entrando e saindo de cada conta, por dia (para atualizar o saldo de partida)
  with m as (
    select t.pago_conta_id as conta_id, t.pago_em as dia, -t.valor_pago as valor
      from public.financeiro_titulos t where t.situacao = 'pago' and t.pago_conta_id is not null and t.pago_em >= v_inicio and t.valor_pago is not null
    union all
    select b.conta_id, b.dia, b.recebido
      from public.financeiro_receber_baixas b join public.financeiro_receber r on r.id = b.titulo_id
     where b.estornada_em is null and b.conta_id is not null and b.dia >= v_inicio and b.recebido <> 0
       -- o que o cliente paga depois da antecipação vai para o banco, não para a nossa conta
       and not (r.onde = 'antecipado' and r.antecipado_em is not null and b.dia >= r.antecipado_em)
    union all
    select r.conta_id, r.antecipado_em, r.antecipacao_liquido
      from public.financeiro_receber r
     where r.onde = 'antecipado' and r.situacao <> 'cancelado' and r.conta_id is not null and r.antecipado_em >= v_inicio and r.antecipacao_liquido is not null
  )
  select coalesce(jsonb_agg(jsonb_build_object('conta_id', x.conta_id, 'dia', x.dia, 'valor', x.valor)), '[]'::jsonb)
    into v_mov from (select conta_id, dia, sum(valor) as valor from m group by conta_id, dia) x;

  -- notas de licitação (Contratos e Atas) ainda não pagas e sem conta a receber do mesmo número e empresa
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', n.id, 'empresa', coalesce(public.empresa_codigo(n.empresa), ''), 'numero', n.numero, 'emissao', n.data_emissao, 'previsto', n.pagamento_previsto_em,
           'valor', v.valor_total, 'numero_ne', e.numero_ne, 'instrumento_id', i.id, 'instrumento', i.numero, 'orgao', coalesce(e.orgao, i.orgao_gerenciador))), '[]'::jsonb)
    into v_lic
    from public.licitacao_notas n
    left join public.licitacao_notas_valores v on v.nota_id = n.id
    join public.licitacao_empenhos e on e.id = n.empenho_id
    join public.licitacao_instrumentos i on i.id = n.instrumento_id
   where n.situacao = 'ativa' and n.pago_em is null
     and not exists (select 1 from public.financeiro_receber r
                      where r.situacao <> 'cancelado' and r.empresa = public.empresa_codigo(n.empresa)
                        and r.nota_numero::text = ltrim(regexp_replace(n.numero, '\D', '', 'g'), '0'));

  -- empenhos ativos com o que ainda não virou nota
  with it as (
    select ei.empenho_id, sum(ei.quantidade * v.valor_unitario) as total, count(*) filter (where v.valor_unitario is null) as sem_preco
      from public.licitacao_empenho_itens ei left join public.licitacao_empenho_itens_valores v on v.empenho_item_id = ei.id
     group by ei.empenho_id
  ), nf as (
    select n.empenho_id, sum(coalesce(v.valor_total, 0)) as faturado
      from public.licitacao_notas n left join public.licitacao_notas_valores v on v.nota_id = n.id
     where n.situacao = 'ativa' group by n.empenho_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', e.id, 'empresa', coalesce(public.empresa_codigo(i.empresa), ''), 'numero_ne', e.numero_ne, 'orgao', coalesce(e.orgao, i.orgao_gerenciador),
           'instrumento_id', i.id, 'instrumento', i.numero, 'data_limite', e.data_limite,
           'falta', case when it.total is null then null else greatest(it.total - coalesce(nf.faturado, 0), 0) end,
           'sem_preco', coalesce(it.sem_preco, 0),
           'licitacao_com_op', exists (select 1 from public.oples o where o.licitacao_id = i.licitacao_id and o.excluida_em is null and coalesce(o.status_geral, '') <> 'Cancelado'))), '[]'::jsonb)
    into v_emp
    from public.licitacao_empenhos e
    join public.licitacao_instrumentos i on i.id = e.instrumento_id
    left join it on it.empenho_id = e.id
    left join nf on nf.empenho_id = e.id
   where e.situacao = 'ativo' and (it.total is null or it.total - coalesce(nf.faturado, 0) > 0.004);

  -- as OPs que ainda vão virar dinheiro (sem nota, ou com nota desde o início sem conta a receber) e as irmãs de lote delas (o valor do lote vem repetido em cada uma)
  with base as (
    select o.*, regexp_replace(btrim(o.opl), '/\d+$', '') as lote from public.oples o where o.excluida_em is null
  ), relevantes as (
    select distinct lote from base
     where (data_emissao_nf is null and coalesce(status_geral, '') not in ('Faturado', 'Cancelado'))
        or (data_emissao_nf >= timestamptz '2026-12-01 00:00-03' and coalesce(status_geral, '') <> 'Cancelado')
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', o.id, 'opl', o.opl, 'status_geral', o.status_geral, 'fluxo_entrega', o.fluxo_entrega, 'tipo_projeto', o.tipo_projeto,
           'data_prevista_entrega', o.data_prevista_entrega, 'data_emissao_nf', (o.data_emissao_nf at time zone 'America/Sao_Paulo')::date,
           'empresa', coalesce(public.empresa_codigo(o.faturamento_empresa), ''), 'cliente_nome', o.cliente_nome,
           'cliente_doc', d.doc, 'entre_empresas', d.doc <> '' and exists (select 1 from public.fiscal_emitentes m where regexp_replace(coalesce(m.cnpj, ''), '\D', '', 'g') = d.doc),
           'valor_total', v.valor_total, 'valor_mao_de_obra', v.valor_mao_de_obra, 'frete_cobrado', v.frete_cobrado,
           'notas', coalesce((
             select jsonb_agg(jsonb_build_object('num', x.num, 'servico', x.servico, 'coberta',
                      (not x.servico and exists (select 1 from public.fiscal_notas f join public.fiscal_emitentes m on regexp_replace(coalesce(m.cnpj, ''), '\D', '', 'g') = f.emitente_cnpj
                                                  where f.numero = x.num and (public.empresa_codigo(o.faturamento_empresa) is null or m.codigo = public.empresa_codigo(o.faturamento_empresa))))
                      or exists (select 1 from public.financeiro_receber r where r.situacao <> 'cancelado' and r.nota_numero = x.num and r.nota_de_servico = x.servico
                                  and (public.empresa_codigo(o.faturamento_empresa) is null or r.empresa = public.empresa_codigo(o.faturamento_empresa)))
                      -- a nota de Contratos e Atas (a receber ou já paga) é a mesma venda: não se prevê de novo pela OP
                      or exists (select 1 from public.licitacao_notas ln where ln.situacao = 'ativa' and ltrim(regexp_replace(ln.numero, '\D', '', 'g'), '0') = x.num::text
                                  and (public.empresa_codigo(o.faturamento_empresa) is null or public.empresa_codigo(ln.empresa) = public.empresa_codigo(o.faturamento_empresa)))))
               from (select (mm)[1]::numeric as num, false as servico from regexp_matches(coalesce(o.numero_nf, ''), '\d{1,15}', 'g') mm
                     union all
                     select (mm)[1]::numeric, true from regexp_matches(coalesce(o.numero_nf_servico, ''), '\d{1,15}', 'g') mm) x
              where x.num > 0), '[]'::jsonb))), '[]'::jsonb)
    into v_ops
    from base o
    join relevantes rel on rel.lote = o.lote
    left join public.oples_valores v on v.op_id = o.id
    left join public.clientes c on c.id = o.cliente_id
    cross join lateral (select regexp_replace(coalesce(nullif(btrim(o.cliente_documento), ''), c.documento, ''), '\D', '', 'g') as doc) d;

  select jsonb_build_object('prazo_padrao_dias', k.prazo_padrao_dias, 'atualizado_em', k.atualizado_em, 'atualizado_por', k.atualizado_por_nome)
    into v_cfg from public.financeiro_fluxo_config k where k.unico;

  return jsonb_build_object('hoje', v_hoje, 'inicio', v_inicio, 'config', v_cfg, 'contas', v_contas, 'saldos', v_saldos, 'extratos', v_extratos,
                            'movimentos', v_mov, 'notas_licitacao', v_lic, 'empenhos', v_emp, 'ops', v_ops);
end;
$$;
revoke all on function public.financeiro_fluxo_ler() from public, anon;
grant execute on function public.financeiro_fluxo_ler() to authenticated;

-- ═══ Informar o saldo de uma conta e ajustar o prazo padrão ═══
create or replace function public.financeiro_fluxo_gravar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_acao text := coalesce(p ->> 'acao', '');
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_ator uuid; v_nome text; v_conta public.contas_bancarias; v_dia date; v_saldo numeric; v_obs text; v_prazo int;
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: o fluxo de caixa é do Financeiro (com "Ver valores") e do Admin.' using errcode = 'FL001';
  end if;
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = auth.uid();   -- o autor é quem está no computador, não a pessoa do "Ver como"
  v_nome := coalesce(v_nome, 'Usuário');

  if v_acao = 'saldo' then
    begin
      select * into v_conta from public.contas_bancarias c where c.id = (p ->> 'conta_id')::uuid;
    exception when others then v_conta.id := null; end;
    if v_conta.id is null then raise exception 'Escolha a conta bancária.' using errcode = 'FL010'; end if;
    begin v_dia := (p ->> 'dia')::date; exception when others then v_dia := null; end;
    if v_dia is null or v_dia > v_hoje or v_dia < date '2026-01-01' then raise exception 'Informe o dia do saldo (até hoje).' using errcode = 'FL011'; end if;
    begin v_saldo := nullif(btrim(p ->> 'saldo'), '')::numeric; exception when others then v_saldo := null; end;
    if v_saldo is null or abs(v_saldo) >= 1000000000000 then raise exception 'Informe o saldo da conta.' using errcode = 'FL012'; end if;
    v_obs := nullif(left(btrim(coalesce(p ->> 'observacao', '')), 300), '');
    insert into public.financeiro_fluxo_saldos (conta_id, empresa, dia, saldo, observacao, criado_por_id, criado_por_nome)
    values (v_conta.id, v_conta.empresa, v_dia, round(v_saldo, 2), v_obs, v_ator, v_nome);
    return jsonb_build_object('ok', true);
  end if;

  if v_acao = 'prazo' then
    begin v_prazo := nullif(btrim(p ->> 'dias'), '')::int; exception when others then v_prazo := null; end;
    if v_prazo is null or v_prazo < 0 or v_prazo > 365 then raise exception 'Informe o prazo em dias, de 0 a 365.' using errcode = 'FL013'; end if;
    update public.financeiro_fluxo_config set prazo_padrao_dias = v_prazo, atualizado_em = now(), atualizado_por_id = v_ator, atualizado_por_nome = v_nome where unico;
    return jsonb_build_object('ok', true);
  end if;

  raise exception 'Ação desconhecida.' using errcode = 'FL002';
end;
$$;
revoke all on function public.financeiro_fluxo_gravar(jsonb) from public, anon;
grant execute on function public.financeiro_fluxo_gravar(jsonb) to authenticated;
