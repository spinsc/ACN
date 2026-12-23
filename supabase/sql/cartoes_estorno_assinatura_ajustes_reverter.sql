-- Desfaz cartoes_estorno_assinatura_ajustes.sql: devolve as duas funções ao texto de antes dos ajustes (a função de corrigir o valor volta a ter só dois parâmetros).
-- O Financeiro perde a conferência do valor visto e as duas travas. Nenhum dado é mexido.

set local lock_timeout = '3s';

drop function if exists public.cartao_linha_valor(uuid, numeric, numeric);

-- O Financeiro corrige o valor da linha que a assinatura gerou, para bater com o PDF do banco (só enquanto a fatura está aberta).
create or replace function public.cartao_linha_valor(p_id uuid, p_valor numeric)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  g public.compras_pagamentos;
  v_valor numeric := round(p_valor, 2);
  v_antes numeric; v_mes date;
begin
  if not (select public.esta_logado()) then raise exception 'Entre no sistema.' using errcode = '42501'; end if;
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: quem corrige o valor da linha é o Financeiro, com Ver valores.' using errcode = '42501';
  end if;
  select * into g from public.compras_pagamentos x where x.id = p_id for update;
  if g.id is null or g.cancelado_em is not null then raise exception 'Esta linha já foi tirada da fatura. Leia de novo.' using errcode = 'CC010'; end if;
  if g.conta_fixa_id is null then raise exception 'Só a linha que a assinatura gerou tem o valor corrigido por aqui.' using errcode = 'CA010'; end if;
  if v_valor is null or v_valor <= 0 or v_valor > 99999999 then raise exception 'Diga o valor lançado no cartão.' using errcode = 'CC006'; end if;
  select pc.fatura_mes into v_mes from public.compras_pagamentos_parcelas pc
   where pc.pagamento_id = g.id and public.cartao_fatura_fechada(g.cartao_id, pc.fatura_mes) order by pc.fatura_mes limit 1;
  if v_mes is not null then
    raise exception 'A fatura de % deste cartão já foi fechada: para mudar, cancele o título dela nas Contas a pagar.', to_char(v_mes, 'MM/YYYY') using errcode = 'CC020';
  end if;
  select v.valor into v_antes from public.compras_pagamentos_valores v where v.pagamento_id = g.id;
  if v_antes is null then
    insert into public.compras_pagamentos_valores (pagamento_id, valor, parcelas_valores) values (g.id, v_valor, array[v_valor]);
  else
    update public.compras_pagamentos_valores set valor = v_valor, parcelas_valores = array[v_valor] where pagamento_id = g.id;
  end if;
  return jsonb_build_object('ok', true, 'id', g.id, 'antes', v_antes, 'valor', v_valor);
end;
$$;
revoke all on function public.cartao_linha_valor(uuid, numeric) from public, anon;
grant execute on function public.cartao_linha_valor(uuid, numeric) to authenticated;

create or replace function public.financeiro_contas_fixas_gerar(p_mes date default null, p_conta uuid default null)
returns integer
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_mes date := date_trunc('month', coalesce(p_mes, v_hoje))::date;
  c record; v_venc date; v_valor numeric; v_ult int; v_chave text; v_n int := 0;
  k public.cartoes; v_fm date; v_pg uuid;
begin
  if public.centro_custo_mes_fechado(v_mes) then return 0; end if;   -- mês fechado: nada nasce nele
  v_ult := extract(day from (v_mes + interval '1 month' - interval '1 day'))::int;
  for c in select * from public.financeiro_contas_fixas f
            where f.ativo and f.inicio <= v_mes and (f.fim is null or f.fim >= v_mes) and (p_conta is null or f.id = p_conta)
            order by f.numero for update loop
    if c.cartao_id is not null then
      -- assinatura no cartão (23/12/2026): em vez do título nasce a LINHA da fatura aberta, no dia da cobrança (c.dia_vencimento), com o valor combinado;
      -- o Financeiro confere ao fechar a fatura. Uma por conta e por mês, e a que uma pessoa tirou não nasce de novo (o índice único conta as canceladas).
      v_venc := v_mes + (least(c.dia_vencimento, v_ult) - 1);
      continue when v_venc > v_hoje or v_venc < date '2026-12-01';
      continue when exists (select 1 from public.compras_pagamentos g where g.conta_fixa_id = c.id and g.conta_fixa_mes = v_mes);
      select * into k from public.cartoes x where x.id = c.cartao_id and x.ativo;
      continue when k.id is null;
      select cp.fatura_mes into v_fm from public.cartao_parcelas(v_venc, k.dia_fechamento, k.dia_vencimento, 1) cp limit 1;
      continue when public.cartao_fatura_fechada(k.id, v_fm);
      v_valor := c.valor;
      if c.valor_muda then
        select v.valor into v_valor from public.compras_pagamentos g join public.compras_pagamentos_valores v on v.pagamento_id = g.id
         where g.conta_fixa_id = c.id and g.cancelado_em is null order by g.conta_fixa_mes desc limit 1;
        v_valor := coalesce(v_valor, c.valor);
      end if;
      insert into public.compras_pagamentos (descricao, fornecedor, forma, cartao_id, parcelas, dia_compra, empresa, empresa_compra, rateio, estorno, conta_fixa_id, conta_fixa_mes)
      values (c.descricao || ' — ' || to_char(v_mes, 'MM/YYYY'), c.credor_nome, 'credito', k.id, 1, v_venc, k.empresa, k.empresa, c.rateio, false, c.id, v_mes)
      returning id into v_pg;
      insert into public.compras_pagamentos_valores (pagamento_id, valor, parcelas_valores) values (v_pg, v_valor, array[v_valor]);
      insert into public.compras_pagamentos_parcelas (pagamento_id, n, fatura_mes, vencimento)
      select v_pg, cp.n, cp.fatura_mes, cp.vencimento from public.cartao_parcelas(v_venc, k.dia_fechamento, k.dia_vencimento, 1) cp;
      v_n := v_n + 1;
      continue;
    end if;
    v_chave := 'fixa:' || c.id::text || ':' || to_char(v_mes, 'YYYY-MM');
    -- um título por conta e por mês, nunca de novo: o que uma pessoa cancelou não volta
    continue when exists (select 1 from public.financeiro_titulos t where t.chave = v_chave);
    v_venc := v_mes + (least(c.dia_vencimento, v_ult) - 1);
    continue when v_venc < date '2026-12-01';
    v_valor := c.valor;
    if c.valor_muda then
      select t.valor into v_valor from public.financeiro_titulos t
       where t.conta_fixa_id = c.id and t.situacao <> 'cancelado' and not t.valor_a_confirmar
       order by t.competencia desc, t.criado_em desc limit 1;
      v_valor := coalesce(v_valor, c.valor);
    end if;
    insert into public.financeiro_titulos (empresa, origem, chave, parcela_n, fornecedor_id, credor_nome, credor_doc, vencimento, vencimento_original, valor, descricao,
                                           categoria_id, competencia, rateio, referente_tipo, referente_id, referente_descricao, conta_fixa_id, valor_a_confirmar, historico)
    values (c.empresa, 'conta_fixa', v_chave, 0, c.fornecedor_id, c.credor_nome, c.credor_doc, v_venc, v_venc, v_valor,
            c.descricao || ' — ' || to_char(v_mes, 'MM/YYYY'), c.categoria_id, v_mes, c.rateio, c.referente_tipo, c.referente_id, c.referente_descricao, c.id, c.valor_muda,
            jsonb_build_array(jsonb_build_object('em', clock_timestamp(), 'por', 'Sistema', 'acao', 'gerado',
              'texto', 'Gerado pela conta fixa ' || c.numero || ' para ' || to_char(v_mes, 'MM/YYYY')
                || case when c.valor_muda then ', com o último valor confirmado (' || public.financeiro_reais(v_valor) || '): confirme o valor da conta que chegou' else '' end || '.')));
    v_n := v_n + 1;
  end loop;
  return v_n;
end;
$$;
revoke all on function public.financeiro_contas_fixas_gerar(date, uuid) from public, anon, authenticated;
