// O que o KIT grava NA OP sem fechar (plano do Almoxarifado, 6.7, sétima parte, 18/12/2026): a conferência da etapa antes de mexer em qualquer coisa, a separação salva pela metade,
// a marca da baixa de estoque que falhou e o motivo da espera. Antes eram trechos dentro de AlmoxarifadoTab.tsx; as gravações, a ordem delas e as frases são as mesmas.
// Nada aqui mexe na tela nem no estoque: a baixa é chamada pela tela (Estoque.tsx) e o que não deu certo volta como frase. O fechamento do kit grava por EmbalagemNaOp.ts.
import { bancoAlmoxarifado as supabase } from './banco';
import type { Database as BancoAlmox } from './banco/tipos.almoxarifado';
import { baixaPendenteDaOp, deveConferirEtapa, FRASE_OP_MUDOU } from './AlmoxarifadoSeguro';
import { explicarErroDoBanco } from './ErroDoBanco';
import type { camposDoMotivo } from './AlmoxFila';
import type { Opl } from './OpTipo';

type AtualizacaoDaOp = BancoAlmox['public']['Tables']['oples']['Update'];

/** `motivo: 'mudou'` = alguém mexeu na OP antes (a tela atualiza a fila); `'erro'` = o banco recusou. */
export type FalhaNaOp = { motivo: 'erro' | 'mudou'; frase: string };

/** Onda 0, item 0.2: antes de mexer no estoque ou gravar qualquer coisa, relê a etapa da OP. Nulo = pode seguir; se mudou (cancelada, pausada, fluxo trocado, excluída), nada é feito. */
export async function conferirEtapaDaOp(op: Opl): Promise<FalhaNaOp | null> {
  if (!deveConferirEtapa(op.status_geral)) return null;
  const { data, error } = await supabase.from('oples').select('status_geral').eq('id', op.id).maybeSingle();
  if (error) return { motivo: 'erro', frase: `Não foi possível conferir a etapa da OP ${op.opl} agora: ${explicarErroDoBanco(error)}. Nada foi gravado; tente de novo.` };
  if (!data || data.status_geral !== op.status_geral) return { motivo: 'mudou', frase: FRASE_OP_MUDOU(op.opl) };
  return null;
}

// ── A separação pela metade ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

export type ResultadoDaSeparacao =
  | { ok: true }
  | { ok: false; motivo: 'sumiu' }
  | { ok: false; motivo: 'erro'; erro: string };

/** A OP não muda de etapa: só guarda o que foi marcado e quem separou. O banco responde "ok, 0 linhas" a uma gravação que não pegou, e isso é falha (`sumiu`). */
export async function gravarSeparacaoNaOp(opId: string, marcas: Record<string, unknown>, responsavel: string | undefined): Promise<ResultadoDaSeparacao> {
  const { data, error } = await supabase.from('oples').update({ ...(marcas as AtualizacaoDaOp), responsavel_almox: responsavel }).eq('id', opId).select('id');
  if (error) return { ok: false, motivo: 'erro', erro: explicarErroDoBanco(error) };
  if (!data?.length) return { ok: false, motivo: 'sumiu' };
  return { ok: true };
}

// ── A baixa de estoque que falhou (Onda 0, item 0.6) ──────────────────────────────────────────────────────────────────────────────────────────────────

export type LeituraDaBaixa =
  | { ok: false; frase: string }
  | { ok: true; pendente: boolean; op: Opl; registro: unknown; linhas: unknown[] };

/** Relê a OP na hora de refazer a baixa: outra pessoa pode já ter refeito (`pendente: false`), e as linhas que valem são as gravadas agora. */
export async function lerBaixaPendente(op: Opl): Promise<LeituraDaBaixa> {
  const { data, error } = await supabase.from('oples').select('id,opl,status_geral,kit_conferencia').eq('id', op.id).maybeSingle();
  if (error || !data) return { ok: false, frase: `Não foi possível reler a OP ${op.opl} para refazer a baixa: ${error ? explicarErroDoBanco(error) : 'a OP não foi encontrada'}.` };
  const registro = data.kit_conferencia as { linhas?: unknown[] } | null;
  return { ok: true, pendente: !!baixaPendenteDaOp(data), op: data as unknown as Opl, registro, linhas: registro?.linhas || [] };
}

/** Grava a conferência com a marca de agora (ou sem ela). Devolve a frase se não gravou, ou nulo. */
export async function gravarRegistroDaBaixa(op: Opl, registro: unknown): Promise<string | null> {
  const { data, error } = await supabase.from('oples').update({ kit_conferencia: registro as AtualizacaoDaOp['kit_conferencia'] }).eq('id', op.id).select('id');
  if (!error && data?.length) return null;
  return `A baixa foi tentada, mas não foi possível atualizar a marca da OP ${op.opl}: ${error ? explicarErroDoBanco(error) : 'a OP não foi encontrada'}. Clique em "Refazer a baixa" de novo (o estoque não baixa duas vezes).`;
}

// ── O motivo da espera (item 3.2) ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Só vale se a OP ainda está na etapa que a tela mostrava (o motivo é da passagem atual pela fila). Nulo = gravou. */
export async function gravarMotivoNaOp(op: Opl, campos: ReturnType<typeof camposDoMotivo>): Promise<FalhaNaOp | null> {
  const { data, error } = await supabase.from('oples').update(campos).eq('id', op.id).eq('status_geral', op.status_geral).select('id');
  if (error) return { motivo: 'erro', frase: `Não foi possível gravar o motivo da OP ${op.opl}: ${explicarErroDoBanco(error)}` };
  if (!data?.length) return { motivo: 'mudou', frase: FRASE_OP_MUDOU(op.opl) };
  return null;
}
