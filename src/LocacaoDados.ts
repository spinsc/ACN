// Leitura e gravação da locação de rádios: a tela só fala com as funções locacao_* do banco (nenhuma gravação direta nas tabelas).
import { bancoLocacao } from './banco';
import { erroDaLocacao, lerCobrancas, lerLeitura, type CobrancaDaLocacao, type HistoricoDoRadio, type LeituraDaLocacao, type PendenciaDaLocacao } from './Locacao';

export async function lerLocacao(contratoId?: string | null): Promise<{ dados?: LeituraDaLocacao; erro?: string }> {
  const { data, error } = await bancoLocacao.rpc('locacao_ler', contratoId ? { p_contrato: contratoId } : {});
  // se o site sair antes do banco (outra publicação leva o código junto), a aba diz o que é em vez de um erro técnico
  if (error?.code === 'PGRST202') return { erro: 'a locação de rádios ainda não foi ligada no banco de dados' };
  if (error) return { erro: erroDaLocacao(error).mensagem };
  return lerLeitura(data);
}

export type ResultadoDaGravacao = { ok: true; id?: string; numero?: string; criados?: number; os?: string[] } | { ok: false; erro: string; reler: boolean };

type Porta = 'locacao_radio_gravar' | 'locacao_contrato_gravar' | 'locacao_movimento_gravar' | 'locacao_conserto_gravar';

async function gravar(porta: Porta, p: Record<string, unknown>): Promise<ResultadoDaGravacao> {
  const { data, error } = await bancoLocacao.rpc(porta, { p: p as never });
  if (error) { const e = erroDaLocacao(error); return { ok: false, erro: e.mensagem, reler: e.reler }; }
  const r = data as { ok?: boolean; id?: string; numero?: string; criados?: number; os?: string[] } | null;
  if (!r || r.ok !== true) return { ok: false, erro: 'O banco não confirmou a gravação. Leia de novo antes de repetir.', reler: true };
  return { ok: true, id: r.id, numero: r.numero, criados: r.criados, os: Array.isArray(r.os) ? r.os : undefined };
}

export const gravarRadio = (p: Record<string, unknown>) => gravar('locacao_radio_gravar', p);
export const gravarContrato = (p: Record<string, unknown>) => gravar('locacao_contrato_gravar', p);
export const gravarMovimento = (p: Record<string, unknown>) => gravar('locacao_movimento_gravar', p);
export const gravarConserto = (p: Record<string, unknown>) => gravar('locacao_conserto_gravar', p);

/** onde o rádio já esteve, do mais novo para o mais antigo; leitura que falha nunca vira "sem histórico" */
export async function lerHistoricoDoRadio(radioId: string): Promise<{ linhas?: HistoricoDoRadio[]; erro?: string }> {
  const { data, error } = await bancoLocacao.rpc('locacao_radio_historico', { p_radio: radioId });
  if (error) return { erro: erroDaLocacao(error).mensagem };
  return Array.isArray(data) ? { linhas: data as unknown as HistoricoDoRadio[] } : { erro: 'O banco não respondeu o que era esperado.' };
}

// ── Do lado do Financeiro (L3) ───────────────────────────────────────────────
export type CobrancasLidas = { cobrancas: CobrancaDaLocacao[]; pendencias: PendenciaDaLocacao[]; erro: string };
/** as cobranças da locação e o que ficou sem cobrar; leitura que falha vira erro, nunca "nada a conferir" */
export async function lerCobrancasDaLocacao(): Promise<CobrancasLidas> {
  const vazio = { cobrancas: [], pendencias: [] };
  const { data, error } = await bancoLocacao.rpc('locacao_financeiro_ler');
  if (error?.code === 'PGRST202') return { ...vazio, erro: '' };   // o site saiu antes do banco: ainda não há cobrança
  if (error) return { ...vazio, erro: erroDaLocacao(error).mensagem };
  const lido = lerCobrancas(data);
  return lido ? { ...lido, erro: '' } : { ...vazio, erro: 'O banco não respondeu o que era esperado.' };
}

/** o Financeiro viu que o registro mudou e deixa a conta como está */
export async function conferirCobranca(cobranca_id: string, valor_de_hoje: number | null): Promise<{ erro: string }> {
  const { data, error } = await bancoLocacao.rpc('locacao_cobranca_conferir', { p: { cobranca_id, valor_de_hoje } as never });
  if (error) return { erro: erroDaLocacao(error).mensagem };
  return (data as { ok?: boolean } | null)?.ok === true ? { erro: '' } : { erro: 'O banco não confirmou a gravação. Leia de novo antes de repetir.' };
}
