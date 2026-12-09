// Leitura e gravação de "aplicar ao cadastro o custo e o dado fiscal da última nota" (09/12/2026, E6; regras em FiscalCustoAplicar.ts, banco em supabase/sql/fiscal_custo_aplicar.sql).
// A ÚNICA porta de gravação é a função do banco `fiscal_custo_aplicar` (tudo ou nada, confere de novo a nota, o item, quem pode e o "antes"): nada daqui faz `update` direto no cadastro.
// Leitura recusada devolve `erro` (nunca "item sem custo" nem "nenhuma aplicação").
import { bancoCadastros, bancoFiscal as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import { lerValoresDosItens } from './CadastroItensValores';
import { lerFiscalDosItens } from './FiscalDados';
import { traduzirErroDaAplicacao, type CadastroAtual, type PedidoDeAplicacao } from './FiscalCustoAplicar';
import type { UsuarioLogado } from './UsuarioLogado';

const numero = (v: unknown): number => (v == null || v === '' || !Number.isFinite(Number(v)) ? 0 : Number(v));

export type CadastroLido = { cad: CadastroAtual | null; opsComNota: number | null; erro: string };

/** O que o cadastro do item tem AGORA, lido do banco (nunca o que está digitado na ficha, que pode ter alteração por salvar). Soma, se o banco responder, quantas OPs já têm nota com o item. */
export async function lerCadastroParaAplicar(itemId: string): Promise<CadastroLido> {
  const falha = (erro: string): CadastroLido => ({ cad: null, opsComNota: null, erro });
  const { data: item, error } = await bancoCadastros.from('cadastro_itens').select('codigo,nome,ativo,moeda,compra_multiplo,ipi_pct,st_pct,ncm').eq('id', itemId).maybeSingle();
  if (error) return falha(explicarErroDoBanco(error));
  if (!item) return falha('O item não foi encontrado: talvez tenha sido apagado. Feche e abra de novo.');
  const valores = await lerValoresDosItens([itemId]);
  if (valores.erro) return falha('Não foi possível ler o custo do cadastro (' + valores.erro + ').');
  const fiscal = await lerFiscalDosItens([itemId]);
  if (fiscal.erro) return falha('Não foi possível ler os dados fiscais do item (' + fiscal.erro + ').');
  // o aviso das OPs já faturadas é só informação: se a leitura falhar a janela diz que não conferiu, em vez de dizer que não há
  const { data: ops, error: erroOps } = await supabase.rpc('fiscal_item_em_ops_com_nota', { p_item_id: itemId });
  const f = fiscal.mapa.get(itemId);
  return {
    cad: {
      codigo: String(item.codigo ?? ''), nome: String(item.nome ?? ''), ativo: item.ativo !== false, moeda: String(item.moeda ?? 'REAL'), compra_multiplo: numero(item.compra_multiplo) || 1,
      custo_unit: numero(valores.mapa.get(itemId)?.custo_unit), ipi_pct: numero(item.ipi_pct), st_pct: numero(item.st_pct), ncm: item.ncm ?? null,
      cest: f?.cest ?? null, cest_nao_se_aplica: !!f?.cest_nao_se_aplica, origem_fiscal: f?.origem_fiscal == null ? null : Number(f.origem_fiscal),
    },
    opsComNota: erroOps || typeof ops !== 'number' ? null : ops,
    erro: '',
  };
}

export type ResultadoDaAplicacao = { ok: true; antes: Record<string, unknown>; depois: Record<string, unknown>; diferencaPct: number | null; empresa: string } | { ok: false; erro: string; reler: boolean };

/** Aplica ao cadastro o que a pessoa marcou. Só vale se o banco confirmar (a resposta traz `ok: true`); a auditoria do sistema só é escrita depois disso. */
export async function aplicarAoCadastro(pedido: PedidoDeAplicacao, usuario: UsuarioLogado, nota: { numero: number | null; empresa: string | null }): Promise<ResultadoDaAplicacao> {
  // o pedido passa por JSON para virar o `Json` que a função recebe (os "antes" são objetos de formato livre)
  const { data, error } = await supabase.rpc('fiscal_custo_aplicar', { p: JSON.parse(JSON.stringify(pedido)) });
  if (error) { const t = traduzirErroDaAplicacao(error.code, error.message); return { ok: false, erro: t.texto, reler: t.reler }; }
  const d = data as { ok?: unknown; antes?: unknown; depois?: unknown; diferenca_pct?: unknown; empresa?: unknown } | null;
  if (!d || d.ok !== true || !d.depois || typeof d.depois !== 'object') return { ok: false, erro: 'O banco não confirmou a aplicação. Atualize a janela e confira o cadastro antes de tentar de novo.', reler: true };
  const antes = (d.antes && typeof d.antes === 'object' ? d.antes : {}) as Record<string, unknown>;
  const depois = d.depois as Record<string, unknown>;
  logChange({
    module: 'cadastro_itens', entityType: 'cadastro_itens', entityId: pedido.item_id, changeType: 'UPDATE', user: usuario, oldRow: antes, newRow: depois,
    metadata: { origem: 'nota de entrada', nota: nota.numero, empresa: d.empresa ?? nota.empresa, motivo: pedido.motivo ?? null },
  });
  return { ok: true, antes, depois, diferencaPct: d.diferenca_pct == null ? null : Number(d.diferenca_pct), empresa: String(d.empresa ?? nota.empresa ?? '') };
}

export type AplicacaoDoHistorico = {
  id: string; aplicado_em: string; aplicado_por: string | null; empresa: string | null; numero: number | null; emissao_dia: string | null; fornecedor: string | null;
  campos: string[]; antes: Record<string, unknown>; depois: Record<string, unknown>; diferenca_pct: number | null; motivo: string | null;
};
export type AplicacoesLidas = { aplicacoes: AplicacaoDoHistorico[]; erro: string };

/** O que já foi aplicado ao cadastro deste item, da mais nova para a mais velha (até 20). */
export async function lerAplicacoesDoItem(itemId: string): Promise<AplicacoesLidas> {
  const { data, error } = await supabase.rpc('fiscal_custo_aplicacoes_do_item', { p_item_id: itemId, p_limite: 20 });
  if (error) return { aplicacoes: [], erro: explicarErroDoBanco(error) };
  if (!Array.isArray(data)) return { aplicacoes: [], erro: 'O banco não respondeu o que era esperado.' };
  return {
    aplicacoes: (data as AplicacaoDoHistorico[]).map(a => ({ ...a, campos: Array.isArray(a.campos) ? a.campos : [], antes: a.antes ?? {}, depois: a.depois ?? {}, diferenca_pct: a.diferenca_pct == null ? null : Number(a.diferenca_pct) })),
    erro: '',
  };
}
