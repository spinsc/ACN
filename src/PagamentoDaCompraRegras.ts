// Regra pura do pagamento ao fornecedor quando o pedido de compra volta de "Recebido" para "Comprado" (10/12/2026, PC-00274 recebido por engano).
// Sem acesso ao banco, para poder ser testada sozinha; a leitura e a gravação ficam em PagamentoDaCompra.ts.
export type PagamentoDaCompra = { id: string; status_faturamento: string; data_pagamento: string | null; recebimento_confirmado: boolean };

/** O que fazer com o pagamento quando o pedido volta de "Recebido" para "Comprado". Puro.
 *  `voltar` = estava liberado (o recebimento o liberou): volta a aguardar o recebimento;
 *  `ja_pago` = o Financeiro já pagou: não se mexe, e a tela avisa;
 *  `nada` = não há pagamento, ou ele já está aguardando o recebimento. */
export function oQueFazerComOPagamento(p: Pick<PagamentoDaCompra, 'status_faturamento' | 'data_pagamento' | 'recebimento_confirmado'> | null): 'voltar' | 'ja_pago' | 'nada' {
  if (!p) return 'nada';
  if (p.data_pagamento || p.status_faturamento === 'pago') return 'ja_pago';
  if (p.status_faturamento === 'liberado' || p.recebimento_confirmado) return 'voltar';
  return 'nada';
}
