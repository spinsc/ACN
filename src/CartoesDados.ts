// Leitura e gravação dos cartões (16/12/2026, fatia C1; regras em CartoesRegras.ts, banco em supabase/sql/cartoes_c1.sql).
// Leitura recusada devolve `erro` (nunca "nenhum cartão"); quem lança grava só pelas funções compra_pagamento_gravar e compra_pagamento_cancelar.
import { bancoFinanceiro as supabase } from './banco';
import { lerPaginado } from './LerPaginado';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import { FRASE_DO_ERRO_DO_CARTAO, CODIGOS_DO_ESTORNO_QUE_PEDEM_RELER, ehErroDeEstornoOuAssinatura, ehErroDaLinhaDaAssinatura, type Cartao, type FormDoCartao, type LancamentoDoCartao, type FormDoPagamento, type TituloDaFatura, type EstornoEsperado } from './CartoesRegras';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Json } from './banco/tipos.financeiro';

const frase = (e: { code?: string; message?: string }) => FRASE_DO_ERRO_DO_CARTAO[e.code || ''] || explicarErroDoBanco(e as Error);

export async function lerCartoes(): Promise<{ cartoes: Cartao[]; erro: string }> {
  const { data, error } = await supabase.from('cartoes').select('id, empresa, apelido, banco, final4, dia_fechamento, dia_vencimento, ativo').order('empresa').order('apelido');
  if (error) return { cartoes: [], erro: explicarErroDoBanco(error) };
  return { erro: '', cartoes: (data || []).map(c => ({ ...c, banco: c.banco || '' })) };
}

export async function salvarCartao(f: FormDoCartao, id: string | null, usuario: UsuarioLogado): Promise<{ erro: string }> {
  const linha = { empresa: f.empresa, apelido: f.apelido.trim(), banco: f.banco.trim() || null, final4: f.final4, dia_fechamento: Number(f.dia_fechamento), dia_vencimento: Number(f.dia_vencimento) };
  const r = id
    ? await supabase.from('cartoes').update({ ...linha, atualizado_em: new Date().toISOString() }).eq('id', id).select('id')
    : await supabase.from('cartoes').insert(linha).select('id');
  if (r.error) return { erro: r.error.code === '23505' ? 'Já existe um cartão com esse nome.' : explicarErroDoBanco(r.error) };
  if (!r.data?.length) return { erro: 'O banco não confirmou a gravação do cartão.' };
  logChange({ module: 'financeiro', entityType: 'cartoes', entityId: r.data[0].id, changeType: id ? 'UPDATE' : 'CREATE', newRow: linha, user: usuario });
  return { erro: '' };
}

export async function mudarAtivoDoCartao(id: string, ativo: boolean, usuario: UsuarioLogado): Promise<{ erro: string }> {
  const r = await supabase.from('cartoes').update({ ativo, atualizado_em: new Date().toISOString() }).eq('id', id).select('id');
  if (r.error) return { erro: explicarErroDoBanco(r.error) };
  if (!r.data?.length) return { erro: 'O banco não confirmou a mudança.' };
  logChange({ module: 'financeiro', entityType: 'cartoes', entityId: id, changeType: 'UPDATE', newRow: { ativo }, user: usuario });
  return { erro: '' };
}

const CAMPOS = 'id, pedido_id, cotacao_id, descricao, fornecedor, forma, cartao_id, mercado_livre, parcelas, dia_compra, empresa, empresa_compra, estorno, conta_fixa_id';
export type Pagamento = {
  id: string; pedido_id: string; cotacao_id: string; descricao: string; fornecedor: string; forma: string; cartao_id: string; mercado_livre: boolean; parcelas: number; dia_compra: string;
  empresa: string; empresa_compra: string; estorno: boolean; conta_fixa_id: string; valor: number | null; parcelas_valores: number[];
};
type LinhaDoBanco = {
  id: string; pedido_id: string | null; cotacao_id: string | null; descricao: string | null; fornecedor: string | null; forma: string; cartao_id: string | null; mercado_livre: boolean;
  parcelas: number; dia_compra: string | null; empresa: string; empresa_compra: string | null; estorno: boolean; conta_fixa_id: string | null;
};

/** Os valores só vêm para quem vê valores (o banco decide); sem eles o lançamento segue com `valor` nulo, nunca zero. */
async function comValores(linhas: LinhaDoBanco[]): Promise<{ pagamentos: Pagamento[]; erro: string }> {
  const ids = linhas.map(l => l.id);
  const valores = new Map<string, { valor: number; parcelas_valores: number[] }>();
  for (let i = 0; i < ids.length; i += 150) {
    const { data, error } = await supabase.from('compras_pagamentos_valores').select('pagamento_id, valor, parcelas_valores').in('pagamento_id', ids.slice(i, i + 150));
    if (error) return { pagamentos: [], erro: explicarErroDoBanco(error) };
    for (const v of data || []) valores.set(v.pagamento_id, { valor: Number(v.valor), parcelas_valores: (v.parcelas_valores || []).map(Number) });
  }
  return {
    erro: '',
    pagamentos: linhas.map(l => ({
      id: l.id, pedido_id: l.pedido_id || '', cotacao_id: l.cotacao_id || '', descricao: l.descricao || '', fornecedor: l.fornecedor || '', forma: l.forma, cartao_id: l.cartao_id || '',
      mercado_livre: l.mercado_livre, parcelas: l.parcelas, dia_compra: l.dia_compra || '', empresa: l.empresa, empresa_compra: l.empresa_compra || '', estorno: l.estorno, conta_fixa_id: l.conta_fixa_id || '',
      valor: valores.get(l.id)?.valor ?? null, parcelas_valores: valores.get(l.id)?.parcelas_valores || [],
    })),
  };
}

export async function lerPagamentosDoPedido(pedidoId: string): Promise<{ pagamentos: Pagamento[]; erro: string }> {
  const { data, error } = await supabase.from('compras_pagamentos').select(CAMPOS).eq('pedido_id', pedidoId).is('cancelado_em', null).order('criado_em');
  if (error) return { pagamentos: [], erro: explicarErroDoBanco(error) };
  return comValores(data || []);
}

/** Tudo o que está no cartão de crédito, com as parcelas e o número do pedido. */
export async function lerLancamentosDoCartao(): Promise<{ lancamentos: LancamentoDoCartao[]; erro: string }> {
  try {
    const linhas = await lerPaginado(() => supabase.from('compras_pagamentos').select(CAMPOS).eq('forma', 'credito').is('cancelado_em', null).order('criado_em').order('id')) as LinhaDoBanco[];
    const parcelas = await lerPaginado(() => supabase.from('compras_pagamentos_parcelas').select('pagamento_id, n, fatura_mes, vencimento').order('pagamento_id').order('n')) as { pagamento_id: string; n: number; fatura_mes: string; vencimento: string }[];
    const v = await comValores(linhas);
    if (v.erro) return { lancamentos: [], erro: v.erro };
    const numeros = new Map<string, { numero: string; comprado: boolean }>();
    const pedidos = [...new Set(linhas.map(l => l.pedido_id).filter((x): x is string => !!x))];
    for (let i = 0; i < pedidos.length; i += 150) {
      const { data, error } = await supabase.from('pcp_pedidos_compra').select('id, numero_pedido, status_compra').in('id', pedidos.slice(i, i + 150));
      if (error) return { lancamentos: [], erro: explicarErroDoBanco(error) };
      for (const p of data || []) numeros.set(p.id, { numero: p.numero_pedido || '', comprado: ['Comprado', 'Recebido'].includes(p.status_compra || '') });
    }
    return {
      erro: '',
      lancamentos: v.pagamentos.map(p => ({ ...p, numero_pedido: numeros.get(p.pedido_id)?.numero || '', pedido_fora: !!p.pedido_id && numeros.get(p.pedido_id)?.comprado === false, faturas: parcelas.filter(x => x.pagamento_id === p.id).map(x => ({ n: x.n, fatura_mes: x.fatura_mes, vencimento: x.vencimento })) })),
    };
  } catch (e: unknown) {
    return { lancamentos: [], erro: explicarErroDoBanco(e as Error) };
  }
}

/** O que a janela "Confirmar compra" manda, um por fornecedor. */
export type PagamentoNaCompra = { cotacao_id: string | null; fornecedor: string; form: FormDoPagamento };

export type PedidoDoPagamento = { pedido_id: string | null; cotacao_id: string | null; fornecedor: string; descricao?: string };

/** Depois de confirmar a compra: grava a forma de cada fornecedor. Compra refeita corrige a que já havia. Devolve o que não gravou. */
export async function gravarPagamentosDaCompra(pedidoId: string, pagamentos: PagamentoNaCompra[], usuario: UsuarioLogado): Promise<string[]> {
  const antes = await lerPagamentosDoPedido(pedidoId);
  if (antes.erro) return pagamentos.map(p => `${p.fornecedor}: ${antes.erro}`);
  const falhas: string[] = [];
  for (const p of pagamentos) {
    const atual = antes.pagamentos.find(x => (x.cotacao_id || null) === (p.cotacao_id || null));
    const r = await gravarPagamento({ pedido_id: pedidoId, cotacao_id: p.cotacao_id, fornecedor: p.fornecedor }, p.form, usuario, atual?.id || null, atual ? 'Compra confirmada de novo.' : '');
    if (r.erro) falhas.push(`${p.fornecedor}: ${r.erro}`);
  }
  // compra refeita com outro fornecedor: o lançamento do fornecedor que saiu não pode continuar contando na fatura
  const novos = new Set(pagamentos.map(p => p.cotacao_id || null));
  for (const velho of antes.pagamentos) {
    if (novos.has(velho.cotacao_id || null)) continue;
    const r = await cancelarPagamento(velho.id, 'Compra confirmada de novo.', usuario);
    if (r.erro) falhas.push(`${velho.fornecedor}: o lançamento antigo continua na fatura (${r.erro})`);
  }
  return falhas;
}

/** C2: quais (pedido, fornecedor) foram pagos no cartão, entre os pedidos pedidos. */
export async function lerComprasNoCartao(pedidoIds: string[]): Promise<{ pagos: { pedido_id: string; cotacao_id: string | null }[]; erro: string }> {
  const ids = [...new Set(pedidoIds)];
  const pagos: { pedido_id: string; cotacao_id: string | null }[] = [];
  for (let i = 0; i < ids.length; i += 150) {
    const { data, error } = await supabase.from('compras_pagamentos').select('pedido_id, cotacao_id').eq('forma', 'credito').is('cancelado_em', null).in('pedido_id', ids.slice(i, i + 150));
    if (error) return { pagos: [], erro: explicarErroDoBanco(error) };
    for (const l of data || []) if (l.pedido_id) pagos.push({ pedido_id: l.pedido_id, cotacao_id: l.cotacao_id });
  }
  return { pagos, erro: '' };
}

/** O gasto lançado à mão (C2): centro de custo obrigatório; estorno entra negativo; `fatura_mes` põe a diferença na fatura que está sendo conferida. */
export async function gravarGastoNoCartao(g: { descricao: string; fornecedor: string; estorno: boolean; fatura_mes: string; rateio: { centro_custo_id: string; percentual: number }[] }, f: FormDoPagamento, usuario: UsuarioLogado): Promise<{ erro: string }> {
  const p = {
    pedido_id: null, cotacao_id: null, fornecedor: g.fornecedor || null, descricao: g.descricao, forma: 'credito', cartao_id: f.cartao_id, mercado_livre: f.mercado_livre,
    parcelas: g.estorno ? 1 : Number(f.parcelas), dia_compra: f.dia_compra, valor: f.valor || null, anterior_id: null, motivo: null, estorno: g.estorno, fatura_mes: g.fatura_mes || null, rateio: g.rateio,
  };
  const { data, error } = await supabase.rpc('compra_pagamento_gravar', { p: p as unknown as Json });
  if (error) return { erro: frase(error) };
  const id = (data as { id?: string } | null)?.id;
  if (!id) return { erro: 'O banco não confirmou a gravação.' };
  logChange({ module: 'financeiro', entityType: 'compras_pagamentos', entityId: id, changeType: 'CREATE', newRow: p, user: usuario });
  return { erro: '' };
}

/** Os títulos das faturas fechadas, por chave (cartão + mês). Leitura recusada devolve `erro`: nunca vale como "tudo aberto". */
export async function lerTitulosDasFaturas(): Promise<{ titulos: Map<string, TituloDaFatura>; erro: string }> {
  const { data, error } = await supabase.from('financeiro_titulos').select('id, numero, chave, situacao, valor').eq('origem', 'cartao_fatura').neq('situacao', 'cancelado');
  if (error) return { titulos: new Map(), erro: explicarErroDoBanco(error) };
  return { erro: '', titulos: new Map((data || []).map(t => [t.chave, { id: t.id, numero: t.numero, situacao: t.situacao, valor: Number(t.valor) }])) };
}

export async function fecharFatura(cartaoId: string, faturaMes: string, usuario: UsuarioLogado): Promise<{ erro: string; numero: string }> {
  const { data, error } = await supabase.rpc('cartao_fatura_fechar', { p_cartao: cartaoId, p_mes: faturaMes });
  if (error) return { erro: frase(error), numero: '' };
  const r = data as { id?: string; numero?: string } | null;
  if (!r?.id) return { erro: 'O banco não confirmou o fechamento.', numero: '' };
  logChange({ module: 'financeiro', entityType: 'financeiro_titulos', entityId: r.id, changeType: 'CREATE', newRow: { cartao_id: cartaoId, fatura_mes: faturaMes }, user: usuario });
  return { erro: '', numero: r.numero || '' };
}

/** `anterior_id`: o lançamento que a tela mostrava (o banco recusa se mudou); corrigir pede motivo. */
export async function gravarPagamento(de: PedidoDoPagamento, f: FormDoPagamento, usuario: UsuarioLogado, anteriorId: string | null = null, motivo = ''): Promise<{ erro: string }> {
  const p = {
    pedido_id: de.pedido_id, cotacao_id: de.cotacao_id, fornecedor: de.fornecedor || null, descricao: de.descricao || null, forma: f.forma, cartao_id: f.forma === 'credito' ? f.cartao_id : null,
    mercado_livre: f.mercado_livre, parcelas: f.forma === 'credito' ? Number(f.parcelas) : 1, dia_compra: f.forma === 'credito' ? f.dia_compra : null,
    valor: f.valor || null, anterior_id: anteriorId, motivo: motivo || null,
  };
  const { data, error } = await supabase.rpc('compra_pagamento_gravar', { p: p as Json });
  if (error) return { erro: frase(error) };
  const id = (data as { id?: string } | null)?.id;
  if (!id) return { erro: 'O banco não confirmou a gravação.' };
  logChange({ module: 'compras', entityType: 'compras_pagamentos', entityId: id, changeType: 'CREATE', newRow: p, user: usuario });
  return { erro: '' };
}

export async function cancelarPagamento(id: string, motivo: string, usuario: UsuarioLogado): Promise<{ erro: string }> {
  const { data, error } = await supabase.rpc('compra_pagamento_cancelar', { p_id: id, p_motivo: motivo });
  if (error) return { erro: frase(error) };
  if (!(data as { ok?: boolean } | null)?.ok) return { erro: 'O banco não confirmou o cancelamento.' };
  logChange({ module: 'financeiro', entityType: 'compras_pagamentos', entityId: id, changeType: 'DELETE', oldRow: { motivo }, user: usuario });
  return { erro: '' };
}

// ── Estorno esperado (23/12/2026) ──
/** Os estornos esperados. Só o Financeiro com "Ver valores" os lê (o banco devolve vazio para os outros); leitura recusada devolve `erro`, nunca "nenhum estorno". */
export async function lerEstornos(): Promise<{ estornos: EstornoEsperado[]; erro: string }> {
  try {
    const linhas = await lerPaginado(() => supabase.from('cartao_estornos').select('*').order('criado_em', { ascending: false }).order('id'));
    return {
      erro: '',
      estornos: linhas.map(l => ({
        id: l.id, numero: l.numero, cartao_id: l.cartao_id, empresa: l.empresa, pagamento_id: l.pagamento_id || '', descricao: l.descricao, fornecedor: l.fornecedor || '', dia_compra: l.dia_compra,
        fatura_ref: l.fatura_ref, valor: Number(l.valor), data_esperada: l.data_esperada || '', situacao: l.situacao as EstornoEsperado['situacao'], credito_id: l.credito_id || '',
        valor_recebido: l.valor_recebido == null ? null : Number(l.valor_recebido), recebido_em: l.recebido_em || '', cancelado_motivo: l.cancelado_motivo || '', atualizado_em: l.atualizado_em,
        historico: Array.isArray(l.historico) ? (l.historico as { em?: string; por?: string; acao?: string; texto?: string }[]).map(h => ({ em: String(h.em ?? ''), por: String(h.por ?? ''), acao: String(h.acao ?? ''), texto: String(h.texto ?? '') })) : [],
      })),
    };
  } catch (e: unknown) {
    return { estornos: [], erro: explicarErroDoBanco(e as Error) };
  }
}

export type ResultadoDoEstorno = { ok: true; numero: string; avisos: string[] } | { ok: false; erro: string; reler: boolean };
const fraseDoEstorno = (e: { code?: string; message?: string }) => (ehErroDeEstornoOuAssinatura(e.code) ? String(e.message || '') : frase(e));

/** Anotar, corrigir, ligar, desligar ou cancelar um estorno esperado: sempre pela função do banco (tudo ou nada; confere o carimbo `atualizado_em` que a tela leu). */
export async function gravarEstorno(payload: Record<string, unknown>, usuario: UsuarioLogado): Promise<ResultadoDoEstorno> {
  const { data, error } = await supabase.rpc('cartao_estorno_gravar', { p: payload as Json });
  if (error) return { ok: false, erro: fraseDoEstorno(error), reler: CODIGOS_DO_ESTORNO_QUE_PEDEM_RELER.includes(String(error.code || '')) };
  const r = data as { ok?: boolean; id?: string; numero?: string; avisos?: unknown } | null;
  if (!r?.ok || !r.id) return { ok: false, erro: 'O banco não confirmou a gravação do estorno.', reler: true };
  logChange({ module: 'financeiro', entityType: 'cartao_estornos', entityId: r.id, changeType: payload.acao === 'esperar' ? 'CREATE' : 'UPDATE', newRow: payload, user: usuario });
  return { ok: true, numero: r.numero || '', avisos: Array.isArray(r.avisos) ? r.avisos.map(String) : [] };
}

/** Corrigir o valor da linha que uma assinatura gerou, para bater com o PDF do banco (só com a fatura aberta). `visto` é o valor que a tela mostrava: se outra pessoa já o corrigiu, o banco recusa (CC030) em vez de sobrescrever. */
export async function corrigirValorDaLinha(id: string, valor: number, visto: number | null, usuario: UsuarioLogado): Promise<{ ok: true; antes: number | null } | { ok: false; erro: string; reler: boolean }> {
  const { data, error } = await supabase.rpc('cartao_linha_valor', visto == null ? { p_id: id, p_valor: valor } : { p_id: id, p_valor: valor, p_valor_visto: visto });
  if (error) return { ok: false, erro: ehErroDaLinhaDaAssinatura(error.code) ? String(error.message || '') : frase(error), reler: CODIGOS_DO_ESTORNO_QUE_PEDEM_RELER.includes(String(error.code || '')) };
  const r = data as { ok?: boolean; antes?: number | null } | null;
  if (!r?.ok) return { ok: false, erro: 'O banco não confirmou a correção do valor.', reler: true };
  logChange({ module: 'financeiro', entityType: 'compras_pagamentos', entityId: id, changeType: 'UPDATE', oldRow: { valor: r.antes ?? null }, newRow: { valor }, user: usuario });
  return { ok: true, antes: r.antes == null ? null : Number(r.antes) };
}
