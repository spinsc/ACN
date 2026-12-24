// Leitura e gravação da entrada no estoque pelo recebimento (PLANO_ALMOXARIFADO 5.13). As regras puras estão em RecebimentoEstoque.ts.
import { bancoLogistica as supabase, bancoCadastros } from './banco';
import { conferirReposicaoDosMovimentos } from './Estoque';
import { explicarErroDoBanco } from './ErroDoBanco';
import { paraOBanco, type EntradaAnterior, type ItemDeEstoque, type LinhaResolvida, type RetornoDaLinha } from './RecebimentoEstoque';
import type { UsuarioLogado } from './UsuarioLogado';

export type EstoqueDoRecebimento = { itens: Map<string, ItemDeEstoque>; anteriores: EntradaAnterior[]; ultimoFator: Map<string, number>; erro: string };
export const SEM_ESTOQUE_LIDO: EstoqueDoRecebimento = { itens: new Map(), anteriores: [], ultimoFator: new Map(), erro: '' };

export async function lerItensDoEstoque(ids: string[]): Promise<{ itens: ItemDeEstoque[]; erro: string }> {
  if (!ids.length) return { itens: [], erro: '' };
  const { data, error } = await bancoCadastros.from('cadastro_itens').select('id,nome,unidade,controla_estoque,compra_multiplo').in('id', ids);
  return { itens: (data || []).map((i) => ({ id: i.id, nome: i.nome || '', unidade: i.unidade || 'un', controla: !!i.controla_estoque, embalagem: Number(i.compra_multiplo) || 1 })), erro: error ? explicarErroDoBanco(error) : '' };
}

/** O que este pedido já pôs no estoque, os itens envolvidos e o fator usado da última vez em cada um. */
export async function lerEstoqueDoRecebimento(pedidoId: string, idsDoPedido: string[]): Promise<EstoqueDoRecebimento> {
  const { data, error } = await supabase.from('compras_entradas_estoque').select('parte,indice,item_id,fator,quantidade').eq('pedido_id', pedidoId).order('id');
  const anteriores: EntradaAnterior[] = (data || []).map((a) => ({ parte: a.parte, indice: a.indice, item_id: a.item_id, fator: Number(a.fator), quantidade: Number(a.quantidade) }));
  const ids = [...new Set([...idsDoPedido, ...anteriores.map((a) => a.item_id || '')].filter(Boolean))];
  const lidos = await lerItensDoEstoque(ids);
  const ultimoFator = new Map<string, number>();
  let erroDoFator = '';
  if (ids.length) {
    const { data: usados, error: eUsados } = await supabase.from('compras_entradas_estoque').select('item_id,fator').in('item_id', ids).order('id', { ascending: false }).limit(200);
    if (eUsados) erroDoFator = explicarErroDoBanco(eUsados);
    (usados || []).forEach((u) => { if (u.item_id && !ultimoFator.has(u.item_id)) ultimoFator.set(u.item_id, Number(u.fator)); });
  }
  return { itens: new Map(lidos.itens.map((i) => [i.id, i])), anteriores, ultimoFator, erro: error ? explicarErroDoBanco(error) : (lidos.erro || erroDoFator) };
}

/** Põe no estoque (tudo ou nada, no banco) e, depois, confere o mínimo de cada item movimentado. */
export async function receberNoEstoque(pedidoId: string, parte: string, linhas: LinhaResolvida[], usuario: UsuarioLogado): Promise<{ erro: string; retorno: RetornoDaLinha[] }> {
  if (!linhas.length) return { erro: '', retorno: [] };
  const { data, error } = await supabase.rpc('estoque_receber_compra', {
    p_pedido: pedidoId, p_parte: parte, p_linhas: paraOBanco(linhas), p_criado_por: usuario?.email || '', p_criado_por_nome: usuario?.nome || '',
  });
  const r = data as { erro?: string; linhas?: (RetornoDaLinha & { item_id: string | null })[] } | null;
  if (error || !r || r.erro) return { erro: error ? explicarErroDoBanco(error) : (r?.erro || 'o banco não respondeu'), retorno: [] };
  const retorno = r.linhas || [];
  await conferirReposicaoDosMovimentos(retorno.filter((l) => l.item_id && l.movimento?.ok).map((l) => ({ itemId: String(l.item_id), movimento: l.movimento! })), usuario);
  return { erro: '', retorno };
}
