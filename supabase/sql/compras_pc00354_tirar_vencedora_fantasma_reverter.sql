-- Desfaz compras_pc00354_tirar_vencedora_fantasma.sql (11/12/2026): devolve a vencedora fantasma, o valor de R$ 97,13 e a entrega da ELETRO PARTS
-- das posições 14, 15 e 16, como estavam antes da correção. Só faz sentido enquanto o PC-00354 ainda não foi recebido.
-- A linha do histórico da correção fica (o histórico não se apaga); acrescenta outra dizendo que a correção foi desfeita.
do $$
declare
  pid constant uuid := 'cc8d218c-4c06-44d4-84cd-82efb8316daa';
  n int;
begin
  if (select status_compra from public.pcp_pedidos_compra where id = pid) <> 'Comprado' then
    raise exception 'O PC-00354 já não está "Comprado": desfazer agora mexeria num pedido que andou. Nada foi alterado.';
  end if;
  update public.pcp_pedidos_compra set
      vencedoras = '[{"itens": [1, 3, 5, 8, 9, 10, 11, 12], "cotacao_id": "abb5ac9a-74f5-4109-a66c-9bf2e8bcb824", "fornecedor": "ELETRO PARTS", "valor": 21},
                     {"itens": [0, 2, 4, 6, 7], "cotacao_id": "5fd75bf2-5f75-4ffa-856c-3b68dabb51de", "fornecedor": "YAMA ELETRONICOS", "valor": 50.25},
                     {"itens": [14, 15, 16], "cotacao_id": "7441e711-0f23-4ee6-b3ed-7b3904fcb09b", "fornecedor": "ELETRO PARTS", "valor": 25.88}]'::jsonb,
      vencedora_id = '7441e711-0f23-4ee6-b3ed-7b3904fcb09b',
      fornecedor = 'ELETRO PARTS + YAMA ELETRONICOS + ELETRO PARTS',
      valor_compra = 97.13
   where id = pid;
  get diagnostics n = row_count; if n <> 1 then raise exception 'pedido: % linhas', n; end if;
  update public.pcp_pedidos_faturamento set fornecedor = 'ELETRO PARTS + YAMA ELETRONICOS + ELETRO PARTS', valor = 97.13 where pedido_id = pid;
  insert into public.compras_entregas (id, pedido_id, cotacao_id, fornecedor, itens, data_prevista, situacao, numero_nf, data_recebimento_real, quantidade_recebida,
                                       observacoes, recebida_em, recebida_por, alerta_mencionado_em, posicao_em, criado_em, criado_por, atualizado_em)
  values ('5c465820-384f-4fc6-801a-396be364b902', pid, '7441e711-0f23-4ee6-b3ed-7b3904fcb09b', 'ELETRO PARTS', '[14,15,16]'::jsonb, '2026-12-10', 'aguardando',
          null, null, null, null, null, null, '2026-12-11T10:52:55.18+00:00', null, '2026-12-10T14:59:13.041208+00:00', 'compras@acn.com.br', '2026-12-11T10:56:54.690101+00:00');
  insert into public.pcp_pedidos_compra_historico (pedido_id, tipo, motivo, usuario_email, usuario_nome)
  values (pid, 'escolha_cotacao', 'A correção de 11/12/2026 (vencedora fantasma da ELETRO PARTS) foi desfeita.', 'matheus.cspinelli@gmail.com', 'MATHEUS SPINELLI');
end $$;
