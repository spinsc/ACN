-- Mercado Livre no Financeiro (17/12/2026, pedido do setor financeiro; MODULO_FISCAL/PLANO_FINANCEIRO.md 15.2, local).
-- Decisões do Matheus: (1) o Compras registra como hoje e o FINANCEIRO JUNTA na aba o que foi pago numa cobrança só, vendo o total para bater com a fatura;
-- (2) aparece cartão, Pix e boleto; (3) vendedor sem nota fica "sem nota" em vermelho até anexar ou escrever o motivo, sem travar a fatura; (4) Financeiro e Compras trazem a nota.
-- A nota vem em nome do vendedor, não do Mercado Livre, então nunca é ligada sozinha ao pedido (e ficaria como dívida nas Contas a pagar): é nesta aba que se liga.
-- A nota de um PEDIDO é ligada pelo caminho que já existe (compras_entregas_notas, da conferência nota x pedido); só o gasto lançado à mão no cartão ganha ligação própria (ml_notas).
-- Aqui: QUATRO TABELAS NOVAS; muda `compra_pagamento_gravar` (a marca "Mercado Livre" passa a valer em qualquer forma) e as duas funções do cartão que decidem se o título da nota sai.
-- Para desfazer: mercado_livre_reverter.sql.

set local lock_timeout = '3s';

create table if not exists public.ml_cobrancas (
  id uuid primary key default gen_random_uuid(),
  identificacao text,                 -- o número da compra no Mercado Livre, ou como aparece na fatura
  criado_por_id uuid,
  criado_em timestamptz not null default clock_timestamp(),
  desfeita_em timestamptz,
  desfeita_por_id uuid
);
-- `compra` = 'p:<pedido>:<cotação>' (a compra de um fornecedor de um pedido) ou 'g:<lançamento>' (gasto à mão no cartão)
create table if not exists public.ml_cobranca_compras (
  cobranca_id uuid not null references public.ml_cobrancas(id),
  compra text not null,
  tirada_em timestamptz,
  primary key (cobranca_id, compra)
);
create unique index if not exists ml_cobranca_compra_uma on public.ml_cobranca_compras (compra) where tirada_em is null;

create table if not exists public.ml_sem_nota (
  id uuid primary key default gen_random_uuid(),
  compra text not null,
  motivo text not null check (length(btrim(motivo)) >= 5),
  criado_por_id uuid,
  criado_em timestamptz not null default clock_timestamp(),
  retirado_em timestamptz,
  retirado_por_id uuid
);
create unique index if not exists ml_sem_nota_uma on public.ml_sem_nota (compra) where retirado_em is null;

create table if not exists public.ml_notas (
  id uuid primary key default gen_random_uuid(),
  pagamento_id uuid not null references public.compras_pagamentos(id),
  chave text not null,
  ligada_por_id uuid,
  ligada_em timestamptz not null default clock_timestamp(),
  desligada_em timestamptz,
  desligada_por_id uuid,
  desligada_motivo text
);
create unique index if not exists ml_notas_uma on public.ml_notas (pagamento_id, chave) where desligada_em is null;
create index if not exists ml_notas_chave_idx on public.ml_notas (chave) where desligada_em is null;

-- só leitura para o Compras e o Financeiro; gravar é só pelas funções abaixo
do $$
declare t text;
begin
  foreach t in array array['ml_cobrancas', 'ml_cobranca_compras', 'ml_sem_nota', 'ml_notas'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, public, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('drop policy if exists etapa17_le on public.%I', t);
    execute format('create policy etapa17_le on public.%I for select to authenticated using ((select public.tem_alguma_aba(array[''compras'', ''financeiro''])))', t);
  end loop;
end $$;

-- o Compras escreve o fornecedor como "Mercado Livre": isso já basta para a compra aparecer
create or replace function public.ml_fornecedor(p text)
returns boolean
language sql
immutable
set search_path to 'public', 'pg_temp'
as $$ select coalesce(p, '') ~* 'mercado\s*livre' $$;
revoke all on function public.ml_fornecedor(text) from public, anon, authenticated;

-- ── Todas as compras do Mercado Livre. Interna: só as funções abaixo a chamam. ──
-- Entram: o que foi marcado "Mercado Livre", o pedido comprado ou recebido de fornecedor "Mercado Livre" (sem forma informada, só de 01/12/2026 em diante, o início do financeiro)
-- e o gasto lançado à mão marcado ou escrito como Mercado Livre.
create or replace function public.ml_linhas()
returns table (
  compra text, tipo text, pagamento_id uuid, pedido_id uuid, cotacao_id uuid, numero_pedido text, fornecedor text, descricao text,
  forma text, cartao_id uuid, parcelas integer, dia date, empresa text, empresa_compra text, estorno boolean, valor numeric, comprador text, nf_numero bigint)
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  with ped as (
    select g.pedido_id as id from public.compras_pagamentos g where g.cancelado_em is null and g.pedido_id is not null and (g.mercado_livre or public.ml_fornecedor(g.fornecedor))
    union
    select c.pedido_id from public.pcp_cotacoes_fornecedores c where public.ml_fornecedor(c.fornecedor_nome)
    union
    select p.id from public.pcp_pedidos_compra p where public.ml_fornecedor(p.fornecedor)
  ), e as (
    -- lista vazia, nunca nula: com nulo a base traria TODOS os pedidos da janela
    select b.*, count(*) over (partition by b.pedido_id) as entregas
      from public.compras_entregas_base(coalesce((select array_agg(x.id) from ped x), '{}'::uuid[]), null) b
  )
  select 'p:' || e.pedido_id || ':' || coalesce(e.cotacao_id::text, ''), 'pedido', g.id, e.pedido_id, e.cotacao_id, e.numero_pedido, e.fornecedor, e.descricao,
         g.forma, g.cartao_id, g.parcelas, coalesce(g.dia_compra, h.dia, p.data_criacao::date),
         coalesce(g.empresa, public.empresa_codigo(e.empresa)), coalesce(g.empresa_compra, public.empresa_codigo(e.empresa)), false,
         coalesce(v.valor, q.valor, pv.valor_compra), p.comprador_nome, e.nf_numero
    from e
    join public.pcp_pedidos_compra p on p.id = e.pedido_id
    left join lateral (select x.* from public.compras_pagamentos x
                        where x.pedido_id = e.pedido_id and x.cancelado_em is null and (x.cotacao_id is not distinct from e.cotacao_id or e.entregas = 1)
                        order by (x.cotacao_id is not distinct from e.cotacao_id) desc limit 1) g on true
    left join public.compras_pagamentos_valores v on v.pagamento_id = g.id
    left join public.pcp_cotacoes_fornecedores q on q.id = e.cotacao_id
    left join public.pcp_pedidos_compra_valores pv on pv.pedido_id = e.pedido_id and e.entregas = 1
    left join lateral (select min((x.criado_em at time zone 'America/Sao_Paulo')::date) as dia from public.pcp_pedidos_compra_historico x
                        where x.pedido_id = e.pedido_id and x.status_para = 'Comprado') h on true
   where (public.ml_fornecedor(e.fornecedor) or g.mercado_livre or public.ml_fornecedor(g.fornecedor))
     and (g.id is not null or coalesce(h.dia, p.data_criacao::date) >= date '2026-12-01')
  union all
  select 'g:' || g.id, 'gasto', g.id, null, null, null, g.fornecedor, g.descricao, g.forma, g.cartao_id, g.parcelas, g.dia_compra, g.empresa, g.empresa_compra, g.estorno,
         v.valor, u.nome, null::bigint
    from public.compras_pagamentos g
    left join public.compras_pagamentos_valores v on v.pagamento_id = g.id
    left join public.auth_usuarios u on u.id = g.criado_por_id
   where g.cancelado_em is null and g.pedido_id is null and (g.mercado_livre or public.ml_fornecedor(g.fornecedor) or public.ml_fornecedor(g.descricao))
$$;
revoke all on function public.ml_linhas() from public, anon, authenticated;

-- ── A leitura da aba ─────────────────────────────────────────────────────────
create or replace function public.ml_ler()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_ver boolean := (select public.pode_ver_valores());
  v_tit boolean;
begin
  if not (select public.esta_logado()) then raise exception 'Entre no sistema.' using errcode = '42501'; end if;
  if not (select public.tem_alguma_aba(array['compras', 'financeiro'])) then raise exception 'Sem permissão: o Mercado Livre é do Compras e do Financeiro.' using errcode = '42501'; end if;
  v_tit := v_ver and (select public.tem_alguma_aba(array['financeiro']));   -- os títulos a pagar são só do Financeiro com Ver valores
  return jsonb_build_object('ver_valores', v_ver, 'compras', coalesce((
    select jsonb_agg(
             jsonb_build_object('compra', l.compra, 'tipo', l.tipo, 'pagamento_id', l.pagamento_id, 'pedido_id', l.pedido_id, 'cotacao_id', l.cotacao_id,
               'numero_pedido', l.numero_pedido, 'fornecedor', l.fornecedor, 'descricao', l.descricao, 'forma', l.forma, 'cartao_id', l.cartao_id, 'cartao', k.apelido,
               'parcelas', l.parcelas, 'dia', l.dia, 'empresa', l.empresa, 'empresa_compra', l.empresa_compra, 'estorno', l.estorno,
               'valor', case when v_ver then l.valor end, 'comprador', l.comprador)
             || jsonb_build_object(
               'notas', coalesce(n.notas, '[]'::jsonb),
               'fatura_mes', (select min(pc.fatura_mes) from public.compras_pagamentos_parcelas pc where pc.pagamento_id = l.pagamento_id),
               'sem_nota', (select jsonb_build_object('motivo', s.motivo, 'por', u.nome, 'em', s.criado_em) from public.ml_sem_nota s
                             left join public.auth_usuarios u on u.id = s.criado_por_id where s.compra = l.compra and s.retirado_em is null),
               'cobranca', (select jsonb_build_object('id', c.id, 'identificacao', c.identificacao) from public.ml_cobranca_compras m
                             join public.ml_cobrancas c on c.id = m.cobranca_id and c.desfeita_em is null where m.compra = l.compra and m.tirada_em is null))
             order by l.dia desc nulls last, l.numero_pedido desc)
      from public.ml_linhas() l
      left join public.cartoes k on k.id = l.cartao_id
      left join lateral (
        select jsonb_agg(jsonb_build_object('chave', x.chave, 'numero', f.numero, 'serie', f.serie, 'emitente_nome', f.emitente_nome, 'emissao_dia', f.emissao_dia,
                 'valor', case when v_ver then fv.valor_nf end,
                 'cancelada', exists (select 1 from public.fiscal_entradas_eventos ev where ev.chave = x.chave and ev.tp_evento = '110111' and (ev.cstat is null or ev.cstat in ('135', '136', '155'))),
                 'titulos', case when v_tit then coalesce((select jsonb_agg(jsonb_build_object('numero', t.numero, 'situacao', t.situacao, 'no_cartao', coalesce(t.cancelado_origem = 'cartao', false)) order by t.numero)
                              from public.financeiro_titulos t where t.chave = x.chave and t.origem in ('nota_parcela', 'nota_sem_parcela', 'nota_dividida')
                               and (t.situacao <> 'cancelado' or t.cancelado_origem = 'cartao')), '[]'::jsonb) end) order by x.ligada_em) as notas
          from (select en.chave, en.ligada_em from public.compras_entregas_notas en
                 where l.tipo = 'pedido' and en.pedido_id = l.pedido_id and en.cotacao_id is not distinct from l.cotacao_id and en.desligada_em is null
                union all
                select m.chave, m.ligada_em from public.ml_notas m where l.tipo = 'gasto' and m.pagamento_id = l.pagamento_id and m.desligada_em is null) x
          join public.fiscal_entradas f on f.chave = x.chave
          left join public.fiscal_entradas_valores fv on fv.chave = x.chave
      ) n on true
  ), '[]'::jsonb));
end;
$$;
revoke all on function public.ml_ler() from public, anon;
grant execute on function public.ml_ler() to authenticated;

-- ── Juntar numa cobrança (só o Financeiro) ───────────────────────────────────
create or replace function public.ml_cobranca_juntar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_compras text[]; v_ator uuid; v_id uuid;
  v_n int; v_sem int; v_formas int; v_cartoes int; v_parcelas int; v_estornos int;
begin
  if not (select public.esta_logado()) then raise exception 'Entre no sistema.' using errcode = '42501'; end if;
  if not (select public.tem_alguma_aba(array['financeiro'])) then raise exception 'Sem permissão: quem junta as compras é o Financeiro.' using errcode = '42501'; end if;
  v_compras := array(select distinct x from jsonb_array_elements_text(coalesce(p->'compras', '[]'::jsonb)) x);
  if cardinality(v_compras) not between 2 and 100 then raise exception using errcode = 'ML001', message = 'Marque pelo menos duas compras pagas juntas.'; end if;
  perform pg_advisory_xact_lock(hashtextextended('ml_cobranca', 0));
  select count(*), count(*) filter (where l.forma is null), count(distinct l.forma), count(distinct l.cartao_id),
         count(distinct l.parcelas) filter (where l.forma = 'credito'), count(*) filter (where l.estorno)
    into v_n, v_sem, v_formas, v_cartoes, v_parcelas, v_estornos
    from public.ml_linhas() l where l.compra = any (v_compras);
  if v_n <> cardinality(v_compras) then raise exception using errcode = 'ML002', message = 'Alguma compra mudou enquanto a tela estava aberta. Leia de novo.'; end if;
  if v_estornos > 0 then raise exception using errcode = 'ML003', message = 'Estorno não entra numa cobrança: junte só as compras.'; end if;
  if v_sem > 0 then raise exception using errcode = 'ML004', message = 'Informe a forma de pagamento de todas antes de juntar.'; end if;
  if v_formas > 1 or v_cartoes > 1 or v_parcelas > 1 then raise exception using errcode = 'ML005', message = 'Uma cobrança tem uma forma só: o mesmo cartão e o mesmo número de parcelas.'; end if;
  if exists (select 1 from public.ml_cobranca_compras m where m.compra = any (v_compras) and m.tirada_em is null) then
    raise exception using errcode = 'ML006', message = 'Uma das compras já está em outra cobrança: desfaça a outra antes.';
  end if;
  select u.id into v_ator from public.auth_usuarios u where u.auth_id = auth.uid() limit 1;
  insert into public.ml_cobrancas (identificacao, criado_por_id) values (nullif(btrim(coalesce(p->>'identificacao', '')), ''), v_ator) returning id into v_id;
  insert into public.ml_cobranca_compras (cobranca_id, compra) select v_id, x from unnest(v_compras) x;
  return jsonb_build_object('id', v_id);
end;
$$;
revoke all on function public.ml_cobranca_juntar(jsonb) from public, anon;
grant execute on function public.ml_cobranca_juntar(jsonb) to authenticated;

create or replace function public.ml_cobranca_desfazer(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_ator uuid;
begin
  if not (select public.esta_logado()) then raise exception 'Entre no sistema.' using errcode = '42501'; end if;
  if not (select public.tem_alguma_aba(array['financeiro'])) then raise exception 'Sem permissão: quem desfaz é o Financeiro.' using errcode = '42501'; end if;
  select u.id into v_ator from public.auth_usuarios u where u.auth_id = auth.uid() limit 1;
  update public.ml_cobrancas set desfeita_em = clock_timestamp(), desfeita_por_id = v_ator where id = p_id and desfeita_em is null;
  if not found then raise exception using errcode = 'ML007', message = 'Esta cobrança já foi desfeita. Leia de novo.'; end if;
  update public.ml_cobranca_compras set tirada_em = clock_timestamp() where cobranca_id = p_id and tirada_em is null;
  return jsonb_build_object('ok', true);
end;
$$;
revoke all on function public.ml_cobranca_desfazer(uuid) from public, anon;
grant execute on function public.ml_cobranca_desfazer(uuid) to authenticated;

-- ── "Sem nota", com o motivo (motivo nulo tira a justificativa) ──────────────
create or replace function public.ml_sem_nota_gravar(p_compra text, p_motivo text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_ator uuid; v_motivo text := nullif(btrim(coalesce(p_motivo, '')), '');
begin
  if not (select public.esta_logado()) then raise exception 'Entre no sistema.' using errcode = '42501'; end if;
  if not (select public.tem_alguma_aba(array['compras', 'financeiro'])) then raise exception 'Sem permissão: o Mercado Livre é do Compras e do Financeiro.' using errcode = '42501'; end if;
  if not exists (select 1 from public.ml_linhas() l where l.compra = p_compra) then raise exception using errcode = 'ML002', message = 'A compra mudou enquanto a tela estava aberta. Leia de novo.'; end if;
  if p_motivo is not null and length(coalesce(v_motivo, '')) < 5 then raise exception using errcode = 'ML008', message = 'Escreva por que não há nota (5 letras ou mais).'; end if;
  select u.id into v_ator from public.auth_usuarios u where u.auth_id = auth.uid() limit 1;
  update public.ml_sem_nota set retirado_em = clock_timestamp(), retirado_por_id = v_ator where compra = p_compra and retirado_em is null;
  if v_motivo is not null then insert into public.ml_sem_nota (compra, motivo, criado_por_id) values (p_compra, v_motivo, v_ator); end if;
  return jsonb_build_object('ok', true);
end;
$$;
revoke all on function public.ml_sem_nota_gravar(text, text) from public, anon;
grant execute on function public.ml_sem_nota_gravar(text, text) to authenticated;

-- ── Ligar e desligar a nota de uma compra ────────────────────────────────────
create or replace function public.ml_nota_ligar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  l record; r jsonb; v_ator uuid;
  v_acao text := btrim(coalesce(p->>'acao', 'ligar')); v_chave text := btrim(coalesce(p->>'chave', '')); v_motivo text := btrim(coalesce(p->>'motivo', ''));
  v_compra text := btrim(coalesce(p->>'compra', '')); v_avisos text[] := '{}';
begin
  if not (select public.esta_logado()) then raise exception 'Entre no sistema.' using errcode = '42501'; end if;
  if not (select public.tem_alguma_aba(array['compras', 'financeiro'])) then raise exception 'Sem permissão: o Mercado Livre é do Compras e do Financeiro.' using errcode = '42501'; end if;
  if v_chave = '' or v_acao not in ('ligar', 'desligar') then raise exception using errcode = 'CN010', message = 'Falta a nota. Leia de novo.'; end if;
  select * into l from public.ml_linhas() x where x.compra = v_compra;
  if not found then raise exception using errcode = 'ML002', message = 'A compra mudou enquanto a tela estava aberta. Leia de novo.'; end if;
  select u.id into v_ator from public.auth_usuarios u where u.auth_id = auth.uid() limit 1;

  if l.tipo = 'pedido' then
    r := public.compras_nota_ligar(jsonb_build_object('acao', v_acao, 'pedido_id', l.pedido_id, 'cotacao_id', l.cotacao_id, 'chave', v_chave, 'motivo', v_motivo));
    select coalesce(array_agg(a), '{}') into v_avisos from jsonb_array_elements_text(coalesce(r->'avisos', '[]'::jsonb)) a where a <> 'fornecedor_nao_confere';   -- no Mercado Livre o vendedor nunca "confere"
  elsif v_acao = 'ligar' then
    if not public.compras_nota_valida(v_chave) then raise exception using errcode = 'CN020', message = 'Esta nota não vale: não está guardada, foi cancelada, não está autorizada ou é remessa de cliente.'; end if;
    if exists (select 1 from public.ml_notas m where m.pagamento_id = l.pagamento_id and m.chave = v_chave and m.desligada_em is null) then
      raise exception using errcode = 'CN021', message = 'Esta nota já está ligada a esta compra.';
    end if;
    if exists (select 1 from public.ml_notas m where m.chave = v_chave and m.desligada_em is null)
       or exists (select 1 from public.compras_entregas_notas en where en.chave = v_chave and en.desligada_em is null) then
      v_avisos := array_append(v_avisos, 'nota_em_outro_pedido');
    end if;
    insert into public.ml_notas (pagamento_id, chave, ligada_por_id) values (l.pagamento_id, v_chave, v_ator);
  else
    if length(v_motivo) < 5 then raise exception using errcode = 'CN031', message = 'Diga o motivo de desligar a nota (5 letras ou mais).'; end if;
    update public.ml_notas set desligada_em = clock_timestamp(), desligada_por_id = v_ator, desligada_motivo = v_motivo
     where pagamento_id = l.pagamento_id and chave = v_chave and desligada_em is null;
    if not found then raise exception using errcode = 'CN030', message = 'Esta nota não está ligada a esta compra. Leia de novo.'; end if;
  end if;

  if v_acao = 'ligar' then update public.ml_sem_nota set retirado_em = clock_timestamp(), retirado_por_id = v_ator where compra = v_compra and retirado_em is null; end if;
  return jsonb_build_object('ok', true, 'avisos', to_jsonb(v_avisos));
end;
$$;
revoke all on function public.ml_nota_ligar(jsonb) from public, anon;
grant execute on function public.ml_nota_ligar(jsonb) to authenticated;

-- ── As notas guardadas que podem ser desta compra ────────────────────────────
-- Sem busca: emitidas de 15 dias antes a 45 depois da compra (ou com o número digitado no recebimento), as de valor mais próximo primeiro. Com busca: pelo vendedor ou pelo número.
create or replace function public.ml_notas_candidatas(p_compra text, p_busca text)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  l record; v_ver boolean := (select public.pode_ver_valores());
  v_busca text := nullif(btrim(coalesce(p_busca, '')), ''); v_numero text;
begin
  if not (select public.esta_logado()) then raise exception 'Entre no sistema.' using errcode = '42501'; end if;
  if not (select public.tem_alguma_aba(array['compras', 'financeiro'])) then raise exception 'Sem permissão: o Mercado Livre é do Compras e do Financeiro.' using errcode = '42501'; end if;
  select * into l from public.ml_linhas() x where x.compra = p_compra;
  if not found then raise exception using errcode = 'ML002', message = 'A compra mudou enquanto a tela estava aberta. Leia de novo.'; end if;
  v_numero := nullif(ltrim(regexp_replace(coalesce(v_busca, ''), '[^0-9]', '', 'g'), '0'), '');
  return jsonb_build_object('candidatas', coalesce((
    select jsonb_agg(jsonb_build_object('chave', q.chave, 'numero', q.numero, 'serie', q.serie, 'emitente_nome', q.emitente_nome, 'emissao_dia', q.emissao_dia, 'empresa', q.empresa,
                       'valor', case when v_ver then q.valor_nf end, 'pelo_numero', q.pelo_numero, 'ja_ligada', q.ja_ligada)
             order by q.pelo_numero desc, q.distancia asc nulls last, q.emissao_dia desc)
      from (
        select n.chave, n.numero, n.serie, n.emitente_nome, n.emissao_dia, n.empresa, fv.valor_nf,
               coalesce(n.numero = l.nf_numero, false) as pelo_numero,
               abs(fv.valor_nf - l.valor) as distancia,
               (exists (select 1 from public.compras_entregas_notas en where en.chave = n.chave and en.desligada_em is null)
                 or exists (select 1 from public.ml_notas m where m.chave = n.chave and m.desligada_em is null)) as ja_ligada
          from public.fiscal_entradas n
          left join public.fiscal_entradas_valores fv on fv.chave = n.chave
         where case when v_busca is not null
                    then public.normalizar_busca(coalesce(n.emitente_nome, '')) like '%' || public.normalizar_busca(v_busca) || '%' or n.numero::text = v_numero
                    else coalesce(n.numero = l.nf_numero, false) or n.emissao_dia between coalesce(l.dia, current_date) - 15 and coalesce(l.dia, current_date) + 45 end
           and public.compras_nota_valida(n.chave)
           and not exists (select 1 from public.compras_entregas_notas en where l.tipo = 'pedido' and en.chave = n.chave and en.pedido_id = l.pedido_id and en.cotacao_id is not distinct from l.cotacao_id and en.desligada_em is null)
           and not exists (select 1 from public.ml_notas m where l.tipo = 'gasto' and m.chave = n.chave and m.pagamento_id = l.pagamento_id and m.desligada_em is null)
         order by coalesce(n.numero = l.nf_numero, false) desc, abs(fv.valor_nf - l.valor) asc nulls last, n.emissao_dia desc
         limit 30
      ) q), '[]'::jsonb));
end;
$$;
revoke all on function public.ml_notas_candidatas(text, text) from public, anon;
grant execute on function public.ml_notas_candidatas(text, text) to authenticated;

-- ── O título da nota sai quando a compra é no cartão, também pelo gasto lançado à mão ──
-- o gasto cancelado não conta (a ligação dele fica, mas deixa de valer)
create or replace function public.cartao_nota_coberta(p_chave text)
returns text
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select case when count(*) > 0 and count(*) = count(x.cartao) then string_agg(distinct x.cartao, ', ') end
    from (select public.cartao_pagou(l.pedido_id, l.cotacao_id) as cartao from public.compras_entregas_notas l where l.chave = p_chave and l.desligada_em is null
          union all
          select k.apelido from public.ml_notas m
            join public.compras_pagamentos g on g.id = m.pagamento_id and g.cancelado_em is null
            left join public.cartoes k on k.id = g.cartao_id and g.forma = 'credito'
           where m.chave = p_chave and m.desligada_em is null) x;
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
  if tg_table_name in ('compras_entregas_notas', 'ml_notas') then
    perform public.cartao_sincronizar_nota(new.chave);
  else
    for v_chave in select distinct l.chave from public.compras_entregas_notas l where l.pedido_id = new.pedido_id and l.desligada_em is null
                   union select m.chave from public.ml_notas m where m.pagamento_id = new.id and m.desligada_em is null loop
      perform public.cartao_sincronizar_nota(v_chave);
    end loop;
  end if;
  return null;
end;
$$;
revoke all on function public.cartao_gatilho_das_notas() from public, anon, authenticated;
drop trigger if exists cartao_sincroniza_nota_ml on public.ml_notas;
create constraint trigger cartao_sincroniza_nota_ml after insert or update on public.ml_notas
  deferrable initially deferred for each row execute function public.cartao_gatilho_das_notas();

-- ── A marca "Mercado Livre" vale em qualquer forma de pagamento (antes, só no cartão). O resto da função é o da fatia C2. ──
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
  values (v_pedido, v_cot, v_desc, v_fornecedor, v_forma, case when v_forma = 'credito' then v_cartao.id end, coalesce((p->>'mercado_livre')::boolean, false),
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
