// PCP 2.4 (PLANO_PCP.md, 17/12/2026): montar a BOM sem tirar as mãos do teclado. Regras puras, sem React e sem banco.
// Setas e Enter na busca, Enter na quantidade passa para a próxima linha, e a linha que ninguém preencheu sai sem perguntar.

/**
 * A sugestão cujo CÓDIGO é exatamente o que foi digitado, ou -1. É a única que o Enter pega sem a pessoa apontar: nome parecido não serve, trocaria o que ela escreveu.
 * Dois ITENS do cadastro com o mesmo código não se adivinham; um item e um produto com o mesmo código vale o item (que vem primeiro na lista).
 */
export function indiceDoCodigo(sugestoes: { codigo?: unknown; tipo?: unknown }[], texto: unknown): number {
  const t = String(texto ?? '').trim().toLowerCase();
  if (!t) return -1;
  const iguais = (sugestoes || []).map((s, n) => ({ s, n })).filter(({ s }) => String(s?.codigo ?? '').trim().toLowerCase() === t);
  if (iguais.filter(({ s }) => s.tipo === 'item').length > 1) return -1;
  return iguais.length ? iguais[0].n : -1;
}

/** Só vale a pena pedir ao banco o item de código exato quando o texto tem cara de código (um pedaço só, com número). */
export const pareceCodigo = (texto: unknown): boolean => /^[\w./-]*\d[\w./-]*$/.test(String(texto ?? '').trim());

/** Seta para baixo (+1) e para cima (-1), dando a volta. Sem nada marcado, para baixo vai à primeira e para cima à última. */
export function moverMarcado(atual: number, total: number, passo: 1 | -1): number {
  if (total < 1) return -1;
  if (atual < 0 || atual >= total) return passo === 1 ? 0 : total - 1;
  return (atual + passo + total) % total;
}

export type LinhaDaTela = { nome?: unknown; descricao?: unknown; item_id?: unknown; codigo?: unknown };

const texto = (v: unknown) => String(v ?? '').trim();

/** Linha que ninguém preencheu (só a quantidade de fábrica): sai sem perguntar. */
export const linhaIntocada = (l: LinhaDaTela | null | undefined): boolean =>
  !texto(l?.nome) && !texto(l?.descricao) && !texto(l?.codigo) && !l?.item_id;

export type PassoDaQuantidade =
  | { tipo: 'linha'; indice: number; campo: 'busca' | 'qtd' }
  | { tipo: 'nova' }
  | { tipo: 'nada' };

/**
 * O Enter na quantidade. `ordem` são os índices da lista na ordem em que aparecem na tela (a BOM em árvore não segue a ordem da lista).
 * Havendo linha abaixo, vai à quantidade dela (ou à busca, se ela está em branco); na última linha preenchida, abre uma nova.
 */
export function depoisDaQuantidade(ordem: number[], atual: number, lista: LinhaDaTela[]): PassoDaQuantidade {
  const pos = ordem.indexOf(atual);
  const abaixo = pos >= 0 ? ordem[pos + 1] : undefined;
  if (abaixo !== undefined) return { tipo: 'linha', indice: abaixo, campo: texto(lista[abaixo]?.nome) ? 'qtd' : 'busca' };
  return texto(lista[atual]?.nome) ? { tipo: 'nova' } : { tipo: 'nada' };
}
