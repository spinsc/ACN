// Desistência ou perda de um card com OP viva (Onda 3 do PLANO_COMERCIAL.md, 3.2; decisões D2, D23 e D24): vira pedido de cancelamento ao gerente. Regras puras; o banco
// decide (supabase/sql/comercial_cancelamento.sql) e os avisos saem de CancelamentoVendaDados.ts.

export const ETAPAS_QUE_NAO_SE_CANCELAM: readonly string[] = ['Faturado', 'Faturado e Disponivel para Entrega', 'Cancelado'];

export type OpDoPedido = { id?: unknown; opl?: unknown; status_geral?: unknown; cancel_pedido_em?: unknown };

/** As OPs do card que entram no pedido: vivas e ainda sem pedido. */
export const opsQueVaoAoPedido = <T extends OpDoPedido>(ops: readonly T[]): T[] =>
  ops.filter(o => !ETAPAS_QUE_NAO_SE_CANCELAM.includes(String(o.status_geral || '')) && !o.cancel_pedido_em);

export const numerosDas = (ops: readonly OpDoPedido[]): string => {
  const n = ops.map(o => String(o.opl)).sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
  return n.length <= 6 ? n.join(', ') : `${n.slice(0, 6).join(', ')} e mais ${n.length - 6}`;
};

/** O que a janela da perda ou da desistência diz quando há OP andando; vazio = não há. */
export function avisoNaJanela(ops: readonly OpDoPedido[]): string {
  if (!ops.length) return '';
  return ops.length === 1
    ? `A OP ${numerosDas(ops)} deste card está em andamento: ela fica pausada e o cancelamento vai ao gerente para confirmar.`
    : `${ops.length} OPs deste card estão em andamento (${numerosDas(ops)}): elas ficam pausadas e o cancelamento vai ao gerente para confirmar.`;
}

export const textoAoSetor = (opl: unknown, motivo: string): string => `Cancelamento pedido pelo Comercial na OP ${opl}: não seguir até o gerente decidir. Motivo: ${motivo}`;
export const textoAoGerente = (titulo: unknown, ops: readonly OpDoPedido[], motivo: string): string =>
  `Cancelamento esperando a sua resposta: ${String(titulo || 'sem título')} (${numerosDas(ops)}). Motivo: ${motivo}. Responda no Comercial.`;
export const textoDoCancelado = (opl: unknown, motivo: string): string => `OP ${opl} CANCELADA (o cliente desistiu): não seguir. ${motivo}`;
export const textoDoNegado = (opl: unknown, motivo: string): string => `O cancelamento da OP ${opl} não foi aceito: pode seguir. ${motivo}`;

export type Conferencia = { bloqueios: string[]; desligados: string[]; avisos: string[] };
export const textoDaConfirmacao = (opl: unknown, c: Conferencia): string => [
  `Cancelar a OP ${opl}?`,
  c.desligados.length ? `Sai sozinho:\n${c.desligados.map(x => '• ' + x).join('\n')}` : '',
  c.avisos.length ? `Fica como está:\n${c.avisos.map(x => '• ' + x).join('\n')}` : '',
].filter(Boolean).join('\n\n');
