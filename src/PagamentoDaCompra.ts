// O pagamento ao fornecedor de um pedido de compra (tabela pcp_pedidos_faturamento): nasce "aguardando_recebimento" quando a compra é feita,
// vira "liberado" quando a Logística recebe o pedido inteiro e "pago" quando o Financeiro paga.
// 10/12/2026, pedido do Matheus Spinelli depois do PC-00274 (recebido por engano): o "Voltar para Comprado" do Compras voltava a etapa e reabria
// a entrega, mas deixava o pagamento LIBERADO, e o Financeiro podia pagar uma compra que voltou a esperar o material. Agora o pagamento volta junto.
// Pagamento já pago não muda: o dinheiro já saiu, e quem decide o que fazer é o Financeiro (a tela pergunta antes de voltar a etapa).
import { bancoFinanceiro as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';

import { oQueFazerComOPagamento } from './PagamentoDaCompraRegras';
import type { PagamentoDaCompra } from './PagamentoDaCompraRegras';
export { oQueFazerComOPagamento };
export type { PagamentoDaCompra };

/** Lê o pagamento do pedido. Leitura recusada devolve `erro`, nunca "sem pagamento". */
export async function lerPagamentoDoPedido(pedidoId: string): Promise<{ erro: string | null; pagamento: PagamentoDaCompra | null }> {
  const { data, error } = await supabase.from('pcp_pedidos_faturamento').select('id,status_faturamento,data_pagamento,recebimento_confirmado').eq('pedido_id', pedidoId).maybeSingle();
  if (error) return { erro: explicarErroDoBanco(error), pagamento: null };
  return { erro: null, pagamento: data || null };
}

/** Devolve o pagamento a "aguardando_recebimento" (só o que ainda não foi pago). `voltou` diz se uma linha mudou. */
export async function voltarPagamentoParaAguardar(pedidoId: string): Promise<{ erro: string | null; voltou: boolean }> {
  const { data, error } = await supabase.from('pcp_pedidos_faturamento')
    .update({ status_faturamento: 'aguardando_recebimento', recebimento_confirmado: false, recebimento_confirmado_em: null })
    .eq('pedido_id', pedidoId).is('data_pagamento', null).neq('status_faturamento', 'pago').select('id');
  if (error) return { erro: explicarErroDoBanco(error), voltou: false };
  return { erro: null, voltou: (data || []).length > 0 };
}
