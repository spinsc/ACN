// Leitura da "NF lida que não é de nenhum pedido aberto" (11/12/2026, item 11 das melhorias de baixa prioridade da aba "Aguardando Recebimento"):
// os comprovantes de recebimento que citam o número da nota. Leitura recusada devolve `erro` e a fila diz que não conferiu: nunca "a nota não foi recebida".
import { bancoLogistica as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { numerosDaNota, type ComprovanteDaNota } from './RecebimentoNotaSemPedido';

/** Os comprovantes dos últimos 180 dias cujo texto de NF cita o número (qualquer fornecedor: quem escolhe o fornecedor é a regra pura). */
export async function lerComprovantesDaNota(numero: number, hoje: Date = new Date()): Promise<{ comprovantes: ComprovanteDaNota[]; erro: string }> {
  const desde = new Date(hoje.getTime() - 180 * 86400e3).toISOString();
  const { data, error } = await supabase.from('logistica_manifestos')
    .select('id, data, nf_referencia, remetente, pedido_compra_id')
    .eq('tipo', 'Recebimento').gte('data_criacao', desde).ilike('nf_referencia', `%${Math.trunc(numero)}%`);
  if (error) return { comprovantes: [], erro: explicarErroDoBanco(error) };
  const alvo = String(Math.trunc(numero));
  const linhas = (data || []).filter((m) => numerosDaNota(m.nf_referencia).includes(alvo));
  const ids = [...new Set(linhas.map((m) => String(m.pedido_compra_id || '')).filter(Boolean))];
  const numeros = new Map<string, string>();
  if (ids.length) {
    // sem o número do pedido a nota continua achada ("comprovante sem pedido" seria mentira): o texto fica só com o dia
    const { data: ps } = await supabase.from('pcp_pedidos_compra').select('id, numero_pedido').in('id', ids);
    for (const p of ps || []) numeros.set(String(p.id), String(p.numero_pedido || ''));
  }
  return {
    comprovantes: linhas.map((m) => ({
      id: String(m.id), dia: String(m.data || '').slice(0, 10), nf: String(m.nf_referencia || ''), fornecedor: String(m.remetente || ''),
      pedidoId: m.pedido_compra_id ? String(m.pedido_compra_id) : null, numeroPedido: m.pedido_compra_id ? (numeros.get(String(m.pedido_compra_id)) || '') : '',
    })),
    erro: '',
  };
}
