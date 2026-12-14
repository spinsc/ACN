// Fila leve (Almoxarifado 6.1, 14/12/2026): a tela baixava todas as OPs da fila, inteiras, a cada 30 s (uns 700 KB, quase sempre iguais). Agora pergunta ao banco a
// impressão digital de cada uma (função almox_fila_marcas) e baixa só as que mudaram; o resto vem do que já está guardado. Regras puras.
export type Marca = { id: string; marca: string };
export type Guardadas<T> = Map<string, { marca: string; linha: T }>;

/** As OPs que precisam ser baixadas: novas ou com a marca diferente da guardada. */
export const idsQueMudaram = <T>(marcas: readonly Marca[], guardadas: Guardadas<T>): string[] => marcas.filter((m) => guardadas.get(m.id)?.marca !== m.marca).map((m) => m.id);

/** O que fica guardado depois da leitura: as baixadas (com a marca lida antes delas) e as iguais; o que saiu da fila, ou mudou e não veio, é esquecido. */
export function atualizarGuardadas<T extends { id: unknown }>(marcas: readonly Marca[], guardadas: Guardadas<T>, baixadas: readonly T[]): Guardadas<T> {
  const porId = new Map(baixadas.map((l) => [String(l.id), l]));
  const novas: Guardadas<T> = new Map();
  for (const m of marcas) {
    const linha = porId.get(m.id), antes = guardadas.get(m.id);
    if (linha) novas.set(m.id, { marca: m.marca, linha });
    else if (antes && antes.marca === m.marca) novas.set(m.id, antes);
  }
  return novas;
}

/** A fila montada como a consulta inteira montava: só o que continua nas etapas, da entrada mais recente para a mais antiga (sem data de entrada no começo). */
export function montarFila<T extends { status_geral?: string | null; data_entrada?: string | null }>(guardadas: Guardadas<T>, etapas: readonly string[]): T[] {
  const chave = (l: T) => l.data_entrada || '￿';
  return [...guardadas.values()].map((g) => g.linha).filter((l) => etapas.includes(String(l.status_geral)))
    .sort((a, b) => (chave(a) < chave(b) ? 1 : chave(a) > chave(b) ? -1 : 0));
}
