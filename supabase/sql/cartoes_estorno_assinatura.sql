-- Cartões: estorno esperado e assinaturas no cartão (23/12/2026, item 6 do pedido do setor financeiro; MODULO_FISCAL/PLANO_FINANCEIRO.md 15.2, local).
-- Decisões do Matheus (23/12/2026, as quatro na opção recomendada):
--  (1) o estorno esperado é anotado pelo FINANCEIRO, na aba Cartões (valor, dia da compra, data esperada);
--  (2) o Financeiro LIGA a linha de crédito da fatura ao estorno esperado (o sistema sugere a de valor igual) e fica vermelho se não vier em 2 faturas;
--  (3) as assinaturas e contratos moram DENTRO das Contas fixas (visão Assinaturas: valor mensal, início, fim, vigência);
--  (4) a assinatura paga no cartão ganha, todo mês, a LINHA ESPERADA na fatura aberta; o Financeiro confere ao fechar contra o PDF do banco.
-- Aqui: UMA TABELA NOVA (cartao_estornos), duas funções novas (cartao_estorno_gravar e cartao_linha_valor), um gatilho (a linha de crédito tirada da fatura reabre o estorno),
-- DUAS colunas em financeiro_contas_fixas (assinatura, cartao_id), DUAS em compras_pagamentos (conta_fixa_id, conta_fixa_mes) e as três funções das contas fixas
-- refeitas (gerar, gravar e ler: só acrescentam o ramo do cartão; nada que já existia muda de comportamento). Nenhum dado existente é mexido.
-- AJUSTES DA REVISÃO (23/12/2026), já incluídos no texto abaixo e aplicados no banco numa SEGUNDA migração (cartoes_estorno_assinatura_ajustes.sql, que repete só
-- as duas funções): (A) a conta que troca de boleto para cartão (ou o contrário) no mês não gera linha E título; (B) corrigir o valor da linha confere o valor que a
-- tela viu (CC030); (C) o gerador e a correção de valor pegam a trava do fechamento da fatura.
-- Para desfazer: cartoes_estorno_assinatura_reverter.sql.

set local lock_timeout = '3s';

-- ═══ A) Estorno esperado ═══════════════════════════════════════════════════════════════════
-- O Financeiro anota que um estorno é esperado (valor, dia da compra e, se souber, a data) e depois LIGA a linha de crédito que veio na fatura.
-- Dinheiro e dado financeiro de UMA empresa: a empresa é a do cartão (nunca digitada). Só quem tem a aba Financeiro e "Ver valores" lê; só a função grava.
create sequence if not exists public.cartao_estornos_seq;

create table if not exists public.cartao_estornos (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique default ('ES-' || lpad(nextval('public.cartao_estornos_seq')::text, 4, '0')),
  cartao_id uuid not null references public.cartoes(id),
  empresa text not null references public.fiscal_emitentes(codigo) on update cascade,
  pagamento_id uuid references public.compras_pagamentos(id),      -- a compra de que o estorno vem, se estiver no sistema (a compra antiga pode não estar)
  descricao text not null check (length(btrim(descricao)) >= 3),
  fornecedor text,
  dia_compra date not null,                                          -- o dia da compra no cartão
  fatura_ref date not null check (extract(day from fatura_ref) = 1), -- a fatura em que a compra caiu: dela se contam as "2 faturas" para ficar vermelho
  valor numeric(14, 2) not null check (valor > 0),
  data_esperada date,
  situacao text not null default 'esperado' check (situacao in ('esperado', 'recebido', 'cancelado')),
  credito_id uuid references public.compras_pagamentos(id),          -- a linha de estorno da fatura que o Financeiro ligou
  valor_recebido numeric(14, 2),
  recebido_em timestamptz,
  recebido_por_id uuid references public.auth_usuarios(id) on delete set null,
  cancelado_em timestamptz,
  cancelado_por_id uuid references public.auth_usuarios(id) on delete set null,
  cancelado_motivo text,
  criado_em timestamptz not null default now(),
  criado_por_id uuid references public.auth_usuarios(id) on delete set null,
  atualizado_em timestamptz not null default now(),
  historico jsonb not null default '[]'::jsonb,
  constraint cartao_estornos_recebido_check check ((situacao = 'recebido') = (credito_id is not null and valor_recebido is not null)),
  constraint cartao_estornos_cancelado_check check ((situacao = 'cancelado') = (cancelado_em is not null))
);
comment on table public.cartao_estornos is 'Estornos esperados no cartão (23/12/2026). O Financeiro anota e depois liga a linha de crédito da fatura. Só a função cartao_estorno_gravar grava.';
create unique index if not exists cartao_estornos_credito_uk on public.cartao_estornos (credito_id) where credito_id is not null;
create index if not exists cartao_estornos_cartao_idx on public.cartao_estornos (cartao_id, situacao);
alter table public.cartao_estornos enable row level security;
revoke all on public.cartao_estornos from anon, public, authenticated;
grant select on public.cartao_estornos to authenticated;
drop policy if exists etapa17_valores on public.cartao_estornos;
create policy etapa17_valores on public.cartao_estornos for select to authenticated
  using ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores()));

-- p = { acao: 'esperar' | 'editar' | 'ligar' | 'desligar' | 'cancelar',
--       esperar: cartao_id, pagamento_id?, descricao, fornecedor?, dia_compra, valor, data_esperada?
--       editar: id, atualizado_em, descricao, fornecedor?, valor, data_esperada?
--       ligar: id, atualizado_em, credito_id          desligar e cancelar: id, atualizado_em, motivo }
create or replace function public.cartao_estorno_gravar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_agora timestamptz := clock_timestamp();
  v_acao text := coalesce(p ->> 'acao', '');
  v_motivo text := btrim(coalesce(p ->> 'motivo', ''));
  v_ator uuid; v_nome text; v_id uuid; v_carimbo timestamptz; v_num text;
  e public.cartao_estornos%rowtype;
  k public.cartoes;
  g public.compras_pagamentos;
  v_cartao uuid; v_pag uuid; v_desc text; v_forn text; v_dia date; v_valor numeric; v_data date; v_ref date;
  v_cred uuid; v_rec numeric; v_mes date; v_avisos jsonb := '[]'::jsonb;
begin
  if not (select public.esta_logado()) then raise exception 'Entre no sistema.' using errcode = '42501'; end if;
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: o estorno esperado é do Financeiro (com "Ver valores").' using errcode = '42501';
  end if;
  if v_acao not in ('esperar', 'editar', 'ligar', 'desligar', 'cancelar') then
    raise exception 'Faltou dizer o que fazer com o estorno. Atualize a tela e tente de novo.' using errcode = 'CE001';
  end if;
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = auth.uid();
  v_nome := coalesce(v_nome, 'Usuário');

  begin
    v_id := nullif(p ->> 'id', '')::uuid;
    v_carimbo := nullif(p ->> 'atualizado_em', '')::timestamptz;
    v_cartao := nullif(p ->> 'cartao_id', '')::uuid;
    v_pag := nullif(p ->> 'pagamento_id', '')::uuid;
    v_cred := nullif(p ->> 'credito_id', '')::uuid;
    v_dia := nullif(p ->> 'dia_compra', '')::date;
    v_valor := nullif(p ->> 'valor', '')::numeric;
    v_data := nullif(p ->> 'data_esperada', '')::date;
  exception when others then
    raise exception 'Algum campo chegou num formato que não se lê (valor, datas ou código). Confira e tente de novo.' using errcode = 'CE010';
  end;
  v_desc := nullif(btrim(coalesce(p ->> 'descricao', '')), '');
  v_forn := nullif(btrim(coalesce(p ->> 'fornecedor', '')), '');

  if v_acao <> 'esperar' then
    if v_id is null then raise exception 'Faltou o estorno. Atualize a tela e tente de novo.' using errcode = 'CE002'; end if;
    select * into e from public.cartao_estornos where id = v_id for update;
    if not found then raise exception 'Não encontrei este estorno. Atualize a tela.' using errcode = 'CE002'; end if;
    if v_carimbo is null or e.atualizado_em <> v_carimbo then
      raise exception 'Este estorno mudou depois que você o abriu. Leia de novo e confira.' using errcode = 'CE003';
    end if;
  end if;

  -- ── esperar ──
  if v_acao = 'esperar' then
    if v_pag is not null then
      select * into g from public.compras_pagamentos x where x.id = v_pag;
      if g.id is null or g.cancelado_em is not null or g.estorno or g.forma <> 'credito' or g.cartao_id is null then
        raise exception 'A compra escolhida não está mais na fatura de um cartão. Escolha de novo ou deixe em branco.' using errcode = 'CE009';
      end if;
      v_cartao := g.cartao_id;
      v_dia := coalesce(v_dia, g.dia_compra);
      v_desc := coalesce(v_desc, nullif(btrim(coalesce(g.descricao, '')), ''), nullif(btrim(coalesce(g.fornecedor, '')), ''));
      v_forn := coalesce(v_forn, nullif(btrim(coalesce(g.fornecedor, '')), ''));
    end if;
    select * into k from public.cartoes x where x.id = v_cartao;
    if k.id is null then raise exception 'Escolha o cartão em que a compra foi feita.' using errcode = 'CE004'; end if;
    if v_desc is null or length(v_desc) < 3 then raise exception 'Escreva de que compra é o estorno (3 letras ou mais).' using errcode = 'CE005'; end if;
    if v_dia is null or v_dia > v_hoje or v_dia < date '2025-01-01' then raise exception 'Diga o dia da compra no cartão (não pode ser no futuro).' using errcode = 'CE006'; end if;
    if v_valor is null or v_valor <= 0 or v_valor <> round(v_valor, 2) or v_valor > 99999999 then
      raise exception 'Diga o valor do estorno esperado (maior que zero, com até dois centavos).' using errcode = 'CE007';
    end if;
    if v_data is not null and (v_data < v_dia or v_data > v_hoje + 730) then
      raise exception 'A data esperada não pode vir antes da compra nem passar de 2 anos.' using errcode = 'CE008';
    end if;
    select c.fatura_mes into v_ref from public.cartao_parcelas(v_dia, k.dia_fechamento, k.dia_vencimento, 1) c limit 1;
    insert into public.cartao_estornos (cartao_id, empresa, pagamento_id, descricao, fornecedor, dia_compra, fatura_ref, valor, data_esperada, criado_por_id, historico)
    values (k.id, k.empresa, v_pag, v_desc, v_forn, v_dia, v_ref, v_valor, v_data, v_ator,
            jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'esperado',
              'texto', 'Estorno esperado de ' || public.financeiro_reais(v_valor) || ' da compra de ' || to_char(v_dia, 'DD/MM/YYYY') || '.')))
    returning id, numero into v_id, v_num;
    return jsonb_build_object('ok', true, 'id', v_id, 'numero', v_num, 'avisos', v_avisos);
  end if;

  -- ── editar ──
  if v_acao = 'editar' then
    if e.situacao <> 'esperado' then raise exception 'Só se muda o estorno que ainda é esperado.' using errcode = 'CE011'; end if;
    if v_desc is null or length(v_desc) < 3 then raise exception 'Escreva de que compra é o estorno (3 letras ou mais).' using errcode = 'CE005'; end if;
    if v_valor is null or v_valor <= 0 or v_valor <> round(v_valor, 2) or v_valor > 99999999 then
      raise exception 'Diga o valor do estorno esperado (maior que zero, com até dois centavos).' using errcode = 'CE007';
    end if;
    if v_data is not null and (v_data < e.dia_compra or v_data > v_hoje + 730) then
      raise exception 'A data esperada não pode vir antes da compra nem passar de 2 anos.' using errcode = 'CE008';
    end if;
    update public.cartao_estornos
       set descricao = v_desc, fornecedor = v_forn, valor = v_valor, data_esperada = v_data, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'editado',
             'texto', 'Estorno corrigido' || case when v_valor <> e.valor then ': o valor passou de ' || public.financeiro_reais(e.valor) || ' para ' || public.financeiro_reais(v_valor) else '' end || '.'))
     where id = e.id;
    return jsonb_build_object('ok', true, 'id', e.id, 'numero', e.numero, 'avisos', v_avisos);
  end if;

  -- ── ligar ──
  if v_acao = 'ligar' then
    if e.situacao <> 'esperado' then raise exception 'Este estorno já não está esperando: leia de novo.' using errcode = 'CE011'; end if;
    if v_cred is null then raise exception 'Escolha a linha de estorno da fatura.' using errcode = 'CE012'; end if;
    perform pg_advisory_xact_lock(hashtextextended('cartao_estorno_credito:' || v_cred::text, 0));
    select * into g from public.compras_pagamentos x where x.id = v_cred for update;
    if g.id is null or g.cancelado_em is not null or not g.estorno or g.forma <> 'credito' or g.cartao_id is distinct from e.cartao_id then
      raise exception 'Escolha uma linha de estorno deste cartão que ainda esteja na fatura.' using errcode = 'CE012';
    end if;
    if exists (select 1 from public.cartao_estornos o where o.credito_id = v_cred and o.id <> e.id) then
      raise exception 'Esta linha de estorno já está ligada a outro estorno esperado.' using errcode = 'CE013';
    end if;
    select abs(v.valor) into v_rec from public.compras_pagamentos_valores v where v.pagamento_id = g.id;
    if v_rec is null or v_rec = 0 then raise exception 'A linha de estorno não tem valor lançado.' using errcode = 'CE014'; end if;
    select min(pc.fatura_mes) into v_mes from public.compras_pagamentos_parcelas pc where pc.pagamento_id = g.id;
    update public.cartao_estornos
       set situacao = 'recebido', credito_id = g.id, valor_recebido = v_rec, recebido_em = v_agora, recebido_por_id = v_ator, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'ligado',
             'texto', 'Veio na fatura de ' || coalesce(to_char(v_mes, 'MM/YYYY'), '?') || ': ' || public.financeiro_reais(v_rec) || ' (esperado ' || public.financeiro_reais(e.valor) || ').'))
     where id = e.id;
    if v_rec <> e.valor then v_avisos := v_avisos || to_jsonb('valor_diferente'::text); end if;
    return jsonb_build_object('ok', true, 'id', e.id, 'numero', e.numero, 'avisos', v_avisos, 'valor_recebido', v_rec);
  end if;

  -- ── desligar e cancelar: sempre com motivo ──
  if length(v_motivo) < 5 then raise exception 'Escreva o motivo (5 letras ou mais).' using errcode = 'CE015'; end if;
  if v_acao = 'desligar' then
    if e.situacao <> 'recebido' then raise exception 'Este estorno não está ligado a nenhuma linha. Leia de novo.' using errcode = 'CE016'; end if;
    update public.cartao_estornos
       set situacao = 'esperado', credito_id = null, valor_recebido = null, recebido_em = null, recebido_por_id = null, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'desligado',
             'texto', 'Desligado da linha da fatura: voltou a ser esperado. Motivo: ' || v_motivo))
     where id = e.id;
    return jsonb_build_object('ok', true, 'id', e.id, 'numero', e.numero, 'avisos', v_avisos);
  end if;
  -- cancelar
  if e.situacao <> 'esperado' then raise exception 'Só se cancela o estorno que ainda é esperado (desligue a linha antes).' using errcode = 'CE011'; end if;
  update public.cartao_estornos
     set situacao = 'cancelado', cancelado_em = v_agora, cancelado_por_id = v_ator, cancelado_motivo = v_motivo, atualizado_em = v_agora,
         historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'cancelado',
           'texto', 'Estorno cancelado: não vem mais. Motivo: ' || v_motivo))
   where id = e.id;
  return jsonb_build_object('ok', true, 'id', e.id, 'numero', e.numero, 'avisos', v_avisos);
end;
$$;
revoke all on function public.cartao_estorno_gravar(jsonb) from public, anon;
grant execute on function public.cartao_estorno_gravar(jsonb) to authenticated;

-- A linha de crédito que foi tirada da fatura devolve o estorno ao "esperado" (senão ele ficaria "recebido" por uma linha que não conta mais).
create or replace function public.cartao_estorno_credito_tirado()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  update public.cartao_estornos e
     set situacao = 'esperado', credito_id = null, valor_recebido = null, recebido_em = null, recebido_por_id = null, atualizado_em = clock_timestamp(),
         historico = e.historico || jsonb_build_array(jsonb_build_object('em', clock_timestamp(), 'por', 'Sistema', 'acao', 'desligado',
           'texto', 'A linha de crédito foi tirada da fatura: o estorno voltou a ser esperado.'))
   where e.credito_id = new.id and e.situacao = 'recebido';
  return null;
end;
$$;
revoke all on function public.cartao_estorno_credito_tirado() from public, anon, authenticated;
drop trigger if exists cartao_estorno_credito_tirado on public.compras_pagamentos;
create trigger cartao_estorno_credito_tirado after update of cancelado_em on public.compras_pagamentos
  for each row when (new.estorno and new.cancelado_em is not null and old.cancelado_em is null) execute function public.cartao_estorno_credito_tirado();

-- ═══ B) A assinatura no cartão: a linha esperada da fatura ═══════════════════════════════════
-- Conta fixa que é uma assinatura ou contrato; se tem cartão, em vez do título nasce, todo mês e no dia da cobrança, a linha da fatura aberta.
alter table public.financeiro_contas_fixas add column if not exists assinatura boolean not null default false;
alter table public.financeiro_contas_fixas add column if not exists cartao_id uuid references public.cartoes(id);
alter table public.financeiro_contas_fixas drop constraint if exists financeiro_contas_fixas_cartao_check;
alter table public.financeiro_contas_fixas add constraint financeiro_contas_fixas_cartao_check check (cartao_id is null or assinatura);

-- a linha da fatura que a assinatura gerou: UMA por conta e por mês, e a que uma pessoa tirou nunca nasce de novo (o índice conta também as canceladas)
alter table public.compras_pagamentos add column if not exists conta_fixa_id uuid references public.financeiro_contas_fixas(id);
alter table public.compras_pagamentos add column if not exists conta_fixa_mes date;
alter table public.compras_pagamentos drop constraint if exists compras_pagamentos_conta_fixa_check;
alter table public.compras_pagamentos add constraint compras_pagamentos_conta_fixa_check check ((conta_fixa_id is null) = (conta_fixa_mes is null));
create unique index if not exists compras_pagamentos_conta_fixa_uk on public.compras_pagamentos (conta_fixa_id, conta_fixa_mes) where conta_fixa_id is not null;

-- O Financeiro corrige o valor da linha que a assinatura gerou, para bater com o PDF do banco (só enquanto a fatura está aberta).
-- Revisão de 23/12/2026: (B) confere o valor que a tela mostrava (p_valor_visto): se outra pessoa já o corrigiu, recusa (CC030) em vez de sobrescrever em silêncio;
-- (C) pega a MESMA trava do fechamento da fatura, antes de travar a linha, para o título nunca nascer com uma soma diferente da das linhas.
create or replace function public.cartao_linha_valor(p_id uuid, p_valor numeric, p_valor_visto numeric default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  g public.compras_pagamentos;
  v_valor numeric := round(p_valor, 2);
  v_antes numeric; v_mes date; v_cartao uuid;
begin
  if not (select public.esta_logado()) then raise exception 'Entre no sistema.' using errcode = '42501'; end if;
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: quem corrige o valor da linha é o Financeiro, com Ver valores.' using errcode = '42501';
  end if;
  -- a trava da fatura (a mesma de cartao_fatura_fechar) vem ANTES do bloqueio da linha: o fechamento só lê as linhas, então não há risco de deadlock
  select p2.cartao_id into v_cartao from public.compras_pagamentos p2 where p2.id = p_id;
  perform pg_advisory_xact_lock(hashtextextended('cartao_fatura:' || v_cartao || ':' || pc.fatura_mes, 0))
    from (select q.fatura_mes from public.compras_pagamentos_parcelas q where q.pagamento_id = p_id order by q.fatura_mes) pc;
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
  if p_valor_visto is not null and v_antes is distinct from round(p_valor_visto, 2) then
    raise exception 'O valor desta linha mudou depois que você a abriu (agora é %). Leia de novo e confira.', coalesce(public.financeiro_reais(v_antes), 'sem valor') using errcode = 'CC030';
  end if;
  if v_antes is null then
    insert into public.compras_pagamentos_valores (pagamento_id, valor, parcelas_valores) values (g.id, v_valor, array[v_valor]);
  else
    update public.compras_pagamentos_valores set valor = v_valor, parcelas_valores = array[v_valor] where pagamento_id = g.id;
  end if;
  return jsonb_build_object('ok', true, 'id', g.id, 'antes', v_antes, 'valor', v_valor);
end;
$$;
revoke all on function public.cartao_linha_valor(uuid, numeric, numeric) from public, anon;
grant execute on function public.cartao_linha_valor(uuid, numeric, numeric) to authenticated;

-- ═══ C) As contas fixas com o ramo do cartão (refeitas a partir da P3b) ══════════════════════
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
      -- revisão de 23/12/2026 (A): a conta que trocou de boleto para cartão no mês em que o título já nasceu não ganha também a linha (a dívida contaria duas vezes)
      continue when exists (select 1 from public.financeiro_titulos t where t.chave = 'fixa:' || c.id::text || ':' || to_char(v_mes, 'YYYY-MM') and t.situacao <> 'cancelado');
      select * into k from public.cartoes x where x.id = c.cartao_id and x.ativo;
      continue when k.id is null;
      select cp.fatura_mes into v_fm from public.cartao_parcelas(v_venc, k.dia_fechamento, k.dia_vencimento, 1) cp limit 1;
      -- revisão de 23/12/2026 (C): a mesma trava do fechamento da fatura; sem ela a linha podia nascer logo depois de a soma ser feita
      perform pg_advisory_xact_lock(hashtextextended('cartao_fatura:' || k.id || ':' || v_fm, 0));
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
    -- revisão de 23/12/2026 (A): a conta que trocou de cartão para boleto no mês em que a linha da fatura já nasceu não ganha também o título
    continue when exists (select 1 from public.compras_pagamentos g where g.conta_fixa_id = c.id and g.conta_fixa_mes = v_mes and g.cancelado_em is null);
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

create or replace function public.financeiro_conta_fixa_gravar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_agora timestamptz := clock_timestamp();
  v_acao text := coalesce(p ->> 'acao', '');
  v_motivo text := btrim(coalesce(p ->> 'motivo', ''));
  v_ator uuid; v_nome text; v_id uuid; v_carimbo timestamptz; c public.financeiro_contas_fixas%rowtype;
  v_desc text; v_empresa text; v_credor text; v_doc text; v_forn uuid; v_valor numeric; v_muda boolean; v_dia int; v_ini date; v_fim date; v_rateio jsonb; v_cat uuid;
  v_ref_tipo text; v_ref_id text; v_ref_desc text; v_gerados int := 0; v_texto text; v_num text;
  v_assin boolean; v_cartao uuid; v_k public.cartoes;
begin
  if not ((select public.tem_alguma_aba(array['financeiro'])) and (select public.pode_ver_valores())) then
    raise exception 'Sem permissão: as contas a pagar são do Financeiro (com "Ver valores") e do Admin.' using errcode = 'CP001';
  end if;
  if v_acao not in ('criar', 'editar', 'desativar', 'reativar') then
    raise exception 'Faltou dizer o que fazer com a conta fixa. Atualize a tela e tente de novo.' using errcode = 'CP002';
  end if;
  select u.id, u.nome into v_ator, v_nome from public.auth_usuarios u where u.auth_id = auth.uid();
  v_nome := coalesce(v_nome, 'Usuário');

  if v_acao <> 'criar' then
    begin
      v_id := nullif(p ->> 'id', '')::uuid;
      v_carimbo := nullif(p ->> 'atualizado_em', '')::timestamptz;
    exception when others then v_id := null;
    end;
    if v_id is null then raise exception 'Faltou a conta fixa. Atualize a tela e tente de novo.' using errcode = 'CP002'; end if;
    select * into c from public.financeiro_contas_fixas where id = v_id for update;
    if not found then raise exception 'Não encontrei esta conta fixa. Atualize a tela.' using errcode = 'CP003'; end if;
    if v_carimbo is null or c.atualizado_em <> v_carimbo then
      raise exception 'Esta conta fixa mudou depois que você a abriu. Leia de novo e confira.' using errcode = 'CP004';
    end if;
  end if;

  if v_acao = 'desativar' then
    if not c.ativo then raise exception 'Esta conta fixa já está desativada.' using errcode = 'CP150'; end if;
    if length(v_motivo) < 5 then raise exception 'Diga o motivo de desativar (5 letras ou mais).' using errcode = 'CP151'; end if;
    update public.financeiro_contas_fixas
       set ativo = false, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'desativada',
             'texto', 'Desativada (os títulos já gerados continuam; nenhum novo nasce). Motivo: ' || v_motivo))
     where id = c.id;
    return jsonb_build_object('ok', true, 'id', c.id, 'numero', c.numero, 'gerados', 0);
  end if;
  if v_acao = 'reativar' then
    if c.ativo then raise exception 'Esta conta fixa já está ativa.' using errcode = 'CP150'; end if;
    update public.financeiro_contas_fixas
       set ativo = true, atualizado_em = v_agora,
           historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'reativada',
             'texto', 'Reativada.' || case when v_motivo <> '' then ' Motivo: ' || v_motivo else '' end))
     where id = c.id;
    v_gerados := public.financeiro_contas_fixas_gerar(null, c.id);
    return jsonb_build_object('ok', true, 'id', c.id, 'numero', c.numero, 'gerados', v_gerados);
  end if;

  -- ── criar e editar: os campos ──
  v_desc := nullif(btrim(coalesce(p ->> 'descricao', '')), '');
  v_empresa := nullif(btrim(coalesce(p ->> 'empresa', '')), '');
  v_credor := nullif(btrim(coalesce(p ->> 'credor_nome', '')), '');
  v_doc := nullif(regexp_replace(coalesce(p ->> 'credor_doc', ''), '\D', '', 'g'), '');
  v_ref_tipo := nullif(btrim(coalesce(p ->> 'referente_tipo', '')), '');
  v_ref_id := nullif(btrim(coalesce(p ->> 'referente_id', '')), '');
  v_ref_desc := nullif(btrim(coalesce(p ->> 'referente_descricao', '')), '');
  v_muda := coalesce((p ->> 'valor_muda')::boolean, false);
  begin
    v_forn := nullif(p ->> 'fornecedor_id', '')::uuid;
    v_cat := nullif(p ->> 'categoria_id', '')::uuid;
    v_cartao := nullif(p ->> 'cartao_id', '')::uuid;
    v_assin := coalesce((p ->> 'assinatura')::boolean, false);
    v_valor := nullif(p ->> 'valor', '')::numeric;
    v_dia := nullif(p ->> 'dia_vencimento', '')::int;
    v_ini := date_trunc('month', nullif(p ->> 'inicio', '')::date)::date;
    v_fim := date_trunc('month', nullif(p ->> 'fim', '')::date)::date;
  exception when others then
    raise exception 'Algum campo chegou num formato que não se lê (valor, dia ou meses). Confira e tente de novo.' using errcode = 'CP110';
  end;
  if v_desc is null or length(v_desc) < 3 then raise exception 'Descreva a conta fixa (3 letras ou mais): aluguel, internet, contador…' using errcode = 'CP115'; end if;
  if v_empresa is null or not exists (select 1 from public.fiscal_emitentes e where e.codigo = v_empresa) then
    raise exception 'Escolha a empresa que paga a conta (ACN ou DETECH).' using errcode = 'CP111';
  end if;
  if v_credor is null or length(v_credor) < 2 then raise exception 'Informe a quem se paga (o credor).' using errcode = 'CP112'; end if;
  if v_doc is not null and length(v_doc) not in (11, 14) then raise exception 'O CPF tem 11 dígitos e o CNPJ, 14. Confira ou deixe em branco.' using errcode = 'CP113'; end if;
  if v_forn is not null and not exists (select 1 from public.compras_fornecedores f where f.id = v_forn) then
    raise exception 'O fornecedor escolhido não está mais no cadastro. Escolha de novo.' using errcode = 'CP114';
  end if;
  if v_cat is not null and not exists (select 1 from public.centro_custo_categorias k where k.id = v_cat) then
    raise exception 'A categoria escolhida não existe mais. Escolha de novo.' using errcode = 'CP116';
  end if;
  if v_valor is null or v_valor <= 0 or v_valor <> round(v_valor, 2) or v_valor > 99999999 then
    raise exception 'Informe o valor da conta (maior que zero, com até dois centavos; na conta que muda, um valor de partida).' using errcode = 'CP117';
  end if;
  if v_dia is null or v_dia < 1 or v_dia > 31 then raise exception 'O dia do vencimento vai de 1 a 31 (31 num mês de 30 dias = o último dia).' using errcode = 'CP152'; end if;
  if v_ini is null or v_ini < date '2026-12-01' or v_ini > v_hoje + 1830 then
    raise exception 'O primeiro mês vai de 12/2026 até 5 anos à frente.' using errcode = 'CP153';
  end if;
  if v_fim is not null and v_fim < v_ini then raise exception 'O último mês não pode vir antes do primeiro.' using errcode = 'CP154'; end if;
  if (v_ref_tipo is null) <> (v_ref_id is null) or (v_ref_tipo is not null and v_ref_tipo not in ('op', 'os', 'pv', 'licitacao')) then
    raise exception 'O "referente a" é uma OP, uma OS, um PV ou uma licitação escolhida da lista.' using errcode = 'CP122';
  end if;
  v_rateio := public.financeiro_rateio_validar(p -> 'rateio');
  -- assinatura paga no cartão (23/12/2026): a empresa é a do cartão e, em vez do título, nasce a linha da fatura
  if v_cartao is not null then
    if not v_assin then raise exception 'Só a assinatura ou contrato se paga no cartão: marque que é uma assinatura.' using errcode = 'CP180'; end if;
    select * into v_k from public.cartoes x where x.id = v_cartao;
    if v_k.id is null or (not v_k.ativo and (v_acao = 'criar' or c.cartao_id is distinct from v_cartao)) then
      raise exception 'Escolha um cartão ativo.' using errcode = 'CP181';
    end if;
    if v_empresa is distinct from v_k.empresa then raise exception 'A empresa que paga é a do cartão (%).', v_k.empresa using errcode = 'CP182'; end if;
  end if;

  if v_acao = 'criar' then
    insert into public.financeiro_contas_fixas (descricao, empresa, credor_nome, credor_doc, fornecedor_id, valor, valor_muda, dia_vencimento, inicio, fim, rateio, categoria_id,
                                                referente_tipo, referente_id, referente_descricao, criado_por_id, assinatura, cartao_id, historico)
    values (v_desc, v_empresa, v_credor, v_doc, v_forn, v_valor, v_muda, v_dia, v_ini, v_fim, v_rateio, v_cat, v_ref_tipo, v_ref_id, case when v_ref_tipo is null then null else v_ref_desc end, v_ator, v_assin, v_cartao,
            jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'criada', 'texto', 'Conta fixa criada.')))
    returning id, numero into v_id, v_num;
    v_gerados := public.financeiro_contas_fixas_gerar(null, v_id);
    return jsonb_build_object('ok', true, 'id', v_id, 'numero', v_num, 'gerados', v_gerados);
  end if;

  -- editar: vale para os próximos meses; o título já gerado se corrige nele
  v_texto := 'Conta fixa editada (vale para os próximos meses; o título já gerado se corrige nele).';
  update public.financeiro_contas_fixas
     set descricao = v_desc, empresa = v_empresa, credor_nome = v_credor, credor_doc = v_doc, fornecedor_id = v_forn, valor = v_valor, valor_muda = v_muda,
         dia_vencimento = v_dia, inicio = v_ini, fim = v_fim, rateio = v_rateio, categoria_id = v_cat, referente_tipo = v_ref_tipo, referente_id = v_ref_id,
         referente_descricao = case when v_ref_tipo is null then null else v_ref_desc end, assinatura = v_assin, cartao_id = v_cartao, atualizado_em = v_agora,
         historico = historico || jsonb_build_array(jsonb_build_object('em', v_agora, 'por', v_nome, 'por_id', v_ator, 'acao', 'editada',
           'texto', v_texto || case when v_motivo <> '' then ' Motivo: ' || v_motivo else '' end))
   where id = c.id;
  -- se o primeiro mês passou a ser o atual (ou antes), o título deste mês nasce agora
  v_gerados := public.financeiro_contas_fixas_gerar(null, c.id);
  return jsonb_build_object('ok', true, 'id', c.id, 'numero', c.numero, 'gerados', v_gerados);
end;
$$;
revoke all on function public.financeiro_conta_fixa_gravar(jsonb) from public, anon;
grant execute on function public.financeiro_conta_fixa_gravar(jsonb) to authenticated;

create or replace function public.financeiro_contas_fixas_ler()
returns jsonb
language plpgsql
stable
set search_path to 'public', 'pg_temp'
as $$
begin
  return jsonb_build_object(
    'hoje', (now() at time zone 'America/Sao_Paulo')::date,
    'contas', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', f.id, 'numero', f.numero, 'descricao', f.descricao, 'empresa', f.empresa, 'credor_nome', coalesce(nullif(btrim(fo.nome), ''), f.credor_nome),
        'credor_doc', f.credor_doc, 'fornecedor_id', f.fornecedor_id, 'valor', f.valor, 'valor_muda', f.valor_muda, 'dia_vencimento', f.dia_vencimento,
        'inicio', f.inicio, 'fim', f.fim, 'categoria_id', f.categoria_id, 'categoria', k.nome, 'ativo', f.ativo,
        'assinatura', f.assinatura, 'cartao_id', f.cartao_id, 'cartao', ca.apelido, 'cartao_final4', ca.final4, 'cartao_ativo', ca.ativo,
        'referente_tipo', f.referente_tipo, 'referente_id', f.referente_id, 'referente_descricao', f.referente_descricao,
        'rateio', (select coalesce(jsonb_agg(jsonb_build_object('centro_custo_id', r ->> 'centro_custo_id', 'percentual', (r ->> 'percentual')::numeric,
                                                                'codigo', cc.codigo, 'nome', cc.nome)), '[]'::jsonb)
                     from jsonb_array_elements(f.rateio) r left join public.centros_custo cc on cc.id = (r ->> 'centro_custo_id')::uuid),
        'ultimo', (select jsonb_build_object('numero', t.numero, 'competencia', t.competencia, 'situacao', t.situacao, 'valor', t.valor, 'valor_a_confirmar', t.valor_a_confirmar)
                     from public.financeiro_titulos t where t.conta_fixa_id = f.id order by t.competencia desc, t.criado_em desc limit 1),
        'titulos', (select count(*) from public.financeiro_titulos t where t.conta_fixa_id = f.id),
        'ultimo_cartao', (select jsonb_build_object('mes', g.conta_fixa_mes, 'dia', g.dia_compra, 'valor', v.valor, 'fatura_mes', pc.fatura_mes, 'tirada', g.cancelado_em is not null)
                            from public.compras_pagamentos g left join public.compras_pagamentos_valores v on v.pagamento_id = g.id
                            left join public.compras_pagamentos_parcelas pc on pc.pagamento_id = g.id and pc.n = 1
                           where g.conta_fixa_id = f.id order by g.conta_fixa_mes desc limit 1),
        'criado_em', f.criado_em, 'criado_por', uc.nome, 'atualizado_em', f.atualizado_em, 'historico', f.historico
      ) order by f.ativo desc, f.descricao)
      from public.financeiro_contas_fixas f
      left join public.compras_fornecedores fo on fo.id = f.fornecedor_id
      left join public.centro_custo_categorias k on k.id = f.categoria_id
      left join public.cartoes ca on ca.id = f.cartao_id
      left join public.auth_usuarios uc on uc.id = f.criado_por_id), '[]'::jsonb));
end;
$$;
revoke all on function public.financeiro_contas_fixas_ler() from public, anon;
grant execute on function public.financeiro_contas_fixas_ler() to authenticated;
