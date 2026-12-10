-- Recebimentos antigos no histórico da requisição do Compras (10/12/2026).
--
-- Pedido do Matheus em 10/12/2026: quem recebeu tem de aparecer no histórico da requisição, para controle. O código passou a gravar a linha a cada
-- recebimento (commit c9a8c84, RecebimentoNoHistorico.ts), e o Matheus pediu para preencher também os pedidos já recebidos que ficaram sem ela:
-- até aqui só o arrastar do Compras para "Recebido" escrevia a linha; pela Logística nada entrava.
--
-- O que entra: UMA linha por recebimento, só nos pedidos "Recebido" que não têm nenhuma linha "→ Recebido" no histórico.
--   • pedido com entregas por fornecedor (compras_entregas): uma linha por entrega recebida, com quem recebeu (recebida_por), a hora (recebida_em),
--     o fornecedor, a NF, o dia e a quantidade; a última entrega fecha o pedido (Comprado → Recebido) e as de antes ficam Comprado → Comprado,
--     com os fornecedores que ainda faltavam;
--   • pedido sem entregas (recebido antes de 17/11/2026, um fornecedor só): a linha sai do comprovante da Logística (logistica_manifestos, tipo Recebimento):
--     quem o registrou, a hora (data_criacao), o fornecedor, a NF, o dia e a quantidade.
-- Quem recebeu é o nome ATUAL do usuário, achado pelo e-mail; sem usuário, o nome escrito no comprovante. 3 pedidos "Recebido" não têm nem entrega
-- nem comprovante: ficam de fora (não há de onde tirar o nome).
-- A linha leva a hora real do recebimento (criado_em) e diz no texto que foi acrescentada depois, por Matheus Spinelli (regra de autoria do CLAUDE.md).
-- O gatilho do histórico marca o pedido como "movimentado agora" (ultima_movimentacao_em); a data de antes é recolocada no fim, para nenhum alerta mudar.
-- Rodar de novo não duplica (o pedido que já tem a linha "→ Recebido" sai do alvo). Desfazer: compras_historico_recebimentos_antigos_reverter.sql.
--
-- APLICADO em 10/12/2026, com o OK do Matheus, depois de ele ver a conferência: 182 linhas em 167 pedidos (Jairo Borges 168, Luiz Albanez 11,
-- Matheus Spinelli 3), todas com nome e com o ID da pessoa; as duas travas do bloco passaram (o número de linhas bateu e nenhum pedido mudou além do
-- histórico: o md5 dos 167 pedidos foi o mesmo antes e depois). Ficaram sem a linha só os 3 pedidos sem entrega nem comprovante.
--
-- Como rodar: as duas partes numa chamada só (a visão é temporária, vive na sessão).
--   PARTE 1 (conferir, só lê): o "create temp view" + o select de conferência.
--   PARTE 2 (gravar): o "create temp view" + o bloco "do".

create or replace temp view _recebimentos_antigos as
with alvo as (
  select p.id
  from public.pcp_pedidos_compra p
  where p.status_compra = 'Recebido'
    and not exists (select 1 from public.pcp_pedidos_compra_historico h where h.pedido_id = p.id and h.status_para = 'Recebido')
),
pelas_entregas as (
  select e.pedido_id, e.id as origem_id, 'compras_entregas'::text as origem,
         coalesce(e.recebida_em, e.data_recebimento_real::timestamp + interval '12 hours') as quando,
         lower(nullif(btrim(e.recebida_por), '')) as email, u.nome as nome_pelo_email, null::text as nome_escrito,
         nullif(btrim(e.fornecedor), '') as fornecedor, nullif(btrim(e.numero_nf), '') as nf,
         e.data_recebimento_real as dia, e.quantidade_recebida::text as qtd
  from public.compras_entregas e
  join alvo a on a.id = e.pedido_id
  left join public.auth_usuarios u on lower(u.email) = lower(btrim(e.recebida_por))
  where e.situacao = 'recebida'
),
pelos_comprovantes as (
  select m.pedido_compra_id, m.id, 'logistica_manifestos'::text, m.data_criacao,
         lower(nullif(btrim(m.criado_por), '')), u.nome, nullif(btrim(m.criado_por_nome), ''),
         nullif(nullif(btrim(m.remetente), ''), 'Fornecedor'), nullif(btrim(m.nf_referencia), ''),
         m.data, nullif(btrim(m.quantidade), '')
  from public.logistica_manifestos m
  join alvo a on a.id = m.pedido_compra_id
  left join public.auth_usuarios u on lower(u.email) = lower(btrim(m.criado_por))
  where m.tipo = 'Recebimento'
    and not exists (select 1 from public.compras_entregas e where e.pedido_id = a.id)
),
todas as (
  select * from pelas_entregas
  union all
  select * from pelos_comprovantes
),
ordem as (
  select t.*,
    row_number() over (partition by t.pedido_id order by t.quando desc, t.origem_id desc) as de_tras,
    count(*) over (partition by t.pedido_id) as quantas,
    (select jsonb_agg(coalesce(t2.fornecedor, 'fornecedor sem nome') order by t2.quando)
       from todas t2 where t2.pedido_id = t.pedido_id and t2.quando > t.quando) as faltavam
  from todas t
),
com_texto as (
  select o.*,
    coalesce(o.nome_pelo_email, o.nome_escrito) as nome,
    -- quantidade no jeito brasileiro (1.250,5); texto que não é número fica como está
    case when o.qtd ~ '^\d+(\.\d+)?$'
      then replace(replace(replace(rtrim(to_char(o.qtd::numeric, 'FM999,999,990.999'), '.'), ',', '#'), '.', ','), '#', '.')
      else o.qtd end as qtd_br
  from ordem o
)
select
  c.pedido_id,
  case when c.de_tras = 1 then 'avanco' else 'recebimento' end as tipo,
  'Comprado'::text as status_de,
  case when c.de_tras = 1 then 'Recebido' else 'Comprado' end as status_para,
  'Recebido por ' || coalesce(c.nome, c.email, 'não identificado')
    || coalesce(nullif(' — ' || concat_ws(', ', 'fornecedor ' || c.fornecedor, 'NF ' || c.nf, 'chegada em ' || to_char(c.dia, 'DD/MM/YYYY'), 'quantidade ' || c.qtd_br), ' — '), '')
    || '. Conferido.'
    || case
         when c.de_tras = 1 and c.quantas > 1 then ' Era o último fornecedor: todos foram recebidos.'
         when c.de_tras > 1 then coalesce(' Ainda faltam: ' || (select string_agg(x, ', ') from jsonb_array_elements_text(c.faltavam) x) || '.', '') || ' A compra continua em Comprado.'
         else '' end
    || ' (Linha acrescentada ao histórico em 10/12/2026 por Matheus Spinelli, a partir do registro do recebimento.)' as motivo,
  jsonb_build_object(
    'recebido_por', c.nome, 'recebido_por_email', c.email, 'fornecedor', c.fornecedor, 'numero_nf', c.nf,
    'data_recebimento', c.dia, 'quantidade', c.qtd, 'conferido', true, 'faltam', coalesce(c.faltavam, '[]'::jsonb),
    'caminho', 'preenchimento_10_12_2026', 'origem', c.origem, 'origem_id', c.origem_id, 'preenchido_por', 'Matheus Spinelli'
  ) as dados,
  c.email as usuario_email,
  c.nome as usuario_nome,
  c.quando as criado_em
from com_texto c;

-- ── PARTE 1: conferir (só lê) ─────────────────────────────────────────────────
-- select count(*) as linhas, count(distinct pedido_id) as pedidos,
--        count(*) filter (where tipo = 'avanco') as fecham_o_pedido, count(*) filter (where usuario_nome is null) as sem_nome
-- from _recebimentos_antigos;

-- ── PARTE 2: gravar ───────────────────────────────────────────────────────────
-- do $$
-- declare n_ins int; n_ped int;
-- begin
--   create temp table _movimentacao_antes on commit drop as
--     select p.id, p.ultima_movimentacao_em from public.pcp_pedidos_compra p where p.id in (select pedido_id from _recebimentos_antigos);
--   insert into public.pcp_pedidos_compra_historico (pedido_id, tipo, status_de, status_para, motivo, dados, usuario_email, usuario_nome, criado_em)
--     select r.pedido_id, r.tipo, r.status_de, r.status_para, r.motivo, r.dados, r.usuario_email, r.usuario_nome, r.criado_em
--     from _recebimentos_antigos r
--     where not exists (select 1 from public.pcp_pedidos_compra_historico h where h.dados ->> 'origem_id' = r.dados ->> 'origem_id');
--   get diagnostics n_ins = row_count;
--   -- o gatilho do histórico pôs "agora" na última movimentação: volta a data de antes (o gatilho do pedido só a troca quando outra coluna muda)
--   update public.pcp_pedidos_compra p set ultima_movimentacao_em = a.ultima_movimentacao_em
--     from _movimentacao_antes a where p.id = a.id and p.ultima_movimentacao_em is distinct from a.ultima_movimentacao_em;
--   get diagnostics n_ped = row_count;
--   raise notice 'linhas no histórico: %, pedidos com a movimentação recolocada: %', n_ins, n_ped;
-- end $$;
