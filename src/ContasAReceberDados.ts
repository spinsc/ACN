// Leitura e gravação das contas a receber (R1, 24/12/2026; regras em ContasAReceber.ts, banco em supabase/sql/financeiro_receber_r1.sql).
// A ÚNICA porta de gravação das pessoas é a função `financeiro_receber_gravar`; as contas nascem e se cancelam sozinhas pelo XML da nota (gatilhos do banco).
// Leitura recusada devolve `erro`, nunca "nenhuma conta".
import { bancoFinanceiro as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import { lerContasBancarias } from './ContasBancariasDados';
import { enviarArquivoPrivado } from './ArquivoPrivado';
import { nomeSeguroDeArquivo } from './FormatosArquivo';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { lerReceber, traduzirErroDoReceber, type ContaDoBanco, type ReceberLido } from './ContasAReceber';
import type { UsuarioLogado } from './UsuarioLogado';

export async function lerReceberDoBanco(ids?: string[]): Promise<{ lido: ReceberLido | null; erro: string }> {
  const { data, error } = await supabase.rpc('financeiro_receber_ler', ids?.length ? { p_ids: ids } : {});
  if (error) return { lido: null, erro: explicarErroDoBanco(error) };
  const lido = lerReceber(data);
  return lido ? { lido, erro: '' } : { lido: null, erro: 'O banco não respondeu o que era esperado.' };
}

/** Quantas contas abertas do período já venceram (o número da aba). Nulo = não deu para contar (a aba fica sem número, nunca com zero). */
export async function contarVencidasAReceber(hoje: string): Promise<number | null> {
  const { count, error } = await supabase.from('financeiro_receber').select('id', { count: 'exact', head: true })
    .eq('situacao', 'aberto').eq('antes_do_inicio', false).neq('onde', 'antecipado').lt('vencimento', hoje);
  return error ? null : count ?? null;
}

export type ResultadoDaGravacao = { ok: true; numero: string; recalculadas: number } | { ok: false; erro: string; reler: boolean };
export type PedidoDoReceber = Record<string, unknown> & { acao: string };

export async function gravarReceber(pedido: PedidoDoReceber, usuario: UsuarioLogado, antes?: { id: string; numero: string }): Promise<ResultadoDaGravacao> {
  const { data, error } = await supabase.rpc('financeiro_receber_gravar', { p: JSON.parse(JSON.stringify(pedido)) });
  if (error) { const tr = traduzirErroDoReceber(error.code, error.message); return { ok: false, erro: tr.texto, reler: tr.reler }; }
  const d = data as { ok?: unknown; id?: unknown; numero?: unknown; recalculadas?: unknown } | null;
  if (!d || d.ok !== true) return { ok: false, erro: 'O banco não confirmou a gravação. Leia de novo para conferir.', reler: true };
  logChange({ module: 'financeiro', entityType: 'financeiro_receber', entityId: String(d.id ?? antes?.id ?? pedido.documento ?? ''), changeType: pedido.acao === 'manual' ? 'INSERT' : 'UPDATE', user: usuario,
    oldRow: antes ? { numero: antes.numero } : null, newRow: { ...pedido } });
  return { ok: true, numero: String(d.numero ?? antes?.numero ?? ''), recalculadas: Number(d.recalculadas) || 0 };
}

export type ResultadoDoRefazer = { ok: true; notas: number; criados: number; cancelados: number; naoLidas: number } | { ok: false; erro: string };

/** "Conferir com as notas": passa por todas as notas emitidas guardadas. */
export async function refazerReceber(): Promise<ResultadoDoRefazer> {
  const { data, error } = await supabase.rpc('financeiro_receber_refazer', {});
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  const d = data as Record<string, unknown> | null;
  const n = (k: string) => Number(d?.[k] ?? NaN);
  if (!d || [n('notas'), n('criados'), n('cancelados'), n('nao_lidas')].some(x => !Number.isFinite(x))) return { ok: false, erro: 'O banco não respondeu o que era esperado.' };
  return { ok: true, notas: n('notas'), criados: n('criados'), cancelados: n('cancelados'), naoLidas: n('nao_lidas') };
}

/** Sobe o comprovante do recebimento para a pasta privada da conta. O banco só aceita o caminho desta conta; se a gravação for recusada, o arquivo fica solto, sem ligação. */
export async function enviarComprovanteDoReceber(contaId: string, arquivo: File): Promise<{ valor: string | null; erro: string }> {
  const caminho = `contas-a-receber/${contaId}/${Date.now()}-${nomeSeguroDeArquivo(arquivo.name)}`;
  const r = await enviarArquivoPrivado(caminho, arquivo, arquivo.type || undefined);
  if (r.erro || !r.valor) return { valor: null, erro: `Não foi possível enviar o comprovante: ${explicarErroDeEnvio(r.erro, arquivo)}` };
  return { valor: r.valor, erro: '' };
}

export async function lerContasDoReceber():Promise<{ contas: ContaDoBanco[]; erro: string }> {
  const r = await lerContasBancarias();
  if (r.erro) return { contas: [], erro: r.erro };
  return { contas: r.contas.map(c => ({ id: c.id, empresa: c.empresa, apelido: c.apelido, ativo: c.ativo })), erro: '' };
}
