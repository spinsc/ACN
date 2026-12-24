// Divide um valor em `qtd` partes iguais em centavos (saiu do AcnTabShared em 24/12/2026 para as regras do desmembramento poderem ser testadas sem a tela).
// O resto de arredondamento (centavos) fica todo na última unidade, pra soma das partes fechar exatamente com o valor original.
export function dividirValorEmUnidades(valor: number | null | undefined, qtd: number): (number | null)[] {
  if (valor == null || !qtd || qtd < 1) return Array(Math.max(qtd, 1)).fill(valor ?? null);
  const centavosTotal = Math.round(valor * 100);
  const base = Math.floor(centavosTotal / qtd);
  const resto = centavosTotal - base * qtd;
  return Array.from({ length: qtd }, (_, i) => (base + (i === qtd - 1 ? resto : 0)) / 100);
}
