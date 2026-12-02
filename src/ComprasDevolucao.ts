// DEVOLVER O PC AO SOLICITANTE, CORRIGIR E CANCELAR (pedido do usuário em 02/12/2026; supabase/sql/compras_devolucao_e_cancelamento.sql)
//
//  • O Compras DEVOLVE o pedido ao solicitante com um motivo (quantidade errada, informação errada...): o pedido vira "Devolvida" e sai da fila do Compras.
//  • O solicitante corrige (em Minhas solicitações, aba "Devolvidas") e DEVOLVE ao Compras: o pedido volta para "Em Andamento" (ou "Pendente", se nunca tinha saído dela) com a marca
//    "Corrigido pelo solicitante"; as cotações ficam, só a escolha da cotação e as aprovações pendentes se desfazem (foram feitas sobre os dados antigos).
//  • O solicitante CANCELA o pedido inteiro (o "Descartar" de sempre) ou UM item da lista, em qualquer etapa até "Aprovado". Depois de comprado, a correção é feita pelo Compras.
// As regras abaixo são as mesmas que as funções do banco repetem (o banco não confia na tela); quem grava é sempre a função, nunca um `update` direto.
import { bancoCompras as supabase } from './banco';
import type { PedidoCompra } from './PedidoCompraTipo';

export const DEVOLVIDA = 'Devolvida';
/** As etapas em que o pedido ainda não foi comprado: dá para devolver e para cancelar. */
export const ETAPAS_ANTES_DA_COMPRA = ['Pendente', 'Em Andamento', 'Aguardando Aprovação', 'Aprovado'];

const nomeado = (i: unknown) => String((i as { nome?: unknown } | null)?.nome ?? '').trim() !== '';

/** Os itens da lista do pedido, cada um com a POSIÇÃO que o banco usa (é a posição na lista inteira, contando os de nome vazio). */
export function itensDoPedido(p: Pick<PedidoCompra, 'itens'> | null | undefined): { indice: number; nome: string; quantidade: number; descricao: string }[] {
  const lista = Array.isArray(p?.itens) ? p!.itens : [];
  return lista.map((i: { nome?: unknown; quantidade?: unknown; descricao?: unknown }, indice: number) => ({
    indice, nome: String(i?.nome ?? '').trim(), quantidade: Number(i?.quantidade) || 1, descricao: String(i?.descricao ?? '').trim(),
  })).filter((i: { nome: string }) => i.nome !== '');
}

/** O Compras devolve ao solicitante: só quem gere o Compras e só antes da compra. */
export const podeDevolverAoSolicitante = (p: Pick<PedidoCompra, 'status_compra'> | null | undefined, gestor: boolean) =>
  gestor && ETAPAS_ANTES_DA_COMPRA.includes(String(p?.status_compra));

/** O solicitante (que não é do Compras) só cancela até "Aprovado" (e quando o pedido está devolvido a ele). */
export const solicitanteAindaCancela = (p: Pick<PedidoCompra, 'status_compra'> | null | undefined) =>
  ETAPAS_ANTES_DA_COMPRA.includes(String(p?.status_compra)) || p?.status_compra === DEVOLVIDA;

/**
 * Pode cancelar o pedido inteiro? O Compras (gestor) cancela como sempre cancelou ("Descartar": qualquer etapa, menos Recebido e o que já está descartado);
 * o solicitante só até "Aprovado" (decidido em 02/12/2026): depois de comprado o pedido já foi realizado e se corrige de outra forma.
 */
export function podeCancelarPedido(p: Pick<PedidoCompra, 'status_compra'> | null | undefined, gestor: boolean, ehSolicitante: boolean): boolean {
  const st = String(p?.status_compra || '');
  if (!st || st === 'Recebido' || st === 'Descartada') return false;
  if (gestor) return true;
  return ehSolicitante && solicitanteAindaCancela(p);
}

/** Pode cancelar UM item? Antes da compra, quem solicitou ou quem gere o Compras, e só se sobra outro item (senão é o pedido inteiro). */
export function podeCancelarItem(p: PedidoCompra | null | undefined, gestor: boolean, ehSolicitante: boolean): boolean {
  if (!p || !(gestor || ehSolicitante)) return false;
  if (!solicitanteAindaCancela(p)) return false;
  return itensDoPedido(p).length >= 2;
}

/** A marca "Corrigido pelo solicitante" só aparece enquanto o Compras ainda está tratando o pedido (Pendente e Em Andamento). */
export const temMarcaDeCorrigido = (p: Pick<PedidoCompra, 'status_compra' | 'corrigida_em'> | null | undefined) =>
  !!p?.corrigida_em && ['Pendente', 'Em Andamento'].includes(String(p.status_compra));

export type Resultado = { ok: true; dados: Record<string, any> } | { ok: false; erro: string }; // any-ok: o banco devolve o resumo do que fez

// as frases do banco (códigos CD e CI) já saem em português: voltam como vieram
function frase(e: { code?: string; message?: string } | null): string {
  const msg = String(e?.message || '').trim();
  if (/^C[DI]\d{3}$/.test(String(e?.code || ''))) return msg;
  if (/failed to fetch|networkerror|load failed/i.test(msg)) return 'Sem conexão com o servidor. Confira a internet e tente de novo.';
  return (msg || 'Não foi possível concluir.') + ' (se repetir, avise a TI)';
}

async function chamar(nome: 'compras_devolver' | 'compras_corrigir_devolucao' | 'compras_cancelar_item', args: Record<string, unknown>): Promise<Resultado> {
  const { data, error } = await (supabase as any).rpc(nome, args); // any-ok: o nome da função vem de uma lista fechada
  if (error) return { ok: false, erro: frase(error) };
  return { ok: true, dados: (data || {}) as Record<string, any> }; // any-ok: resumo devolvido pelo banco
}

/** O Compras devolve o pedido ao solicitante (motivo obrigatório). */
export const devolverAoSolicitante = (pedidoId: string, motivo: string) => chamar('compras_devolver', { p_pedido_id: pedidoId, p_motivo: motivo });
/** O solicitante corrige e devolve ao Compras (resumo do que foi corrigido, obrigatório). O Compras também pode retomar o pedido sem a correção. */
export const corrigirEDevolverAoCompras = (pedidoId: string, resumo: string) => chamar('compras_corrigir_devolucao', { p_pedido_id: pedidoId, p_resumo: resumo });
/** Cancela UM item da lista (a posição é a de `itensDoPedido`). Tudo ou nada. */
export const cancelarItemDoPedido = (pedidoId: string, indice: number, motivo: string) => chamar('compras_cancelar_item', { p_pedido_id: pedidoId, p_indice: indice, p_motivo: motivo });

/** O que o solicitante lê quando o item sai e a escolha da cotação é desfeita. */
export function frasePosCancelamentoDeItem(d: Record<string, any>): string { // any-ok: resumo devolvido pelo banco
  const partes = [`Item "${d.item_nome}" cancelado.`];
  if (d.escolha_desfeita && d.para === 'Em Andamento' && d.de !== 'Em Andamento') partes.push('A escolha da cotação e a aprovação foram desfeitas: o Compras escolhe de novo.');
  if (Number(d.cotacoes_sem_linhas) > 0) partes.push('Há cotação sem a lista de itens: o Compras confere o valor dela.');
  return partes.join(' ');
}
