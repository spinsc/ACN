// Leitura e gravação do de-para do produto das notas de entrada (09/12/2026, E4; regras em FiscalProduto.ts, banco em supabase/sql/fiscal_produtos_fornecedor.sql).
// Leitura recusada devolve `erro` (nunca "nada a ligar") e a única porta de gravação é `fiscal_produto_ligar`.
import { bancoFiscal as supabase } from './banco';
import { lerPaginado } from './LerPaginado';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import { chaveDoProduto, type CompraDoFornecedor, type ItemDoCadastro, type Ligacao, type ProdutoDaNota } from './FiscalProduto';
import type { UsuarioLogado } from './UsuarioLogado';

export type ProdutosLidos = { produtos: ProdutoDaNota[]; ligacoes: Ligacao[]; compras: CompraDoFornecedor[]; erro: string };

const numero = (v: unknown): number | null => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

export async function lerProdutosDasNotas(): Promise<ProdutosLidos> {
  const vazio = { produtos: [], ligacoes: [], compras: [] };
  const { data, error } = await supabase.rpc('fiscal_produtos_das_notas');
  if (error) return { ...vazio, erro: explicarErroDoBanco(error) };
  const d = data as { produtos?: ProdutoDaNota[]; ligacoes?: Ligacao[]; pedidos?: { cnpj: string; item_id: string; pedido: string; nfs: string[] }[] } | null;
  if (!d || !Array.isArray(d.produtos) || !Array.isArray(d.ligacoes) || !Array.isArray(d.pedidos)) return { ...vazio, erro: 'O banco não respondeu o que era esperado.' };
  return {
    produtos: d.produtos.map(p => ({ ...p, numeros: Array.isArray(p.numeros) ? p.numeros : [], valor: numero(p.valor), quantidade: numero(p.quantidade), ultima_quantidade: numero(p.ultima_quantidade), notas: Number(p.notas) || 0 })),
    ligacoes: d.ligacoes.map(l => ({ ...l, fator: numero(l.fator) })),
    compras: d.pedidos,
    erro: '',
  };
}

/** O cadastro de itens que a ligação pode escolher: ativos, sem o Conjunto Elétrico (gatilho da instalação, não é material comprado). */
export async function lerCadastroParaLigar(): Promise<{ itens: ItemDoCadastro[]; erro: string }> {
  try {
    const linhas = await lerPaginado(() => supabase.from('cadastro_itens').select('id, codigo, nome, unidade, ncm, ativo, eh_conjunto_instalacao').order('codigo').order('id'));
    return { itens: linhas.filter(i => i.ativo !== false && !i.eh_conjunto_instalacao).map(i => ({ id: i.id, codigo: String(i.codigo || ''), nome: String(i.nome || ''), unidade: i.unidade, ncm: i.ncm })), erro: '' };
  } catch (e: unknown) { return { itens: [], erro: explicarErroDoBanco(e as Error) }; }
}

export type Resposta =
  | { situacao: 'ligado'; item: ItemDoCadastro; fator: number }
  | { situacao: 'nao_e_item' }
  | { situacao: 'desligado' };

/** Grava a resposta de uma pessoa sobre um produto. `antes` = o `ligado_em` que a tela leu (vazio quando não havia): quem não leu o de agora não grava por cima. */
export async function responderProduto(p: { cnpj: string; codigo: string; unidade: string }, resposta: Resposta, antes: string, usuario: UsuarioLogado): Promise<{ ok: boolean; erro: string; reler: boolean }> {
  const corpo = {
    cnpj: p.cnpj, codigo: p.codigo, unidade: p.unidade, situacao: resposta.situacao, antes: antes || null,
    item_id: resposta.situacao === 'ligado' ? resposta.item.id : null, fator: resposta.situacao === 'ligado' ? resposta.fator : null,
  };
  const { data, error } = await supabase.rpc('fiscal_produto_ligar', { p: corpo });
  if (error || !data) return { ok: false, erro: error ? explicarErroDoBanco(error) : 'O banco não confirmou a gravação.', reler: ['LP002', 'LP003', 'LP005'].includes(error?.code || '') };
  logChange({
    module: 'fiscal', entityType: 'fiscal_produtos_fornecedor', entityId: chaveDoProduto(p), changeType: 'UPDATE', user: usuario,
    newRow: resposta.situacao === 'ligado' ? { situacao: 'ligado', item: resposta.item.codigo, fator: resposta.fator } : { situacao: resposta.situacao },
  });
  return { ok: true, erro: '', reler: false };
}

export type NossoItemDaNota = { situacao: 'ligado' | 'nao_e_item'; fator: number | null; codigo: string; nome: string; unidade: string };

/** Para a janela de uma nota: o que já se sabe dos produtos daquele fornecedor, por "código|UNIDADE". */
export async function lerLigacoesDoFornecedor(cnpj: string): Promise<{ porProduto: Map<string, NossoItemDaNota>; erro: string }> {
  const porProduto = new Map<string, NossoItemDaNota>();
  const { data, error } = await supabase.from('fiscal_produtos_fornecedor').select('codigo, unidade, situacao, fator, item_id').eq('emitente_cnpj', cnpj).neq('situacao', 'desligado');
  if (error) return { porProduto, erro: explicarErroDoBanco(error) };
  const ids = [...new Set((data || []).map(l => l.item_id).filter((x): x is string => !!x))];
  const itens = new Map<string, { codigo: string; nome: string; unidade: string }>();
  if (ids.length) {
    const r = await supabase.from('cadastro_itens').select('id, codigo, nome, unidade').in('id', ids);
    if (r.error) return { porProduto, erro: explicarErroDoBanco(r.error) };
    for (const i of r.data || []) itens.set(i.id, { codigo: String(i.codigo || ''), nome: String(i.nome || ''), unidade: String(i.unidade || '') });
  }
  for (const l of data || []) {
    const i = l.item_id ? itens.get(l.item_id) : null;
    porProduto.set(`${l.codigo}|${l.unidade}`, { situacao: l.situacao as 'ligado' | 'nao_e_item', fator: numero(l.fator), codigo: i?.codigo || '', nome: i?.nome || '', unidade: i?.unidade || '' });
  }
  return { porProduto, erro: '' };
}
