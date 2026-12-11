// ─────────────────────────────────────────────────────────────────────────────
// A COTAÇÃO APONTA PARA A POSIÇÃO DO ITEM NA LISTA DO PEDIDO (achado em 11/12/2026, PC-00354 e PC-00300)
//
// A cotação, a vencedora e a entrega de cada fornecedor (`compras_entregas.itens`) guardam a POSIÇÃO do item na lista do pedido (0-based).
// Dois pedidos chegaram à Logística com entrega apontando item que não existia mais:
//  • PC-00354: o pedido foi dividido às 17:27 de 08/12 (os itens sem cotação foram para o PC-00354-B); às 17:32 uma Mesa de Cotações aberta
//    ANTES da divisão gravou no PC-00354 uma cotação para as posições 14, 15 e 16 (itens que já estavam no -B), e ela foi aprovada depois.
//    Resultado: uma entrega que nunca chega e R$ 25,88 contados duas vezes (o -B foi comprado e recebido com a mesma cotação).
//  • PC-00300: a lista foi editada depois da cotação (dois fretes viraram "Pintura de rampas") e a cotação foi aprovada 16 segundos depois.
//
// Decidido com o Matheus em 11/12/2026: depois da primeira cotação a lista de itens NÃO muda mais pela edição da solicitação
// (para mudar, o Compras remove as cotações na Mesa; cancelar um item continua valendo, porque a função do banco acerta as cotações).
// E a Mesa relê a lista no banco antes de gravar ou aprovar uma cotação: se ela mudou desde que a Mesa foi aberta, nada é gravado.
//
// Regras puras (sem banco nem tela): o teste as carrega direto no Node.
// ─────────────────────────────────────────────────────────────────────────────

/** O nome como a comparação o enxerga: sem espaço nas pontas e sem maiúscula (a mesma conta de `listaAlteradaDepoisDeCotar` e de `compras_cancelar_item`). */
export const nomeParaComparar = (s: unknown) => String(s ?? '').trim().toLowerCase();

const listaDe = (itens: unknown): Record<string, unknown>[] => (Array.isArray(itens) ? itens : []) as Record<string, unknown>[];

/** Uma posição que a cotação aponta e que não bate com a lista: o item sumiu (`nomeNaLista` nulo) ou é outro. */
export type ProblemaDePosicao = { posicao: number; nomeNaCotacao: string; nomeNaLista: string | null };

/** As posições da cotação (ou da vencedora) que não batem com a lista de itens do pedido de agora. Cotação sem lista de itens (formato antigo) não tem o que conferir. */
export function problemasDasPosicoes(itensDoPedido: unknown, itensDaCotacao: unknown): ProblemaDePosicao[] {
  const lista = listaDe(itensDoPedido);
  const problemas: ProblemaDePosicao[] = [];
  for (const ci of listaDe(itensDaCotacao)) {
    const posicao = Number(ci?.indice);
    if (!Number.isInteger(posicao) || posicao < 0) { problemas.push({ posicao: NaN, nomeNaCotacao: String(ci?.nome ?? ''), nomeNaLista: null }); continue; }
    const naLista = lista[posicao];
    const nomeNaLista = naLista && String(naLista.nome ?? '').trim() ? String(naLista.nome).trim() : null;
    if (!nomeNaLista) { problemas.push({ posicao, nomeNaCotacao: String(ci?.nome ?? '').trim(), nomeNaLista: null }); continue; }
    // a cotação antiga pode não ter guardado o nome: aí só a existência da posição é conferida
    if (String(ci?.nome ?? '').trim() && nomeParaComparar(ci.nome) !== nomeParaComparar(nomeNaLista)) problemas.push({ posicao, nomeNaCotacao: String(ci.nome).trim(), nomeNaLista });
  }
  return problemas;
}

/** As posições (de uma vencedora ou de uma entrega) que não existem na lista do pedido. */
export function posicoesQueNaoExistem(itensDoPedido: unknown, posicoes: unknown): number[] {
  const lista = listaDe(itensDoPedido);
  return (Array.isArray(posicoes) ? posicoes : []).map(Number).filter((p) => !Number.isInteger(p) || p < 0 || !lista[p] || !String(lista[p]?.nome ?? '').trim());
}

/** "o item 15 ('PAR CONECTOR') não está mais na lista; o item 3 era 'FRETE' e agora é 'PINTURA DE RAMPAS'" — a pessoa conta do 1. */
export function fraseDosProblemas(problemas: ProblemaDePosicao[], maximo = 3): string {
  const partes = problemas.slice(0, maximo).map((p) => {
    const n = Number.isInteger(p.posicao) ? `o item ${p.posicao + 1}` : 'um item sem posição';
    const nome = p.nomeNaCotacao ? ` ('${p.nomeNaCotacao}')` : '';
    return p.nomeNaLista === null ? `${n}${nome} não está mais na lista` : `${n} era '${p.nomeNaCotacao}' e agora é '${p.nomeNaLista}'`;
  });
  const resto = problemas.length - partes.length;
  return partes.join('; ') + (resto > 0 ? `; e mais ${resto}` : '');
}

/** O que identifica cada item da lista: a POSIÇÃO, o nome, a quantidade e o detalhe. Valor, fornecedor sugerido e link não mudam o item.
 *  A linha sem nome não entra, mas a posição das outras é a de verdade: tirar uma linha vazia do meio muda a posição de quem vem depois. */
export function identidadeDaLista(itens: unknown): string {
  return JSON.stringify(listaDe(itens)
    .map((i, posicao) => [posicao, nomeParaComparar(i?.nome), Number(i?.quantidade) || 1, String(i?.descricao ?? '').trim()] as const)
    .filter(([, nome]) => !!nome));
}

/** A lista de itens mudou de verdade (item que entrou, saiu, trocou de lugar, de nome, de quantidade ou de detalhe)? */
export const listaDeItensMudou = (antes: unknown, depois: unknown) => identidadeDaLista(antes) !== identidadeDaLista(depois);

/** A frase da trava da edição: a lista não muda depois da primeira cotação. */
export function fraseDaListaTravada(cotacoes: number): string {
  return `Este pedido já tem ${cotacoes === 1 ? '1 cotação' : `${cotacoes} cotações`}: a lista de itens não pode mais mudar, porque cada cotação aponta para a posição de cada item. `
    + 'Para mudar um item, o Compras remove as cotações na Mesa de Cotações (ou cancela o item que sobra, pelo "Cancelar item", que acerta as cotações sozinho).';
}

/** A frase da Mesa aberta antes de a lista mudar (outra pessoa, outra aba ou a divisão do pedido). */
export const FRASE_MESA_VELHA = 'A lista de itens deste pedido mudou desde que a Mesa de Cotações foi aberta (outra pessoa, outra aba ou a divisão do pedido). Nada foi gravado: feche a Mesa e abra de novo.';
