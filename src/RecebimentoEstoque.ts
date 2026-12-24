// A compra recebida entra no saldo (PLANO_ALMOXARIFADO 5.13, decisões do Matheus em 23/12/2026). Regras puras: sem banco e sem tela.
// Manda-se ao banco o TOTAL que já chegou de cada linha (lotes + agora), na unidade da compra, e quanto vale cada uma no estoque; o banco soma só o que falta.

export type LinhaDaEntrada = {
  indice: number;
  nome: string;
  /** O item do cadastro que o próprio pedido já diz (ou o da reposição); nulo = quem recebe escolhe. */
  itemDoPedido: string | null;
  /** O total que já chegou desta linha, na unidade em que foi comprada. */
  totalCompra: number;
  /** O que chega agora e o que os lotes já trouxeram (para o lote registrado depois de uma divergência). */
  agora: number;
  lotes: number;
};

export type ItemDeEstoque = { id: string; nome: string; unidade: string; controla: boolean; embalagem: number };
export type EntradaAnterior = { parte: string; indice: number; item_id: string | null; fator: number; quantidade: number };
/** O que a pessoa escolheu na janela: `fora` = "não é item de estoque". */
export type Escolha = { itemId?: string | null; fora?: boolean; fator?: string };
export type LinhaResolvida = LinhaDaEntrada & { itemId: string | null; fora: boolean; fator: number; fatorTexto: string; jaEntrou: number };

const mil = (n: number) => Math.round(n * 1000) / 1000;
export const lerFator = (texto: string): number | null => { const n = Number(texto.trim().replace(',', '.')); return texto.trim() && Number.isFinite(n) && n > 0 ? n : null; };

export function linhasDaEntrada(p: {
  itens: { indice: number; nome: string; itemId: string | null; recebido: number | null }[];
  dosLotes: Map<number, number>;
  /** Pedido sem lista de itens: um número só (lotes + agora). */
  semLista: { nome: string; total: number; agora: number } | null;
  /** O item da requisição de reposição (vinculo_tipo estoque*). */
  itemDaReposicao: string | null;
}): LinhaDaEntrada[] {
  const linhas = p.semLista
    ? [{ indice: 0, nome: p.semLista.nome, itemDoPedido: p.itemDaReposicao, totalCompra: mil(p.semLista.total), agora: mil(p.semLista.agora), lotes: mil(p.semLista.total - p.semLista.agora) }]
    : p.itens.map((i) => ({
      indice: i.indice, nome: i.nome,
      itemDoPedido: i.itemId || (p.itens.length === 1 ? p.itemDaReposicao : null),
      totalCompra: mil((p.dosLotes.get(i.indice) || 0) + (i.recebido && i.recebido > 0 ? i.recebido : 0)),
      agora: mil(i.recebido && i.recebido > 0 ? i.recebido : 0), lotes: mil(p.dosLotes.get(i.indice) || 0),
    }));
  return linhas.filter((l) => l.totalCompra > 0);
}

/** Junta o que o pedido diz, o que já foi gravado antes e o que a pessoa escolheu agora. */
export function resolver(linhas: LinhaDaEntrada[], parte: string, anteriores: EntradaAnterior[], ultimoFator: Map<string, number>, escolhas: Record<number, Escolha>, parcial = false): LinhaResolvida[] {
  return linhas.map((l) => {
    const antes = anteriores.filter((a) => a.parte === parte && a.indice === l.indice);
    const ultima = antes[antes.length - 1];
    const e = escolhas[l.indice] || {};
    const fora = e.fora ?? (!!ultima && !ultima.item_id);
    const itemId = fora ? null : (e.itemId !== undefined ? e.itemId : (ultima?.item_id || l.itemDoPedido));
    const fatorTexto = e.fator ?? String(ultima?.fator || (itemId && ultimoFator.get(itemId)) || 1).replace('.', ',');
    const fator = lerFator(fatorTexto) || 0;
    const jaEntrou = mil(antes.reduce((s, a) => s + a.quantidade, 0));
    // no lote parcial a janela pede só o que chegou agora: parte-se do que já entrou (uma divergência anterior não está nos lotes)
    const totalCompra = parcial && fator ? mil(Math.max(l.lotes, jaEntrou / fator) + l.agora) : l.totalCompra;
    return { ...l, totalCompra, itemId, fora, fatorTexto, fator, jaEntrou };
  });
}

export function erroDaEntrada(linhas: LinhaResolvida[], erroDeLeitura = ''): string {
  // sem saber o que já entrou e qual foi o fator, a conta sairia errada: não grava
  if (erroDeLeitura && linhas.length) return `Não foi possível ler o que já entrou no estoque por este pedido (${erroDeLeitura}). Nada foi salvo: feche a janela e tente de novo.`;
  const semItem = linhas.filter((l) => !l.fora && !l.itemId);
  if (semItem.length) return `Entrada no estoque: escolha o item do cadastro ou marque "Não é de estoque" em: ${semItem.map((l) => l.nome).join(', ')}.`;
  const semFator = linhas.filter((l) => !l.fora && !l.fator);
  if (semFator.length) return `Entrada no estoque: informe quantas unidades vêm em cada uma (número maior que zero) em: ${semFator.map((l) => l.nome).join(', ')}.`;
  return '';
}

export const paraOBanco = (linhas: LinhaResolvida[]) => linhas.map((l) => ({ indice: l.indice, item_id: l.fora ? null : l.itemId, total_compra: l.totalCompra, fator: l.fator || 1 }));

/** Quanto vai entrar agora (o banco refaz a conta). */
export const vaiEntrar = (l: LinhaResolvida) => (l.fora || !l.itemId ? 0 : Math.max(0, mil(l.totalCompra * l.fator - l.jaEntrou)));

export type RetornoDaLinha = { indice: number; entrou: number; ja_tinha: number; movimento?: { ok?: boolean; ignorado?: boolean; saldo_depois?: number; requisicao?: { criada?: boolean; numero_pedido?: string } } | null };

const br = (n: number) => String(mil(n)).replace('.', ',');

/** O recado para quem recebeu; vazio quando nada entrou e não há o que avisar. */
export function textoDaEntrada(linhas: LinhaResolvida[], retorno: RetornoDaLinha[]): string {
  const frases: string[] = [];
  for (const r of retorno) {
    const l = linhas.find((x) => x.indice === r.indice);
    if (!l) continue;
    if (r.movimento?.ok) frases.push(`${l.nome}: entraram ${br(r.entrou)}, saldo agora ${br(r.movimento.saldo_depois || 0)}.`
      + (r.movimento.requisicao?.criada ? ` O saldo continua no mínimo: nova reposição pedida ao Compras (${r.movimento.requisicao.numero_pedido}).` : ''));
    else if (l.itemId && l.totalCompra * l.fator < r.ja_tinha) frases.push(`${l.nome}: já tinham entrado ${br(r.ja_tinha)} por este pedido e nada foi tirado. Se chegou menos, acerte pela contagem do estoque.`);
  }
  return frases.length ? 'Estoque atualizado:\n' + frases.join('\n') : '';
}
