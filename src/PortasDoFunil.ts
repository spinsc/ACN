// As "portas" do funil do Comercial (Onda 0 do PLANO_COMERCIAL.md, itens 0.1 e 0.4): todo caminho que muda um card de etapa passa pelas mesmas, venha do arrastar, do
// "Mover para…", do campo Estágio da janela do card ou do "+ Adicionar". Antes o campo Estágio gravava direto e pulava PV, temperatura, motivo da perda e checklist.
// Puro, sem banco: testado em src/__tests__/regras/portas_do_funil.test.ts.

/** O que as regras leem de uma etapa do funil. */
export type EtapaDoFunil = { tipo?: string | null; nome?: string | null; is_final?: boolean | null } | null | undefined;

// Classificação explícita por `crm_estagios_funil.tipo`; o nome é só a reserva para estágios de outro funil (licitação) que ainda não têm `tipo` preenchido.
export const isGanho = (e: EtapaDoFunil): boolean => e?.tipo === 'ganho' || (!e?.tipo && /vencida|convertida/.test(e?.nome?.toLowerCase() || '') && !/não|nao /.test(e?.nome?.toLowerCase() || ''));
export const isFaturado = (e: EtapaDoFunil): boolean => e?.tipo === 'faturado';
export const isDesistencia = (e: EtapaDoFunil): boolean => e?.tipo === 'desistencia' || (!e?.tipo && !!e?.nome?.toLowerCase().includes('desist'));
export const isFinalizada = (e: EtapaDoFunil): boolean => e?.tipo === 'faturado' || (!e?.tipo && !!e?.nome?.toLowerCase().includes('finaliz'));
export const isPerdido = (e: EtapaDoFunil): boolean => e?.tipo === 'perdido' || (!e?.tipo && !!e?.is_final && !isGanho(e) && !isDesistencia(e) && !isFinalizada(e));

/** A janela (ou a trava) que o card precisa passar para chegar ao destino. `livre` = só mover. */
export type Porta = 'contato' | 'enviado' | 'faturado' | 'empresa' | 'desistencia' | 'perda' | 'checklist' | 'livre';

/**
 * A ordem é a de sempre do arrastar: o contato do cliente é pedido antes de tudo (perder e desistir não pedem); "Enviado", "Faturado", "Ganho", "Desistência" e "Perdido" têm a sua
 * janela; o checklist obrigatório da etapa de onde o card SAI vale para o resto.
 */
export function portaDaMudanca({ destino, contatoOk, temObrigatorioPendente }: { destino: EtapaDoFunil; contatoOk: boolean; temObrigatorioPendente: boolean }): Porta {
  if (!isPerdido(destino) && !isDesistencia(destino) && !contatoOk) return 'contato';
  if (destino?.tipo === 'enviado') return 'enviado';
  if (isFaturado(destino)) return 'faturado';
  if (isGanho(destino)) return 'empresa';
  if (isDesistencia(destino)) return 'desistencia';
  if (isPerdido(destino)) return 'perda';
  return temObrigatorioPendente ? 'checklist' : 'livre';
}

/**
 * Card NOVO criado direto numa coluna com porta (ex.: "+ Adicionar" em Empenhado): devolve a porta que ele ainda precisa passar, ou `livre`. O checklist não vale
 * (o card nunca esteve na etapa anterior). Com porta, o card nasce na primeira etapa aberta e passa por ela.
 */
export function portaDoCardNovo(destino: EtapaDoFunil): Porta {
  return portaDaMudanca({ destino, contatoOk: true, temObrigatorioPendente: false });
}

/** Há item obrigatório do checklist sem marcar? `itens` são os da etapa de onde o card sai e `feitos` o progresso do card. */
export function temObrigatorioPendente(itens: readonly { id: string; obrigatorio?: boolean | null }[], feitos: readonly { item_id?: string | null; concluido?: boolean | null }[]): boolean {
  return itens.some(i => !!i.obrigatorio && !feitos.some(p => p.item_id === i.id && !!p.concluido));
}
