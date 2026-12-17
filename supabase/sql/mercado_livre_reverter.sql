-- Desfaz mercado_livre.sql (17/12/2026): volta as três funções ao que eram na fatia C2 e APAGA as quatro tabelas do Mercado Livre (cobranças, motivos e ligações de gasto à mão).
-- Só com o OK do usuário. As notas ligadas a pedidos (compras_entregas_notas) ficam.
set local lock_timeout = '3s';

drop trigger if exists cartao_sincroniza_nota_ml on public.ml_notas;
create or replace function public.cartao_nota_coberta(p_chave text)
returns text
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select case when count(*) > 0 and count(*) = count(x.cartao) then string_agg(distinct x.cartao, ', ') end
    from (select public.cartao_pagou(l.pedido_id, l.cotacao_id) as cartao from public.compras_entregas_notas l where l.chave = p_chave and l.desligada_em is null) x;
$$;
revoke all on function public.cartao_nota_coberta(text) from public, anon, authenticated;
create or replace function public.cartao_gatilho_das_notas()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_chave text;
begin
  if tg_table_name = 'compras_entregas_notas' then
    perform public.cartao_sincronizar_nota(new.chave);
  elsif new.pedido_id is not null then
    for v_chave in select distinct l.chave from public.compras_entregas_notas l where l.pedido_id = new.pedido_id and l.desligada_em is null loop
      perform public.cartao_sincronizar_nota(v_chave);
    end loop;
  end if;
  return null;
end;
$$;
revoke all on function public.cartao_gatilho_das_notas() from public, anon, authenticated;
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
  v_estorno boolean := coalesce((p->>'estorno')::boolean, false);
  v_rateio jsonb := p->'rateio';
  v_mes date := date_trunc('month', nullif(p->>'fatura_mes', '')::date)::date;
  v_ref date;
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
  if v_pedido is not null then v_estorno := false; v_rateio := null; v_mes := null; end if;
  if v_pedido is null then
    if jsonb_typeof(v_rateio) is distinct from 'array' or jsonb_array_length(v_rateio) = 0
       or exists (select 1 from jsonb_array_elements(v_rateio) x
                   where coalesce((x->>'percentual')::numeric, 0) <= 0 or not exists (select 1 from public.centros_custo c where c.id = nullif(x->>'centro_custo_id', '')::uuid))
       or (select round(sum((x->>'percentual')::numeric), 3) from jsonb_array_elements(v_rateio) x) <> 100 then
      raise exception using errcode = 'CC011', message = 'Escolha o centro de custo (um, ou vários em porcentagem que somem 100).';
    end if;
  end if;

  if v_pedido is not null then
    perform pg_advisory_xact_lock(hashtextextended('compra_pagamento:' || v_pedido::text, 0));
    select c.status_compra, c.empresa, c.vencedora_id into v_status, v_emp_compra, v_vencedora from public.pcp_pedidos_compra c where c.id = v_pedido;
    if v_status is null or v_status not in ('Comprado', 'Recebido') then raise exception using errcode = 'CC002', message = 'Só pedido comprado ou recebido tem forma de pagamento.'; end if;
    v_emp_compra := public.empresa_codigo(v_emp_compra);
  end if;

  if v_forma = 'credito' then
    select * into v_cartao from public.cartoes k where k.id = nullif(p->>'cartao_id', '')::uuid and k.ativo;
    if v_cartao.id is null then raise exception using errcode = 'CC003', message = 'Escolha um cartão ativo.'; end if;
    if v_estorno then v_parcelas := 1; end if;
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
  if v_estorno then v_valor := -abs(v_valor); end if;
  if v_forma = 'credito' and (v_valor is null or v_valor = 0 or (v_valor < 0) <> v_estorno) then raise exception using errcode = 'CC006', message = 'Diga o valor lançado no cartão.'; end if;

  if v_atual.id is not null then
    update public.compras_pagamentos set cancelado_em = clock_timestamp(), cancelado_por_id = v_ator, cancelado_motivo = v_motivo where id = v_atual.id;
  end if;

  insert into public.compras_pagamentos (pedido_id, cotacao_id, descricao, fornecedor, forma, cartao_id, mercado_livre, parcelas, dia_compra, empresa, empresa_compra, criado_por_id, rateio, estorno)
  values (v_pedido, v_cot, v_desc, v_fornecedor, v_forma, case when v_forma = 'credito' then v_cartao.id end, v_forma = 'credito' and coalesce((p->>'mercado_livre')::boolean, false),
          v_parcelas, case when v_forma = 'credito' then v_dia end, v_empresa, v_emp_compra, v_ator, v_rateio, v_estorno)
  returning id into v_id;

  if v_valor is not null and v_valor <> 0 then
    -- os centavos que sobram vão na primeira parcela
    v_base := trunc(v_valor / v_parcelas, 2);
    v_partes := array(select case when i = 1 then v_valor - v_base * (v_parcelas - 1) else v_base end from generate_series(1, v_parcelas) as i order by i);
    insert into public.compras_pagamentos_valores (pagamento_id, valor, parcelas_valores) values (v_id, v_valor, v_partes);
  end if;
  if v_forma = 'credito' then
    -- a diferença lançada ao conferir a fatura cai na fatura escolhida, e não na que a data diria
    v_ref := case when v_mes is null then v_dia when v_cartao.dia_fechamento <= 1 then (v_mes - interval '1 month')::date else v_mes end;
    insert into public.compras_pagamentos_parcelas (pagamento_id, n, fatura_mes, vencimento)
    select v_id, c.n, c.fatura_mes, c.vencimento from public.cartao_parcelas(v_ref, v_cartao.dia_fechamento, v_cartao.dia_vencimento, v_parcelas) c;
  end if;
  return jsonb_build_object('id', v_id, 'corrigiu', v_atual.id is not null);
end;
$$;
revoke all on function public.compra_pagamento_gravar(jsonb) from public, anon;
grant execute on function public.compra_pagamento_gravar(jsonb) to authenticated;
drop function if exists public.ml_ler();
drop function if exists public.ml_cobranca_juntar(jsonb);
drop function if exists public.ml_cobranca_desfazer(uuid);
drop function if exists public.ml_sem_nota_gravar(text, text);
drop function if exists public.ml_nota_ligar(jsonb);
drop function if exists public.ml_notas_candidatas(text, text);
drop function if exists public.ml_linhas();
drop function if exists public.ml_fornecedor(text);
drop table if exists public.ml_notas;
drop table if exists public.ml_sem_nota;
drop table if exists public.ml_cobranca_compras;
drop table if exists public.ml_cobrancas;
-- o que só estava fora das contas a pagar por causa de uma ligação de gasto à mão volta
select public.cartao_sincronizar_nota(t.chave) from (select distinct chave from public.financeiro_titulos where cancelado_origem = 'cartao') t;
