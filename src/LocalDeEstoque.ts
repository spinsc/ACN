// ─────────────────────────────────────────────────────────────────────────────
// ENDEREÇO DE PRATELEIRA DO ITEM — regras puras (plano do Almoxarifado, 5.2; Matheus Spinelli, 14/12/2026)
//
// Onde o item fica (`cadastro_itens.local_estoque`), como texto livre em maiúsculas ("A-03-02", "BANCADA 2"). Serve à conferência do kit, à lista de separação
// (que sai na ordem do caminho) e à contagem do início de 2027. Vazio = ninguém anotou ainda, nunca um endereço padrão.
// ─────────────────────────────────────────────────────────────────────────────

export const TAMANHO_DO_LOCAL = 20;

/** O que se grava: sem espaços sobrando, em maiúsculas e até 20 caracteres; texto vazio vira `null` (apagar o endereço). */
export function normalizarLocal(texto: unknown): string | null {
  const limpo = String(texto ?? '').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, TAMANHO_DO_LOCAL).trim();
  return limpo || null;
}

// "A-2" vem antes de "A-10": os números dentro do endereço se comparam como números
const ordem = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });

/** Compara dois endereços na ordem do caminho; quem não tem endereço vai para o fim. */
export function compararLocais(a: string | null | undefined, b: string | null | undefined): number {
  const x = normalizarLocal(a), y = normalizarLocal(b);
  if (!x && !y) return 0;
  if (!x) return 1;
  if (!y) return -1;
  return ordem.compare(x, y);
}

/** Uma cópia da lista na ordem do caminho. Empate (mesmo endereço, ou nenhum) mantém a ordem que já havia. */
export function ordenarPorLocal<T>(lista: readonly T[], localDe: (l: T) => string | null | undefined): T[] {
  return lista.map((l, i) => ({ l, i })).sort((p, q) => compararLocais(localDe(p.l), localDe(q.l)) || p.i - q.i).map(p => p.l);
}
