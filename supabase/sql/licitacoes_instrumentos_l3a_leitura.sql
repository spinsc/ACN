-- Licitações L3a, parte 2 (30/11/2026, PLANO_LICITACOES_CONTRATOS.md): a LEITURA da página do instrumento numa chamada só.
--
-- Por que uma função e não leituras soltas das tabelas: o empenho vem com as linhas (o que ele pede de cada item) e o preço copiado de cada linha, e a linha não sabe de qual
-- instrumento é (só o empenho sabe). Pelo PostgREST isso vira encaixe de tabelas ou uma lista de ids no endereço, que passa do tamanho aceitável numa ata grande (300 itens).
-- A função devolve tudo de uma vez, já só com o que a pessoa pode ver, e a leitura que falha é UM erro (a tela nunca confunde "não li" com "não há empenhos").
--
-- Roda com o direito de quem chama (as políticas valem): sem a aba Licitações as listas voltam vazias; o preço (do item e da linha do empenho) só vem para quem vê valores, e para
-- quem não vê a chave `valor_unitario` nem existe (a tela não confunde "sem preço" com "não posso ver o preço"). `ve_valores` diz qual dos dois casos é.
-- Só lê: nenhuma tabela, política, gatilho ou índice é tocado (por isso não há ensaio de custo). Reverter: licitacoes_instrumentos_l3a_reverter.sql.
set local lock_timeout = '3s';

create or replace function public.licitacao_instrumento_detalhe(p_id uuid)
returns jsonb language sql stable set search_path to 'public', 'pg_temp' as $f$
  with ve as materialized (select (select public.pode_ver_valores()) as v)
  select jsonb_build_object(
    've_valores', (select v from ve),
    'itens', coalesce((
      select jsonb_agg(to_jsonb(i) || case when (select v from ve)
                                           then jsonb_build_object('valor_unitario', (select iv.valor_unitario from public.licitacao_instrumento_itens_valores iv where iv.item_id = i.id))
                                           else '{}'::jsonb end
                       order by i.ordem, i.id)
        from public.licitacao_instrumento_itens i where i.instrumento_id = p_id), '[]'::jsonb),
    'empenhos', coalesce((
      select jsonb_agg(to_jsonb(e) || jsonb_build_object('linhas', coalesce((
                         select jsonb_agg(to_jsonb(x) || case when (select v from ve)
                                                              then jsonb_build_object('valor_unitario', (select ev.valor_unitario from public.licitacao_empenho_itens_valores ev where ev.empenho_item_id = x.id))
                                                              else '{}'::jsonb end
                                          order by x.criado_em, x.id)
                           from public.licitacao_empenho_itens x where x.empenho_id = e.id), '[]'::jsonb))
                       order by e.criado_em desc, e.id)
        from public.licitacao_empenhos e where e.instrumento_id = p_id), '[]'::jsonb)
  )
$f$;
revoke all on function public.licitacao_instrumento_detalhe(uuid) from public, anon;
grant execute on function public.licitacao_instrumento_detalhe(uuid) to authenticated;
