// Reservas abertas do estoque (Almoxarifado 5.6, 14/12/2026): quem está segurando cada item e quais ficaram presas. Desde o gatilho oples_reservas_acompanhar, reserva
// nova não fica presa (fecha com o kit, a fatura, o cancelamento e a mudança da lista); a lista serve para ver a coluna "Reservado" e para soltar o que veio de antes.
// Regras puras.
import { ETAPAS_SEM_KIT } from './PendenciaSanadaPeloPcp';

export type ReservaLida = { id: string; item_id: string; opl_id: string; numero_opl?: string | null; quantidade: number; quantidade_consumida?: number | null; criado_em?: string | null };
export type OpDaReserva = { id: string; opl?: string | null; status_geral?: string | null; status_almox?: string | null };
export type ItemDaReserva = { id: string; codigo?: string | null; nome?: string | null; unidade?: string | null; controla_estoque?: boolean | null };

export type LinhaDeReserva = {
  id: string; opl: string; etapa: string; codigo: string; nome: string; unidade: string; aberta: number; consumida: number; foraDoControle: boolean; presa: string;
};

/** Por que a reserva está presa; texto vazio = é uma reserva normal, de uma OP que ainda espera o kit. */
export function porQueEstaPresa(op: OpDaReserva | undefined): string {
  if (!op) return 'a OP não existe mais ou não aparece';
  if (ETAPAS_SEM_KIT.includes(String(op.status_geral))) return op.status_geral === 'Cancelado' ? 'a OP foi cancelada' : 'a OP já foi faturada';
  if (op.status_almox === 'Kit OK') return 'o kit já foi fechado';
  return '';
}

/** Junta reserva, OP e item. As presas vêm primeiro; dentro de cada grupo, pelo item e pela OP. */
export function montarReservas(reservas: readonly ReservaLida[], ops: readonly OpDaReserva[], itens: readonly ItemDaReserva[]): LinhaDeReserva[] {
  const opPorId = new Map(ops.map((o) => [o.id, o]));
  const itemPorId = new Map(itens.map((i) => [i.id, i]));
  return reservas.map((r) => {
    const op = opPorId.get(r.opl_id), item = itemPorId.get(r.item_id);
    const consumida = Number(r.quantidade_consumida) || 0;
    return {
      id: r.id, opl: op?.opl || r.numero_opl || '—', etapa: op?.status_geral || '—', codigo: item?.codigo || '—', nome: item?.nome || 'item não encontrado', unidade: item?.unidade || 'UN',
      aberta: Math.round(((Number(r.quantidade) || 0) - consumida) * 1000) / 1000, consumida, foraDoControle: !!item && !item.controla_estoque, presa: porQueEstaPresa(op),
    };
  }).sort((a, b) => Number(!a.presa) - Number(!b.presa) || a.nome.localeCompare(b.nome, 'pt-BR') || a.opl.localeCompare(b.opl, 'pt-BR'));
}

/** O que se grava ao soltar à mão: a parte já baixada continua registrada como consumida. */
export function mudancaAoSoltar(consumida: number, quem: string | null | undefined, motivo: string, agora: Date) {
  const fim = { encerrada_em: agora.toISOString(), encerrada_por: quem || '—', motivo_encerramento: motivo.trim() };
  return consumida > 0 ? { ...fim, situacao: 'consumida', quantidade: consumida } : { ...fim, situacao: 'liberada' };
}
