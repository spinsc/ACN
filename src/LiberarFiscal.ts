// ─────────────────────────────────────────────────────────────────────────────
// A CONFERÊNCIA DO "LIBERAR FISCAL" (pedido do Matheus Spinelli em 09/12/2026) — regras puras, sem banco
//
// "Ao acionar o Liberar Fiscal, abrir tela com resumo das informações pertinentes ao Fiscal e possibilidade de corrigir ou completar as informações, inclusive resumo do
//  que compõe o valor final a ser cobrado." Decisões dele (10/12/2026): conferência dos dados obrigatórios para emitir a nota; corrigir ali o cliente e o CPF/CNPJ, a empresa
//  que fatura, os valores (venda e frete cobrado, só quem vê valores), o endereço e um recado ao Fiscal; quem não vê valores vê o resumo sem dinheiro e libera;
//  no lote, uma janela só com uma linha por OP.
//
// O que BARRA a liberação (suposição minha, a confirmar com o Matheus): o que a própria janela corrige e sem o que o Fiscal não emite — o nome do cliente, um CPF/CNPJ
// válido (o do cliente ou o de faturamento), a empresa que fatura e, para quem vê valores, um valor total maior que zero. Os dados fiscais do CADASTRO (NCM, CEST,
// inscrição…: FiscalProntidao.ts) só AVISAM, como no Faturamento: quem completa é o Fiscal, em Cadastros fiscais.
// ─────────────────────────────────────────────────────────────────────────────
import { documentoValido, soDigitos } from './FiscalRegras.ts';
import { codigoDaEmpresa } from './Empresas.ts';
import { opPedeRespostaDoFrete } from './FreteCobrado.ts';

/** Os campos que a janela lê e corrige (fora o dinheiro, que mora em `oples_valores`). */
export const CAMPOS_DA_CONFERENCIA = [
  'cliente_id', 'cliente_nome', 'cliente_documento', 'razao_social_faturamento', 'cnpj_faturamento',
  'faturamento_empresa', 'faturamento_empresa_servico',
  'destino_cep', 'destino_cidade', 'destino_uf', 'destino_logradouro', 'destino_numero', 'destino_bairro', 'destino_complemento',
  'somar_frete', 'obs_fiscal',
] as const;
export type CampoDaConferencia = typeof CAMPOS_DA_CONFERENCIA[number];
export type FormDaConferencia = Record<CampoDaConferencia, string>;

/** O que a leitura da OP traz (só as colunas que a janela usa). */
export type OpDaConferencia = { id: string; opl: string; status_geral?: string | null; fluxo_entrega?: string | null; tipo_projeto?: string | null; [k: string]: unknown };

const txt = (v: unknown) => (v == null ? '' : String(v));

/** O formulário de partida: o que a OP tem hoje. `somar_frete` vira 'true', 'false' ou ''. */
export function formDaOp(op: OpDaConferencia): FormDaConferencia {
  const f = {} as FormDaConferencia;
  for (const c of CAMPOS_DA_CONFERENCIA) f[c] = txt(op[c]);
  return f;
}

/** O documento que vai na nota: o CPF/CNPJ de faturamento, se a nota sai para outro nome; senão o do cliente. */
export function documentoDaNota(f: FormDaConferencia): string {
  return soDigitos(f.cnpj_faturamento) || soDigitos(f.cliente_documento);
}

/** O que falta para o Fiscal emitir, nas palavras de quem libera. Lista vazia = pode liberar. `total` só conta para quem vê valores (null = não vê ou não leu). */
export function faltasParaLiberar(op: OpDaConferencia, f: FormDaConferencia, total: { verValores: boolean; valor: number | null }): string[] {
  const faltas: string[] = [];
  if (!f.cliente_nome.trim() && !f.razao_social_faturamento.trim()) faltas.push('o nome do cliente');
  const doc = documentoDaNota(f);
  if (!doc) faltas.push('o CPF ou CNPJ para a nota');
  else if ((doc.length !== 11 && doc.length !== 14) || !documentoValido(doc)) faltas.push('um CPF ou CNPJ válido (confira os dígitos)');
  if (!codigoDaEmpresa(f.faturamento_empresa)) faltas.push('a empresa que fatura (ACN ou DETECH)');
  if (opPedeRespostaDoFrete(op.tipo_projeto, op.fluxo_entrega) && f.somar_frete === '') faltas.push('se o frete cotado soma ao valor cobrado (Sim ou Não)');
  if (total.verValores && !(total.valor != null && total.valor > 0)) faltas.push('o valor total da OP (maior que zero)');
  return faltas;
}

/** Os campos que mudaram (os que vão ao banco), já no formato de gravação. Texto vazio vira nulo; o documento vai só com os dígitos; `somar_frete` vira booleano. */
export function mudancasDaConferencia(op: OpDaConferencia, f: FormDaConferencia): Record<string, string | boolean | null> {
  const antes = formDaOp(op);
  const m: Record<string, string | boolean | null> = {};
  for (const c of CAMPOS_DA_CONFERENCIA) {
    const a = c === 'cliente_documento' || c === 'cnpj_faturamento' ? soDigitos(antes[c]) : antes[c].trim();
    const d = c === 'cliente_documento' || c === 'cnpj_faturamento' ? soDigitos(f[c]) : f[c].trim();
    if (a === d) continue;
    if (c === 'somar_frete') m[c] = d === '' ? null : d === 'true';
    else if (c === 'faturamento_empresa' || c === 'faturamento_empresa_servico') m[c] = codigoDaEmpresa(d) ?? (d || null);
    else m[c] = d || null;
  }
  return m;
}

/** Os nomes dos campos mudados, para o histórico da OP (sem valores: o histórico é lido por quem não vê valores). */
export const ROTULO_DO_CAMPO: Record<CampoDaConferencia, string> = {
  cliente_id: 'ligação com o cadastro', cliente_nome: 'cliente', cliente_documento: 'CPF/CNPJ do cliente', razao_social_faturamento: 'razão social da nota', cnpj_faturamento: 'CPF/CNPJ da nota',
  faturamento_empresa: 'empresa que fatura', faturamento_empresa_servico: 'empresa da NFS-e',
  destino_cep: 'CEP', destino_cidade: 'cidade', destino_uf: 'UF', destino_logradouro: 'rua', destino_numero: 'número', destino_bairro: 'bairro', destino_complemento: 'complemento',
  somar_frete: 'somar o frete', obs_fiscal: 'recado ao Fiscal',
};

/** O documento digitado errado (diferente de vazio) é recusado ao salvar, mesmo sem liberar. */
export function erroDoDocumento(v: string, rotulo: string): string {
  const d = soDigitos(v);
  if (!d) return '';
  if ((d.length !== 11 && d.length !== 14) || !documentoValido(d)) return `${rotulo}: o CPF tem 11 dígitos e o CNPJ 14, e os dígitos precisam conferir.`;
  return '';
}
