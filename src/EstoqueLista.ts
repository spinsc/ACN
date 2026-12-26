// Aba Estoque do Almoxarifado no visual novo (etapa 4 do PLANO_VISUAL_NOVO.md, 25/12/2026): as regras puras da lista de itens sob controle. Nada de banco nem de React.
import type { TomVn } from './VisualNovoRegras';

/** "Movimentos e reposição" existe só nos saldos: na Lista os quadros não caberiam embaixo; na Tabela eles continuam embaixo. */
export const VISOES_DO_ESTOQUE = [{ id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }, { id: 'movimentos', rotulo: 'Movimentos e reposição' }] as const;
export type VisaoDoEstoque = typeof VISOES_DO_ESTOQUE[number]['id'];
export const ehVisaoDoEstoque = (v: string): v is VisaoDoEstoque => VISOES_DO_ESTOQUE.some((x) => x.id === v);
/** O Comparado só tem Lista e Tabela. */
export const visaoDoComparado = (v: VisaoDoEstoque): 'lista' | 'tabela' => (v === 'tabela' ? 'tabela' : 'lista');

const CHAVE = 'acn_estoque_visao';
/** A visão com que a pessoa ficou da última vez, neste navegador (só Lista ou Tabela: a outra é consulta de passagem). */
export function visaoLembradaDoEstoque(): VisaoDoEstoque {
  try { return localStorage.getItem(CHAVE) === 'tabela' ? 'tabela' : 'lista'; } catch { return 'lista'; }
}
export function lembrarVisaoDoEstoque(v: string): void {
  if (v !== 'lista' && v !== 'tabela') return;
  try { localStorage.setItem(CHAVE, v); } catch { /* sem armazenamento: abre na lista */ }
}

/** A chave da situação do saldo (`situacaoEstoque`, Estoque.tsx). */
export type ChaveDaSituacao = 'negativo' | 'zerado' | 'abaixo' | 'ok';
export const pedeReposicao = (chave: string): boolean => chave !== 'ok';
export const tomDaSituacao = (chave: string): TomVn => (chave === 'ok' ? 'bom' : chave === 'abaixo' ? 'atencao' : 'ruim');

export type GrupoDeItens<T> = { id: string; nome: string; itens: T[] };
export type GrupoNaTela<T> = GrupoDeItens<T> & { mostrar: T[] };
/** Desenha no máximo `limite` itens, na ordem dos grupos (com milhares de itens a tela travava a cada letra digitada). */
export function cortarGrupos<T>(grupos: GrupoDeItens<T>[], limite: number): GrupoNaTela<T>[] {
  let restam = limite;
  return grupos.map((g) => { const mostrar = g.itens.slice(0, Math.max(0, restam)); restam -= mostrar.length; return { ...g, mostrar }; }).filter((g) => g.mostrar.length > 0);
}

/** O nome do grupo na lista. O número ao lado é o do que está na tela; se o grupo foi cortado, diz quantos são ao todo. */
export function rotuloDoGrupo(g: { nome: string; itens: unknown[]; mostrar: unknown[] }, precisam: number): string {
  const notas = [precisam > 0 ? `${precisam} ${precisam === 1 ? 'precisa' : 'precisam'} de reposição` : '', g.mostrar.length < g.itens.length ? `${g.itens.length} ao todo, na tela` : ''].filter(Boolean);
  return notas.length ? `${g.nome} (${notas.join('; ')})` : g.nome;
}
