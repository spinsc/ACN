// "Pedir este item" na separação do kit (Almoxarifado, plano 2.1, decisão D4 do Matheus em 11/12/2026; construído em 16/12/2026). Regras puras (sem banco), testadas em
// teste_pedir_item_regras.mjs. O pedido é feito POR UMA PESSOA, na linha que falta: vai ligado à OP (vira pendência dela: o Kit 100% espera o material e a tela avisa quando ele chega, como diz o plano),
// com o dia da entrega e a prioridade "OP parada". Item feito aqui dentro (chicote etc.) não vai ao Compras: vira demanda para o setor que fabrica.
import { COMPRA_ENCERRADA, PRIORIDADE_OP_PARADA, diaDoPrazo } from './PedidoDaFaltaDaOp';
import { lerValorDigitado } from './LerValor';

/** O que uma linha da separação (`conferenciaPorItem`) traz e este pedido lê. */
export type LinhaDoKit = { chave?: unknown; item_id?: unknown; nome?: unknown; codigo?: unknown; unidade?: unknown; planejado?: unknown; separado?: unknown };

const num = (v: unknown): number => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const arred = (n: number): number => Math.round(n * 1000) / 1000;
const texto = (v: unknown): string => String(v ?? '').trim();
const norm = (v: unknown): string => texto(v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ');
export const fmtQtdDoPedido = (n: number): string => n.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

/** Quanto falta separar desta linha (o planejado menos o separado); zero quando está completa, sobrando ou sem quantidade na lista. */
export function faltaDaLinha(l: LinhaDoKit | null | undefined): number {
  const f = arred(num(l?.planejado) - Math.max(0, num(l?.separado)));
  return f > 0 ? f : 0;
}

/** O que impede de pedir (vazio = pode). A quantidade aceita "1.000" (mil) e "2,5"; o motivo é obrigatório. */
export function erroDoPedidoDoItem({ quantidade, motivo }: { quantidade: string; motivo: string }): string {
  const q = lerValorDigitado(quantidade);
  if (q.valor === undefined || q.valor <= 0) return 'Informe a quantidade a pedir (um número maior que zero).';
  if (texto(motivo).length < 3) return 'Escreva o motivo (o que aconteceu e, se souber, para quando precisa).';
  return '';
}

export type PedidoDaOp = { numero_pedido?: string | null; status_compra?: string | null; vinculo_tipo?: string | null; vinculo_id?: string | null; opl?: string | null; itens?: unknown };
export type DemandaDaOp = { item_id?: string | null; numero_demanda?: string | null; setor_destino?: string | null; status?: string | null };
/** Demanda de fabricação já entregue ou cancelada não conta como "a caminho" (a mesma lista do Estoque). */
export const FABRICACAO_FECHADA = ['Concluido', 'Concluída', 'Cancelada'];

/**
 * O que já foi pedido desta linha, para esta OP, e ainda não chegou: "PC-00123" (compra) ou "Chicotes CH-12" (fabricação); vazio se nada.
 * Conta o pedido automático do estoque (ligado ao ITEM, com o número da OP) e o pedido ligado à OP que leva este item (o deste botão ou o feito à mão pelo Compras).
 */
export function pedidoAbertoDoItem(linha: LinhaDoKit, { pedidos, demandas, opId, opl }: { pedidos: readonly PedidoDaOp[]; demandas: readonly DemandaDaOp[]; opId: string; opl: string }): string {
  const itemId = texto(linha?.item_id);
  const nome = norm(linha?.nome);
  const abertos = pedidos.filter((p) => !COMPRA_ENCERRADA.includes(texto(p?.status_compra)));
  const compra = abertos.find((p) => {
    if (p.vinculo_tipo === 'estoque') return !!itemId && texto(p.vinculo_id) === itemId && texto(p.opl) === texto(opl);
    if (p.vinculo_tipo !== 'op' || texto(p.vinculo_id) !== texto(opId)) return false;
    return (Array.isArray(p.itens) ? p.itens : []).some((i: { nome?: unknown; item_id?: unknown }) => (!!itemId && texto(i?.item_id) === itemId) || (!!nome && norm(i?.nome) === nome));
  });
  if (compra) return texto(compra.numero_pedido) || 'pedido no Compras';
  const demanda = itemId ? demandas.find((d) => texto(d?.item_id) === itemId && !FABRICACAO_FECHADA.includes(texto(d?.status))) : undefined;
  return demanda ? `${texto(demanda.setor_destino)} ${texto(demanda.numero_demanda)}`.trim() || 'demanda de fabricação' : '';
}

export type OpDoPedido = { id?: unknown; opl?: string | null; cliente_nome?: string | null; data_prevista_entrega?: string | null };

const dataBR = (iso: string): string => iso.split('-').reverse().join('/');

/** O que a requisição ao Compras leva: título, motivo, o item (com o id do cadastro), a OP como vínculo, o prazo da entrega, a prioridade "OP parada" e o que o comprador lê. */
export function dadosDoPedidoDoItem({ op, linha, quantidade, motivo, quem }: { op: OpDoPedido; linha: LinhaDoKit; quantidade: number; motivo: string; quem: string }) {
  const opl = texto(op?.opl);
  const cliente = texto(op?.cliente_nome);
  const prazo = diaDoPrazo(op?.data_prevista_entrega);
  const nome = texto(linha?.nome) || 'Item sem nome';
  const unidade = texto(linha?.unidade);
  const observacoes = [
    `Pedido por ${quem || 'Almoxarifado'} na separação do kit da OP ${opl}${cliente ? ` (${cliente})` : ''}: faltam ${fmtQtdDoPedido(quantidade)}${unidade ? ' ' + unidade : ''} de ${nome}.`,
    `A OP está parada esperando este material, por isso a prioridade é "${PRIORIDADE_OP_PARADA}".`,
    prazo ? `O prazo do pedido é o dia da entrega da OP (${dataBR(prazo)}).` : 'A OP ainda não tem data de entrega: o pedido vai sem prazo.',
  ].join('\n');
  return {
    titulo: `Falta para a OP ${opl} — ${nome}`,
    descricao: texto(motivo),
    itens: [{ nome, quantidade, descricao: texto(linha?.codigo), ...(texto(linha?.item_id) ? { item_id: texto(linha?.item_id) } : {}) }],
    prioridade: PRIORIDADE_OP_PARADA,
    prazo,
    vinculo: { tipo: 'op', id: texto(op?.id), descricao: cliente ? `${opl} — ${cliente}` : opl },
    opl,
    observacoes,
  };
}

/** A linha que vai na caixa de Menções do PCP e do Compras (depois do "OP X — falta de material (Almoxarifado):"). */
export function textoDoAvisoDoPedido({ linha, quantidade, motivo, referencia, setor }: { linha: LinhaDoKit; quantidade: number; motivo: string; referencia: string; setor?: string | null }): string {
  const unidade = texto(linha?.unidade);
  const codigo = texto(linha?.codigo);
  const oQue = `${fmtQtdDoPedido(quantidade)}${unidade ? ' ' + unidade : ''} ${texto(linha?.nome)}${codigo ? ` (cód ${codigo})` : ''}`;
  return `${oQue} — ${texto(motivo)} · ${setor ? `pedido ao setor ${setor} (${referencia})` : `pedido ${referencia} no Compras`}`;
}
