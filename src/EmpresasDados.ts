// O perfil das duas empresas lido do banco (`fiscal_emitentes`), para o que sai para fora: ordem de compra, contrato, impresso (04/12/2026).
// Regra "Uma operação, dois CNPJ": razão social, CNPJ e endereço vêm do perfil, nunca escritos no código. Leitura de quem entrou; o perfil muda pouco,
// então a resposta boa fica guardada enquanto a página está aberta (a que falha não fica: a próxima tentativa lê de novo).
import { bancoFiscal as supabase } from './banco';
import type { PerfilDaEmpresa } from './Empresas';

const COLUNAS = 'codigo, razao_social, nome_fantasia, cnpj, inscricao_estadual, logradouro, numero, complemento, bairro, cidade, uf, cep, telefone, email_fiscal';
let guardado: PerfilDaEmpresa[] | null = null;

/** Os perfis das empresas. Leitura recusada devolve `erro` (nunca "sem empresas"): o impresso avisa em vez de sair com dado errado. */
export async function lerPerfisDasEmpresas(): Promise<{ perfis: PerfilDaEmpresa[]; erro: string | null }> {
  if (guardado) return { perfis: guardado, erro: null };
  const { data, error } = await supabase.from('fiscal_emitentes').select(COLUNAS).eq('ativo', true).order('codigo');
  if (error) return { perfis: [], erro: error.message };
  guardado = (data || []) as PerfilDaEmpresa[];
  return { perfis: guardado, erro: null };
}
