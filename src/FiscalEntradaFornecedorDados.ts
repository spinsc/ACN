// Leitura e gravação da ligação entre o fornecedor de uma nota de entrada e o cadastro de fornecedores (03/12/2026, E2; regras puras em FiscalEntradaFornecedor.ts, funções em
// supabase/sql/fiscal_entradas_e2.sql). Padrão do sistema: leitura recusada devolve `erro` (nunca "sem cadastros") e a gravação só vale pelo que o banco confirma. As únicas portas de
// gravação são `fiscal_entrada_fornecedor_ligar` e `fiscal_entrada_fornecedor_desligar`: nunca `update` direto em `fiscal_entradas.fornecedor_id` nem em `compras_fornecedores.cnpj_cpf` por aqui.
import { bancoFiscal as supabase } from './banco';
import { lerFornecedores, type FornecedorCompras } from './ComprasFornecedores';
import { lerXmlDaEntrada } from './FiscalEntradaDados';
import { lerArquivoFiscal, type Nota } from './FiscalXml';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import { fornecedorNovoDaNota, fraseDoErroDeLigacao, type Escolha, type FornecedorNovo } from './FiscalEntradaFornecedor';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';

/** Os cadastros de fornecedor do Compras (todos, ativos e inativos). Leitura recusada volta no `erro`. */
export async function lerCadastrosParaLigar(): Promise<{ lista: FornecedorCompras[]; erro: string | null }> {
  const r = await lerFornecedores();
  return { lista: r.lista, erro: r.erro ? explicarErroDoBanco(r.erro) : null };
}

/** O que o XML de uma nota guardada diz do fornecedor, no formato do cadastro. Só quem vê valores lê o XML; sem ele, volta o erro e a pessoa digita os dados. */
export async function lerDadosDoEmitenteNoXml(chave: string): Promise<{ dados: FornecedorNovo | null; erro: string }> {
  const x = await lerXmlDaEntrada(chave);
  if (x.erro) return { dados: null, erro: x.erro };
  const a = lerArquivoFiscal(`NFe${chave}.xml`, x.xml);
  if (a.tipo !== 'nota') return { dados: null, erro: 'O XML guardado não pôde ser lido como nota.' };
  const n = a as Nota;
  return { dados: fornecedorNovoDaNota({ emitCnpj: n.emitCnpj, emitNome: n.emitNome, emitFantasia: n.emitFantasia, emitUf: n.emitUf, emitEnd: n.emitEnd }), erro: '' };
}

export type ResultadoDaLigacao = { fornecedor_id: string; fornecedor_nome: string; criado: boolean; cnpj_gravado: boolean; ligadas: number; ja_ligadas_a_outro: number };

/**
 * Liga as notas daquele CNPJ ao fornecedor escolhido (ou cria o cadastro e liga). Tudo ou nada no banco. Quem chama já mostrou à pessoa a pergunta de confirmação.
 * Deixa o histórico: a ligação, e (quando o cadastro ganhou o CNPJ) a mudança no cadastro do fornecedor.
 */
export async function ligarFornecedorDaNota(cnpj: string, escolha: Escolha, usuario: UsuarioLogado, antes?: { cnpjDoCadastro: string | null }) {
  const args = escolha.tipo === 'existente'
    ? { p_cnpj: cnpj, p_fornecedor_id: escolha.fornecedor.id }
    : { p_cnpj: cnpj, p_novo: escolha.dados as unknown as Livre };
  const { data, error } = await supabase.rpc('fiscal_entrada_fornecedor_ligar', args);
  if (error || !data) return { ok: false as const, erro: (error && fraseDoErroDeLigacao(error)) || (error ? explicarErroDoBanco(error) : 'O banco não confirmou a ligação.'), resultado: null };
  const r = data as unknown as ResultadoDaLigacao;
  logChange({ module: 'fiscal', entityType: 'fiscal_entradas', entityId: `fornecedor:${cnpj}`, changeType: 'UPDATE', oldRow: { fornecedor_id: null }, newRow: { fornecedor_id: r.fornecedor_id, notas_ligadas: r.ligadas, cadastro_criado: r.criado }, user: usuario });
  if (r.cnpj_gravado) {
    logChange({ module: 'compras', entityType: 'compras_fornecedores', entityId: r.fornecedor_id, changeType: r.criado ? 'CREATE' : 'UPDATE',
      oldRow: { cnpj_cpf: antes?.cnpjDoCadastro ?? null }, newRow: { cnpj_cpf: cnpj, origem: 'nota de entrada' }, user: usuario });
  }
  return { ok: true as const, erro: '', resultado: r };
}

/** Desfaz a ligação das notas daquele CNPJ. O CNPJ que já foi gravado no cadastro NÃO volta a ficar vazio (quem corrige é o Compras, na aba Fornecedores). */
export async function desligarFornecedorDaNota(cnpj: string, usuario: UsuarioLogado) {
  const { data, error } = await supabase.rpc('fiscal_entrada_fornecedor_desligar', { p_cnpj: cnpj });
  if (error || !data) return { ok: false as const, erro: (error && fraseDoErroDeLigacao(error)) || (error ? explicarErroDoBanco(error) : 'O banco não confirmou.'), desligadas: 0 };
  const n = Number((data as Livre).desligadas) || 0;
  logChange({ module: 'fiscal', entityType: 'fiscal_entradas', entityId: `fornecedor:${cnpj}`, changeType: 'UPDATE', oldRow: { fornecedor_ligado: true }, newRow: { fornecedor_ligado: false, notas_desligadas: n }, user: usuario });
  return { ok: true as const, erro: '', desligadas: n };
}
