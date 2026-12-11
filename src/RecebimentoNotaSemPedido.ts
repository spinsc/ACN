// ─────────────────────────────────────────────────────────────────────────────
// NF LIDA QUE NÃO É DE NENHUM PEDIDO ABERTO (11/12/2026, melhorias de baixa prioridade da aba "Aguardando Recebimento", item 11, pedido do Matheus)
//
// Quem recebe lê a chave da DANFE e a fila mostra a entrega do fornecedor. Quando não há entrega aberta dele, a fila diz o motivo e oferece registrar a
// chegada sem pedido (o "+ Novo Registro" do Histórico, já com a NF e o fornecedor preenchidos). O motivo mais comum que a pessoa não enxerga é a nota que
// JÁ FOI RECEBIDA: a mesma nota lida duas vezes, ou recebida por outro caminho. Por isso a fila procura a nota nos comprovantes dos últimos meses e,
// achando-a, avisa em qualquer caso (também quando ainda há pedido aberto do fornecedor: receber de novo duplicaria a entrada).
// Regras puras (sem banco nem tela): o teste as carrega direto no Node.
// ─────────────────────────────────────────────────────────────────────────────

/** Um comprovante de recebimento que cita a nota (logistica_manifestos, tipo "Recebimento"). */
export type ComprovanteDaNota = { id: string; dia: string; nf: string; fornecedor: string; pedidoId: string | null; numeroPedido: string };

const normal = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

/**
 * Os números de nota que um texto de NF cita, sem os zeros da frente: "004821" e "4821" são a mesma nota; "5001 / 5002" são duas (o recebimento final
 * guarda as NFs dos lotes juntas); "004821 série 1" é a 4821. Cada trecho (separado por barra, vírgula ou ponto e vírgula) vale pelos primeiros dígitos.
 */
export function numerosDaNota(texto: unknown): string[] {
  const nums: string[] = [];
  for (const parte of String(texto ?? '').split(/[\/;,]/)) {
    const d = (/\d+/.exec(parte) || [''])[0].replace(/^0+/, '');
    if (d) nums.push(d);
  }
  return [...new Set(nums)];
}

/**
 * O comprovante mais novo que cita a nota, DO MESMO fornecedor (a numeração é de cada emitente: o 1234 de dois fornecedores são notas diferentes).
 * Sem nenhum nome de fornecedor conhecido (o CNPJ não está no cadastro do Compras) não dá para afirmar nada: devolve `null`.
 */
export function jaRecebidaComEssaNota(numero: number, comprovantes: ComprovanteDaNota[], nomesDoFornecedor: string[]): ComprovanteDaNota | null {
  const nomes = new Set((nomesDoFornecedor || []).map(normal).filter(Boolean));
  if (!nomes.size || !(numero > 0)) return null;
  const alvo = String(Math.trunc(numero));
  const achados = (comprovantes || []).filter((c) => nomes.has(normal(c.fornecedor)) && numerosDaNota(c.nf).includes(alvo));
  return achados.sort((a, b) => String(b.dia).localeCompare(String(a.dia)))[0] || null;
}

const diaBr = (d: string) => /^\d{4}-\d{2}-\d{2}/.test(String(d)) ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : String(d || '');

/** "Esta NF já foi recebida em 10/12/2026 (PC-00123)". */
export function textoDaJaRecebida(c: ComprovanteDaNota): string {
  return `Esta nota já foi recebida em ${diaBr(c.dia)}${c.numeroPedido ? ` (${c.numeroPedido})` : c.pedidoId ? '' : ' (comprovante sem pedido)'}`;
}

/** O que a fila diz quando a nota lida não tem entrega aberta: o motivo mais provável, em uma frase. */
export function motivoDaNotaSemPedido(a: { fornecedorNoCadastro: boolean; jaRecebida: ComprovanteDaNota | null; leituraDasRecebidasFalhou: boolean }): string {
  if (a.jaRecebida) return `${textoDaJaRecebida(a.jaRecebida)}: confira se não é a mesma nota lida duas vezes.`;
  if (!a.fornecedorNoCadastro) return 'O CNPJ desta nota não está no cadastro de fornecedores do Compras (ou o cadastro está sem o CNPJ), então não dá nem saber de quem é nem procurar pedido dele.';
  if (a.leituraDasRecebidasFalhou) return 'O fornecedor não tem entrega aberta na fila. Não consegui conferir se a nota já foi recebida antes.';
  return 'O fornecedor não tem entrega aberta na fila: o pedido pode não ter sido comprado ainda, ou a nota é de uma compra sem pedido.';
}

/** O que o "+ Novo Registro" leva já preenchido ao registrar a chegada sem pedido. */
export function rascunhoDoNovoRegistro(a: { numero: number; serie: number; cnpjFormatado: string; nomesDoFornecedor: string[] }) {
  // o mesmo nome em dois cadastros (ou lido duas vezes) é UM fornecedor; dois nomes diferentes com o mesmo CNPJ ficam para a pessoa escolher
  const vistos = new Set<string>();
  const distintos = (a.nomesDoFornecedor || []).filter((n) => { const k = normal(n).trim(); if (!k || vistos.has(k)) return false; vistos.add(k); return true; }).map((n) => n.trim());
  const unico = distintos.length === 1 ? distintos[0] : '';
  return {
    tipo: 'Recebimento', destinatario: 'ACN Sinal Verde', tipo_mercadoria: 'Materiais',
    remetente: unico, nf_referencia: String(a.numero),
    observacoes: `NF-e ${a.numero} (série ${a.serie}) do CNPJ ${a.cnpjFormatado}, lida pela chave da DANFE, sem pedido de compra em aberto${unico ? '' : '; fornecedor a preencher'}.`,
  };
}
