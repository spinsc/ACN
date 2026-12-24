// A compra chegou: avisar o PCP de que a pendência da OP está pronta para liberar (item 4.5 do PLANO_PCP.md, 23/12/2026). Regras puras, sem banco.
//
// Medido em 23/12/2026 (D13): quando o Almoxarifado clica "Recebi", o PCP libera em 6 minutos úteis (272 casos, o maior 10,5 h). Já quando a compra (OC) chega,
// não há "Recebi" (o Almoxarifado nem precisa clicar: `compraJaRecebida`) e o PCP levava 8,5 h úteis na mediana, 24,5 h em 90% e até 120 h. A demora estava aqui,
// onde ninguém o avisava. Decidido com o Matheus: só a chegada da compra avisa; o "Recebi" não avisa.
import { ETAPAS_SEM_KIT } from './PendenciaSanadaPeloPcp';
import { nomeDoPedido } from './NomeDoPedido';

export type PedidoQueChegou = {
  id?: string | null; vinculo_tipo?: string | null; vinculo_id?: string | null;
  numero_pedido?: string | null; numero_oc?: string | null; descricao_material?: string | null;
};
export type OpDaCompra = {
  id?: string | null; opl?: string | null; status_geral?: string | null; excluida_em?: string | null;
  pendencias_kit?: Record<string, { liberado?: unknown } | undefined> | null;
} | null | undefined;

/** Por que NÃO se avisa o PCP (e portanto não é erro): nada a liberar. */
export type SemAviso = 'nao_e_de_op' | 'op_nao_achada' | 'op_encerrada' | 'ja_liberada';

/** Só a compra ligada a uma OP vira pendência dela (as de reposição de estoque, de OS e de PV não). */
export const ehCompraDeOp = (p: PedidoQueChegou | null | undefined): boolean => !!p && p.vinculo_tipo === 'op' && !!p.vinculo_id && !!p.id;

/** `null` = avisa; senão, o motivo de não avisar. A OP encerrada, excluída ou cuja pendência o PCP já liberou não tem o que esperar. */
export function semAvisoAoPcp(pedido: PedidoQueChegou | null | undefined, op: OpDaCompra): SemAviso | null {
  if (!ehCompraDeOp(pedido)) return 'nao_e_de_op';
  if (!op?.id) return 'op_nao_achada';
  if (op.excluida_em || ETAPAS_SEM_KIT.includes(String(op.status_geral))) return 'op_encerrada';
  if (op.pendencias_kit && op.pendencias_kit[String(pedido!.id)]?.liberado) return 'ja_liberada';
  return null;
}

const resumir = (t: string, max: number) => { const x = t.replace(/\s+/g, ' ').trim(); return x.length > max ? x.slice(0, max - 1).trimEnd() + '…' : x; };

/** O que a Menção diz ao PCP: qual compra chegou e o que fazer. */
export function textoDoAvisoDaCompra(pedido: PedidoQueChegou): string {
  const quem = String(pedido.numero_oc || pedido.numero_pedido || 'compra').trim();
  const o_que = resumir(nomeDoPedido(pedido), 90);
  return `Pendência pronta para liberar: a compra ${quem}${o_que ? ` (${o_que})` : ''} chegou. Falta o PCP liberar a pendência para a produção.`;
}
