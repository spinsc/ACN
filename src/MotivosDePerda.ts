// Motivo de perda e de desistência com lista (Onda 7.2 do PLANO_COMERCIAL.md; decisões D41 a D44 do Matheus em 25/12/2026). A lista é fixa aqui (mudança a pedido), o texto é
// opcional e só obrigatório em "Outro", e o "lançado por engano ou repetido" fica fora da conta de vendas perdidas. Nada muda no banco: o motivo continua um texto no card
// (motivo_perda ou motivo_desistencia), gravado como "Motivo" ou "Motivo — detalhe".

export const MOTIVO_POR_ENGANO = 'Lançado por engano ou repetido';
export const MOTIVO_OUTRO = 'Outro';
export const MOTIVOS_DA_SAIDA = ['Preço', 'Prazo', 'Fechou com outro fornecedor', 'Cliente desistiu ou sem verba', 'Sem retorno do cliente', 'Não atendemos o pedido', MOTIVO_POR_ENGANO, MOTIVO_OUTRO] as const;

export const SEM_MOTIVO = 'Sem motivo informado';
export const ESCRITO_SEM_LISTA = 'Escrito sem a lista';

const SEPARADOR = ' — ';

/** As duas partes do que está no campo, sem aparar (a pessoa está digitando). Texto que não começa por um motivo da lista é só detalhe. */
export function partesDoMotivo(texto: string | null | undefined): { motivo: string; detalhe: string } {
  const t = String(texto ?? '');
  // o texto aparado de um motivo com o detalhe só de espaços fica "Motivo —": continua sendo o motivo
  const motivo = MOTIVOS_DA_SAIDA.find(m => t === m || t.startsWith(m + SEPARADOR) || t.trimEnd() === m + SEPARADOR.trimEnd());
  return motivo ? { motivo, detalhe: t.slice(motivo.length + SEPARADOR.length) } : { motivo: '', detalhe: t };
}

export const montarMotivo = (motivo: string, detalhe: string): string => (motivo ? (detalhe ? `${motivo}${SEPARADOR}${detalhe}` : motivo) : detalhe);

/** Como o motivo é gravado: o detalhe sem os espaços e as linhas das pontas. */
export function arrumarMotivo(texto: string | null | undefined): string {
  const { motivo, detalhe } = partesDoMotivo(texto);
  return montarMotivo(motivo, detalhe.trim());
}

/** Por que ainda não dá para registrar a perda ou a desistência; vazio = pode. */
export function erroDaSaida(texto: string): string {
  const { motivo, detalhe } = partesDoMotivo(texto);
  if (!motivo) return 'Escolha o motivo na lista.';
  if (motivo === MOTIVO_OUTRO && detalhe.trim().length < 5) return 'Em "Outro", escreva o que aconteceu (pelo menos 5 letras).';
  return '';
}

/**
 * Em que linha do relatório o texto entra. O que foi escrito antes da lista não é adivinhado ("VALOR" não vira Preço), com uma exceção: os cards que terminam em "Pode excluir"
 * (a marca deixada nos lançados por engano ou repetidos antes da lista) entram como tal.
 */
export function categoriaDoMotivo(texto: string | null | undefined): string {
  const t = String(texto ?? '').trim();
  if (!t) return SEM_MOTIVO;
  const { motivo } = partesDoMotivo(t);
  if (motivo) return motivo;
  return /pode excluir\.?$/i.test(t) ? MOTIVO_POR_ENGANO : ESCRITO_SEM_LISTA;
}
