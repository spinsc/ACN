// O recebimento de um pedido de compra no histórico da requisição (pcp_pedidos_compra_historico).
//
// Pedido do Matheus em 10/12/2026: "Quem recebeu deve aparecer no Histórico da requisição em Compras para podermos ter controle."
// Até aqui a linha do histórico só era escrita quando o recebimento era feito pelo Compras (arrastar o cartão para "Recebido");
// pela Logística — o caminho de todo dia — nada entrava, e o nome de quem recebeu ficava só na entrega do fornecedor
// (`compras_entregas.recebida_por`), que o histórico não mostra (caso do PC-00274, recebido em 02/12/2026).
// Agora a janela de recebimento (`ModalReceberPedido`, usada pela Logística e pelo Compras) e o "+ Novo Registro" da Logística
// escrevem a linha, e ela diz quem recebeu, o fornecedor, a NF, o dia da chegada e a quantidade.
//
// Regras puras (sem banco): quem grava é `registrarHistorico` (ComprasFluxo.tsx).

export type DadosDoRecebimento = {
  /** NF conferida (sem divergência). */
  confere: boolean;
  /** Nenhum fornecedor ficou aberto: o pedido virou "Recebido". */
  fechou: boolean;
  /** O fornecedor recebido agora. */
  fornecedor: string | null;
  /** O pedido tem mais de um fornecedor (cada um é recebido separado). */
  varias: boolean;
  /** Os fornecedores que ainda faltam receber. */
  faltam: string[];
  numeroNf: string | null;
  /** O dia da chegada, AAAA-MM-DD. */
  dia: string | null;
  quantidade: number | null;
  /** A descrição da divergência (só quando não confere). */
  divergencia?: string | null;
  /** Quem recebeu: o nome e o e-mail de quem registrou o recebimento. */
  quemNome: string | null;
  quemEmail: string | null;
  /** Por onde o recebimento foi registrado. */
  caminho: 'janela' | 'novo_registro';
  /** A conferência item a item (11/12/2026): cada item da entrega, o comprado e o que chegou. Só quando o pedido tem lista de itens. */
  itens?: { posicao: number; nome: string; codigo: string | null; unidade: string | null; comprado: number; recebido: number | null; ja_chegou?: number }[];
  /** 11/12/2026 (recebimento parcial em lotes): este recebimento é um LOTE, o resto ainda vem. `falta` diz o que ainda falta; `loteId` é a linha de compras_recebimentos_parciais. */
  parcial?: { falta: string; loteId: string | null } | null;
  /** No recebimento final de uma entrega que teve lotes: o que os lotes já tinham trazido (a quantidade e a NF da linha já são a soma). */
  lotesAnteriores?: string | null;
};

export type RegistroDoHistorico = {
  tipo: 'avanco' | 'recebimento' | 'recebimento_divergencia';
  de: string;
  para: string;
  motivo: string;
  dados: Record<string, unknown>;
};

/** "2026-12-02" → "02/12/2026"; o dia é lido do texto, nunca por new Date (que joga para o dia anterior por causa do fuso). */
export function diaBr(dia: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dia || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

const quantidadeBr = (q: number | null | undefined) => q == null || !Number.isFinite(Number(q)) ? '' : Number(q).toLocaleString('pt-BR', { maximumFractionDigits: 3 });

/** O fornecedor só entra no texto quando é um nome de verdade (a janela usa "Fornecedor" quando o pedido não tem o nome). */
const nomeDeFornecedor = (f: string | null | undefined) => {
  const t = String(f || '').trim();
  return t && t !== 'Fornecedor' ? t : '';
};

/** A linha do histórico de um recebimento: o que mostrar e o que guardar. */
export function registroDoRecebimento(d: DadosDoRecebimento): RegistroDoHistorico {
  const quem = String(d.quemNome || '').trim() || String(d.quemEmail || '').trim() || 'não identificado';
  const fornecedor = nomeDeFornecedor(d.fornecedor);
  const partes = [
    fornecedor ? `fornecedor ${fornecedor}` : '',
    String(d.numeroNf || '').trim() ? `NF ${String(d.numeroNf).trim()}` : '',
    diaBr(d.dia) ? `chegada em ${diaBr(d.dia)}` : '',
    quantidadeBr(d.quantidade) ? `quantidade ${quantidadeBr(d.quantidade)}` : '',
  ].filter(Boolean).join(', ');
  const detalhe = partes ? ` — ${partes}` : '';
  const faltam = (d.faltam || []).map((f) => String(f || '').trim()).filter(Boolean);

  let tipo: RegistroDoHistorico['tipo'];
  let para: string;
  let motivo: string;
  const lotes = String(d.lotesAnteriores || '').trim() ? ` Somando os lotes que já tinham chegado (${String(d.lotesAnteriores).trim()}).` : '';
  if (d.parcial) {
    tipo = 'recebimento';
    para = 'Comprado';
    const falta = String(d.parcial.falta || '').trim();
    motivo = `Lote parcial recebido por ${quem}${detalhe}. O que chegou confere; o resto ainda vem${falta ? ` (falta: ${falta})` : ''}. A compra continua em Comprado.`;
  } else if (!d.confere) {
    tipo = 'recebimento_divergencia';
    para = 'Comprado';
    const texto = String(d.divergencia || '').trim();
    motivo = `Recebido por ${quem} com divergência${detalhe}.${texto ? ` Divergência: ${texto}.` : ''} A compra continua em Comprado até resolver.${lotes}`;
  } else if (d.fechou) {
    tipo = 'avanco';
    para = 'Recebido';
    motivo = `Recebido por ${quem}${detalhe}. Conferido.${d.varias ? ' Era o último fornecedor: todos foram recebidos.' : ''}${lotes}`;
  } else {
    tipo = 'recebimento';
    para = 'Comprado';
    motivo = `Recebido por ${quem}${detalhe}. Conferido.${faltam.length ? ` Ainda faltam: ${faltam.join(', ')}.` : ''} A compra continua em Comprado.${lotes}`;
  }
  return {
    tipo, de: 'Comprado', para, motivo,
    dados: {
      recebido_por: String(d.quemNome || '').trim() || null,
      recebido_por_email: String(d.quemEmail || '').trim() || null,
      fornecedor: fornecedor || null,
      numero_nf: String(d.numeroNf || '').trim() || null,
      data_recebimento: d.dia || null,
      quantidade: d.quantidade ?? null,
      conferido: d.confere,
      faltam,
      caminho: d.caminho,
      ...(d.itens?.length ? { itens: d.itens } : {}),
      ...(d.parcial ? { parcial: true, lote_id: d.parcial.loteId, falta: String(d.parcial.falta || '').trim() || null } : {}),
      ...(String(d.lotesAnteriores || '').trim() ? { lotes_anteriores: String(d.lotesAnteriores).trim() } : {}),
    },
  };
}
