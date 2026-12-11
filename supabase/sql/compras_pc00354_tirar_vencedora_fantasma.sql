-- PC-00354: tira a vencedora "fantasma" da ELETRO PARTS (pedido do Matheus Spinelli em 11/12/2026, com o OK dele para corrigir o pedido real).
--
-- O que aconteceu: em 08/12/2026, às 14:27, o pedido foi dividido (os itens sem cotação foram para o PC-00354-B). A Mesa de Cotações do
-- comprador estava aberta desde antes da divisão e, às 14:32, gravou no PC-00354 uma cotação da ELETRO PARTS (R$ 25,88: par de conectores
-- banana, conector D 4 mm e par de mini garras jacaré) para as posições 14, 15 e 16, que já não existiam no PC-00354 (a lista tem 13 itens,
-- posições 0 a 12). Às 14:34 a mesma cotação foi lançada, certa, no PC-00354-B, que foi comprado e RECEBIDO em 10/12. No PC-00354 a
-- cotação fantasma foi aprovada em 09/12 junto das outras duas, então o pedido somava R$ 97,13 (R$ 25,88 a mais, os mesmos do -B), tinha
-- uma entrega que nunca chega (ELETRO PARTS, posições 14 a 16) e nunca poderia fechar como "Recebido".
--
-- O que esta correção faz (tudo ou nada; confere o estado de antes e para se algo não bate):
--  1. tira a cotação 7441e711… da lista de vencedoras (a cotação fica guardada, só deixa de ser vencedora); o gatilho
--     `pedido_compra_desviar_valores` tira o valor dela de `pcp_pedidos_compra_valores.vencedoras_valores`;
--  2. `vencedora_id` passa a ser a cotação certa da ELETRO PARTS (abb5ac9a…), o fornecedor do pedido vira "ELETRO PARTS + YAMA ELETRONICOS"
--     e o valor da compra volta a R$ 71,25 (R$ 21,00 + R$ 50,25);
--  3. o pagamento ao fornecedor (`pcp_pedidos_faturamento`, ainda "aguardando_recebimento") fica com o mesmo fornecedor e o mesmo valor;
--  4. apaga a entrega da ELETRO PARTS das posições 14, 15 e 16 (nunca recebida, sem nota ligada; a tabela não tem situação "cancelada").
--     A cópia da linha está no arquivo de reversão;
--  5. deixa uma linha no histórico do pedido, em nome do Matheus Spinelli.
-- Não mexe: nas outras duas entregas, nas cotações, no PC-00354-B, nos avisos de coleta atrasada já enviados (são da coleta real da ELETRO PARTS e da YAMA).
-- Reverter: compras_pc00354_tirar_vencedora_fantasma_reverter.sql

do $$
declare
  pid constant uuid := 'cc8d218c-4c06-44d4-84cd-82efb8316daa';
  fantasma constant text := '7441e711-0f23-4ee6-b3ed-7b3904fcb09b';
  certa constant uuid := 'abb5ac9a-74f5-4109-a66c-9bf2e8bcb824';
  ped public.pcp_pedidos_compra%rowtype;
  val public.pcp_pedidos_compra_valores%rowtype;
  ent public.compras_entregas%rowtype;
  n int;
begin
  select * into ped from public.pcp_pedidos_compra where id = pid for update;
  if ped.numero_pedido is distinct from 'PC-00354' or ped.status_compra <> 'Comprado' or ped.vencedora_id::text <> fantasma
     or jsonb_array_length(ped.vencedoras) <> 3 or jsonb_array_length(ped.itens) <> 13 then
    raise exception 'O PC-00354 não está como na conferência (status %, vencedora %, % vencedoras, % itens). Nada foi alterado.',
      ped.status_compra, ped.vencedora_id, jsonb_array_length(ped.vencedoras), jsonb_array_length(ped.itens);
  end if;
  select * into val from public.pcp_pedidos_compra_valores where pedido_id = pid;
  if val.valor_compra <> 97.13 or (val.vencedoras_valores ->> fantasma)::numeric <> 25.88 then
    raise exception 'O valor do PC-00354 não é o da conferência (%). Nada foi alterado.', val.valor_compra;
  end if;
  select * into ent from public.compras_entregas where pedido_id = pid and cotacao_id::text = fantasma;
  if not found or ent.situacao <> 'aguardando' or ent.recebida_em is not null or ent.itens <> '[14,15,16]'::jsonb then
    raise exception 'A entrega fantasma não está como na conferência. Nada foi alterado.';
  end if;
  if exists (select 1 from public.compras_entregas_notas where pedido_id = pid and cotacao_id::text = fantasma and desligada_em is null) then
    raise exception 'A entrega fantasma tem nota ligada. Nada foi alterado.';
  end if;

  -- 1 e 2: o pedido (o gatilho leva o valor para pcp_pedidos_compra_valores e tira o da vencedora que saiu)
  update public.pcp_pedidos_compra set
      vencedoras = (select jsonb_agg(v order by o) from jsonb_array_elements(ped.vencedoras) with ordinality t(v, o) where v ->> 'cotacao_id' <> fantasma),
      vencedora_id = certa,
      fornecedor = 'ELETRO PARTS + YAMA ELETRONICOS',
      valor_compra = 71.25
   where id = pid;
  get diagnostics n = row_count; if n <> 1 then raise exception 'pedido: % linhas', n; end if;

  -- 3: o pagamento ao fornecedor (o valor vai para pcp_pedidos_faturamento_valores pelo gatilho)
  update public.pcp_pedidos_faturamento set fornecedor = 'ELETRO PARTS + YAMA ELETRONICOS', valor = 71.25
   where pedido_id = pid and status_faturamento = 'aguardando_recebimento';
  get diagnostics n = row_count; if n <> 1 then raise exception 'pagamento: % linhas', n; end if;

  -- 4: a entrega que nunca chega
  delete from public.compras_entregas where id = ent.id;
  get diagnostics n = row_count; if n <> 1 then raise exception 'entrega: % linhas', n; end if;

  -- 5: o histórico
  insert into public.pcp_pedidos_compra_historico (pedido_id, tipo, status_de, status_para, motivo, dados, usuario_email, usuario_nome)
  values (pid, 'escolha_cotacao', null, null,
    'Correção: a cotação de ELETRO PARTS de R$ 25,88 (par de conectores banana, conector D 4 mm e par de mini garras jacaré) deixou de ser vencedora. '
    || 'Ela foi lançada em 08/12 para itens que já tinham saído deste pedido para o PC-00354-B (comprado e recebido por lá). '
    || 'Saiu também a entrega dela, que nunca chegaria. Valor da compra: R$ 97,13 → R$ 71,25.',
    jsonb_build_object('correcao', '11/12/2026', 'cotacao_tirada', fantasma, 'entrega_removida', to_jsonb(ent),
                       'valor_antes', 97.13, 'valor_depois', 71.25, 'vencedora_id_antes', fantasma, 'vencedora_id_depois', certa),
    'matheus.cspinelli@gmail.com', 'MATHEUS SPINELLI');

  -- conferência do que ficou
  select * into val from public.pcp_pedidos_compra_valores where pedido_id = pid;
  if val.valor_compra <> 71.25 or val.vencedoras_valores ? fantasma then
    raise exception 'Depois da correção o valor ficou % e as vencedoras %; nada foi alterado.', val.valor_compra, val.vencedoras_valores;
  end if;
  if (select v.valor from public.pcp_pedidos_faturamento f join public.pcp_pedidos_faturamento_valores v on v.faturamento_id = f.id where f.pedido_id = pid) <> 71.25 then
    raise exception 'O valor do pagamento não ficou R$ 71,25; nada foi alterado.';
  end if;
end $$;
