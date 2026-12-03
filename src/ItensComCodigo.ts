// ─────────────────────────────────────────────────────────────────────────────
// ITEM VENDIDO DA OP TEM DE TER CÓDIGO (pedido do usuário em 03/12/2026)
//
// A formação de preços pode usar item sem cadastro (é só uma conta). Mas a OP não: o que foi vendido vira lista de material, estrutura de instalação, estoque e nota,
// e tudo isso se liga pelo item do cadastro (`item_id`, que tem código) ou pelo produto/kit (`produto_id`, que também tem código). Linha só com o nome digitado deixava a
// OP sem perguntas do carro e sem BOM sugerida, e ninguém via o motivo.
//
// Regra: ao GERAR a OP (Nova OP, OP criada sozinha em Empenhado, reenvio ao PCP) toda linha vendida precisa estar ligada a um item com código. Antes de recusar, o nome
// da linha é procurado no cadastro (um único item ativo com aquele nome vale, a mesma conta de `completarItensPeloNome`); o que sobra sem código é o que o comercial
// precisa apontar. OP que já existe NÃO é mexida: a conferência só olha o que está sendo gerado ou reenviado.
// ─────────────────────────────────────────────────────────────────────────────
import { completarItensPeloNome } from './ConfigEstrutura';
import type { ItemDemanda } from './DemandaItens';
import { itensPreenchidos } from './DemandaItens';

/** A linha vendida já está ligada a um item (cadastro_itens) ou a um produto/kit (cadastro_produtos), ou seja, tem código. */
export const itemTemCodigo = (i: Pick<ItemDemanda, 'item_id' | 'produto_id'> | null | undefined): boolean => !!(i && (i.item_id || i.produto_id));

/** Nomes das linhas preenchidas que ainda não têm código (sem procurar no cadastro: é a conta pura, para a tela marcar a linha). */
export function itensSemCodigo(itens: ItemDemanda[] | null | undefined): string[] {
  return itensPreenchidos(itens || []).filter((i) => !itemTemCodigo(i)).map((i) => String(i.nome));
}

/**
 * Procura no cadastro, pelo nome, as linhas sem código e devolve a lista já ligada mais o que continua sem código.
 * Não grava nada. Leitura recusada lança erro: nunca vale como "tudo com código" (a OP sairia sem o vínculo calada).
 */
export async function conferirCodigosDosItens(itens: ItemDemanda[] | null | undefined): Promise<{ itens: ItemDemanda[]; semCodigo: string[] }> {
  const preenchidos = itensPreenchidos(itens || []);
  const ligados = (await completarItensPeloNome(preenchidos as never)) as unknown as ItemDemanda[];
  return { itens: ligados, semCodigo: itensSemCodigo(ligados) };
}

/** "Alguns itens vendidos não têm código no cadastro: A, B. Aponte, em cada linha, um item do cadastro (busque pelo nome ou código)." */
export function fraseItensSemCodigo(nomes: string[], limite = 4): string {
  const lista = (nomes || []).filter(Boolean);
  if (!lista.length) return '';
  const mostrados = lista.slice(0, limite).join(', ') + (lista.length > limite ? ` e mais ${lista.length - limite}` : '');
  return `${lista.length === 1 ? 'Um item vendido não tem código' : `${lista.length} itens vendidos não têm código`} no cadastro: ${mostrados}. Em cada linha, escolha um item do cadastro (busque pelo nome ou pelo código). Se o item não existe, peça o cadastro ao Admin.`;
}
