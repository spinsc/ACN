// Serviço de terceiro marcado e sem pedido (item 5.5 do PLANO_PCP.md, 23/12/2026). Regras puras, sem banco.
//
// A OP pode levar a marca "Necessita serviço de terceiro" (película, plotagem, pintura…), mas a marca sozinha não pede nada: o pedido do serviço é outro passo (o botão "Pedir serviço
// de terceiro" da OP). Medido em 23/12/2026: das 53 OPs vivas marcadas e sem pedido, 41 estavam esperando o PCP; só se descobria na hora de liberar a produção (5.1) ou nunca.
// Decidido com o Matheus (D de 16/12/2026): **só um selo, não trava nada**. O selo mora na triagem do PCP e no quadro "Serviços de terceiros" do Dossiê da OP.
import { ETAPAS_SEM_KIT } from './PendenciaSanadaPeloPcp';

export const TEXTO_DO_SELO = 'Terceiro sem pedido';
export const TITULO_DO_SELO = 'A OP está marcada com "Necessita serviço de terceiro" e nenhum serviço foi pedido ainda. Peça no Dossiê da OP, em "Pedir serviço de terceiro". Não trava nada.';

export type OpComMarca = { id?: unknown; servico_terceiro?: boolean | null; status_geral?: string | null };
export type ServicoLido = { status?: unknown };

/** A OP tem a marca. Só `true` vale: nula ou falsa é "ninguém marcou". */
export const estaMarcada = (op: OpComMarca | null | undefined): boolean => !!op && op.servico_terceiro === true;

/** Faturada, entregue para faturar ou cancelada: não há mais serviço a pedir para a produção. */
const encerrada = (op: OpComMarca): boolean => ETAPAS_SEM_KIT.includes(String(op.status_geral));

/** Os ids das OPs que o selo precisa conferir no banco: marcadas, com id e ainda vivas. */
export function opsParaConferir(ops: readonly OpComMarca[]): string[] {
  const ids: string[] = [];
  for (const o of ops || []) if (estaMarcada(o) && o.id != null && !encerrada(o)) ids.push(String(o.id));
  return [...new Set(ids)];
}

/** O serviço cancelado não conta como pedido (a mesma regra da conferência ao liberar a produção, 5.1): quem cancelou e não pediu outro continua devendo o pedido. */
export const temServicoAtivo = (lista: readonly ServicoLido[] | null | undefined): boolean => (lista || []).some((s) => s && s.status !== 'cancelado');

/**
 * A OP deve levar o selo. `comPedido` = os ids das OPs que têm serviço ativo; `null` ou `undefined` = a leitura não foi feita ou falhou: **nunca se afirma "sem pedido" sem ter lido**.
 */
export function semPedido(op: OpComMarca | null | undefined, comPedido: ReadonlySet<string> | null | undefined): boolean {
  if (!op || !comPedido || !estaMarcada(op) || op.id == null || encerrada(op)) return false;
  return !comPedido.has(String(op.id));
}

/** Quantas unidades de um lote levam o selo. */
export const unidadesSemPedido = (ops: readonly OpComMarca[], comPedido: ReadonlySet<string> | null | undefined): number => (ops || []).filter((o) => semPedido(o, comPedido)).length;

/** A frase do lote ("2 unidades com terceiro sem pedido"). */
export const fraseDoLote = (n: number): string => (n === 1 ? '1 unidade com terceiro sem pedido' : `${n} unidades com terceiro sem pedido`);
