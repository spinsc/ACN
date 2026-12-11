-- P3a das contas a pagar (10/12/2026, decisões do Matheus Spinelli na janela, as quatro na opção recomendada; plano local MODULO_FISCAL/PLANO_CONTAS_A_PAGAR.md, seção 10):
-- a PREVISÃO do que vamos pagar pelos pedidos de compra que ainda não têm nota ligada.
--  • Entram: o pedido "Comprado" (ainda não recebido) e o recebido de 01/12/2026 em diante (o de antes o Focco pagou, como na P1); uma linha por FORNECEDOR vencedor
--    do pedido, pela MESMA base da conferência nota × pedido da E7 (`compras_entregas_base`: valor da cotação vencedora sem o frete cobrado à parte, a empresa que compra,
--    o dia do recebimento daquele fornecedor).
--  • Sai sozinha quando uma nota válida (não cancelada na Fazenda) é ligada àquele fornecedor do pedido (E7), ou quando o Financeiro a DISPENSA com motivo.
--  • A previsão NÃO é guardada: é lida na hora (nada a acertar quando o pedido muda). O que se guarda é só a dispensa (`financeiro_previsoes_dispensas`; nada se apaga:
--    "Voltar a prever" marca a dispensa como desfeita). A data e as parcelas saem da condição de pagamento da cotação, lida na TELA (src/PrevisaoDePagamento.ts),
--    contada do recebimento (real, ou o previsto daquele fornecedor).
--  • Vê e dispensa quem vê as contas a pagar: Financeiro com "Ver valores" e Admin.
-- Desfazer: supabase/sql/financeiro_previsoes_p3a_reverter.sql. Teste: financeiro_previsoes_p3a_teste.sql (tudo desfeito).

create table if not exists public.financeiro_previsoes_dispensas (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references public.pcp_pedidos_compra (id) on delete cascade,
  cotacao_id uuid,                                 -- o fornecedor vencedor do pedido; nula só em pedido antigo sem vencedora gravada
  motivo text not null check (char_length(btrim(motivo)) >= 5),
  dispensada_em timestamptz not null default clock_timestamp(),
  dispensada_por_id uuid references public.auth_usuarios (id),
  desfeita_em timestamptz,
  desfeita_por_id uuid references public.auth_usuarios (id),
  desfeita_motivo text
);
comment on table public.financeiro_previsoes_dispensas is 'P3a das contas a pagar (10/12/2026): a previsão de pagamento de um fornecedor de um pedido de compra que o Financeiro dispensou, com motivo. Só as funções financeiro_previsao_* gravam.';
create unique index if not exists financeiro_previsoes_dispensas_ativa_uk on public.financeiro_previsoes_dispensas
  (pedido_id, coalesce(cotacao_id, '00000000-0000-0000-0000-000000000000'::uuid)) where desfeita_em is null;
alter table public.financeiro_previsoes_dispensas enable row level security;
revoke all on public.financeiro_previsoes_dispensas from anon, public;
revoke insert, update, delete, truncate, references, trigger on public.financeiro_previsoes_dispensas from authenticated;
grant select on public.financeiro_previsoes_dispensas to authenticated;
drop policy if exists financeiro_previsoes_dispensas_le on public.financeiro_previsoes_dispensas;
create policy financeiro_previsoes_dispensas_le on public.financeiro_previsoes_dispensas for select to authenticated
  using ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()));

-- ── A leitura: uma linha por fornecedor de cada pedido que ainda espera a nota ──
create or replace function public.financeiro_previsoes_ler()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  -- quem não vê as contas a pagar recebe a lista vazia (e `pode` falso): a tela nem pede
  if not coalesce((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()), false) then
    return jsonb_build_object('pode', false, 'previsoes', '[]'::jsonb);
  end if;
  return jsonb_build_object(
    'pode', true,
    'hoje', (now() at time zone 'America/Sao_Paulo')::date,
    'inicio', date '2026-12-01',
    'previsoes', coalesce((
      select jsonb_agg(jsonb_build_object(
          'pedido_id', b.pedido_id, 'numero_pedido', b.numero_pedido, 'numero_oc', b.numero_oc, 'status_compra', b.status_compra, 'empresa', b.empresa,
          'descricao', b.descricao, 'cotacao_id', b.cotacao_id, 'fornecedor', b.fornecedor, 'fornecedor_cadastro_id', b.fornecedor_cadastro_id, 'cnpj', nullif(b.cnpj, ''),
          'valor', b.valor_pedido, 'condicao', nullif(btrim(coalesce(c.condicao_pagamento, '')), ''), 'situacao_entrega', b.situacao_entrega,
          'data_recebimento', b.data_recebimento,
          'data_prevista', coalesce(ce.data_prevista, (pc.data_prevista_recebimento at time zone 'America/Sao_Paulo')::date),
          'centro_custo', nullif(btrim(coalesce(pc.centro_custo, '')), ''),
          'dispensa', case when d.id is null then null else jsonb_build_object('id', d.id, 'motivo', d.motivo, 'em', d.dispensada_em, 'por', ud.nome) end
        ) order by coalesce(b.data_recebimento, ce.data_prevista, (pc.data_prevista_recebimento at time zone 'America/Sao_Paulo')::date), b.numero_pedido, b.fornecedor)
        from public.compras_entregas_base(null, date '2026-12-01') b
        join public.pcp_pedidos_compra pc on pc.id = b.pedido_id
        left join public.pcp_cotacoes_fornecedores c on c.id = b.cotacao_id
        left join lateral (select e.data_prevista from public.compras_entregas e
                            where e.pedido_id = b.pedido_id and e.cotacao_id is not distinct from b.cotacao_id order by e.criado_em desc limit 1) ce on true
        left join lateral (select x.* from public.financeiro_previsoes_dispensas x
                            where x.pedido_id = b.pedido_id and x.cotacao_id is not distinct from b.cotacao_id and x.desfeita_em is null limit 1) d on true
        left join public.auth_usuarios ud on ud.id = d.dispensada_por_id
       where not exists (
               select 1 from public.compras_entregas_notas l
                where l.pedido_id = b.pedido_id and l.cotacao_id is not distinct from b.cotacao_id and l.desligada_em is null
                  and not exists (select 1 from public.fiscal_entradas_eventos ev
                                   where ev.chave = l.chave and ev.tp_evento = '110111' and (ev.cstat is null or ev.cstat in ('135', '136', '155'))))
    ), '[]'::jsonb));
end $$;
revoke all on function public.financeiro_previsoes_ler() from public, anon;
grant execute on function public.financeiro_previsoes_ler() to authenticated;

-- ── Dispensar ou voltar a prever (a única porta de gravação) ──
-- p: { acao: 'dispensar', pedido_id, cotacao_id, motivo }  |  { acao: 'voltar', id, motivo }
create or replace function public.financeiro_previsao_dispensar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_acao text := coalesce(p ->> 'acao', '');
  v_motivo text := btrim(coalesce(p ->> 'motivo', ''));
  v_pedido uuid; v_cotacao uuid; v_id uuid; v_ator uuid; v_num text; d record;
begin
  if not coalesce((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()), false) then
    raise exception 'Sem permissão: a previsão de pagamento é do Financeiro (com "Ver valores") e do Admin.' using errcode = 'PV001';
  end if;
  if char_length(v_motivo) < 5 then
    raise exception 'Diga o motivo (5 letras ou mais): fica no histórico.' using errcode = 'PV002';
  end if;
  select u.id into v_ator from public.auth_usuarios u where u.auth_id = auth.uid();   -- o autor é quem está de fato no computador, não a pessoa do "Ver como"

  if v_acao = 'dispensar' then
    begin
      v_pedido := nullif(p ->> 'pedido_id', '')::uuid;
      v_cotacao := nullif(p ->> 'cotacao_id', '')::uuid;
    exception when others then v_pedido := null;
    end;
    select numero_pedido into v_num from public.pcp_pedidos_compra where id = v_pedido;
    if not found then
      raise exception 'O pedido de compra não foi encontrado. Leia a lista de novo.' using errcode = 'PV003';
    end if;
    if exists (select 1 from public.financeiro_previsoes_dispensas x
                where x.pedido_id = v_pedido and x.cotacao_id is not distinct from v_cotacao and x.desfeita_em is null) then
      raise exception 'Esta previsão do pedido % já foi dispensada (por outra pessoa, talvez). Leia a lista de novo.', coalesce(v_num, '') using errcode = 'PV004';
    end if;
    insert into public.financeiro_previsoes_dispensas (pedido_id, cotacao_id, motivo, dispensada_por_id)
    values (v_pedido, v_cotacao, v_motivo, v_ator) returning id into v_id;
    return jsonb_build_object('ok', true, 'id', v_id, 'numero_pedido', v_num);
  elsif v_acao = 'voltar' then
    begin v_id := nullif(p ->> 'id', '')::uuid; exception when others then v_id := null; end;
    select * into d from public.financeiro_previsoes_dispensas where id = v_id for update;
    if not found or d.desfeita_em is not null then
      raise exception 'Esta dispensa já foi desfeita (por outra pessoa, talvez). Leia a lista de novo.' using errcode = 'PV005';
    end if;
    update public.financeiro_previsoes_dispensas set desfeita_em = clock_timestamp(), desfeita_por_id = v_ator, desfeita_motivo = v_motivo where id = v_id;
    return jsonb_build_object('ok', true, 'id', v_id);
  end if;
  raise exception 'Falta dizer o que fazer com a previsão. Atualize a tela e tente de novo.' using errcode = 'PV006';
end $$;
revoke all on function public.financeiro_previsao_dispensar(jsonb) from public, anon;
grant execute on function public.financeiro_previsao_dispensar(jsonb) to authenticated;
