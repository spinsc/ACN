-- Nota de entrada × pedido de compra × recebimento (09/12/2026, fatia E7 de MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md).
-- Decisões do Matheus (09/12/2026, depois de ver os dados reais: só 62 dos 155 recebimentos de novembro e dezembro têm número de NF de verdade, 93 têm "0000", e só 5 desses números batem com uma nota guardada,
-- porque as notas entram em lote mensal; a conta que fecha bem é a do FORNECEDOR: BR Compensados R$ 3.000,00 × R$ 3.000,00, Orion R$ 919,84 × R$ 919,80, Discfone R$ 2.764,07 × R$ 2.503,97, 9,4% a menos):
--  (1) a Logística segue DIGITANDO o número como hoje; se a nota do fornecedor já existir ela aparece para escolher; se não existir, o recebimento vale como sempre e, quando a nota entrar, o sistema a LIGA sozinho
--      (mesmo fornecedor e mesmo número, uma nota só que bata) e faz a conferência nessa hora; nada trava o recebimento;
--  (2) fora da tolerância o sistema só AVISA (selo vermelho no recebimento e no pedido e uma lista para o Financeiro); nada retém o "Liberado p/ pagamento" (travar fica para uma etapa seguinte, com dados reais);
--  (3) tolerância de partida: 2% nos dois sentidos (a nota menor também aparece: costuma ser desconto não registrado, item faltando ou pedido errado); o Admin e o gerente do Financeiro mudam, com motivo e histórico.
-- Como funciona (o banco manda, a tela só mostra):
--  * a conferência é POR FORNECEDOR do pedido (cada fornecedor vencedor tem a sua entrega e a sua nota): o valor da cotação vencedora (sem o frete pago à parte) × a soma das notas ligadas (valor da nota sem o frete,
--    que se confere com o CT-e); a quantidade só se confere quando o fornecedor tem UM item no pedido e a nota UMA linha (sem o de-para da E4 não há como casar linha a linha);
--  * a ligação é uma tabela própria (`compras_entregas_notas`), uma nota pode cobrir mais de uma entrega (então o veredito vira "não conferível": o valor da nota não é só deste pedido) e nada se apaga:
--    desligar guarda quem, quando e o motivo, e o sistema nunca religa sozinho o que uma pessoa desligou;
--  * o valor aparece só para quem tem a caixa "Ver valores"; quem não tem recebe o veredito e a diferença em % (que não revela valor nenhum);
--  * pelo "Ver como" vale a pessoa vista nas permissões; o AUTOR da ligação é a pessoa real (como nas outras funções do módulo).
-- Aqui: DUAS TABELAS NOVAS e as funções. Nenhuma tabela, política, gatilho ou índice existente é tocado e nenhum dado existente muda ao aplicar este SQL (a tolerância de 2% é a única linha gravada).
-- Para desfazer: compras_conferencia_de_notas_reverter.sql (as funções saem; as tabelas só com o OK do usuário).

set local lock_timeout = '3s';

-- ═══ A tolerância: só se acrescenta, nunca se muda a linha antiga (o histórico é a própria tabela) ═══
create table if not exists public.compras_conferencia_tolerancias (
  id uuid primary key default gen_random_uuid(),
  tolerancia_pct numeric(5, 2) not null check (tolerancia_pct >= 0 and tolerancia_pct <= 50),
  motivo text,
  definida_em timestamptz not null default clock_timestamp(),
  definida_por_id uuid                                   -- auth_usuarios.id (pessoa é o ID); o nome sai da junção, então acompanha o renome
);
alter table public.compras_conferencia_tolerancias enable row level security;
revoke all on public.compras_conferencia_tolerancias from anon, public;
revoke insert, update, delete, truncate on public.compras_conferencia_tolerancias from authenticated;
drop policy if exists etapa17_logado on public.compras_conferencia_tolerancias;
create policy etapa17_logado on public.compras_conferencia_tolerancias for select to authenticated using ((select public.esta_logado()));

insert into public.compras_conferencia_tolerancias (tolerancia_pct, motivo, definida_por_id)
select 2.00, 'Valor de partida (decidido em 09/12/2026)', (select u.id from public.auth_usuarios u where public.normalizar_busca(u.nome) = 'matheus spinelli' limit 1)
 where not exists (select 1 from public.compras_conferencia_tolerancias);

-- ═══ A ligação entre a entrega de UM fornecedor do pedido e a nota (uma nota pode cobrir mais de uma entrega) ═══
create table if not exists public.compras_entregas_notas (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references public.pcp_pedidos_compra (id) on delete cascade,
  cotacao_id uuid,                                       -- a cotação vencedora do fornecedor; nula só em pedido antigo sem vencedora gravada
  chave text not null references public.fiscal_entradas (chave) on delete restrict,
  origem text not null check (origem in ('automatica', 'manual')),
  ligada_em timestamptz not null default clock_timestamp(),
  ligada_por_id uuid,
  desligada_em timestamptz,
  desligada_por_id uuid,
  desligada_motivo text
);
create unique index if not exists compras_entregas_notas_ativa_uk on public.compras_entregas_notas
  (pedido_id, coalesce(cotacao_id, '00000000-0000-0000-0000-000000000000'::uuid), chave) where desligada_em is null;
create index if not exists compras_entregas_notas_chave_idx on public.compras_entregas_notas (chave) where desligada_em is null;
create index if not exists compras_entregas_notas_pedido_idx on public.compras_entregas_notas (pedido_id);
alter table public.compras_entregas_notas enable row level security;
revoke all on public.compras_entregas_notas from anon, public;
revoke insert, update, delete, truncate on public.compras_entregas_notas from authenticated;
drop policy if exists etapa17_logado on public.compras_entregas_notas;
create policy etapa17_logado on public.compras_entregas_notas for select to authenticated using ((select public.esta_logado()));

-- ═══ Auxiliares puras ═══
-- O número que a Logística digitou, só dígitos e sem zeros à esquerda ("000.086.313" → 86313, "219.745 serie 4" → 219745, "229 serie 1" → 229, "0000" → nulo). Com várias notas ("A / B") vale a primeira.
create or replace function public.compras_nf_numero(p text)
returns bigint
language sql
immutable
set search_path to 'public', 'pg_temp'
as $$
  select case when length(d) between 1 and 9 then d::bigint end
    from (select ltrim(regexp_replace(split_part(regexp_replace(lower(coalesce(p, '')), 's[eé]rie.*$', ''), ' / ', 1), '[^0-9]', '', 'g'), '0') as d) x
$$;
revoke all on function public.compras_nf_numero(text) from public, anon;
grant execute on function public.compras_nf_numero(text) to authenticated;

create or replace function public.compras_num(p text)
returns numeric
language plpgsql
immutable
set search_path to 'public', 'pg_temp'
as $$
begin
  return nullif(btrim(coalesce(p, '')), '')::numeric;
exception when others then
  return null;
end;
$$;
revoke all on function public.compras_num(text) from public, anon;
grant execute on function public.compras_num(text) to authenticated;

-- Quem usa a conferência: o Admin e quem tem a aba Compras, Financeiro, Fiscal ou Logística (a Logística recebe, o Fiscal lança, o Compras compra, o Financeiro paga)
create or replace function public.compras_conferencia_pode()
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select (select public.eh_admin()) or (select public.tem_alguma_aba(array['compras', 'financeiro', 'fiscal', 'logistica']));
$$;
revoke all on function public.compras_conferencia_pode() from public, anon;
grant execute on function public.compras_conferencia_pode() to authenticated;

-- A nota vale para conferir? Autorizada, sem cancelamento e que não seja remessa de cliente (o veículo que chega para adaptar não é compra)
create or replace function public.compras_nota_valida(p_chave text)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select exists (
    select 1
      from public.fiscal_entradas n
      left join public.fiscal_entradas_tipos t on t.chave = n.chave
     where n.chave = p_chave and coalesce(n.autorizada, true)
       and not exists (select 1 from public.fiscal_entradas_eventos ev where ev.chave = n.chave and ev.tp_evento = '110111' and (ev.cstat is null or ev.cstat in ('135', '136', '155')))
       and coalesce(t.tipo, '') <> 'remessa_cliente');
$$;
revoke all on function public.compras_nota_valida(text) from public, anon, authenticated;

-- ═══ As entregas dos pedidos comprados e recebidos (uma por fornecedor vencedor). Interna: só as funções abaixo a chamam. ═══
-- Sem p_pedido_ids vale a janela: todo pedido ainda "Comprado" e o "Recebido" desde p_desde (90 dias, se não vier). No máximo 800 pedidos.
create or replace function public.compras_entregas_base(p_pedido_ids uuid[], p_desde date)
returns table (
  pedido_id uuid, numero_pedido text, numero_oc text, status_compra text, empresa text, descricao text,
  cotacao_id uuid, fornecedor text, fornecedor_cadastro_id uuid, cnpj text, valor_pedido numeric,
  nf_digitada text, nf_numero bigint, data_recebimento date, situacao_entrega text, qtd_itens integer, qtd_esperada numeric)
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  with p as (
    select pc.id, pc.numero_pedido, pc.numero_oc, pc.status_compra, pc.empresa, pc.descricao_material, pc.fornecedor, pc.vencedora_id, pc.vencedoras, pc.itens, pc.numero_nf, pc.data_recebimento_real,
           (jsonb_typeof(pc.vencedoras) = 'array' and jsonb_array_length(pc.vencedoras) > 0) as com_lista,
           (case when jsonb_typeof(pc.vencedoras) = 'array' then jsonb_array_length(pc.vencedoras) else 0 end) <= 1 as um_so
      from public.pcp_pedidos_compra pc
     where pc.status_compra in ('Comprado', 'Recebido')
       and case when p_pedido_ids is not null then pc.id = any (p_pedido_ids)
                else (pc.status_compra = 'Comprado' or pc.data_recebimento_real >= coalesce(p_desde, current_date - 90)) end
     order by (pc.status_compra = 'Comprado') desc, pc.data_recebimento_real desc nulls last
     limit 800
  ), v as (
    select p.*,
           case when p.com_lista then nullif(e.value ->> 'cotacao_id', '')::uuid else p.vencedora_id end as cotacao_id,
           case when p.com_lista then e.value -> 'itens' end as pos
      from p
      left join lateral jsonb_array_elements(case when p.com_lista then p.vencedoras else '[null]'::jsonb end) as e(value) on true
  ), w as (
    select v.id, v.numero_pedido, v.numero_oc, v.status_compra, v.empresa, v.descricao_material, v.cotacao_id, v.um_so,
           coalesce(c.fornecedor_nome, ce.fornecedor, v.fornecedor) as fornecedor_nome,
           fo.id as fornecedor_cadastro_id, regexp_replace(coalesce(fo.cnpj_cpf, ''), '[^0-9]', '', 'g') as cnpj,
           c.valor - case when c.frete_tipo = 'pago' then coalesce(c.frete_valor, 0) else 0 end as valor_pedido,
           case when nullif(btrim(coalesce(ce.numero_nf, '')), '') is not null then btrim(ce.numero_nf)
                when v.um_so then nullif(btrim(coalesce(v.numero_nf, '')), '') end as nf_digitada,
           coalesce(ce.data_recebimento_real, case when v.um_so then v.data_recebimento_real::date end) as data_recebimento,
           coalesce(ce.situacao, case when v.status_compra = 'Recebido' then 'recebida' else 'aguardando' end) as situacao_entrega,
           its.qtd_itens, its.qtd_esperada
      from v
      left join public.pcp_cotacoes_fornecedores c on c.id = v.cotacao_id
      left join lateral (select x.fornecedor, x.numero_nf, x.data_recebimento_real, x.situacao from public.compras_entregas x
                          where x.pedido_id = v.id and x.cotacao_id is not distinct from v.cotacao_id order by x.criado_em desc limit 1) ce on true
      left join lateral (select f.id, f.cnpj_cpf from public.compras_fornecedores f
                          where f.id = c.fornecedor_id
                             or (c.fornecedor_id is null and f.nome_norm = public.normalizar_busca(btrim(coalesce(c.fornecedor_nome, ce.fornecedor, v.fornecedor, ''))))
                          limit 1) fo on true
      left join lateral (select count(*)::integer as qtd_itens,
                                sum(coalesce(public.compras_num(it.value ->> 'quantidade_comprada'), public.compras_num(it.value ->> 'quantidade'))) as qtd_esperada
                           from jsonb_array_elements(case when jsonb_typeof(v.itens) = 'array' then v.itens else '[]'::jsonb end) with ordinality as it(value, ord)
                          where v.pos is null or (it.ord - 1)::text in (select jsonb_array_elements_text(v.pos))) its on true
  )
  select w.id, w.numero_pedido, w.numero_oc, w.status_compra, w.empresa, left(coalesce(w.descricao_material, ''), 140),
         w.cotacao_id, w.fornecedor_nome, w.fornecedor_cadastro_id, w.cnpj, w.valor_pedido,
         w.nf_digitada, public.compras_nf_numero(w.nf_digitada), w.data_recebimento, w.situacao_entrega, w.qtd_itens, w.qtd_esperada
    from w
$$;
revoke all on function public.compras_entregas_base(uuid[], date) from public, anon, authenticated;

-- ═══ O veredito de cada entrega. Interna (a conferência e as ligações a chamam). ═══
create or replace function public.compras_conferir_linhas(p_pedido_ids uuid[], p_desde date)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_tol numeric; v_ver boolean := (select public.pode_ver_valores());
begin
  select t.tolerancia_pct into v_tol from public.compras_conferencia_tolerancias t order by t.definida_em desc, t.id desc limit 1;
  v_tol := coalesce(v_tol, 2);
  return coalesce((
    with b as (select * from public.compras_entregas_base(p_pedido_ids, p_desde)),
    lig as (
      select l.id as lig_id, l.pedido_id, l.cotacao_id, l.chave, l.origem, l.ligada_em, l.ligada_por_id,
             n.numero, n.serie, n.emissao_dia, n.emitente_nome, n.empresa as empresa_nota, coalesce(n.qtd_itens, 0) as n_linhas,
             exists (select 1 from public.fiscal_entradas_eventos ev where ev.chave = l.chave and ev.tp_evento = '110111' and (ev.cstat is null or ev.cstat in ('135', '136', '155'))) as cancelada,
             nv.valor_nf, nv.valor_frete,
             (select count(*) from public.compras_entregas_notas o where o.chave = l.chave and o.desligada_em is null) as usos,
             (select u.nome from public.auth_usuarios u where u.id = l.ligada_por_id) as ligada_por
        from public.compras_entregas_notas l
        join public.fiscal_entradas n on n.chave = l.chave
        left join public.fiscal_entradas_valores nv on nv.chave = l.chave
       where l.desligada_em is null and l.pedido_id in (select pedido_id from b)
    ),
    r as (
      select b.*, a.notas, coalesce(a.n_ativas, 0) as n_ativas, coalesce(a.n_validas, 0) as n_validas, coalesce(a.compartilhada, false) as compartilhada,
             a.valor_nota, coalesce(a.valor_nulo, false) as valor_nulo, a.chave_unica, coalesce(a.uma_linha, false) as uma_linha, coalesce(a.empresa_diferente, false) as empresa_diferente
        from b
        left join lateral (
          select jsonb_agg(jsonb_build_object('chave', lig.chave, 'numero', lig.numero, 'serie', lig.serie, 'emissao_dia', lig.emissao_dia, 'emitente_nome', lig.emitente_nome, 'empresa', lig.empresa_nota,
                                              'origem', lig.origem, 'ligada_em', lig.ligada_em, 'ligada_por', lig.ligada_por, 'cancelada', lig.cancelada, 'compartilhada', lig.usos > 1,
                                              'valor_nf', case when v_ver then lig.valor_nf end) order by lig.ligada_em) as notas,
                 count(*)::integer as n_ativas,
                 (count(*) filter (where not lig.cancelada))::integer as n_validas,
                 bool_or(lig.usos > 1) as compartilhada,
                 sum(coalesce(lig.valor_nf, 0) - coalesce(lig.valor_frete, 0)) filter (where not lig.cancelada) as valor_nota,
                 bool_or(lig.valor_nf is null) filter (where not lig.cancelada) as valor_nulo,
                 (array_agg(lig.chave) filter (where not lig.cancelada))[1] as chave_unica,
                 bool_and(lig.n_linhas = 1) filter (where not lig.cancelada) as uma_linha,
                 bool_or(b.empresa is not null and lig.empresa_nota is not null and b.empresa <> lig.empresa_nota) as empresa_diferente
            from lig
           where lig.pedido_id = b.pedido_id and lig.cotacao_id is not distinct from b.cotacao_id
        ) a on true
    ),
    s as (
      select r.*,
             round((r.valor_nota - r.valor_pedido) / nullif(r.valor_pedido, 0) * 100, 2) as dif,
             case when r.qtd_itens = 1 and r.n_validas = 1 and r.uma_linha then (select i.quantidade from public.fiscal_entradas_itens i where i.chave = r.chave_unica and i.n = 1) end as qtd_nota
        from r
    ),
    t as (
      select s.*, case when s.qtd_nota is null or s.qtd_esperada is null then 'nao_conferida'
                       when abs(s.qtd_nota - s.qtd_esperada) < 0.0005 then 'igual' else 'diferente' end as qtd_sit
        from s
    ),
    u as (
      select t.*, case
               when t.n_ativas = 0 then 'sem_nota'
               when t.n_validas = 0 then 'nota_cancelada'
               when t.compartilhada then 'nao_conferivel'
               when t.valor_pedido is null or t.valor_pedido <= 0 or t.valor_nota is null or t.valor_nulo then 'nao_conferivel'
               when abs(t.dif) > v_tol then 'fora'
               when t.qtd_sit = 'diferente' then 'atencao'
               else 'dentro' end as situacao
        from t
    )
    select jsonb_agg(jsonb_build_object(
             'pedido_id', u.pedido_id, 'numero_pedido', u.numero_pedido, 'numero_oc', u.numero_oc, 'status_compra', u.status_compra, 'empresa', u.empresa, 'descricao', u.descricao,
             'cotacao_id', u.cotacao_id, 'fornecedor', u.fornecedor, 'fornecedor_cadastro_id', u.fornecedor_cadastro_id, 'tem_cadastro', u.fornecedor_cadastro_id is not null,
             'nf_digitada', u.nf_digitada, 'nf_numero', u.nf_numero, 'data_recebimento', u.data_recebimento, 'situacao_entrega', u.situacao_entrega,
             'situacao', u.situacao, 'diferenca_pct', case when u.situacao in ('dentro', 'fora', 'atencao') then u.dif end, 'tolerancia_pct', v_tol,
             'valor_pedido', case when v_ver then u.valor_pedido end, 'valor_nota', case when v_ver then u.valor_nota end,
             'qtd_itens', u.qtd_itens, 'qtd_esperada', u.qtd_esperada, 'qtd_nota', u.qtd_nota, 'qtd_situacao', u.qtd_sit,
             'empresa_diferente', u.empresa_diferente, 'notas', coalesce(u.notas, '[]'::jsonb))
           order by u.numero_pedido desc, u.fornecedor)
      from u
  ), '[]'::jsonb);
end;
$$;
revoke all on function public.compras_conferir_linhas(uuid[], date) from public, anon, authenticated;

-- ═══ A leitura da tela: o veredito de cada entrega, a tolerância e se a pessoa vê valores ═══
create or replace function public.compras_conferencia(p_pedido_ids uuid[] default null, p_desde date default null)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  if not (select public.compras_conferencia_pode()) then
    raise exception 'Sem permissão: a conferência das notas é de quem é do Compras, Financeiro, Fiscal ou Logística.' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'tolerancia_pct', coalesce((select t.tolerancia_pct from public.compras_conferencia_tolerancias t order by t.definida_em desc, t.id desc limit 1), 2),
    'ver_valores', (select public.pode_ver_valores()),
    'linhas', public.compras_conferir_linhas(p_pedido_ids, p_desde));
end;
$$;
revoke all on function public.compras_conferencia(uuid[], date) from public, anon;
grant execute on function public.compras_conferencia(uuid[], date) to authenticated;

-- ═══ As notas que podem ser a deste fornecedor (para escolher na janela do recebimento ou ligar depois) ═══
-- Entram as notas do mesmo fornecedor (pelo cadastro ou pelo CNPJ) e as que têm o número que a Logística digitou (essas marcadas "só pelo número" quando o fornecedor não bate).
create or replace function public.compras_notas_candidatas(p_pedido_id uuid, p_cotacao_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  e record; v_tol numeric; v_ver boolean := (select public.pode_ver_valores());
begin
  if not (select public.compras_conferencia_pode()) then
    raise exception 'Sem permissão: a conferência das notas é de quem é do Compras, Financeiro, Fiscal ou Logística.' using errcode = '42501';
  end if;
  select * into e from public.compras_entregas_base(array[p_pedido_id], null) b where b.cotacao_id is not distinct from p_cotacao_id limit 1;
  if not found then
    raise exception 'Não encontrei este pedido ou este fornecedor. Atualize a tela e confira.' using errcode = 'CN011';
  end if;
  v_tol := coalesce((select t.tolerancia_pct from public.compras_conferencia_tolerancias t order by t.definida_em desc, t.id desc limit 1), 2);
  return jsonb_build_object(
    'entrega', jsonb_build_object('numero_pedido', e.numero_pedido, 'fornecedor', e.fornecedor, 'nf_digitada', e.nf_digitada, 'empresa', e.empresa,
                                  'tem_cadastro', e.fornecedor_cadastro_id is not null, 'valor_pedido', case when v_ver then e.valor_pedido end),
    'tolerancia_pct', v_tol,
    'candidatas', coalesce((
      select jsonb_agg(jsonb_build_object('chave', q.chave, 'numero', q.numero, 'serie', q.serie, 'emissao_dia', q.emissao_dia, 'emitente_nome', q.emitente_nome, 'empresa', q.empresa,
                                          'valor_nf', case when v_ver then q.valor end, 'pelo_numero', q.pelo_numero, 'prova_do_fornecedor', q.prova, 'diferenca_pct', q.dif,
                                          'situacao_se_ligar', case when q.dif is null then null when abs(q.dif) > v_tol then 'fora' else 'dentro' end,
                                          'ja_ligada_em', to_jsonb(coalesce(q.ligada_em, '{}'::text[])))
                       order by q.pelo_numero desc, q.prova desc, abs(q.dif) nulls last, q.emissao_dia desc)
        from (
          select * from (
            select n.chave, n.numero, n.serie, n.emissao_dia, n.emitente_nome, n.empresa,
                   coalesce(nv.valor_nf, 0) - coalesce(nv.valor_frete, 0) as valor,
                   (e.nf_numero is not null and n.numero = e.nf_numero) as pelo_numero,
                   ((e.fornecedor_cadastro_id is not null and n.fornecedor_id = e.fornecedor_cadastro_id)
                    or (e.cnpj <> '' and regexp_replace(n.emitente_cnpj, '[^0-9]', '', 'g') = e.cnpj)) as prova,
                   case when nv.valor_nf is not null and e.valor_pedido > 0
                        then round(((nv.valor_nf - coalesce(nv.valor_frete, 0)) - e.valor_pedido) / e.valor_pedido * 100, 2) end as dif,
                   (select array_agg(distinct pc.numero_pedido) from public.compras_entregas_notas l join public.pcp_pedidos_compra pc on pc.id = l.pedido_id
                     where l.chave = n.chave and l.desligada_em is null) as ligada_em
              from public.fiscal_entradas n
              left join public.fiscal_entradas_valores nv on nv.chave = n.chave
             where public.compras_nota_valida(n.chave)
               and not exists (select 1 from public.compras_entregas_notas l where l.chave = n.chave and l.pedido_id = p_pedido_id
                                  and l.cotacao_id is not distinct from p_cotacao_id and l.desligada_em is null)
          ) z where z.prova or z.pelo_numero
          order by z.pelo_numero desc, z.prova desc, abs(z.dif) nulls last, z.emissao_dia desc
          limit 20
        ) q), '[]'::jsonb));
end;
$$;
revoke all on function public.compras_notas_candidatas(uuid, uuid) from public, anon;
grant execute on function public.compras_notas_candidatas(uuid, uuid) to authenticated;

-- ═══ Ligar e desligar à mão ═══
-- p: {acao: 'ligar' | 'desligar', pedido_id, cotacao_id, chave, motivo}. Tudo ou nada. Erros: CN010 faltam dados, CN011 entrega não encontrada, CN012 pedido fora da janela, CN020 nota que não vale,
-- CN021 já ligada, CN030 ligação não encontrada, CN031 motivo curto.
create or replace function public.compras_nota_ligar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_acao text := btrim(coalesce(p ->> 'acao', 'ligar')); v_chave text := btrim(coalesce(p ->> 'chave', '')); v_motivo text := btrim(coalesce(p ->> 'motivo', ''));
  v_pedido uuid; v_cotacao uuid; v_ator uuid; v_agora timestamptz := clock_timestamp();
  e record; n record; v_avisos text[] := '{}'; v_outras integer; r jsonb; v_id uuid;
begin
  if not (select public.compras_conferencia_pode()) then
    raise exception 'Sem permissão: a conferência das notas é de quem é do Compras, Financeiro, Fiscal ou Logística.' using errcode = '42501';
  end if;
  begin
    v_pedido := nullif(p ->> 'pedido_id', '')::uuid; v_cotacao := nullif(p ->> 'cotacao_id', '')::uuid;
  exception when others then v_pedido := null;
  end;
  if v_pedido is null or v_chave = '' or v_acao not in ('ligar', 'desligar') then
    raise exception 'Faltam o pedido ou a nota. Atualize a tela e confira.' using errcode = 'CN010';
  end if;
  select u.id into v_ator from public.auth_usuarios u where u.auth_id = auth.uid();   -- o autor é quem está de fato no computador, não a pessoa do "Ver como"
  if not exists (select 1 from public.pcp_pedidos_compra pc where pc.id = v_pedido and pc.status_compra in ('Comprado', 'Recebido')) then
    raise exception 'Só se liga nota a pedido comprado ou recebido.' using errcode = 'CN012';
  end if;
  select * into e from public.compras_entregas_base(array[v_pedido], null) b where b.cotacao_id is not distinct from v_cotacao limit 1;
  if not found then
    raise exception 'Não encontrei este fornecedor no pedido. Atualize a tela e confira.' using errcode = 'CN011';
  end if;

  if v_acao = 'desligar' then
    if length(v_motivo) < 5 then raise exception 'Diga o motivo de desligar a nota (5 letras ou mais).' using errcode = 'CN031'; end if;
    update public.compras_entregas_notas l
       set desligada_em = v_agora, desligada_por_id = v_ator, desligada_motivo = v_motivo
     where l.pedido_id = v_pedido and l.cotacao_id is not distinct from v_cotacao and l.chave = v_chave and l.desligada_em is null
    returning l.id into v_id;
    if v_id is null then
      raise exception 'Esta nota não está ligada a este fornecedor do pedido. Atualize a tela e confira.' using errcode = 'CN030';
    end if;
  else
    if not public.compras_nota_valida(v_chave) then
      raise exception 'Esta nota não vale para conferir: não está guardada, foi cancelada, não está autorizada ou é remessa de cliente.' using errcode = 'CN020';
    end if;
    if exists (select 1 from public.compras_entregas_notas l where l.pedido_id = v_pedido and l.cotacao_id is not distinct from v_cotacao and l.chave = v_chave and l.desligada_em is null) then
      raise exception 'Esta nota já está ligada a este fornecedor do pedido.' using errcode = 'CN021';
    end if;
    select n2.numero, n2.empresa, n2.fornecedor_id, n2.emitente_cnpj into n from public.fiscal_entradas n2 where n2.chave = v_chave;
    insert into public.compras_entregas_notas (pedido_id, cotacao_id, chave, origem, ligada_por_id) values (v_pedido, v_cotacao, v_chave, 'manual', v_ator);
    if e.empresa is not null and n.empresa is not null and e.empresa <> n.empresa then v_avisos := array_append(v_avisos, 'empresa_diferente'); end if;
    select count(*) into v_outras from public.compras_entregas_notas l where l.chave = v_chave and l.desligada_em is null and not (l.pedido_id = v_pedido and l.cotacao_id is not distinct from v_cotacao);
    if v_outras > 0 then v_avisos := array_append(v_avisos, 'nota_em_outro_pedido'); end if;
    if not ((e.fornecedor_cadastro_id is not null and n.fornecedor_id = e.fornecedor_cadastro_id) or (e.cnpj <> '' and regexp_replace(n.emitente_cnpj, '[^0-9]', '', 'g') = e.cnpj)) then
      v_avisos := array_append(v_avisos, 'fornecedor_nao_confere');
    end if;
  end if;

  select x into r from jsonb_array_elements(public.compras_conferir_linhas(array[v_pedido], null)) x where nullif(x ->> 'cotacao_id', '') is not distinct from v_cotacao::text limit 1;
  return jsonb_build_object('ok', true, 'acao', v_acao, 'avisos', to_jsonb(v_avisos), 'situacao', r ->> 'situacao', 'diferenca_pct', r -> 'diferenca_pct', 'tolerancia_pct', r -> 'tolerancia_pct');
end;
$$;
revoke all on function public.compras_nota_ligar(jsonb) from public, anon;
grant execute on function public.compras_nota_ligar(jsonb) to authenticated;

-- ═══ A ligação sozinha (idempotente): onde a Logística digitou o número e UMA nota do mesmo fornecedor tem esse número ═══
-- Nunca religa o que uma pessoa desligou, nunca escolhe entre duas notas parecidas (conta como ambígua) e nunca liga só pelo número sem o fornecedor bater.
create or replace function public.compras_notas_ligar_sozinhas(p_pedido_ids uuid[] default null, p_desde date default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  b record; v_chaves text[]; v_ligadas integer := 0; v_ambiguas integer := 0; v_avaliadas integer := 0; v_ator uuid;
begin
  if not (select public.compras_conferencia_pode()) then
    raise exception 'Sem permissão: a conferência das notas é de quem é do Compras, Financeiro, Fiscal ou Logística.' using errcode = '42501';
  end if;
  select u.id into v_ator from public.auth_usuarios u where u.auth_id = auth.uid();
  for b in
    select * from public.compras_entregas_base(p_pedido_ids, p_desde) x
     where x.nf_numero is not null
       and not exists (select 1 from public.compras_entregas_notas l where l.pedido_id = x.pedido_id and l.cotacao_id is not distinct from x.cotacao_id and l.desligada_em is null)
  loop
    v_avaliadas := v_avaliadas + 1;
    select coalesce(array_agg(n.chave), '{}') into v_chaves
      from public.fiscal_entradas n
     where n.numero = b.nf_numero and public.compras_nota_valida(n.chave)
       and ((b.fornecedor_cadastro_id is not null and n.fornecedor_id = b.fornecedor_cadastro_id)
            or (b.cnpj <> '' and regexp_replace(n.emitente_cnpj, '[^0-9]', '', 'g') = b.cnpj))
       and not exists (select 1 from public.compras_entregas_notas l where l.pedido_id = b.pedido_id and l.cotacao_id is not distinct from b.cotacao_id and l.chave = n.chave);
    if cardinality(v_chaves) = 1 then
      insert into public.compras_entregas_notas (pedido_id, cotacao_id, chave, origem, ligada_por_id) values (b.pedido_id, b.cotacao_id, v_chaves[1], 'automatica', v_ator) on conflict do nothing;
      v_ligadas := v_ligadas + 1;
    elsif cardinality(v_chaves) > 1 then
      v_ambiguas := v_ambiguas + 1;
    end if;
  end loop;
  return jsonb_build_object('ligadas', v_ligadas, 'ambiguas', v_ambiguas, 'avaliadas', v_avaliadas);
end;
$$;
revoke all on function public.compras_notas_ligar_sozinhas(uuid[], date) from public, anon;
grant execute on function public.compras_notas_ligar_sozinhas(uuid[], date) to authenticated;

-- ═══ A tolerância: ler (com o histórico) e mudar (Admin e gerente do Financeiro, com motivo) ═══
create or replace function public.compras_tolerancia_ler()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  if not (select public.compras_conferencia_pode()) then
    raise exception 'Sem permissão: a conferência das notas é de quem é do Compras, Financeiro, Fiscal ou Logística.' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'atual', (select jsonb_build_object('pct', t.tolerancia_pct, 'motivo', t.motivo, 'em', t.definida_em, 'por', (select u.nome from public.auth_usuarios u where u.id = t.definida_por_id))
                from public.compras_conferencia_tolerancias t order by t.definida_em desc, t.id desc limit 1),
    'historico', coalesce((select jsonb_agg(jsonb_build_object('pct', h.tolerancia_pct, 'motivo', h.motivo, 'em', h.definida_em, 'por', (select u.nome from public.auth_usuarios u where u.id = h.definida_por_id)) order by h.definida_em desc, h.id desc)
                             from (select * from public.compras_conferencia_tolerancias order by definida_em desc, id desc limit 30) h), '[]'::jsonb),
    'pode_alterar', (select public.eh_admin()) or (coalesce((select public.perfil_atual()) ~* '^gerente', false) and (select public.tem_alguma_aba(array['financeiro']))));
end;
$$;
revoke all on function public.compras_tolerancia_ler() from public, anon;
grant execute on function public.compras_tolerancia_ler() to authenticated;

create or replace function public.compras_tolerancia_gravar(p_pct numeric, p_motivo text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_atual numeric; v_ator uuid; v_motivo text := btrim(coalesce(p_motivo, ''));
begin
  if not ((select public.eh_admin()) or (coalesce((select public.perfil_atual()) ~* '^gerente', false) and (select public.tem_alguma_aba(array['financeiro'])))) then
    raise exception 'Só o Admin e os gerentes do Financeiro mudam a tolerância.' using errcode = '42501';
  end if;
  if p_pct is null or p_pct < 0 or p_pct > 50 then
    raise exception 'A tolerância fica entre 0 e 50 por cento.' using errcode = 'CT001';
  end if;
  if length(v_motivo) < 5 then
    raise exception 'Diga o motivo da mudança (5 letras ou mais).' using errcode = 'CT003';
  end if;
  select t.tolerancia_pct into v_atual from public.compras_conferencia_tolerancias t order by t.definida_em desc, t.id desc limit 1;
  if v_atual is not distinct from round(p_pct, 2) then
    raise exception 'Esta já é a tolerância de agora: % por cento.', v_atual using errcode = 'CT002';
  end if;
  select u.id into v_ator from public.auth_usuarios u where u.auth_id = auth.uid();
  insert into public.compras_conferencia_tolerancias (tolerancia_pct, motivo, definida_por_id) values (round(p_pct, 2), v_motivo, v_ator);
  return jsonb_build_object('ok', true, 'antes', v_atual, 'depois', round(p_pct, 2));
end;
$$;
revoke all on function public.compras_tolerancia_gravar(numeric, text) from public, anon;
grant execute on function public.compras_tolerancia_gravar(numeric, text) to authenticated;
