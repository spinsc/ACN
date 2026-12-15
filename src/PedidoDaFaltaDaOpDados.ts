// "Aguardando PC-…, previsão" na linha da fila (Onda 2, item 2.3, 15/12/2026): a leitura em lote dos pedidos de falta de OP que ainda estão a caminho. Roda junto da atualização da fila, UMA leitura por
// ciclo para todas as OPs da tela (nunca uma por OP). Leitura recusada devolve `erro`: a tela NÃO afirma "a OP não espera nada" nesse caso (a falta continua valendo e o almoxarife vê a faixa).
import { bancoCompras as supabase } from './banco';
import { COMPRA_ENCERRADA, aguardandoDaOp, type Aguardando } from './PedidoDaFaltaDaOp';

const LOTE = 100;
const COLUNAS = 'id,numero_pedido,status_compra,opl,itens,prazo_entrega,data_prevista_recebimento';

/** Para cada OP (pelo número), o que ela espera do Compras. Só as OPs que esperam algo entram no mapa. */
export async function lerAguardandoDasOps(ops: readonly { opl?: unknown }[], hoje: string): Promise<{ mapa: Map<string, Aguardando[]>; erro: string }> {
  const numeros = [...new Set(ops.map((o) => String(o?.opl ?? '').trim()).filter(Boolean))];
  if (!numeros.length) return { mapa: new Map(), erro: '' };
  const pedidos: { id?: unknown; numero_pedido?: string | null; status_compra?: string | null; opl?: string | null; itens?: unknown; prazo_entrega?: string | null; data_prevista_recebimento?: string | null }[] = [];
  for (let i = 0; i < numeros.length; i += LOTE) {
    const { data, error } = await supabase.from('pcp_pedidos_compra').select(COLUNAS)
      .eq('vinculo_tipo', 'estoque').in('opl', numeros.slice(i, i + LOTE))
      .not('status_compra', 'in', `(${COMPRA_ENCERRADA.map((s) => `"${s}"`).join(',')})`);
    if (error) return { mapa: new Map(), erro: error.message };
    pedidos.push(...(data || []));
  }
  const mapa = new Map<string, Aguardando[]>();
  for (const n of numeros) {
    const a = aguardandoDaOp(pedidos, n, hoje);
    if (a.length) mapa.set(n, a);
  }
  return { mapa, erro: '' };
}
