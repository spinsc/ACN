// PCP 3.5 (Matheus, 23/12/2026): a devolução ao PCP pode dizer QUAIS itens da lista estavam errados (opcional, nunca trava a devolução). É o que deixa o relatório "BOM certa de primeira"
// mostrar por ITEM onde a estrutura precisa ser corrigida. Regras puras (sem banco), testadas em src/__tests__/regras/devolucao_itens.test.ts.
// Os itens vão na coluna `op_devolucoes.itens` (jsonb, lista de ItemDaDevolucao); nula = ninguém informou, e a devolução de antes da coluna fica assim.

/** Um item apontado na devolução. `chave` é a mesma ideia de `chaveDoItem` (cadastro + unidade, ou o nome sem acento), para o mesmo item contar uma vez só. */
export type ItemDaDevolucao = { chave: string; item_id: string | null; nome: string; codigo: string | null };

/** As categorias em que faz sentido apontar itens: o que está errado ou falta na lista (quantidade, item faltando, item a mais, chicote) e a peça que não instala (Produção). */
export const CATEGORIAS_QUE_PEDEM_ITENS: readonly string[] = ['quantidade', 'item_faltando', 'item_a_mais', 'chicote', 'peca_nao_instala'];
export const MAXIMO_DE_ITENS_NA_DEVOLUCAO = 20;

/** A janela só pergunta pelos itens quando a OP volta ao PCP e a categoria é uma das que falam de item. */
export const pedeItens = (destino: string, categoria: string | null | undefined): boolean => destino === 'pcp' && CATEGORIAS_QUE_PEDEM_ITENS.includes(String(categoria || ''));

const semAcento = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const texto = (v: unknown): string => String(v ?? '').trim();

/** A chave de um item: o cadastro (`item_id`) quando há, senão o nome sem acento nem maiúscula (item digitado à mão). A unidade não entra: aqui interessa QUAL item errou, não em que medida. */
export const chaveDoItemDaDevolucao = (itemId: unknown, nome: unknown): string => (texto(itemId) ? `id:${texto(itemId)}` : `txt:${semAcento(texto(nome))}`);

/** Os itens da lista de material da OP (uma linha por item, os iguais juntos), para a pessoa marcar. Linha sem nome nem cadastro não se oferece. */
export function itensDaListaDaOp(bom: unknown): ItemDaDevolucao[] {
  if (!Array.isArray(bom)) return [];
  const vistos = new Map<string, ItemDaDevolucao>();
  for (const linha of bom) {
    const l = (linha && typeof linha === 'object' ? linha : {}) as Record<string, unknown>;
    const nome = texto(l.nome);
    if (!nome && !texto(l.item_id)) continue;
    const chave = chaveDoItemDaDevolucao(l.item_id, nome);
    if (vistos.has(chave)) continue;
    vistos.set(chave, { chave, item_id: texto(l.item_id) || null, nome: nome || 'Item sem nome', codigo: texto(l.codigo) || null });
  }
  return [...vistos.values()];
}

/** Lê o que veio do banco (jsonb, sem garantia de forma): só entra o que tem nome ou cadastro; o resto é ignorado. */
export function lerItens(valor: unknown): ItemDaDevolucao[] {
  if (!Array.isArray(valor)) return [];
  const saida: ItemDaDevolucao[] = [];
  const vistos = new Set<string>();
  for (const bruto of valor) {
    const l = (bruto && typeof bruto === 'object' ? bruto : {}) as Record<string, unknown>;
    const nome = texto(l.nome);
    const itemId = texto(l.item_id);
    if (!nome && !itemId) continue;
    const chave = chaveDoItemDaDevolucao(itemId, nome);
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    saida.push({ chave, item_id: itemId || null, nome: nome || 'Item sem nome', codigo: texto(l.codigo) || null });
  }
  return saida;
}

/** O que vai ao banco: a lista limpa, sem repetido, no máximo 20; vazia vira `null` (a coluna guarda "ninguém informou", não uma lista vazia). */
export function itensParaGravar(itens: readonly ItemDaDevolucao[] | null | undefined): ItemDaDevolucao[] | null {
  const lista = lerItens(itens || []).slice(0, MAXIMO_DE_ITENS_NA_DEVOLUCAO);
  return lista.length ? lista : null;
}

export const rotuloDoItem = (i: ItemDaDevolucao): string => (i.codigo ? `${i.nome} (cód ${i.codigo})` : i.nome);

/** O motivo com os itens ao lado, para o histórico, o motivo da OP e o aviso ao PCP lerem de uma vez: "Quantidade de cabo — itens: CABO 2M (cód 12), CONECTOR". Sem itens, o motivo como veio. */
export function motivoComItens(motivo: string | null | undefined, itens: readonly ItemDaDevolucao[] | null | undefined): string {
  const m = texto(motivo);
  const lista = (itens || []).map(rotuloDoItem).join(', ');
  return lista ? `${m} — itens: ${lista}` : m;
}
