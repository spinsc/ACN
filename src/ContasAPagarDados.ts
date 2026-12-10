// Leitura e gravação das contas a pagar (P1, 10/12/2026; regras em ContasAPagar.ts, banco em supabase/sql/financeiro_titulos_p1.sql).
// A ÚNICA porta de gravação das pessoas é a função `financeiro_titulo_gravar` (vencimento, dividir, cancelar, reabrir: tudo ou nada, confere o carimbo); os títulos nascem e se cancelam
// sozinhos pelas notas (gatilhos do banco). Leitura recusada devolve `erro`, nunca "nenhum título".
import { bancoFinanceiro as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import { lerTitulos, traduzirErroDoTitulo, type ParcelaDigitada, type Titulo, type TitulosLidos } from './ContasAPagar';
import type { UsuarioLogado } from './UsuarioLogado';

export type LeituraDosTitulos = { lidos: TitulosLidos | null; erro: string };

/** Todos os títulos (ou só os pedidos, com o histórico e a nota). Quem não é do Financeiro com "Ver valores" recebe a lista vazia do banco: a tela nem a pede. */
export async function lerTitulosDoBanco(ids?: string[]): Promise<LeituraDosTitulos> {
  const { data, error } = await supabase.rpc('financeiro_titulos_ler', ids?.length ? { p_ids: ids } : {});
  if (error) return { lidos: null, erro: explicarErroDoBanco(error) };
  const lidos = lerTitulos(data);
  return lidos ? { lidos, erro: '' } : { lidos: null, erro: 'O banco não respondeu o que era esperado.' };
}

/** Quantos títulos abertos, dentro do período, já venceram (o número da aba). Nulo = não deu para contar (a aba fica sem número, nunca com zero). */
export async function contarVencidos(hoje: string): Promise<number | null> {
  const { count, error } = await supabase.from('financeiro_titulos').select('id', { count: 'exact', head: true })
    .eq('situacao', 'aberto').eq('antes_do_inicio', false).lt('vencimento', hoje);
  return error ? null : count ?? null;
}

export type ResultadoDoTitulo = { ok: true; numeros: string[] } | { ok: false; erro: string; reler: boolean };

type Pedido =
  | { acao: 'vencimento'; vencimento: string; motivo: string }
  | { acao: 'dividir'; parcelas: ParcelaDigitada[]; motivo: string }
  | { acao: 'cancelar'; motivo: string }
  | { acao: 'reabrir'; motivo: string };

export async function gravarTitulo(t: Titulo, pedido: Pedido, usuario: UsuarioLogado): Promise<ResultadoDoTitulo> {
  const p = { ...pedido, id: t.id, atualizado_em: t.atualizado_em, ...(pedido.acao === 'dividir' ? { parcelas: pedido.parcelas.map(x => ({ vencimento: x.vencimento, valor: x.valor })) } : {}) };
  const { data, error } = await supabase.rpc('financeiro_titulo_gravar', { p: JSON.parse(JSON.stringify(p)) });
  if (error) { const tr = traduzirErroDoTitulo(error.code, error.message); return { ok: false, erro: tr.texto, reler: tr.reler }; }
  const d = data as { ok?: unknown; numeros?: unknown } | null;
  if (!d || d.ok !== true) return { ok: false, erro: 'O banco não confirmou a gravação. Leia de novo para conferir.', reler: true };
  const numeros = Array.isArray(d.numeros) ? d.numeros.map(String) : [];
  logChange({ module: 'financeiro', entityType: 'financeiro_titulos', entityId: t.id, changeType: 'UPDATE', user: usuario,
    oldRow: { numero: t.numero, vencimento: t.vencimento, situacao: t.situacao }, newRow: { numero: t.numero, ...pedido, ...(numeros.length ? { novos: numeros } : {}) } });
  return { ok: true, numeros };
}

export type ResultadoDaConferencia = { ok: true; notas: number; criados: number; cancelados: number; reabertos: number } | { ok: false; erro: string };

/** Refaz o acerto de todas as notas guardadas (o botão "Conferir com as notas"): cria o que faltou, cancela o que a nota não justifica mais e reabre o que voltou a valer. */
export async function conferirComAsNotas(): Promise<ResultadoDaConferencia> {
  const { data, error } = await supabase.rpc('financeiro_titulos_refazer', {});
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  const d = data as Record<string, unknown> | null;
  const n = (k: string) => Number(d?.[k] ?? NaN);
  if (!d || [n('notas'), n('criados'), n('cancelados'), n('reabertos')].some(x => !Number.isFinite(x))) return { ok: false, erro: 'O banco não respondeu o que era esperado.' };
  return { ok: true, notas: n('notas'), criados: n('criados'), cancelados: n('cancelados'), reabertos: n('reabertos') };
}
