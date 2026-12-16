// Leitura e gravação do aviso "OP esperando frete sem pedido" (regras em FreteSemPedido.ts). Leitura recusada devolve `erro`: nunca vale como "não há nenhuma".
import { bancoAlmoxarifado as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { STATUS_COTACAO_FRETE } from './FluxoEntrega';
import { opsSemPedido, payloadDoPedido, type FreteLigado, type PedidoQueFaltava, type SemPedido } from './FreteSemPedido';
import type { Opl } from './OpTipo';

const COLUNAS_DA_OP = 'id,opl,cliente_nome,status_geral,tipo_projeto,fluxo_entrega,itens_vendidos,veiculo_id,data_chegada_pcp,frete_responsavel,data_prevista_entrega,destino_cep,destino_cidade,destino_uf,destino_logradouro,destino_numero,destino_bairro,destino_complemento,destino_destinatario,destino_telefone';
const COLUNAS_DO_FRETE = 'id,vinculo_id,status,criado_em,quantidade_volumes,peso_total,medida_altura,medida_largura,medida_comprimento,observacoes';

export type LeituraDoSemPedido = { lista: SemPedido[]; comRemessa: Set<string>; erro: string };

const falha = (erro: unknown): LeituraDoSemPedido => ({ lista: [], comRemessa: new Set(), erro: explicarErroDoBanco(erro as { message: string }) || 'sem resposta do banco' });

/** Roda junto com a fila, a cada minuto: no caso normal (todas com pedido) lê só o número das OPs e os fretes delas; os dados da OP só são baixados para a que está sem pedido. */
export async function lerSemPedido(setor: string, naFaixa: ReadonlySet<string> = new Set()): Promise<LeituraDoSemPedido> {
  const nada: LeituraDoSemPedido = { lista: [], comRemessa: new Set(), erro: '' };
  const { data: esperando, error } = await supabase.from('oples').select('id').eq('status_geral', STATUS_COTACAO_FRETE).limit(500);
  if (error || !esperando) return falha(error);
  if (!esperando.length) return nada;
  const { data: fretes, error: erroFrete } = await supabase.from('pcp_fretes').select(COLUNAS_DO_FRETE).in('vinculo_id', esperando.map(o => String(o.id))).in('vinculo_tipo', ['op_os', 'opl']).limit(1000);
  if (erroFrete || !fretes) return falha(erroFrete);
  const comPedido = new Set((fretes as FreteLigado[]).filter(f => f.status !== 'Cancelado').map(f => String(f.vinculo_id)));
  const semPedido = esperando.map(o => String(o.id)).filter(id => !comPedido.has(id) && !naFaixa.has(id));
  if (!semPedido.length) return nada;
  const { data: ops, error: erroOps } = await supabase.from('oples').select(COLUNAS_DA_OP).in('id', semPedido).eq('status_geral', STATUS_COTACAO_FRETE);
  if (erroOps || !ops) return falha(erroOps);
  const lista = opsSemPedido(ops as unknown as Opl[], fretes as FreteLigado[], setor, naFaixa);
  if (!lista.length) return nada;
  const { data: remessas, error: erroRemessa } = await supabase.from('op_remessas').select('opl_id').in('opl_id', lista.map(s => String(s.op.id))).eq('cancelada', false);
  if (erroRemessa || !remessas) return falha(erroRemessa);
  return { lista, comRemessa: new Set(remessas.map(r => String(r.opl_id))), erro: '' };
}

export type ResultadoDoPedido =
  | { situacao: 'aberto'; freteId: string; pedido: PedidoQueFaltava }
  | { situacao: 'ja_tinha' }
  | { situacao: 'mudou' }
  | { situacao: 'erro'; erro: string };

/** Antes de inserir relê a etapa da OP e os fretes dela: nunca abre dois, nem abre para OP que já saiu dessa espera. */
export async function abrirPedidoQueFaltava(s: SemPedido, por: { email?: string | null; nome?: string | null } | null | undefined): Promise<ResultadoDoPedido> {
  const id = String(s.op.id);
  const { data: agora, error: erroOp } = await supabase.from('oples').select('status_geral').eq('id', id).maybeSingle();
  if (erroOp) return { situacao: 'erro', erro: explicarErroDoBanco(erroOp) };
  if (!agora || agora.status_geral !== STATUS_COTACAO_FRETE) return { situacao: 'mudou' };
  const { data: jaTem, error: erroFrete } = await supabase.from('pcp_fretes').select('id').eq('vinculo_id', id).in('vinculo_tipo', ['op_os', 'opl']).neq('status', 'Cancelado').limit(1);
  if (erroFrete) return { situacao: 'erro', erro: explicarErroDoBanco(erroFrete) };
  if (jaTem?.length) return { situacao: 'ja_tinha' };
  const pedido = payloadDoPedido(s, por);
  const { data, error } = await supabase.from('pcp_fretes').insert([pedido]).select('id');
  if (error || !data?.[0]?.id) return { situacao: 'erro', erro: explicarErroDoBanco(error) || 'sem resposta do banco' };
  return { situacao: 'aberto', freteId: String(data[0].id), pedido };
}
