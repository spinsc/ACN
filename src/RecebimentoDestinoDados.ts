// Leituras de "para onde levar" e de "Recebidos hoje" (11/12/2026, melhorias de média prioridade da aba "Aguardando Recebimento", itens 7 e 9).
// Leitura recusada devolve `erro` e nunca vale como "nada" (a OP não lida vira "Quem separa a OP — confira"; o dia não lido não diz "nada recebido").
import { bancoLogistica as supabase } from './banco';
import { setoresDaSeparacao } from './SeparacaoEnvio';
import { lerRecebido, intervaloDoDia, type Recebido } from './RecebidosDoDia';

export type PedidoDoDestino = {
  id: string; numero_pedido: string | null; numero_oc: string | null; vinculo_tipo: string | null; vinculo_id: string | null;
  vinculo_descricao: string | null; opl: string | null; criado_por_nome: string | null;
};

/**
 * Quem separa cada OP (pelo id do vínculo e pelo número escrito no pedido): o material de OP vai para o kit dela. Só se leem as colunas que a regra
 * de SeparacaoEnvio.ts usa. Devolve um mapa por id E por número (o pedido antigo só guarda o número da OP).
 */
export async function lerSetoresDasOps(ids: string[], numeros: string[]): Promise<{ setores: Map<string, string[]>; erro: string }> {
  const setores = new Map<string, string[]>();
  const colunas = 'id, opl, tipo_projeto, fluxo_entrega, itens_vendidos, veiculo_id, data_chegada_pcp';
  const idsValidos = [...new Set(ids.filter((i) => /^[0-9a-f-]{36}$/i.test(i)))];
  const nums = [...new Set(numeros.map((n) => n.trim()).filter(Boolean))];
  const guardar = (linhas: Record<string, unknown>[] | null) => {
    for (const o of linhas || []) {
      const s = setoresDaSeparacao(o).map(String);
      setores.set(String(o.id), s);
      if (o.opl) setores.set(`opl:${String(o.opl).trim()}`, s);
    }
  };
  if (idsValidos.length) {
    const { data, error } = await supabase.from('oples').select(colunas).in('id', idsValidos);
    if (error) return { setores, erro: error.message };
    guardar(data as Record<string, unknown>[] | null);
  }
  const faltam = nums.filter((n) => !setores.has(`opl:${n}`));
  if (faltam.length) {
    const { data, error } = await supabase.from('oples').select(colunas).in('opl', faltam);
    if (error) return { setores, erro: error.message };
    guardar(data as Record<string, unknown>[] | null);
  }
  return { setores, erro: '' };
}

/** Os setores da OP de um pedido no mapa lido (`null` = a OP não foi achada ou não foi lida). */
export function setoresDoPedido(p: { vinculo_tipo?: unknown; vinculo_id?: unknown; opl?: unknown }, mapa: Map<string, string[]>): string[] | null {
  const porId = p.vinculo_tipo === 'op' && p.vinculo_id ? mapa.get(String(p.vinculo_id)) : undefined;
  if (porId) return porId;
  const porNumero = p.opl ? mapa.get(`opl:${String(p.opl).trim()}`) : undefined;
  return porNumero || null;
}

/** O que a Logística registrou no dia (comprovantes do tipo "Recebimento"), do mais novo para o mais velho, com os pedidos deles. */
export async function lerRecebidosDoDia(dia: string): Promise<{ lista: Recebido[]; pedidos: Map<string, PedidoDoDestino>; erro: string }> {
  const { de, ate } = intervaloDoDia(dia);
  const { data, error } = await supabase.from('logistica_manifestos')
    .select('id, data, data_criacao, remetente, nf_referencia, descricao, quantidade, nf_conferida, pedido_compra_id, criado_por, criado_por_nome, fotos, observacoes')
    .eq('tipo', 'Recebimento').gte('data_criacao', de).lt('data_criacao', ate)
    .order('data_criacao', { ascending: false });
  if (error) return { lista: [], pedidos: new Map(), erro: error.message };
  const linhas = (data || []) as Record<string, unknown>[];
  const ids = [...new Set(linhas.map((m) => String(m.pedido_compra_id || '')).filter(Boolean))];
  const pedidos = new Map<string, PedidoDoDestino>();
  if (ids.length) {
    const { data: ps, error: e2 } = await supabase.from('pcp_pedidos_compra')
      .select('id, numero_pedido, numero_oc, vinculo_tipo, vinculo_id, vinculo_descricao, opl, criado_por_nome').in('id', ids);
    // sem os pedidos a lista ainda serve (fornecedor, NF, o que chegou): só o número do pedido e o destino ficam em branco, e a tela avisa
    if (e2) return { lista: linhas.map((m) => lerRecebido(m, new Map())), pedidos, erro: `os pedidos dos recebimentos não foram lidos (${e2.message})` };
    for (const p of (ps || []) as PedidoDoDestino[]) pedidos.set(String(p.id), p);
  }
  return { lista: linhas.map((m) => lerRecebido(m, pedidos)), pedidos, erro: '' };
}
