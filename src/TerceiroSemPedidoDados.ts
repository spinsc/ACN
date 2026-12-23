// Quais OPs já têm serviço de terceiro pedido (5.5 do PLANO_PCP.md e a conferência ao liberar a produção, 5.1). Só lê.
// Uma consulta pequena por bloco de OPs, pelo índice da ligação (`terceiros_servicos_ligacao_idx`: ligacao_tipo + ligacao_id), só das OPs marcadas.
// **Leitura recusada devolve `erro` e nenhum conjunto**: nunca vale como "nenhuma tem pedido" (o selo e a conferência diriam que todas estão sem pedido).
import { bancoTerceiros } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';

/** Em quantas OPs por consulta (o endereço do pedido não passa do limite com 100 ids). */
const POR_BLOCO = 100;

export async function lerOpsComServicoPedido(ids: readonly string[]): Promise<{ comPedido: Set<string> | null; erro: string | null }> {
  const comPedido = new Set<string>();
  const unicos = [...new Set((ids || []).map(String))];
  for (let i = 0; i < unicos.length; i += POR_BLOCO) {
    const bloco = unicos.slice(i, i + POR_BLOCO);
    const { data, error } = await bancoTerceiros.from('terceiros_servicos').select('ligacao_id,status').eq('ligacao_tipo', 'op').in('ligacao_id', bloco);
    if (error) return { comPedido: null, erro: explicarErroDoBanco(error) };
    (data || []).forEach((s) => { if (s.status !== 'cancelado' && s.ligacao_id) comPedido.add(String(s.ligacao_id)); });
  }
  return { comPedido, erro: null };
}
