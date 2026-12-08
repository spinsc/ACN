// Contas de tela do CRM (08/12/2026, PLANO_CRM_LAYOUT.md, fatia 1). Puro, sem import: o teste lê este arquivo direto no Node.

/** "R$ 3.500" quando é redondo, "R$ 53.180,50" quando tem centavos. Até 08/12/2026 saía "R$ 53.180,5" (o mínimo era zero casas e o máximo ficava solto). */
export function fmtMoeda(v: number | null | undefined): string {
  if (v == null) return '—';
  const centavos = Math.round(Number(v) * 100);
  const casas = centavos % 100 === 0 ? 0 : 2;
  return `R$ ${(centavos / 100).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })}`;
}

/**
 * Quantos dias de calendário faltam de `hoje` até `data` (negativo = já passou), os dois em AAAA-MM-DD; `null` sem data.
 * Dia contra dia, sem hora: até 08/12/2026 o cartão comparava o meio-dia da data com o relógio, e de manhã a sessão de HOJE aparecia "em 1 d" e a de ONTEM, "Hoje".
 */
export function diasAteADataDoCard(data: string | null | undefined, hoje: string): number | null {
  const emDias = (t: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
    return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000 : null;
  };
  const alvo = emDias(String(data || '')), base = emDias(String(hoje || ''));
  return alvo === null || base === null ? null : alvo - base;
}
