-- Custo de cada entrada, na nossa unidade (09/12/2026, fatia E5 de MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md): para cada item do cadastro, as linhas das notas de entrada que a pessoa
-- JÁ LIGOU a ele no de-para (E4), com o que cada nota cobrou e o fator de conversão da ligação. A conta do custo (preço líquido, IPI, ST, na nossa unidade) é feita no código
-- (FiscalCusto.ts), que é testado à parte: aqui só se entregam as linhas e os números da nota.
-- Decisões:
--  * NENHUMA tabela nova e nenhuma linha gravada: o histórico é LIDO das notas e das ligações. Assim ele acompanha qualquer correção (nota cancelada, ligação desfeita ou trocada
--    de item) sem ficar com cópia velha. Cada linha leva a empresa da nota (a regra "uma operação, dois CNPJ": o custo é da entrada e tem dono).
--  * só entra a linha de produto LIGADO (situação 'ligado'); 'não é item nosso' e 'desligado' ficam de fora, e a nota cancelada ou não autorizada também.
--  * a remessa de cliente (o veículo que chega para adaptar) NUNCA é custo, mesmo ligada: o tipo vale por linha quando a nota mistura tipos.
--  * quem lê: Fiscal, Financeiro e Compras (os mesmos que leem a entrada) e SÓ com "Ver valores", porque o histórico é preço de fornecedor. Quem não pode recebe `pode_ler` ou
--    `ver_valores` falso e nenhuma linha (a tela diz o motivo; nunca "sem compras").
--  * `p_por_item`: 0 = todas as linhas; N = só as N mais novas de cada item em cada empresa (para quem só quer a última entrada).
-- Aqui: UMA FUNÇÃO de leitura. Nenhuma tabela, política, gatilho ou índice é tocado.
-- Para desfazer: fiscal_custo_das_entradas_reverter.sql.

set local lock_timeout = '3s';

create or replace function public.fiscal_custo_das_entradas(p_item_ids uuid[], p_por_item integer default 0)
returns jsonb
language sql
stable
security invoker
set search_path to 'public', 'pg_temp'
as $$
with pode as (
  select (select public.tem_alguma_aba(array['fiscal', 'financeiro', 'compras'])) as ler,
         (select public.pode_ver_valores()) as valores
), canceladas as (
  select distinct chave from public.fiscal_entradas_eventos where tp_evento = '110111' and (cstat is null or cstat in ('135', '136', '155'))
), lig as (
  select l.emitente_cnpj, l.codigo, l.unidade, l.item_id, l.fator
    from public.fiscal_produtos_fornecedor l
   where l.situacao = 'ligado' and l.item_id = any (p_item_ids[1:200])
     and (select ler and valores from pode)
), linhas as (
  select l.item_id, l.fator, e.chave, i.n, e.numero, e.serie, e.emissao_dia, e.empresa, e.emitente_nome as fornecedor, e.emitente_cnpj as cnpj,
         coalesce(t.itens -> (i.n::text) ->> 'tipo', t.tipo) as tipo,
         btrim(coalesce(i.codigo, '')) as codigo, upper(btrim(coalesce(i.unidade, ''))) as unidade, i.descricao, i.quantidade, i.ncm, i.cest, i.cfop, i.origem,
         v.valor_total, v.valor_desconto, v.valor_frete, v.valor_outras, v.valor_ipi, v.valor_st,
         row_number() over (partition by l.item_id, e.empresa order by e.emissao_dia desc nulls last, e.numero desc, i.n desc) as ordem
    from lig l
    join public.fiscal_entradas e on e.emitente_cnpj = l.emitente_cnpj
    join public.fiscal_entradas_itens i on i.chave = e.chave and btrim(coalesce(i.codigo, '')) = l.codigo and upper(btrim(coalesce(i.unidade, ''))) = l.unidade
    join public.fiscal_entradas_itens_valores v on v.chave = i.chave and v.n = i.n
    left join public.fiscal_entradas_tipos t on t.chave = i.chave
   where coalesce(e.autorizada, true)
     and not exists (select 1 from canceladas c where c.chave = e.chave)
     and coalesce(t.itens -> (i.n::text) ->> 'tipo', t.tipo, '') <> 'remessa_cliente'
)
select jsonb_build_object(
  'pode_ler', (select ler from pode),
  'ver_valores', (select valores from pode),
  'linhas', coalesce((select jsonb_agg(to_jsonb(x) - 'ordem' order by x.item_id, x.emissao_dia desc nulls last, x.numero desc, x.n)
                        from linhas x where coalesce(p_por_item, 0) <= 0 or x.ordem <= p_por_item), '[]'::jsonb));
$$;
revoke all on function public.fiscal_custo_das_entradas(uuid[], integer) from public, anon;
grant execute on function public.fiscal_custo_das_entradas(uuid[], integer) to authenticated;
