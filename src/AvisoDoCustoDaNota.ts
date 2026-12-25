// ─────────────────────────────────────────────────────────────────────────────
// Aviso na Formação de Preços: o orçado abaixo do custo da ÚLTIMA NOTA de entrada (25/12/2026, decisão do Matheus: só quem já vê o custo das notas).
// A linha da formação guarda o `item_id` quando o item vem do catálogo; o custo da nota vem pela ligação do produto (fiscal_custo_das_entradas). Só avisa, nunca muda nada.
// ─────────────────────────────────────────────────────────────────────────────

export type EntradaParaAviso = { empresa: string | null; emissao_dia: string | null; totalUnit: number };

/** Diferença de custo que não se avisa (arredondamento e centavos). */
export const TOLERANCIA_DO_AVISO_PCT = 2;

export type AvisoDoCusto = { vendendoAbaixo: boolean; pct: number; entrada: EntradaParaAviso };

/**
 * `custoOrcado` e `precoVenda` são por unidade do componente, em reais, o custo já com IPI e ST (o que a formação calcula).
 * Vender abaixo do custo da última nota é o mais grave; custo orçado abaixo dele (mais que a tolerância) também avisa.
 */
export function avisoDoCustoDaNota(custoOrcado: number, precoVenda: number, entradas: readonly EntradaParaAviso[]): AvisoDoCusto | null {
  const validas = entradas.filter(e => e.totalUnit > 0);
  if (!validas.length) return null;
  const ultima = [...validas].sort((a, b) => String(b.emissao_dia ?? '').localeCompare(String(a.emissao_dia ?? '')))[0];
  const nota = ultima.totalUnit;
  if (precoVenda > 0 && precoVenda < nota) return { vendendoAbaixo: true, pct: ((nota - precoVenda) / nota) * 100, entrada: ultima };
  if (custoOrcado > 0 && custoOrcado < nota * (1 - TOLERANCIA_DO_AVISO_PCT / 100)) return { vendendoAbaixo: false, pct: ((nota - custoOrcado) / nota) * 100, entrada: ultima };
  return null;
}
