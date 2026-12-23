/** Dos campos a gravar, só os que diferem de como a tela os abriu: quem não mexeu num campo não desfaz o que outra pessoa mudou nele (23/12/2026). */
export function soOQueMudou<T extends object>(agora: T, aoAbrir: T): Partial<T> {
  return Object.fromEntries(Object.entries(agora).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify((aoAbrir as Record<string, unknown>)[k]))) as Partial<T>;
}
