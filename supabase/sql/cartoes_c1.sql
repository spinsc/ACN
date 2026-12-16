-- Cartões de crédito, fatia C1 (16/12/2026, pedido do setor financeiro; MODULO_FISCAL/PLANO_FINANCEIRO.md, 15.2, local).
-- Decisões do Matheus: a forma de pagamento é por FORNECEDOR do pedido; acontece de uma empresa comprar e pagar com o cartão da outra (a tela avisa e o Financeiro vê a lista);
-- corrigem o comprador e o Financeiro; não há pagamento misto. O que não passa pelo Compras (seguro, assinatura, cupom) quem lança é o Financeiro.
-- Aqui: QUATRO TABELAS NOVAS e TRÊS FUNÇÕES. Nenhuma tabela existente muda, nenhum gatilho novo e NADA nas Contas a pagar (a fatura virar título é a fatia C2).
-- Só os 4 últimos dígitos do cartão: o número inteiro nunca entra no sistema.
-- Para desfazer: cartoes_c1_reverter.sql (APAGA o que foi lançado: só com o OK do usuário).

set local lock_timeout = '3s';

create table if not exists public.cartoes (
  id uuid primary key default gen_random_uuid(),
  empresa text not null references public.fiscal_emitentes(codigo) on update cascade,
  apelido text not null check (btrim(apelido) <> ''),
  banco text,
  final4 text not null check (final4 ~ '^[0-9]{4}$'),
  dia_fechamento integer not null check (dia_fechamento between 1 and 31),
  dia_vencimento integer not null check (dia_vencimento between 1 and 31),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  criado_por_id uuid,
  atualizado_em timestamptz not null default now()
);
create unique index if not exists cartoes_apelido_uk on public.cartoes (lower(btrim(apelido)));
alter table public.cartoes enable row level security;
revoke all on public.cartoes from anon, public, authenticated;
grant select, insert, update on public.cartoes to authenticated;
drop policy if exists etapa17_le on public.cartoes;
create policy etapa17_le on public.cartoes for select to authenticated using ((select public.tem_alguma_aba(array['compras','financeiro'])));
drop policy if exists etapa17_grava_i on public.cartoes;
create policy etapa17_grava_i on public.cartoes for insert to authenticated with check ((select public.tem_alguma_aba(array['financeiro'])));
drop policy if exists etapa17_grava_u on public.cartoes;
create policy etapa17_grava_u on public.cartoes for update to authenticated
  using ((select public.tem_alguma_aba(array['financeiro']))) with check ((select public.tem_alguma_aba(array['financeiro'])));

-- Como cada compra foi paga. Sem pedido_id = gasto lançado direto no cartão (seguro, assinatura, cupom). Nada se apaga: corrigir cancela a linha e grava outra.
create table if not exists public.compras_pagamentos (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid,
  cotacao_id uuid,
  descricao text,
  fornecedor text,
  forma text not null check (forma in ('credito', 'debito', 'pix', 'boleto', 'deposito', 'dinheiro')),
  cartao_id uuid references public.cartoes(id),
  mercado_livre boolean not null default false,
  parcelas integer not null default 1 check (parcelas between 1 and 48),
  dia_compra date,
  empresa text not null references public.fiscal_emitentes(codigo) on update cascade,     -- de quem sai o dinheiro (no crédito, a do cartão)
  empresa_compra text references public.fiscal_emitentes(codigo) on update cascade,       -- quem comprou (a do pedido)
  criado_por_id uuid,
  criado_em timestamptz not null default clock_timestamp(),
  cancelado_em timestamptz,
  cancelado_por_id uuid,
  cancelado_motivo text,
  constraint cp_credito check (forma <> 'credito' or (cartao_id is not null and dia_compra is not null)),
  constraint cp_origem check (pedido_id is not null or btrim(coalesce(descricao, '')) <> '')
);
create unique index if not exists compras_pagamentos_um_por_fornecedor on public.compras_pagamentos (pedido_id, coalesce(cotacao_id, '00000000-0000-0000-0000-000000000000'::uuid))
  where cancelado_em is null and pedido_id is not null;
create index if not exists compras_pagamentos_pedido_idx on public.compras_pagamentos (pedido_id);

create table if not exists public.compras_pagamentos_valores (
  pagamento_id uuid primary key references public.compras_pagamentos(id) on delete cascade,
  valor numeric(14,2) not null check (valor > 0),
  parcelas_valores numeric[] not null default '{}'
);

create table if not exists public.compras_pagamentos_parcelas (
  pagamento_id uuid not null references public.compras_pagamentos(id) on delete cascade,
  n integer not null,
  fatura_mes date not null,     -- o primeiro dia do mês em que a fatura fecha
  vencimento date not null,
  primary key (pagamento_id, n)
);
create index if not exists compras_pagamentos_parcelas_fatura_idx on public.compras_pagamentos_parcelas (fatura_mes);

alter table public.compras_pagamentos enable row level security;
alter table public.compras_pagamentos_valores enable row level security;
alter table public.compras_pagamentos_parcelas enable row level security;
revoke all on public.compras_pagamentos, public.compras_pagamentos_valores, public.compras_pagamentos_parcelas from anon, public, authenticated;
grant select on public.compras_pagamentos, public.compras_pagamentos_valores, public.compras_pagamentos_parcelas to authenticated;
drop policy if exists etapa17_le on public.compras_pagamentos;
create policy etapa17_le on public.compras_pagamentos for select to authenticated using ((select public.tem_alguma_aba(array['compras','financeiro'])));
drop policy if exists etapa17_le on public.compras_pagamentos_parcelas;
create policy etapa17_le on public.compras_pagamentos_parcelas for select to authenticated using ((select public.tem_alguma_aba(array['compras','financeiro'])));
drop policy if exists etapa17_valores on public.compras_pagamentos_valores;
create policy etapa17_valores on public.compras_pagamentos_valores for select to authenticated
  using ((select public.tem_alguma_aba(array['compras','financeiro'])) and (select public.pode_ver_valores()));

-- Em que fatura cai cada parcela. Compra no dia do fechamento (ou depois) cai na fatura do mês seguinte; dia que o mês não tem vale o último.
create or replace function public.cartao_parcelas(p_dia date, p_fechamento integer, p_vencimento integer, p_parcelas integer)
returns table (n integer, fatura_mes date, vencimento date)
language sql
immutable
set search_path to 'public', 'pg_temp'
as $$
  with base as (
    select date_trunc('month', p_dia)::date as mes,
           least(p_fechamento, extract(day from (date_trunc('month', p_dia) + interval '1 month - 1 day'))::int) as fecha
  ), primeira as (
    select case when extract(day from p_dia)::int >= b.fecha then (b.mes + interval '1 month')::date else b.mes end as mes from base b
  ), faturas as (
    select i as n, (p.mes + make_interval(months => i - 1))::date as fatura_mes from primeira p, generate_series(1, p_parcelas) as i
  ), pagas as (
    select f.n, f.fatura_mes, (f.fatura_mes + make_interval(months => case when p_vencimento <= p_fechamento then 1 else 0 end))::date as mes_pg from faturas f
  )
  select g.n, g.fatura_mes, (g.mes_pg + (least(p_vencimento, extract(day from (g.mes_pg + interval '1 month - 1 day'))::int) - 1))::date from pagas g order by g.n;
$$;
revoke all on function public.cartao_parcelas(date, integer, integer, integer) from public, anon;
grant execute on function public.cartao_parcelas(date, integer, integer, integer) to authenticated;

create or replace function public.compra_pagamento_gravar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_pedido uuid := nullif(p->>'pedido_id', '')::uuid;
  v_cot uuid := nullif(p->>'cotacao_id', '')::uuid;
  v_forma text := p->>'forma';
  v_cartao public.cartoes;
  v_parcelas integer := coalesce(nullif(p->>'parcelas', '')::int, 1);
  v_dia date := nullif(p->>'dia_compra', '')::date;
  v_desc text := nullif(btrim(coalesce(p->>'descricao', '')), '');
  v_motivo text := nullif(btrim(coalesce(p->>'motivo', '')), '');
  v_anterior uuid := nullif(p->>'anterior_id', '')::uuid;
  v_valor numeric := nullif(p->>'valor', '')::numeric;
  v_fin boolean;
  v_ver boolean;
  v_emp_compra text;
  v_empresa text;
  v_fornecedor text := nullif(btrim(coalesce(p->>'fornecedor', '')), '');
  v_status text;
  v_vencedora uuid;
  v_atual public.compras_pagamentos;
  v_ator uuid;
  v_id uuid;
  v_base numeric;
  v_partes numeric[];
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if not (select public.esta_logado()) then raise exception 'Entre no sistema.' using errcode = '42501'; end if;
  v_fin := (select public.tem_alguma_aba(array['financeiro']));
  v_ver := (select public.pode_ver_valores());
  if not v_fin and not (select public.tem_alguma_aba(array['compras'])) then raise exception 'Sem permissão: a forma de pagamento é do Compras e do Financeiro.' using errcode = '42501'; end if;
  if v_pedido is null and not v_fin then raise exception 'Sem permissão: só o Financeiro lança gasto avulso no cartão.' using errcode = '42501'; end if;
  if v_forma is null or v_forma not in ('credito', 'debito', 'pix', 'boleto', 'deposito', 'dinheiro') then
    raise exception using errcode = 'CC001', message = 'Diga a forma de pagamento.';
  end if;
  if v_pedido is null and v_forma <> 'credito' then raise exception using errcode = 'CC001', message = 'O gasto avulso é sempre no cartão de crédito.'; end if;
  if v_pedido is null and v_desc is null then raise exception using errcode = 'CC008', message = 'Escreva o que é o gasto.'; end if;

  if v_pedido is not null then
    perform pg_advisory_xact_lock(hashtextextended('compra_pagamento:' || v_pedido::text, 0));
    select c.status_compra, c.empresa, c.vencedora_id into v_status, v_emp_compra, v_vencedora from public.pcp_pedidos_compra c where c.id = v_pedido;
    if v_status is null or v_status not in ('Comprado', 'Recebido') then raise exception using errcode = 'CC002', message = 'Só pedido comprado ou recebido tem forma de pagamento.'; end if;
    v_emp_compra := public.empresa_codigo(v_emp_compra);
  end if;

  if v_forma = 'credito' then
    select * into v_cartao from public.cartoes k where k.id = nullif(p->>'cartao_id', '')::uuid and k.ativo;
    if v_cartao.id is null then raise exception using errcode = 'CC003', message = 'Escolha um cartão ativo.'; end if;
    if v_parcelas is null or v_parcelas < 1 or v_parcelas > 48 then raise exception using errcode = 'CC004', message = 'Diga em quantas vezes (de 1 a 48).'; end if;
    if v_dia is null or v_dia > v_hoje or v_dia < date '2025-01-01' then raise exception using errcode = 'CC005', message = 'Diga o dia da compra no cartão (não pode ser no futuro).'; end if;
    v_empresa := v_cartao.empresa;
  else
    v_parcelas := 1;
    v_empresa := v_emp_compra;
  end if;
  if v_empresa is null then raise exception using errcode = 'CC009', message = 'O pedido não diz a empresa que comprou.'; end if;

  select u.id into v_ator from public.auth_usuarios u where u.auth_id = auth.uid() limit 1;

  if v_pedido is not null then
    select * into v_atual from public.compras_pagamentos g
     where g.pedido_id = v_pedido and g.cancelado_em is null and coalesce(g.cotacao_id, '00000000-0000-0000-0000-000000000000'::uuid) = coalesce(v_cot, '00000000-0000-0000-0000-000000000000'::uuid)
     for update;
    if v_atual.id is distinct from v_anterior then raise exception using errcode = 'CC010', message = 'A forma de pagamento mudou enquanto a tela estava aberta. Leia de novo.'; end if;
    if v_atual.id is not null then
      if length(coalesce(v_motivo, '')) < 5 then raise exception using errcode = 'CC007', message = 'Escreva o motivo da correção (5 letras ou mais).'; end if;
    end if;
  end if;

  -- quem não vê valores não informa valor: vale o que já estava lançado e, sem ele, o da cotação escolhida
  if not v_ver then v_valor := null; end if;
  if v_valor is null and v_atual.id is not null then select x.valor into v_valor from public.compras_pagamentos_valores x where x.pagamento_id = v_atual.id; end if;
  if v_valor is null and v_pedido is not null then
    select q.valor into v_valor from public.pcp_cotacoes_fornecedores q where q.id = coalesce(v_cot, v_vencedora) and q.pedido_id = v_pedido;
    if v_valor is null and v_cot is null then select x.valor_compra into v_valor from public.pcp_pedidos_compra_valores x where x.pedido_id = v_pedido; end if;
  end if;
  v_valor := round(v_valor, 2);
  if v_forma = 'credito' and (v_valor is null or v_valor <= 0) then raise exception using errcode = 'CC006', message = 'Diga o valor lançado no cartão.'; end if;

  if v_atual.id is not null then
    update public.compras_pagamentos set cancelado_em = clock_timestamp(), cancelado_por_id = v_ator, cancelado_motivo = v_motivo where id = v_atual.id;
  end if;

  insert into public.compras_pagamentos (pedido_id, cotacao_id, descricao, fornecedor, forma, cartao_id, mercado_livre, parcelas, dia_compra, empresa, empresa_compra, criado_por_id)
  values (v_pedido, v_cot, v_desc, v_fornecedor, v_forma, case when v_forma = 'credito' then v_cartao.id end, v_forma = 'credito' and coalesce((p->>'mercado_livre')::boolean, false),
          v_parcelas, case when v_forma = 'credito' then v_dia end, v_empresa, v_emp_compra, v_ator)
  returning id into v_id;

  if v_valor is not null and v_valor > 0 then
    -- os centavos que sobram vão na primeira parcela
    v_base := trunc(v_valor / v_parcelas, 2);
    v_partes := array(select case when i = 1 then v_valor - v_base * (v_parcelas - 1) else v_base end from generate_series(1, v_parcelas) as i order by i);
    insert into public.compras_pagamentos_valores (pagamento_id, valor, parcelas_valores) values (v_id, v_valor, v_partes);
  end if;
  if v_forma = 'credito' then
    insert into public.compras_pagamentos_parcelas (pagamento_id, n, fatura_mes, vencimento)
    select v_id, c.n, c.fatura_mes, c.vencimento from public.cartao_parcelas(v_dia, v_cartao.dia_fechamento, v_cartao.dia_vencimento, v_parcelas) c;
  end if;
  return jsonb_build_object('id', v_id, 'corrigiu', v_atual.id is not null);
end;
$$;
revoke all on function public.compra_pagamento_gravar(jsonb) from public, anon;
grant execute on function public.compra_pagamento_gravar(jsonb) to authenticated;

create or replace function public.compra_pagamento_cancelar(p_id uuid, p_motivo text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  g public.compras_pagamentos;
  v_ator uuid;
begin
  if not (select public.esta_logado()) then raise exception 'Entre no sistema.' using errcode = '42501'; end if;
  select * into g from public.compras_pagamentos x where x.id = p_id for update;
  if g.id is null or g.cancelado_em is not null then raise exception using errcode = 'CC010', message = 'Este lançamento já foi cancelado. Leia de novo.'; end if;
  if not (select public.tem_alguma_aba(array['financeiro'])) and not (g.pedido_id is not null and (select public.tem_alguma_aba(array['compras']))) then
    raise exception 'Sem permissão para tirar este lançamento.' using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_motivo, ''))) < 5 then raise exception using errcode = 'CC007', message = 'Escreva o motivo (5 letras ou mais).'; end if;
  select u.id into v_ator from public.auth_usuarios u where u.auth_id = auth.uid() limit 1;
  update public.compras_pagamentos set cancelado_em = clock_timestamp(), cancelado_por_id = v_ator, cancelado_motivo = btrim(p_motivo) where id = p_id;
  return jsonb_build_object('ok', true);
end;
$$;
revoke all on function public.compra_pagamento_cancelar(uuid, text) from public, anon;
grant execute on function public.compra_pagamento_cancelar(uuid, text) to authenticated;
