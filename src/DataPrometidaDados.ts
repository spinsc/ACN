// Gravação e leituras da data prometida (Comercial, Onda 4). Regras em DataPrometida.ts; quem grava a mudança é o banco (op_prometida_gravar).
import { bancoLogistica as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import type { pedidoParaGravar } from './DataPrometida';
import type { Opl } from './OpTipo';

const COLUNAS_DA_PROMETIDA = 'id,opl,status_geral,fluxo_entrega,tipo_projeto,data_prometida,prometida_dias,data_prevista_entrega,data_chegada_veiculo,veiculo_chegou_em,responsavel_comercial,vendedor,responsavel_comercial_pessoa_id,vendedor_pessoa_id';

/** `reler` = alguém mexeu antes (ou a OP sumiu): a tela precisa ler de novo. */
export async function gravarPrometida(pedido: ReturnType<typeof pedidoParaGravar>): Promise<{ erro: string; reler: boolean }> {
  const { error } = await supabase.rpc('op_prometida_gravar', pedido);
  if (error) return { erro: explicarErroDoBanco(error), reler: error.code === 'PR003' || error.code === 'PR004' };
  return { erro: '', reler: false };
}

export async function lerPrometidaDaOp(id: string): Promise<{ op: Opl | null; erro: string }> {
  const { data, error } = await supabase.from('oples').select(COLUNAS_DA_PROMETIDA).eq('id', id).maybeSingle();
  if (error) return { op: null, erro: explicarErroDoBanco(error) };
  return { op: (data as unknown as Opl) || null, erro: '' };
}

/** As unidades do lote da OP, para marcar de uma vez os carros que chegaram. Leitura que falha devolve o erro, nunca "nenhuma". */
export async function lerUnidadesDoCarro(opl: string): Promise<{ lista: Opl[]; erro: string }> {
  const base = String(opl || '').split('/')[0];
  // a primeira unidade de um lote desmembrado fica sem "/NN": entra pelo número da venda
  const { data, error } = await supabase.from('oples')
    .select('id,opl,status_geral,fluxo_entrega,tipo_projeto,excluida_em,veiculo_chegou_em,modelo,placa,chassi,cliente_nome')
    .or(`opl.eq."${base}",opl.like."${base}/%"`).order('opl');
  if (error) return { lista: [], erro: explicarErroDoBanco(error) };
  return { lista: (data || []) as unknown as Opl[], erro: '' };
}
