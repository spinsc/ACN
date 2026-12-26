// Leitura e gravação da locação de rádios: a tela só fala com as funções locacao_* do banco (nenhuma gravação direta nas tabelas).
import { bancoLocacao } from './banco';
import { erroDaLocacao, lerLeitura, type LeituraDaLocacao } from './Locacao';

export async function lerLocacao(contratoId?: string | null): Promise<{ dados?: LeituraDaLocacao; erro?: string }> {
  const { data, error } = await bancoLocacao.rpc('locacao_ler', contratoId ? { p_contrato: contratoId } : {});
  // se o site sair antes do banco (outra publicação leva o código junto), a aba diz o que é em vez de um erro técnico
  if (error?.code === 'PGRST202') return { erro: 'a locação de rádios ainda não foi ligada no banco de dados' };
  if (error) return { erro: erroDaLocacao(error).mensagem };
  return lerLeitura(data);
}

export type ResultadoDaGravacao = { ok: true; id?: string; numero?: string; criados?: number } | { ok: false; erro: string; reler: boolean };

type Porta = 'locacao_radio_gravar' | 'locacao_contrato_gravar' | 'locacao_movimento_gravar';

async function gravar(porta: Porta, p: Record<string, unknown>): Promise<ResultadoDaGravacao> {
  const { data, error } = await bancoLocacao.rpc(porta, { p: p as never });
  if (error) { const e = erroDaLocacao(error); return { ok: false, erro: e.mensagem, reler: e.reler }; }
  const r = data as { ok?: boolean; id?: string; numero?: string; criados?: number } | null;
  if (!r || r.ok !== true) return { ok: false, erro: 'O banco não confirmou a gravação. Leia de novo antes de repetir.', reler: true };
  return { ok: true, id: r.id, numero: r.numero, criados: r.criados };
}

export const gravarRadio = (p: Record<string, unknown>) => gravar('locacao_radio_gravar', p);
export const gravarContrato = (p: Record<string, unknown>) => gravar('locacao_contrato_gravar', p);
export const gravarMovimento = (p: Record<string, unknown>) => gravar('locacao_movimento_gravar', p);
