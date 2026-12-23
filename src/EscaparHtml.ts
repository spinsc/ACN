// Texto digitado que vai para HTML montado à mão (folhas de impressão, proposta, e-mail). A janela de impressão é do MESMO site: um nome
// de cliente com código dentro rodaria com o acesso de quem imprime (23/12/2026, revisão de segurança).
const MARCAS: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const escHtml = (v: unknown): string => String(v ?? '').replace(/[&<>"']/g, c => MARCAS[c]);

/** Cópia do registro com todo texto escapado (em qualquer profundidade); números, datas e sim/não ficam como estão. Só para MONTAR a folha, nunca para gravar. */
export function escDados<T>(v: T): T {
  if (typeof v === 'string') return escHtml(v) as T;
  if (Array.isArray(v)) return v.map(x => escDados(x)) as T;
  if (v && Object.getPrototypeOf(v) === Object.prototype) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, escDados(x)])) as T;
  return v;
}
