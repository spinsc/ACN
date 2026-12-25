// Leitura de tabela grande do Supabase, em blocos de 1.000 linhas.
// O servidor devolve no máximo 1.000 linhas por consulta, com ou sem "limit" — sem ler em páginas, a conta (ou a lista) fica pela metade sem avisar (achado A8, 29/09/2026).
// Nasceu dentro do CentroCustoPainel e foi para um arquivo próprio em 14/10/2026, quando os Contatos do CRM passaram a usá-la (12e63); o CentroCustoPainel
// continua reexportando, para quem já importava de lá. Quem chama passa uma função que monta a consulta do zero (cada bloco precisa de uma consulta nova)
// e deve pôr um desempate estável na ordem (ex.: .order('id')), senão uma linha pode aparecer em dois blocos ou em nenhum.
import type { Livre } from './LivreTipos';

/** O mesmo, no formato `{ data, error }` das leituras do banco, para trocar uma leitura sem mudar o tratamento de erro dela. */
export async function lerTudo<T>(montar: () => { range: (de: number, ate: number) => PromiseLike<{ data: T[] | null; error: unknown }> }): Promise<{ data: T[] | null; error: { message: string } | null }> {
  try { return { data: await lerPaginado<T>(montar), error: null }; }
  catch (e) { return { data: null, error: { message: (e as { message?: string })?.message || 'falha na leitura' } }; }
}

export async function lerPaginado<T = Livre>(montar: () => { range: (de: number, ate: number) => PromiseLike<{ data: T[] | null; error: unknown }> }): Promise<T[]> {
  const saida: T[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await montar().range(de, de + 999);
    if (error) throw error;
    saida.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  return saida;
}

/**
 * `.in(coluna, ids)` com muitos ids: um pedido por bloco (o endereço da consulta não estoura) e cada bloco lido até o fim (o banco corta em 1.000 linhas).
 * A consulta precisa de uma ordem estável. Se um bloco falhar, nada é devolvido.
 */
export async function lerPorIds<T>(ids: readonly string[], montar: (bloco: string[]) => { range: (de: number, ate: number) => PromiseLike<{ data: T[] | null; error: unknown }> }, tamanho = 100): Promise<{ data: T[] | null; error: { message: string } | null }> {
  const saida: T[] = [];
  for (let i = 0; i < ids.length; i += tamanho) {
    const r = await lerTudo<T>(() => montar(ids.slice(i, i + tamanho)));
    if (r.error) return { data: null, error: r.error };
    saida.push(...(r.data || []));
  }
  return { data: saida, error: null };
}
