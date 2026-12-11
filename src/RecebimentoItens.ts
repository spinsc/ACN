// ─────────────────────────────────────────────────────────────────────────────
// O QUE DEVE CHEGAR EM CADA LINHA DO RECEBIMENTO (pedido do Matheus em 11/12/2026)
//
// "Hoje quem recebe não consegue analisar o que deveria estar chegando em cada linha, tem um resumo insuficiente do que está chegando,
//  deve poder abrir o PC e ver a lista de material previsto para chegar naquela linha e poder dar um recebimento mais assertivo."
//
// Decidido com ele em 11/12/2026:
//  • a janela de receber confere ITEM A ITEM: cada item do fornecedor daquela entrega vem com a quantidade comprada já preenchida e quem recebe
//    corrige só o que chegou diferente; o total do recebimento passa a ser a soma dos itens;
//  • item que chega a menos, a mais ou não chega vira DIVERGÊNCIA, como sempre foi: a janela marca sozinha e escreve o que não bateu;
//    a entrega do fornecedor fica aberta e o Compras resolve (nada muda no banco nem no fechamento do pedido);
//  • a linha da fila mostra os itens daquela entrega, e "Ver pedido" abre uma janela só de leitura com o pedido inteiro.
//
// Regras puras: sem banco e sem tela (o teste as carrega direto no Node). A posição do item é a mesma das vencedoras e de `compras_entregas.itens` (0-based).
// ─────────────────────────────────────────────────────────────────────────────
import type { PedidoCompra } from './PedidoCompraTipo';

/** Um item que deve chegar numa entrega, com o que quem recebe precisa ver para conferir. */
export type ItemParaReceber = {
  /** A posição do item na lista do pedido (0-based), a mesma que as vencedoras e as entregas usam. */
  indice: number;
  nome: string;
  /** O detalhe que quem pediu escreveu (cor, medida, modelo). */
  descricao: string;
  /** O código do item no cadastro, quando o pedido foi feito a partir dele. */
  codigo: string;
  itemId: string | null;
  /** O que se espera ver chegar: a quantidade COMPRADA (caixa fechada, lote mínimo) ou, em pedido antigo, a pedida. */
  esperado: number;
  /** A unidade do cadastro do item ('' quando o item não é do cadastro ou o cadastro não foi lido). */
  unidade: string;
};

export type ListaDaEntrega = {
  itens: ItemParaReceber[];
  /** Posições que a entrega aponta e que não existem mais na lista do pedido (a lista mudou depois da compra): o que vem delas não se sabe. */
  perdidas: number[];
  /** O pedido tem mais de um fornecedor e esta entrega não diz os itens dela: a lista mostrada é a do pedido inteiro. */
  semDivisao: boolean;
};

const numero = (v: unknown): number => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };

/** Os itens do pedido com a posição de cada um (os sem nome ficam de fora, mas a posição dos outros não muda). */
export function itensNumerados(pedido: PedidoCompra | null | undefined, unidades?: Map<string, string> | null): ItemParaReceber[] {
  const lista = Array.isArray(pedido?.itens) ? pedido!.itens : [];
  const saida: ItemParaReceber[] = [];
  lista.forEach((i, indice) => {
    const nome = String(i?.nome || '').trim();
    if (!nome) return;
    const itemId = (i as { item_id?: unknown })?.item_id ? String((i as { item_id?: unknown }).item_id) : null;
    saida.push({
      indice, nome,
      descricao: String(i?.descricao || '').trim(),
      codigo: String(i?.produto_codigo || '').trim(),
      itemId,
      esperado: numero(i?.quantidade_comprada ?? i?.quantidade),
      unidade: String((itemId && unidades?.get(itemId)) || i?.unidade || '').trim(),
    });
  });
  return saida;
}

/**
 * Os itens que devem chegar NESTA entrega. Pedido de um fornecedor só = o pedido inteiro (como o recebimento sempre contou).
 * Com vários fornecedores, só os itens da entrega; a posição que não existe mais na lista vai para `perdidas`
 * (achado em 11/12/2026: duas entregas na fila, PC-00300 e PC-00354, apontam itens que saíram da lista depois da compra).
 */
export function itensDaEntrega(pedido: PedidoCompra | null | undefined, entrega: { itens: number[] | null } | null | undefined, varias: boolean, unidades?: Map<string, string> | null): ListaDaEntrega {
  const todos = itensNumerados(pedido, unidades);
  const posicoes = (entrega?.itens || []).map(Number).filter(Number.isFinite);
  if (!varias || !posicoes.length) return { itens: todos, perdidas: [], semDivisao: varias && todos.length > 0 };
  return {
    itens: todos.filter((i) => posicoes.includes(i.indice)),
    perdidas: posicoes.filter((p) => !todos.some((i) => i.indice === p)),
    semDivisao: false,
  };
}

/** Quantidade em português: "1.250", "12,5", até 3 casas. */
export const quantidadeBr = (n: number | null | undefined): string => n == null || !Number.isFinite(Number(n)) ? '—' : Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 3 });

/** "10 un Parafuso M6" ou, sem unidade, "10× Parafuso M6". */
export const textoDoItem = (i: Pick<ItemParaReceber, 'nome' | 'unidade'>, quantidade: number) => `${quantidadeBr(quantidade)}${i.unidade ? ` ${i.unidade}` : '×'} ${i.nome}`;

/** O resumo da linha da fila: os primeiros itens com a quantidade e "e mais N itens". */
export function resumoDosItens(itens: ItemParaReceber[], maximo = 3): string {
  if (!itens.length) return '';
  const mostrados = itens.slice(0, maximo).map((i) => textoDoItem(i, i.esperado));
  const resto = itens.length - mostrados.length;
  return mostrados.join(' · ') + (resto > 0 ? ` · e mais ${resto} ${resto === 1 ? 'item' : 'itens'}` : '');
}

/** As posições perdidas como a pessoa as conta (a 1ª é o item 1). */
export const posicoesParaPessoa = (perdidas: number[]) => perdidas.map((p) => p + 1).join(', ');

// ── Conferência item a item ──────────────────────────────────────────────────

export type LinhaConferida = {
  item: ItemParaReceber;
  /** O que foi digitado, já lido: `null` = vazio; NaN = não é número. */
  recebido: number | null;
  invalido: boolean;
  vazio: boolean;
  /** recebido − esperado (0 = bate). Só vale quando o campo foi lido. */
  diferenca: number;
};

export type Conferencia = {
  linhas: LinhaConferida[];
  /** A soma do que chegou, quando todas as linhas foram lidas; senão `null`. */
  total: number | null;
  /** Nomes dos itens com o campo vazio (falta dizer quanto chegou: 0 se não chegou). */
  vazios: string[];
  /** Nomes dos itens com um texto que não é quantidade. */
  invalidos: string[];
  /** As linhas que não batem com o comprado (a menos, a mais ou nada). */
  diferentes: LinhaConferida[];
  /** Todas as linhas lidas e todas batem. */
  bate: boolean;
};

/**
 * Lê a quantidade digitada de um item: "10", "12,5", "1.000" (mil) e "1.250,5". Devolve `null` para vazio e NaN para o que não é quantidade.
 * É a mesma leitura do `lerValorDigitado` (LerValor.ts), repetida aqui para o arquivo continuar puro.
 */
export function lerQuantidade(texto: unknown): number | null {
  const t = String(texto ?? '').replace(/\s+/g, '');
  if (!t) return null;
  let n: string;
  if (t.includes(',')) { if (!/^\d{1,3}(\.\d{3})*,\d+$|^\d+,\d+$/.test(t)) return NaN; n = t.replace(/\./g, '').replace(',', '.'); }
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) n = t.replace(/\./g, '');
  else if (/^\d+(\.\d{1,3})?$/.test(t)) n = t;
  else return NaN;
  const v = parseFloat(n);
  return Number.isFinite(v) ? v : NaN;
}

/** A conferência como está na tela: `digitado` é o texto de cada item, pela posição. */
export function conferir(itens: ItemParaReceber[], digitado: Record<number, string>): Conferencia {
  const linhas: LinhaConferida[] = itens.map((item) => {
    const lido = lerQuantidade(digitado[item.indice]);
    const vazio = lido === null;
    const invalido = lido !== null && Number.isNaN(lido);
    const recebido = vazio || invalido ? null : lido;
    // diferença em milésimos inteiros: 0,1 + 0,2 não pode virar "a mais"
    const diferenca = recebido == null ? 0 : (Math.round(recebido * 1000) - Math.round(item.esperado * 1000)) / 1000;
    return { item, recebido, invalido, vazio, diferenca };
  });
  const vazios = linhas.filter((l) => l.vazio).map((l) => l.item.nome);
  const invalidos = linhas.filter((l) => l.invalido).map((l) => l.item.nome);
  const lidas = !vazios.length && !invalidos.length;
  const diferentes = linhas.filter((l) => l.recebido != null && l.diferenca !== 0);
  const total = lidas ? Math.round(linhas.reduce((s, l) => s + Math.round((l.recebido || 0) * 1000), 0)) / 1000 : null;
  return { linhas, total, vazios, invalidos, diferentes, bate: lidas && !diferentes.length };
}

/** O texto de cada coisa que não bateu, do jeito que vai para o Compras: "Parafuso M6: chegaram 8 de 10 un (faltam 2)". */
export function fraseDaLinha(l: LinhaConferida): string {
  const un = l.item.unidade ? ` ${l.item.unidade}` : '';
  const comprado = `${quantidadeBr(l.item.esperado)}${un}`;
  if (!l.recebido) return `${l.item.nome}: não chegou (comprado ${comprado})`;
  if (l.diferenca < 0) return `${l.item.nome}: chegaram ${quantidadeBr(l.recebido)} de ${comprado} (faltam ${quantidadeBr(-l.diferenca)})`;
  return `${l.item.nome}: chegaram ${quantidadeBr(l.recebido)} de ${comprado} (${quantidadeBr(l.diferenca)} a mais)`;
}

/** O que não bateu, item por item, numa frase só ('' quando tudo bate). */
export const textoDaDivergencia = (c: Conferencia): string => c.diferentes.map(fraseDaLinha).join('; ');

/**
 * O texto da divergência que vai para a entrega, para a pendência do Compras e para o histórico: o que não bateu item a item
 * e, depois, o que a pessoa escreveu (avaria, item trocado). Sem item diferente, só o que ela escreveu.
 */
export function divergenciaCompleta(c: Conferencia, livre: string): string {
  return [textoDaDivergencia(c), String(livre || '').trim()].filter(Boolean).join(' — ');
}

/** O que entrou, para o comprovante (manifesto): "8 un Parafuso M6; 2 m Cabo PP". */
export const descricaoDoRecebido = (c: Conferencia): string => c.linhas.map((l) => textoDoItem(l.item, l.recebido ?? 0)).join('; ');

/** A conferência guardada no histórico da requisição: cada item, o comprado e o que chegou. */
export const itensParaOHistorico = (c: Conferencia) => c.linhas.map((l) => ({
  posicao: l.item.indice, nome: l.item.nome, codigo: l.item.codigo || null, unidade: l.item.unidade || null, comprado: l.item.esperado, recebido: l.recebido,
}));

/** O que a tela pede antes de gravar (texto para a pessoa) ou '' quando pode seguir. */
export function erroDaConferencia(c: Conferencia): string {
  if (c.invalidos.length) return `A quantidade de ${c.invalidos.join(', ')} não é um número. Use só algarismos e vírgula (ex.: 12 ou 12,5).`;
  if (c.vazios.length) return `Informe quanto chegou de ${c.vazios.join(', ')} (0 se não chegou).`;
  return '';
}
