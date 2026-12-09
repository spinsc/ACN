-- De-para do produto das notas de entrada (09/12/2026, fatia E4 de MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md): o produto do FORNECEDOR (CNPJ + código dele + unidade em que ele vende)
-- passa a apontar para um ITEM nosso, com o fator de conversão (1 cento = 100 unidades). Decisões do desenho aprovado pelo Matheus:
--  * a primeira ligação é SEMPRE de uma pessoa (o sistema só sugere) e depois vale sozinha para as notas seguintes, porque a leitura casa pelo CNPJ + código + unidade;
--  * "não é item nosso" também é resposta, para o produto sair da fila;
--  * nada daqui mexe no cadastro de itens, no estoque, no custo nem cria conta a pagar.
-- A chave leva a UNIDADE porque o fator depende dela: o mesmo código vendido em caixa é outra linha. A ligação não separa por CNPJ nosso (o cadastro de itens é um só).
-- Quem lê: os mesmos das notas de entrada. Quem liga: Fiscal, Financeiro e Compras, só pela função (a tabela não tem política de gravação), que guarda o histórico do que havia antes.
-- Aqui: UMA TABELA NOVA e DUAS FUNÇÕES. Nenhuma linha existente muda.
-- Para desfazer: fiscal_produtos_fornecedor_reverter.sql (APAGA as ligações feitas: só com o OK do usuário).

set local lock_timeout = '3s';

create table if not exists public.fiscal_produtos_fornecedor (
  id uuid primary key default gen_random_uuid(),
  emitente_cnpj text not null check (emitente_cnpj ~ '^[0-9]{11,14}$'),
  codigo text not null check (codigo <> '' and length(codigo) <= 60),
  unidade text not null default '' check (length(unidade) <= 10),          -- como o fornecedor escreve, em maiúsculas
  descricao text,                                                           -- como a nota escrevia quando a pessoa respondeu (para avisar se mudar)
  situacao text not null check (situacao in ('ligado', 'nao_e_item', 'desligado')),
  item_id uuid references public.cadastro_itens(id) on delete cascade,      -- item apagado: o produto volta para a fila
  fator numeric(14,6) check (fator is null or fator > 0),                   -- 1 unidade do fornecedor = `fator` unidades do item
  ligado_em timestamptz not null default clock_timestamp(),
  ligado_por_id uuid,                                                       -- auth_usuarios.id (pessoa é o ID)
  historico jsonb not null default '[]'::jsonb,
  unique (emitente_cnpj, codigo, unidade),
  check (case when situacao = 'ligado' then item_id is not null and fator is not null else item_id is null and fator is null end)
);

alter table public.fiscal_produtos_fornecedor enable row level security;
revoke all on public.fiscal_produtos_fornecedor from anon, public;
revoke insert, update, delete, truncate on public.fiscal_produtos_fornecedor from authenticated;

drop policy if exists etapa17_le on public.fiscal_produtos_fornecedor;
create policy etapa17_le on public.fiscal_produtos_fornecedor for select to authenticated
  using ((select public.tem_alguma_aba(array['fiscal','financeiro','compras','logistica'])));

-- ── A leitura: os produtos que as notas guardadas trazem, as ligações e o que já se comprou de cada fornecedor, numa resposta só ──
-- security invoker: as regras por linha valem (quem não vê valores recebe o valor vazio).
create or replace function public.fiscal_produtos_das_notas()
returns jsonb
language sql
stable
security invoker
set search_path to 'public', 'pg_temp'
as $$
with canceladas as (
  select distinct chave from public.fiscal_entradas_eventos where tp_evento = '110111' and (cstat is null or cstat in ('135', '136', '155'))
), linhas as (
  select e.emitente_cnpj as cnpj, e.emitente_nome as fornecedor, e.numero, e.emissao_dia, i.chave, i.n,
         btrim(coalesce(i.codigo, '')) as codigo, upper(btrim(coalesce(i.unidade, ''))) as unidade, i.descricao, i.ncm, i.quantidade, v.valor_total,
         coalesce(t.itens -> (i.n::text) ->> 'tipo', t.tipo) as tipo
    from public.fiscal_entradas_itens i
    join public.fiscal_entradas e on e.chave = i.chave
    left join public.fiscal_entradas_itens_valores v on v.chave = i.chave and v.n = i.n
    left join public.fiscal_entradas_tipos t on t.chave = i.chave
   where coalesce(e.autorizada, true) and not exists (select 1 from canceladas c where c.chave = i.chave)
), produtos as (
  select cnpj, codigo, unidade,
         (array_agg(fornecedor order by emissao_dia desc nulls last, numero desc))[1] as fornecedor,
         (array_agg(descricao order by emissao_dia desc nulls last, numero desc, n))[1] as descricao,
         (array_agg(ncm order by emissao_dia desc nulls last, numero desc, n))[1] as ncm,
         (array_agg(quantidade order by emissao_dia desc nulls last, numero desc, n))[1] as ultima_quantidade,
         count(distinct chave) as notas,
         (array_agg(distinct numero order by numero desc))[1:8] as numeros,
         sum(quantidade) as quantidade,
         sum(valor_total) as valor,
         max(emissao_dia) as ultima,
         case when bool_or(tipo in ('industrializacao', 'revenda')) then 'material'
              when bool_or(tipo in ('uso_consumo', 'ativo', 'outra')) then 'outros'
              when bool_or(tipo = 'remessa_cliente') then 'remessa'
              else 'sem_tipo' end as grupo
    from linhas
   where codigo <> ''
   group by cnpj, codigo, unidade
), forn as (
  select regexp_replace(coalesce(f.cnpj_cpf, ''), '\D', '', 'g') as cnpj, lower(btrim(f.nome)) as nome
    from public.compras_fornecedores f
   where regexp_replace(coalesce(f.cnpj_cpf, ''), '\D', '', 'g') in (select cnpj from produtos)
), compras as (
  -- o que este fornecedor entrega: pela entrega dele (as posições dos itens) ou, no pedido sem linhas de entrega, o pedido inteiro
  select f.cnpj, p.numero_pedido, el.v ->> 'item_id' as item_id, coalesce(nullif(en.numero_nf, ''), p.numero_nf, '') as nfs
    from forn f
    join public.compras_entregas en on lower(btrim(en.fornecedor)) = f.nome
    join public.pcp_pedidos_compra p on p.id = en.pedido_id
   cross join lateral jsonb_array_elements(case when jsonb_typeof(p.itens) = 'array' then p.itens else '[]'::jsonb end) with ordinality el(v, ord)
   where coalesce(p.status_compra, '') <> 'Cancelado'
     and (en.itens is null or jsonb_typeof(en.itens) <> 'array' or en.itens = '[]'::jsonb or en.itens @> to_jsonb(el.ord - 1))
  union
  select f.cnpj, p.numero_pedido, el.v ->> 'item_id', coalesce(p.numero_nf, '')
    from forn f
    join public.pcp_pedidos_compra p on lower(btrim(p.fornecedor)) = f.nome
   cross join lateral jsonb_array_elements(case when jsonb_typeof(p.itens) = 'array' then p.itens else '[]'::jsonb end) el(v)
   where coalesce(p.status_compra, '') <> 'Cancelado'
     and not exists (select 1 from public.compras_entregas en where en.pedido_id = p.id)
), pedidos as (
  select c.cnpj, c.item_id, c.numero_pedido as pedido,
         coalesce(jsonb_agg(distinct ltrim(x.nf, '0')) filter (where length(ltrim(x.nf, '0')) >= 2), '[]'::jsonb) as nfs
    from compras c
    left join lateral regexp_split_to_table(c.nfs, '[^0-9]+') as x(nf) on true
   where coalesce(c.item_id, '') <> ''
   group by c.cnpj, c.item_id, c.numero_pedido
), ligacoes as (
  select l.emitente_cnpj as cnpj, l.codigo, l.unidade, l.situacao, l.item_id, l.fator, l.descricao, l.ligado_em, u.nome as quem,
         ci.codigo as item_codigo, ci.nome as item_nome, ci.unidade as item_unidade, ci.ativo as item_ativo
    from public.fiscal_produtos_fornecedor l
    left join public.cadastro_itens ci on ci.id = l.item_id
    left join public.auth_usuarios u on u.id = l.ligado_por_id
)
select jsonb_build_object(
  'produtos', coalesce((select jsonb_agg(to_jsonb(x) order by x.cnpj, x.codigo, x.unidade) from produtos x), '[]'::jsonb),
  'ligacoes', coalesce((select jsonb_agg(to_jsonb(x) order by x.cnpj, x.codigo, x.unidade) from ligacoes x), '[]'::jsonb),
  'pedidos', coalesce((select jsonb_agg(to_jsonb(x) order by x.cnpj, x.pedido, x.item_id) from pedidos x), '[]'::jsonb));
$$;
revoke all on function public.fiscal_produtos_das_notas() from public, anon;
grant execute on function public.fiscal_produtos_das_notas() to authenticated;

-- ── A porta de gravação ──
-- p: {cnpj, codigo, unidade, situacao: 'ligado'|'nao_e_item'|'desligado', item_id, fator, antes}. `antes` = o `ligado_em` que a tela leu (vazio quando não havia resposta).
create or replace function public.fiscal_produto_ligar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_cnpj text := regexp_replace(coalesce(p->>'cnpj', ''), '\D', '', 'g');
  v_codigo text := btrim(coalesce(p->>'codigo', ''));
  v_unidade text := upper(btrim(coalesce(p->>'unidade', '')));
  v_situacao text := coalesce(p->>'situacao', '');
  v_antes timestamptz := nullif(p->>'antes', '')::timestamptz;
  v_item uuid; v_fator numeric; v_desc text; v_ator uuid; v_ha boolean; v_agora timestamptz := clock_timestamp();
  v_atual public.fiscal_produtos_fornecedor%rowtype;
begin
  if not (select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])) then
    raise exception 'Sem permissão: quem liga o produto ao item é o Fiscal, o Financeiro ou o Compras.' using errcode = '42501';
  end if;
  if v_situacao not in ('ligado', 'nao_e_item', 'desligado') then
    raise exception 'Resposta desconhecida para o produto.' using errcode = 'LP004';
  end if;
  -- só as notas que valem, como na leitura: nota cancelada não dá a descrição nem sustenta o produto
  select (array_agg(i.descricao order by e.emissao_dia desc nulls last, e.numero desc, i.n))[1] into v_desc
    from public.fiscal_entradas_itens i join public.fiscal_entradas e on e.chave = i.chave
   where e.emitente_cnpj = v_cnpj and btrim(coalesce(i.codigo, '')) = v_codigo and upper(btrim(coalesce(i.unidade, ''))) = v_unidade and coalesce(e.autorizada, true)
     and not exists (select 1 from public.fiscal_entradas_eventos c where c.chave = i.chave and c.tp_evento = '110111' and (c.cstat is null or c.cstat in ('135', '136', '155')))
  having count(*) > 0;
  if not found or v_codigo = '' then
    raise exception 'Nenhuma nota guardada traz este produto deste fornecedor. Atualize a lista.' using errcode = 'LP003';
  end if;

  if v_situacao = 'ligado' then
    begin
      v_item := nullif(p->>'item_id', '')::uuid;
    exception when others then v_item := null;
    end;
    if v_item is null or not exists (select 1 from public.cadastro_itens c where c.id = v_item and coalesce(c.ativo, true) and not coalesce(c.eh_conjunto_instalacao, false)) then
      raise exception 'Escolha um item ativo do cadastro (o Conjunto Elétrico não é material comprado).' using errcode = 'LP005';
    end if;
    begin
      v_fator := round((p->>'fator')::numeric, 6);
    exception when others then v_fator := null;
    end;
    if v_fator is null or v_fator <= 0 or v_fator >= 10000000 then
      raise exception 'Diga quantas unidades do nosso item vêm em 1 unidade do fornecedor.' using errcode = 'LP006';
    end if;
  end if;

  select u.id into v_ator from public.auth_usuarios u where u.auth_id = auth.uid();   -- o autor é quem está de fato no computador, não a pessoa do "Ver como"
  select * into v_atual from public.fiscal_produtos_fornecedor f where f.emitente_cnpj = v_cnpj and f.codigo = v_codigo and f.unidade = v_unidade for update;
  v_ha := found;
  if (v_ha and v_atual.ligado_em is distinct from v_antes) or (not v_ha and v_antes is not null) then
    raise exception 'Outra pessoa mudou este produto. Atualize a lista e confira.' using errcode = 'LP002';
  end if;

  if v_ha then
    update public.fiscal_produtos_fornecedor set situacao = v_situacao, item_id = v_item, fator = v_fator, descricao = v_desc, ligado_em = v_agora, ligado_por_id = v_ator,
      historico = v_atual.historico || jsonb_build_object('situacao', v_atual.situacao, 'item_id', v_atual.item_id, 'fator', v_atual.fator, 'em', v_atual.ligado_em, 'por', v_atual.ligado_por_id)
     where id = v_atual.id;
  else
    if v_situacao = 'desligado' then
      raise exception 'Este produto não tem resposta para desfazer.' using errcode = 'LP002';
    end if;
    begin
      insert into public.fiscal_produtos_fornecedor (emitente_cnpj, codigo, unidade, descricao, situacao, item_id, fator, ligado_em, ligado_por_id)
      values (v_cnpj, v_codigo, v_unidade, v_desc, v_situacao, v_item, v_fator, v_agora, v_ator);
    exception when unique_violation then
      raise exception 'Outra pessoa mudou este produto. Atualize a lista e confira.' using errcode = 'LP002';
    end;
  end if;
  return jsonb_build_object('situacao', v_situacao, 'ligado_em', v_agora);
end;
$$;
revoke all on function public.fiscal_produto_ligar(jsonb) from public, anon;
grant execute on function public.fiscal_produto_ligar(jsonb) to authenticated;
