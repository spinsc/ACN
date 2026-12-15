// Sinal de falta de estoque na fila (Onda 2, item 2.4, 15/12/2026): a leitura em lote. Roda junto da atualização da fila (uma vez por ciclo, sem consulta própria por OP):
// um pedido para os cadastros dos itens citados e um para o que cada OP já baixou do estoque. Leitura recusada devolve `erro` — a tela NÃO afirma "o estoque cobre" nesse caso.
import { bancoAlmoxarifado as supabase } from './banco';
import { itensQueAsOpsPedem, sinaisDeEstoque, type FaltaNoEstoque, type ItemControlado, type OpParaOSinal } from './SinalDeEstoque';

const MOTIVO_KITING = 'kiting';   // o mesmo `MOTIVO.KITING` de Estoque.tsx (não se importa de lá para não puxar a tela do estoque para a fila)
const LOTE = 150;

export async function lerSinaisDeEstoque(ops: readonly OpParaOSinal[], doTelecom: boolean): Promise<{ mapa: Map<string, FaltaNoEstoque[]>; erro: string }> {
  const ids = itensQueAsOpsPedem(ops, doTelecom);
  if (!ids.length) return { mapa: new Map(), erro: '' };
  const itens = new Map<string, ItemControlado>();
  for (let i = 0; i < ids.length; i += LOTE) {
    const { data, error } = await supabase.from('cadastro_itens').select('id,codigo,nome,unidade,estoque_atual,controla_estoque').in('id', ids.slice(i, i + LOTE));
    if (error) return { mapa: new Map(), erro: error.message };
    for (const it of data || []) itens.set(String(it.id), it);
  }
  const controlados = new Set([...itens.values()].filter(i => i.controla_estoque).map(i => String(i.id)));
  if (!controlados.size) return { mapa: new Map(), erro: '' };
  // o que cada OP já baixou do estoque (kit reaberto): só das OPs que têm item controlado na lista
  const opsComControle = ops.filter(o => (o.bom_itens as { item_id?: unknown }[] | undefined)?.some(l => l?.item_id && controlados.has(String(l.item_id))));
  const baixado = new Map<string, Map<string, number>>();
  const idsOps = opsComControle.map(o => String(o.id));
  for (let i = 0; i < idsOps.length; i += LOTE) {
    const { data, error } = await supabase.from('estoque_movimentos').select('item_id,tipo,quantidade,vinculo_id')
      .eq('vinculo_tipo', 'op').eq('motivo', MOTIVO_KITING).in('vinculo_id', idsOps.slice(i, i + LOTE));
    if (error) return { mapa: new Map(), erro: error.message };
    for (const m of data || []) {
      const porItem = baixado.get(String(m.vinculo_id)) || new Map<string, number>();
      porItem.set(String(m.item_id), (porItem.get(String(m.item_id)) || 0) + (m.tipo === 'saida' ? 1 : -1) * (Number(m.quantidade) || 0));
      baixado.set(String(m.vinculo_id), porItem);
    }
  }
  return { mapa: sinaisDeEstoque(ops, itens, baixado, doTelecom), erro: '' };
}
