// Leitura e gravação do centro de custo por fornecedor (as duas passam só pelas funções do banco).
import { bancoFinanceiro as supabase } from './banco';
import { lerResposta, pedidoDaMarca, type FornecedorDasNotas, type LeituraDosFornecedores, type MarcaDigitada } from './CentroDoFornecedor';

export type LidosDosFornecedores = { lidos: LeituraDosFornecedores | null; erro: string };

/** Leitura recusada devolve `erro`, nunca "nenhum fornecedor". */
export async function lerFornecedoresDasNotas(): Promise<LidosDosFornecedores> {
  const { data, error } = await supabase.rpc('financeiro_fornecedores_das_notas');
  if (error) return { lidos: null, erro: error.message };
  const lidos = lerResposta(data);
  return lidos ? { lidos, erro: '' } : { lidos: null, erro: 'o banco não respondeu o que era esperado' };
}

export type GravacaoDaMarca = { ok: true; contas_mudadas: number; contas_de_mes_fechado: number } | { ok: false; erro: string; reler: boolean };

export async function gravarMarcaDoFornecedor(f: FornecedorDasNotas, m: MarcaDigitada): Promise<GravacaoDaMarca> {
  const { data, error } = await supabase.rpc('financeiro_centro_do_fornecedor_gravar', { p: pedidoDaMarca(f, m) });
  if (error) return { ok: false, erro: error.message, reler: error.code === 'CF006' };
  const r = data as { ok?: boolean; contas_mudadas?: number; contas_de_mes_fechado?: number } | null;
  if (!r?.ok) return { ok: false, erro: 'O banco não confirmou a gravação.', reler: true };
  return { ok: true, contas_mudadas: Number(r.contas_mudadas) || 0, contas_de_mes_fechado: Number(r.contas_de_mes_fechado) || 0 };
}
