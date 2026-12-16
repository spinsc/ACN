-- Cartões, fatia C2 (16/12/2026, MODULO_FISCAL/PLANO_FINANCEIRO.md 15.2, local): a FATURA FECHADA vira título a pagar.
-- Decisões do Matheus: (1) o Financeiro fecha a fatura, conferindo com o PDF do banco; nasce UM título por cartão e mês e as linhas não mudam mais;
-- (2) diferença para o PDF (anuidade, juros, IOF, estorno, compra que ninguém lançou) entra como linha, e o título é sempre a soma das linhas;
-- (3) a nota de compra paga no cartão tem o título cancelado sozinho (nota sem pedido: o botão "Está no cartão" da tela);
-- (4) o gasto à mão pede o centro de custo e vira despesa dele quando a fatura é paga.
-- Muda DUAS travas de lista em financeiro_titulos (origem e origem do cancelamento) e acrescenta GATILHOS em financeiro_titulos e compras_entregas_notas.
-- Nenhuma função que já existia nas Contas a pagar é reescrita. Para desfazer: cartoes_c2_reverter.sql.

set local lock_timeout = '3s';

alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_origem_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_origem_check
  check (origem = any (array['nota_parcela', 'nota_sem_parcela', 'nota_dividida', 'avulso', 'conta_fixa', 'terceiro', 'cte_parcela', 'cte_sem_parcela', 'cte_dividida', 'viagem_verba', 'cartao_fatura']));
alter table public.financeiro_titulos drop constraint if exists financeiro_titulos_cancelado_origem_check;
alter table public.financeiro_titulos add constraint financeiro_titulos_cancelado_origem_check
  check (cancelado_origem = any (array['pessoa', 'nota', 'troca', 'cte', 'viagem', 'cartao']));

alter table public.compras_pagamentos add column if not exists rateio jsonb;
alter table public.compras_pagamentos add column if not exists estorno boolean not null default false;
alter table public.compras_pagamentos_valores drop constraint if exists compras_pagamentos_valores_valor_check;
alter table public.compras_pagamentos_valores add constraint compras_pagamentos_valores_valor_check check (valor <> 0);

-- ── A fatura fechada ─────────────────────────────────────────────────────────
create or replace function public.cartao_fatura_fechada(p_cartao uuid, p_mes date)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select exists (select 1 from public.financeiro_titulos t
                  where t.origem = 'cartao_fatura' and t.chave = 'cartao:' || p_cartao || ':' || to_char(p_mes, 'YYYY-MM-DD') and t.situacao <> 'cancelado');
$$;
revoke all on function public.cartao_fatura_fechada(uuid, date) from public, anon, authenticated;

create or replace function public.cartao_protege_fatura_fechada()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_cartao uuid; v_mes date;
begin
  if tg_table_name = 'compras_pagamentos_parcelas' then
    select g.cartao_id into v_cartao from public.compras_pagamentos g where g.id = new.pagamento_id;
    if public.cartao_fatura_fechada(v_cartao, new.fatura_mes) then v_mes := new.fatura_mes; end if;
  elsif new.cancelado_em is not null and old.cancelado_em is null then
    select p.fatura_mes into v_mes from public.compras_pagamentos_parcelas p
     where p.pagamento_id = old.id and public.cartao_fatura_fechada(old.cartao_id, p.fatura_mes) order by p.fatura_mes limit 1;
  end if;
  if v_mes is not null then
    raise exception using errcode = 'CC020', message = 'A fatura de ' || to_char(v_mes, 'MM/YYYY') || ' deste cartão já foi fechada: para mudar, cancele o título dela nas Contas a pagar.';
  end if;
  return new;
end;
$$;
revoke all on function public.cartao_protege_fatura_fechada() from public, anon, authenticated;
drop trigger if exists cartao_fatura_fechada_parcelas on public.compras_pagamentos_parcelas;
create trigger cartao_fatura_fechada_parcelas before insert on public.compras_pagamentos_parcelas for each row execute function public.cartao_protege_fatura_fechada();
drop trigger if exists cartao_fatura_fechada_pagamentos on public.compras_pagamentos;
create trigger cartao_fatura_fechada_pagamentos before update on public.compras_pagamentos for each row execute function public.cartao_protege_fatura_fechada();

-- ── Gravar a forma de pagamento (agora com centro de custo, estorno e a fatura escolhida no gasto à mão) ──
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

-- ── Fechar a fatura: nasce o título ──────────────────────────────────────────
create or replace function public.cartao_fatura_fechar(p_cartao uuid, p_mes date)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  k public.cartoes;
  v_mes date := date_trunc('month', p_mes)::date;
  v_fim date := (date_trunc('month', p_mes) + interval '1 month - 1 day')::date;
  v_fecha date; v_pg date; v_venc date;
  v_total numeric; v_linhas int; v_sem int;
  v_ator uuid; v_nome text; v_id uuid; v_num text;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if not (select public.esta_logado()) then raise exception 'Entre no sistema.' using errcode = '42501'; end if;
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: quem fecha a fatura é o Financeiro, com Ver valores.' using errcode = '42501';
  end if;
  select * into k from public.cartoes c where c.id = p_cartao;
  if k.id is null or v_mes is null then raise exception using errcode = 'CC003', message = 'Cartão não encontrado.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('cartao_fatura:' || p_cartao || ':' || v_mes, 0));
  if public.cartao_fatura_fechada(p_cartao, v_mes) then raise exception using errcode = 'CC021', message = 'Esta fatura já foi fechada. Leia de novo.'; end if;
  v_fecha := v_mes + (least(k.dia_fechamento, extract(day from v_fim)::int) - 1);
  if v_fecha > v_hoje then raise exception using errcode = 'CC022', message = 'Esta fatura ainda não fechou no banco (fecha em ' || to_char(v_fecha, 'DD/MM/YYYY') || ').'; end if;
  select coalesce(sum(v.parcelas_valores[pc.n]), 0), count(*), count(*) filter (where v.pagamento_id is null) into v_total, v_linhas, v_sem
    from public.compras_pagamentos_parcelas pc
    join public.compras_pagamentos g on g.id = pc.pagamento_id and g.cancelado_em is null and g.cartao_id = p_cartao
    left join public.compras_pagamentos_valores v on v.pagamento_id = g.id
   where pc.fatura_mes = v_mes;
  if v_linhas = 0 then raise exception using errcode = 'CC024', message = 'Não há nada lançado nesta fatura.'; end if;
  if v_sem > 0 then raise exception using errcode = 'CC023', message = 'Há ' || v_sem || ' linha(s) sem valor: corrija antes de fechar.'; end if;
  if v_total <= 0 then raise exception using errcode = 'CC024', message = 'A soma da fatura não dá um valor a pagar. Confira os estornos.'; end if;
  v_pg := (v_mes + make_interval(months => case when k.dia_vencimento <= k.dia_fechamento then 1 else 0 end))::date;
  v_venc := v_pg + (least(k.dia_vencimento, extract(day from (v_pg + interval '1 month - 1 day'))::int) - 1);
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = auth.uid() limit 1;

  insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, parcelas_total, credor_nome, emissao_dia, vencimento, vencimento_original, valor, descricao, criado_por_id, historico)
  values (k.empresa, 'cartao_fatura', 'cartao:' || p_cartao || ':' || to_char(v_mes, 'YYYY-MM-DD'), 0, 1, 'Cartão ' || k.apelido || ' (final ' || k.final4 || ')', v_fecha, v_venc, v_venc, v_total,
          'Fatura do cartão ' || k.apelido || ' de ' || to_char(v_mes, 'MM/YYYY'), v_ator,
          jsonb_build_array(jsonb_build_object('em', clock_timestamp(), 'por', coalesce(v_nome, 'Sistema'), 'acao', 'criado',
            'texto', 'Fatura fechada com ' || v_linhas || ' linha(s).')))
  returning id, numero into v_id, v_num;
  return jsonb_build_object('id', v_id, 'numero', v_num, 'valor', v_total, 'vencimento', v_venc);
end;
$$;
revoke all on function public.cartao_fatura_fechar(uuid, date) from public, anon;
grant execute on function public.cartao_fatura_fechar(uuid, date) to authenticated;

-- ── A nota de compra paga no cartão não vira dívida ──────────────────────────
-- o apelido do cartão que pagou o pedido (daquele fornecedor); com um fornecedor só, vale qualquer lançamento do pedido
create or replace function public.cartao_pagou(p_pedido uuid, p_cotacao uuid)
returns text
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select k.apelido from public.compras_pagamentos g join public.cartoes k on k.id = g.cartao_id
   where g.pedido_id = p_pedido and g.cancelado_em is null and g.forma = 'credito'
     and (g.cotacao_id is not distinct from p_cotacao
          or coalesce((select case when jsonb_typeof(c.vencedoras) = 'array' then jsonb_array_length(c.vencedoras) else 0 end from public.pcp_pedidos_compra c where c.id = p_pedido), 0) <= 1)
   limit 1;
$$;
revoke all on function public.cartao_pagou(uuid, uuid) from public, anon, authenticated;

-- coberta = TODAS as ligações da nota são de compras pagas no cartão (nota de duas compras, uma no boleto, continua a pagar)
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

create or replace function public.cartao_sincronizar_nota(p_chave text)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_cartao text := public.cartao_nota_coberta(p_chave);
  v_agora timestamptz := clock_timestamp();
begin
  if v_cartao is not null then
    update public.financeiro_titulos t
       set situacao = 'cancelado', cancelado_em = v_agora, cancelado_por_id = null, cancelado_origem = 'cartao', atualizado_em = v_agora,
           cancelado_motivo = 'Paga no cartão (' || v_cartao || '): vai na fatura.',
           historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'cancelado', 'texto', 'Cancelado sozinho: a compra foi paga no cartão ' || v_cartao || ' e vai na fatura dele.'))
     where t.chave = p_chave and t.situacao = 'aberto' and t.origem in ('nota_parcela', 'nota_sem_parcela', 'nota_dividida');
  else
    update public.financeiro_titulos t
       set situacao = 'aberto', cancelado_em = null, cancelado_por_id = null, cancelado_motivo = null, cancelado_origem = null, atualizado_em = v_agora,
           programado_para = null, programado_conta_id = null, programado_em = null, programado_por_id = null, aprovado_em = null, aprovado_por_id = null, aprovado_limite = null,
           historico = t.historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', 'Sistema', 'acao', 'reaberto', 'texto', 'Reaberto sozinho: a compra deixou de estar paga no cartão.'))
     where t.chave = p_chave and t.situacao = 'cancelado' and t.cancelado_origem = 'cartao'
       and public.financeiro_titulos_motivo_da_nota(t.chave) is null
       and not exists (select 1 from public.financeiro_titulos o where o.chave = t.chave and o.origem = t.origem and o.parcela_n = t.parcela_n and o.situacao in ('aberto', 'pago'));
  end if;
end;
$$;
revoke all on function public.cartao_sincronizar_nota(text) from public, anon, authenticated;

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
-- no fim da gravação: na correção o lançamento antigo sai e o novo entra na mesma transação
drop trigger if exists cartao_sincroniza_nota_ligada on public.compras_entregas_notas;
create constraint trigger cartao_sincroniza_nota_ligada after insert or update on public.compras_entregas_notas
  deferrable initially deferred for each row execute function public.cartao_gatilho_das_notas();
drop trigger if exists cartao_sincroniza_pagamento on public.compras_pagamentos;
create constraint trigger cartao_sincroniza_pagamento after insert or update on public.compras_pagamentos
  deferrable initially deferred for each row execute function public.cartao_gatilho_das_notas();

-- o título que nasce (ou volta) de uma nota já coberta pelo cartão já vem cancelado
create or replace function public.cartao_titulo_guarda()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_cartao text;
begin
  if tg_op = 'INSERT' and new.chave like 'cartao:%' and new.origem <> 'cartao_fatura' then
    raise exception using errcode = 'CC031', message = 'A fatura do cartão não se divide.';
  end if;
  if tg_op = 'UPDATE' and old.origem = 'cartao_fatura' and old.situacao = 'cancelado' and new.situacao = 'aberto' then
    raise exception using errcode = 'CC030', message = 'Para cobrar esta fatura de novo, feche-a outra vez em Financeiro › Cartões (o valor pode ter mudado).';
  end if;
  if new.origem in ('nota_parcela', 'nota_sem_parcela', 'nota_dividida') and new.situacao = 'aberto'
     and (tg_op = 'INSERT' or (old.situacao = 'cancelado' and old.cancelado_origem = 'nota')) then
    v_cartao := public.cartao_nota_coberta(new.chave);
    if v_cartao is not null then
      new.situacao := 'cancelado'; new.cancelado_em := clock_timestamp(); new.cancelado_por_id := null; new.cancelado_origem := 'cartao';
      new.cancelado_motivo := 'Paga no cartão (' || v_cartao || '): vai na fatura.';
      new.historico := coalesce(new.historico, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('em', clock_timestamp(), 'por', 'Sistema', 'acao', 'cancelado',
        'texto', 'Nasceu cancelado: a compra foi paga no cartão ' || v_cartao || ' e vai na fatura dele.'));
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.cartao_titulo_guarda() from public, anon, authenticated;
drop trigger if exists cartao_titulo_guarda on public.financeiro_titulos;
create trigger cartao_titulo_guarda before insert or update on public.financeiro_titulos for each row execute function public.cartao_titulo_guarda();

-- ── A fatura paga: despesa dos gastos à mão nos centros e o pedido como pago ──
create or replace function public.cartao_marcar_pedido(p_pedido uuid, p_dia date)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  if not exists (select 1 from public.compras_pagamentos g where g.pedido_id = p_pedido and g.cancelado_em is null and g.forma = 'credito') then return; end if;
  -- todo fornecedor do pedido pago no cartão e toda parcela numa fatura paga
  if exists (select 1 from public.compras_entregas_base(array[p_pedido], null) b where public.cartao_pagou(p_pedido, b.cotacao_id) is null) then return; end if;
  if exists (select 1 from public.compras_pagamentos g join public.compras_pagamentos_parcelas pc on pc.pagamento_id = g.id
              where g.pedido_id = p_pedido and g.cancelado_em is null and g.forma = 'credito'
                and not exists (select 1 from public.financeiro_titulos t where t.origem = 'cartao_fatura' and t.situacao = 'pago'
                                   and t.chave = 'cartao:' || g.cartao_id || ':' || to_char(pc.fatura_mes, 'YYYY-MM-DD'))) then return; end if;
  update public.pcp_pedidos_faturamento f set status_faturamento = 'pago', data_pagamento = p_dia, pago_por_titulos_em = clock_timestamp()
   where f.pedido_id = p_pedido and f.status_faturamento <> 'pago';
end;
$$;
revoke all on function public.cartao_marcar_pedido(uuid, date) from public, anon, authenticated;

create or replace function public.cartao_fatura_paga()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_cartao uuid; v_mes date; v_nome text; v_email text; v_ped uuid;
begin
  if new.origem <> 'cartao_fatura' or new.situacao is not distinct from old.situacao then return null; end if;
  if new.situacao <> 'pago' and old.situacao <> 'pago' then return null; end if;
  v_cartao := split_part(new.chave, ':', 2)::uuid;
  v_mes := split_part(new.chave, ':', 3)::date;
  perform set_config('acn.despesa_do_titulo', '1', true);
  if new.situacao = 'pago' then
    select u.nome, u.email into v_nome, v_email from public.auth_usuarios u where u.id = new.baixa_por_id;
    insert into public.centro_custo_despesas (centro_custo_id, valor, descricao, data, criado_por, criado_por_nome, parcelado, fornecedor, competencia, rateio_grupo_id, rateio_percentual, empresa, titulo_id)
    select pt.centro_custo_id, pt.valor, left(coalesce(g.descricao, 'Gasto no cartão'), 200) || ' (' || new.numero || ')', new.pago_em, coalesce(v_email, 'contas-a-pagar'), coalesce(v_nome, 'Contas a pagar'), false,
           coalesce(g.fornecedor, new.credor_nome), date_trunc('month', new.pago_em)::date, case when jsonb_array_length(g.rateio) > 1 then g.id end,
           case when jsonb_array_length(g.rateio) > 1 then pt.percentual end, new.empresa, new.id
      from public.compras_pagamentos_parcelas pc
      join public.compras_pagamentos g on g.id = pc.pagamento_id and g.cancelado_em is null and g.cartao_id = v_cartao and g.pedido_id is null and g.rateio is not null
      join public.compras_pagamentos_valores v on v.pagamento_id = g.id
      cross join lateral public.financeiro_rateio_partes(g.rateio, v.parcelas_valores[pc.n]) pt
     where pc.fatura_mes = v_mes and pt.valor <> 0;
  else
    delete from public.centro_custo_despesas d where d.titulo_id = new.id;
  end if;
  perform set_config('acn.despesa_do_titulo', '', true);
  for v_ped in select distinct g.pedido_id from public.compras_pagamentos g join public.compras_pagamentos_parcelas pc on pc.pagamento_id = g.id
                where g.cartao_id = v_cartao and g.cancelado_em is null and g.pedido_id is not null and pc.fatura_mes = v_mes loop
    if new.situacao = 'pago' then
      perform public.cartao_marcar_pedido(v_ped, new.pago_em);
    else
      update public.pcp_pedidos_faturamento f
         set status_faturamento = case when f.recebimento_confirmado then 'liberado' else 'aguardando_recebimento' end, data_pagamento = null, pago_por_titulos_em = null
       where f.pedido_id = v_ped and f.pago_por_titulos_em is not null;
    end if;
  end loop;
  return null;
end;
$$;
revoke all on function public.cartao_fatura_paga() from public, anon, authenticated;
drop trigger if exists cartao_fatura_paga on public.financeiro_titulos;
create trigger cartao_fatura_paga after update of situacao on public.financeiro_titulos for each row execute function public.cartao_fatura_paga();

-- o que já foi registrado no cartão até aqui: tira os títulos das notas já ligadas a essas compras
select public.cartao_sincronizar_nota(x.chave)
  from (select distinct l.chave from public.compras_entregas_notas l join public.compras_pagamentos g on g.pedido_id = l.pedido_id
         where l.desligada_em is null and g.cancelado_em is null and g.forma = 'credito') x;
