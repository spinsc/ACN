-- 10/12/2026, pedido do Matheus Spinelli: o PC-00274 (OC-2026-0202, fornecedor FJS) foi dado como recebido
-- por engano pelo Jairo Borges em 02/12/2026 (NF "229 serie 1", 6 unidades). O material ainda não chegou:
-- o pedido volta a "Comprado" e reaparece na Logística em "Aguardando Recebimento".
--
-- Escolha do Matheus ("Desfazer e anotar"):
--   • pedido: "Recebido" → "Comprado", sem NF, dia, quantidade recebida nem data de conclusão;
--     NÃO conta como reprocesso do Compras (o erro foi do lançamento do recebimento);
--   • entrega do fornecedor (compras_entregas): volta a "aguardando", sem quem recebeu, NF, dia e quantidade;
--   • pagamento no Financeiro (pcp_pedidos_faturamento): volta a "aguardando_recebimento" (não estava pago nem conciliado);
--   • o registro de Recebimento do Jairo no histórico da Logística NÃO é apagado: ganha a anotação de desfeito;
--   • uma linha "Reprocesso" (tipo retorno) no histórico da requisição, em nome de MATHEUS SPINELLI,
--     com o estado de antes em dados.antes (é o que permite refazer).
-- Conferido antes: nada entrou no estoque, nenhuma nota de entrada ligada, nenhuma chegada de item, nenhuma conciliação.
-- Só grava se o pedido ainda está "Recebido" e a entrega ainda "recebida"; senão para com erro e nada muda.

do $$
declare
  v_pedido uuid := '1722bf61-cc62-462c-8cc0-88c4c474fda2';
  v_entrega uuid := '2882e606-8512-4a10-898e-634908dca76a';
  v_manifesto uuid := '7cca6c8b-b478-4b82-a8dc-17917dd34aab';
  v_antes jsonb;
  n int;
begin
  select jsonb_build_object(
           'pedido', (select jsonb_build_object('status_compra', p.status_compra, 'numero_nf', p.numero_nf,
                        'data_recebimento_real', p.data_recebimento_real, 'quantidade_recebida', p.quantidade_recebida,
                        'tem_divergencia', p.tem_divergencia, 'data_conclusao', p.data_conclusao)
                      from public.pcp_pedidos_compra p where p.id = v_pedido),
           'entrega', (select jsonb_build_object('situacao', e.situacao, 'recebida_em', e.recebida_em, 'recebida_por', e.recebida_por,
                        'recebida_por_pessoa_id', e.recebida_por_pessoa_id, 'numero_nf', e.numero_nf,
                        'quantidade_recebida', e.quantidade_recebida, 'data_recebimento_real', e.data_recebimento_real)
                      from public.compras_entregas e where e.id = v_entrega),
           'faturamento', (select jsonb_build_object('status_faturamento', f.status_faturamento, 'recebimento_confirmado', f.recebimento_confirmado,
                        'recebimento_confirmado_em', f.recebimento_confirmado_em)
                      from public.pcp_pedidos_faturamento f where f.pedido_id = v_pedido),
           'manifesto', (select jsonb_build_object('id', m.id, 'descricao', m.descricao, 'observacoes', m.observacoes)
                      from public.logistica_manifestos m where m.id = v_manifesto))
    into v_antes;

  update public.pcp_pedidos_compra
     set status_compra = 'Comprado', data_conclusao = null, numero_nf = null,
         data_recebimento_real = null, quantidade_recebida = null, tem_divergencia = false
   where id = v_pedido and status_compra = 'Recebido';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'PC-00274 não está mais "Recebido" (% linhas). Nada foi alterado.', n; end if;

  update public.compras_entregas
     set situacao = 'aguardando', recebida_em = null, recebida_por = null, recebida_por_pessoa_id = null,
         numero_nf = null, quantidade_recebida = null, data_recebimento_real = null
   where id = v_entrega and pedido_id = v_pedido and situacao = 'recebida';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'A entrega da FJS não está mais "recebida" (% linhas). Nada foi alterado.', n; end if;

  update public.pcp_pedidos_faturamento
     set status_faturamento = 'aguardando_recebimento', recebimento_confirmado = false, recebimento_confirmado_em = null
   where pedido_id = v_pedido and data_pagamento is null and status_faturamento = 'liberado';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'O pagamento do PC-00274 não está mais "liberado" sem pagamento (% linhas). Nada foi alterado.', n; end if;

  update public.logistica_manifestos
     set descricao = '[DESFEITO — lançado por engano] ' || coalesce(descricao, ''),
         observacoes = 'RECEBIMENTO DESFEITO em 10/12/2026 por MATHEUS SPINELLI: lançado por engano em 02/12/2026, o material ainda não chegou. O pedido PC-00274 voltou a aguardar o recebimento.'
                       || coalesce(' Anotação anterior: ' || observacoes, ''),
         data_atualizacao = now()
   where id = v_manifesto and pedido_compra_id = v_pedido;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Registro de Recebimento da Logística não encontrado (% linhas). Nada foi alterado.', n; end if;

  insert into public.pcp_pedidos_compra_historico (pedido_id, tipo, status_de, status_para, motivo, dados, usuario_email, usuario_nome)
  values (v_pedido, 'retorno', 'Recebido', 'Comprado',
          'Recebimento desfeito: foi registrado por engano por JAIRO BORGES em 02/12/2026 (fornecedor FJS, NF 229 serie 1, quantidade 6). O material ainda não chegou; o pedido volta a aguardar o recebimento na Logística. Não conta como reprocesso do Compras.',
          jsonb_build_object('caminho', 'desfazer_recebimento_10_12_2026', 'antes', v_antes),
          'matheus.cspinelli@gmail.com', 'MATHEUS SPINELLI');
end $$;
