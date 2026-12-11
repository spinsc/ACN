// A unidade de cada item que deve chegar (pedido do Matheus em 11/12/2026: a linha do recebimento e a janela de receber mostram o que deve chegar, item a item).
// A lista de itens do pedido não guarda a unidade (em 11/12/2026 nenhum dos 54 itens da fila tinha): ela vem do cadastro, pelo `item_id` do item.
// Item digitado à mão (sem cadastro) fica sem unidade. Leitura recusada devolve `erro`: a tela diz que não leu, e nunca inventa unidade.
import { bancoCadastros as supabase, bancoCompras } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import type { PedidoCompra } from './PedidoCompraTipo';

/** O pedido inteiro (a fila da Logística lê só parte das colunas). Pedido que não existe mais também é erro: a janela não pode parecer vazia. */
export async function lerPedidoInteiro(id: string): Promise<{ pedido: PedidoCompra | null; erro: string | null }> {
  const { data, error } = await bancoCompras.from('pcp_pedidos_compra').select('*').eq('id', id).maybeSingle();
  if (error) return { pedido: null, erro: explicarErroDoBanco(error) };
  if (!data) return { pedido: null, erro: 'o pedido não foi encontrado' };
  return { pedido: data as PedidoCompra, erro: null };
}

/** Os `item_id` dos itens dos pedidos (sem repetir). */
export function idsDosItens(pedidos: ({ itens?: unknown } | null | undefined)[]): string[] {
  const ids = new Set<string>();
  for (const p of pedidos) for (const i of (Array.isArray(p?.itens) ? p!.itens as unknown[] : [])) {
    const id = (i as { item_id?: unknown })?.item_id;
    if (id) ids.add(String(id));
  }
  return [...ids];
}

/** Lê a unidade dos itens no cadastro, em blocos de 100. */
export async function lerUnidades(itemIds: string[]): Promise<{ unidades: Map<string, string>; erro: string | null }> {
  const unidades = new Map<string, string>();
  const ids = [...new Set((itemIds || []).filter(Boolean).map(String))];
  for (let i = 0; i < ids.length; i += 100) {
    const { data, error } = await supabase.from('cadastro_itens').select('id, unidade').in('id', ids.slice(i, i + 100));
    if (error) return { unidades: new Map(), erro: explicarErroDoBanco(error) };
    for (const l of data || []) if (l.unidade) unidades.set(String(l.id), String(l.unidade).trim());
  }
  return { unidades, erro: null };
}

/**
 * Quais itens levam campo de série no recebimento (11/12/2026, item 12 das melhorias de baixa prioridade; decisão do Matheus): os marcados "Tem número de
 * série" no Cadastro de itens. Leitura recusada devolve `erro`: a janela diz que não soube e o campo geral continua valendo, e nunca afirma que "nenhum item tem série".
 */
export async function lerItensComSerial(itemIds: string[]): Promise<{ marcados: Set<string>; erro: string | null }> {
  const marcados = new Set<string>();
  const ids = [...new Set((itemIds || []).filter(Boolean).map(String))];
  for (let i = 0; i < ids.length; i += 100) {
    const { data, error } = await supabase.from('cadastro_itens').select('id').eq('tem_serial', true).in('id', ids.slice(i, i + 100));
    if (error) return { marcados: new Set(), erro: explicarErroDoBanco(error) };
    for (const l of data || []) marcados.add(String(l.id));
  }
  return { marcados, erro: null };
}
