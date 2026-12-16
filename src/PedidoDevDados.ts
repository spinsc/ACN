// PCP 3.3: a leitura dos pedidos de desenvolvimento do PCP ainda abertos, para a linha da triagem (ver PedidoDevRegras.ts). Os pedidos abertos são poucos: lê todos e filtra as OPs da tela.
import { bancoDesenvolvimento as supabase } from './banco';
import type { ItemDaTriagem, PedidoDaTriagem } from './PedidoDevRegras';

export async function lerPedidosDeDesenvolvimento(opIds: string[]): Promise<{ pedidos: PedidoDaTriagem[]; itens: ItemDaTriagem[]; erro: string }> {
  const vazio = { pedidos: [], itens: [], erro: '' };
  if (!opIds.length) return vazio;
  const { data, error } = await supabase.from('engenharia_desenvolvimento').select('id,opl_id,opl_ids,preciso_para,previsao_entrega,prioridade,situacao').eq('origem', 'pcp').eq('concluida', false);
  if (error) return { ...vazio, erro: error.message };
  const daTela = new Set(opIds);
  const pedidos = (data || []).filter(p => p.situacao !== 'cancelada' && (daTela.has(String(p.opl_id)) || (p.opl_ids || []).some(id => daTela.has(String(id)))));
  if (!pedidos.length) return vazio;
  const itens = await supabase.from('engenharia_desenvolvimento_itens').select('desenvolvimento_id,situacao,descricao').in('desenvolvimento_id', pedidos.map(p => p.id)).order('criado_em');
  if (itens.error) return { ...vazio, erro: itens.error.message };
  return { pedidos, itens: itens.data || [], erro: '' };
}
