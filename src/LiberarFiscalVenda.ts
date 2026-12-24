// "Usar em todas as OPs desta venda", na janela do Liberar Fiscal (Onda 2 do PLANO_COMERCIAL.md, 2.1; decisão do Matheus em 24/12/2026): o cliente do cadastro e o CPF/CNPJ
// escolhidos numa OP vão a TODAS as OPs da venda que ainda não têm nota, inclusive as que estão na fábrica. Puro, sem banco: src/__tests__/regras/liberar_fiscal_venda.test.ts.
import { soDigitos, documentoValido } from './FiscalRegras.ts';
import { chaveDaVenda } from './VendasEsperando';
import type { FormDaConferencia } from './LiberarFiscal';

/** Os campos do cliente que a venda compartilha. A razão social e o CNPJ "na nota" só seguem quando preenchidos (senão apagariam o de outra OP). */
export const CAMPOS_DO_CLIENTE = ['cliente_id', 'cliente_nome', 'cliente_documento', 'razao_social_faturamento', 'cnpj_faturamento'] as const;
export type CampoDoCliente = typeof CAMPOS_DO_CLIENTE[number];
export const ehCampoDoCliente = (c: string): c is CampoDoCliente => (CAMPOS_DO_CLIENTE as readonly string[]).includes(c);

/** Só há o que levar quando a OP de origem tem o cliente escrito e um CPF/CNPJ válido (documento vazio apagaria o das outras; inválido se espalharia). */
export function podeUsarNaVenda(f: FormDaConferencia | undefined): boolean {
  if (!f || !f.cliente_nome.trim()) return false;
  const doc = soDigitos(f.cliente_documento);
  return (doc.length === 11 || doc.length === 14) && documentoValido(doc);
}

/** Os campos que vão às outras OPs: NUNCA um campo vazio. A ligação só vai se existe; a razão social e o CNPJ "na nota", só quando preenchidos. */
export function clienteDaVenda(f: FormDaConferencia): Partial<Record<CampoDoCliente, string>> {
  const c: Partial<Record<CampoDoCliente, string>> = { cliente_nome: f.cliente_nome, cliente_documento: f.cliente_documento };
  if (f.cliente_id) c.cliente_id = f.cliente_id;
  if (f.razao_social_faturamento.trim()) c.razao_social_faturamento = f.razao_social_faturamento;
  if (soDigitos(f.cnpj_faturamento) && documentoValido(soDigitos(f.cnpj_faturamento))) c.cnpj_faturamento = f.cnpj_faturamento;
  return c;
}

/** O que vai ao banco para as OPs da venda fora da janela: o documento só com os dígitos. */
export function clienteParaGravar(f: FormDaConferencia): Record<string, string> {
  return Object.fromEntries(Object.entries(clienteDaVenda(f)).map(([k, v]) => [k, k === 'cliente_documento' || k === 'cnpj_faturamento' ? soDigitos(v) : String(v).trim()]));
}

export type OpIrma = {
  id: string; opl: string; status_geral?: string | null; crm_oportunidade_id?: string | null;
  numero_nf?: string | null; numero_nf_servico?: string | null; data_emissao_nf?: string | null; excluida_em?: string | null;
};

/** Ainda recebe o cliente: viva e sem nota (nem faturada, nem cancelada). */
export const aceitaOCliente = (o: OpIrma): boolean =>
  !o.excluida_em && !o.numero_nf && !o.numero_nf_servico && !o.data_emissao_nf && !['Faturado', 'Faturado e Disponivel para Entrega', 'Cancelado'].includes(String(o.status_geral || ''));

/** As outras OPs da mesma venda que ainda aceitam o cliente: o mesmo card, ou o mesmo número sem /NN. OP de OUTRO card nunca entra, mesmo com o número igual. */
export function outrasDaVenda<T extends OpIrma>(origem: OpIrma, todas: readonly T[]): T[] {
  const card = String(origem.crm_oportunidade_id || '');
  const numero = chaveDaVenda({ opl: origem.opl });
  return todas.filter(o => {
    if (o.id === origem.id || !aceitaOCliente(o)) return false;
    const outro = String(o.crm_oportunidade_id || '');
    if (card && outro) return outro === card;
    return chaveDaVenda({ opl: o.opl }) === numero;
  });
}

/** "A1.2612/02, A1.2612/03 e mais 5" */
export function listaCurta(ops: readonly { opl: string }[], limite = 8): string {
  const nomes = ops.map(o => o.opl).sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
  return nomes.length <= limite ? nomes.join(', ') : `${nomes.slice(0, limite).join(', ')} e mais ${nomes.length - limite}`;
}
