// O número da NF no recebimento (pedido do Matheus em 14/12/2026). Regras puras.
// Nos 45 dias anteriores, 123 de 207 recebimentos de compra tinham sido gravados com zeros ("0000", "000"…): o campo é obrigatório e quem não tinha o número digitava
// zeros. Decisão do Matheus: zeros são recusados, e quem não tem o número marca "Chegou sem o número da nota", que grava "SEM NF". Ninguém fica parado e o que
// chegou sem nota passa a aparecer como tal.

/** O que se grava quando a mercadoria chega sem o número da nota. Não tem dígito, então a conferência com as notas guardadas não o confunde com um número. */
export const SEM_NF = 'SEM NF';

/** Tem número de nota: algum dígito diferente de zero ("0000", "000", "0,000" e "sem" não têm). */
export const temNumeroDeNota = (texto: unknown): boolean => /[1-9]/.test(String(texto ?? ''));

/** Só zeros: há dígito e nenhum diferente de zero. É o que se recusa onde o número é opcional (o "+ Novo Registro"). */
export const ehNumeroZerado = (texto: unknown): boolean => { const t = String(texto ?? ''); return /\d/.test(t) && !/[1-9]/.test(t); };

export const ehSemNf = (texto: unknown): boolean => String(texto ?? '').trim().toUpperCase() === SEM_NF;

/** Vazio quando pode gravar; senão, a frase para a pessoa. */
export function erroDoNumeroDaNf(digitado: unknown, semNumero: boolean): string {
  if (semNumero) return '';
  const t = String(digitado ?? '').trim();
  if (!t) return 'Informe o número da NF. Se a mercadoria chegou sem ele, marque "Chegou sem o número da nota".';
  if (!temNumeroDeNota(t)) return `"${t}" não é um número de nota. Digite o número da NF, ou marque "Chegou sem o número da nota".`;
  return '';
}

export const numeroParaGravar = (digitado: unknown, semNumero: boolean): string => (semNumero ? SEM_NF : String(digitado ?? '').trim());

/** Como o número aparece numa frase: "NF 123", "sem número de NF" ou nada. Várias notas juntas ("5001 / 5002") seguem como um número só. */
export function rotuloDaNf(nf: unknown): string {
  const t = String(nf ?? '').trim();
  if (!t) return '';
  return ehSemNf(t) ? 'sem número de NF' : `NF ${t}`;
}
