// Leitura e gravação dos aditivos da ata ou do contrato (L4a, 30/11/2026, PLANO_LICITACOES_CONTRATOS.md). As regras estão em `ContratosAditivos.ts`.
// A LEITURA vem junto da página do instrumento: a função do banco `licitacao_instrumento_detalhe` traz os aditivos com as linhas dos de quantidade (ver `ContratosItensDados.ts`);
// leitura recusada devolve `erro` lá, nunca "nenhum aditivo".
// A GRAVAÇÃO só passa pelas funções do banco `licitacao_aditivo_gravar` e `licitacao_aditivo_cancelar` (tudo ou nada, trancam a ata como as dos empenhos e das entregas, conferem o saldo
// e a trava por `atualizado_em`): as tabelas não têm política de escrita, então nunca `insert` ou `update` direto.
import { bancoLicitacoes as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import type { Aditivo, AvisoDoAditivo, EntradaDoHistoricoDoAditivo, LinhaDoAditivo } from './ContratosAditivos';
import type { Json } from './banco/tipos.licitacoes';

// texto que o banco devolve (ou nulo): o mesmo `?? null` de sempre, só dito em tipo para a normalização não precisar de `any`
const txt = (v: unknown): string | null => (v ?? null) as string | null;

export function normalizarLinhaDoAditivo(x: Record<string, unknown>): LinhaDoAditivo {
  return {
    id: String(x.id), aditivo_id: String(x.aditivo_id), item_id: String(x.item_id),
    variacao: Number(x.variacao), quantidade_antes: Number(x.quantidade_antes), quantidade_depois: Number(x.quantidade_depois), criado_em: String(x.criado_em ?? ''),
  };
}

/** O aditivo como o banco o devolve, com os números como número. */
export function normalizarAditivo(x: Record<string, unknown>): Aditivo {
  return {
    id: String(x.id), instrumento_id: String(x.instrumento_id), numero: Number(x.numero) || 0, tipo: x.tipo === 'quantidade' ? 'quantidade' : 'prazo',
    identificacao: txt(x.identificacao), data_assinatura: txt(x.data_assinatura), observacao: txt(x.observacao),
    vigencia_fim_anterior: txt(x.vigencia_fim_anterior), vigencia_fim_nova: txt(x.vigencia_fim_nova),
    situacao: x.situacao === 'cancelado' ? 'cancelado' : 'ativo', motivo_cancelamento: txt(x.motivo_cancelamento), cancelado_em: txt(x.cancelado_em), cancelado_por_nome: txt(x.cancelado_por_nome),
    historico: Array.isArray(x.historico) ? (x.historico as EntradaDoHistoricoDoAditivo[]) : null,
    criado_por_nome: txt(x.criado_por_nome), criado_em: String(x.criado_em ?? ''), atualizado_por_nome: txt(x.atualizado_por_nome), atualizado_em: String(x.atualizado_em ?? ''),
    linhas: Array.isArray(x.linhas) ? x.linhas.map(normalizarLinhaDoAditivo) : [],
  };
}

// um tipo só (e não duas formas): o TypeScript não separa as duas formas pelo `ok` neste projeto (o mesmo motivo de `ResultadoDaGravacao` em ContratosAtasDados.ts)
// `avisos` = o que o banco quer que a pessoa veja depois de gravar (ata "não prorrogável", acréscimo em ata de registro de preços): avisam e não impedem.
export type ResultadoDoAditivo = { ok: boolean; id?: string; numero?: number; atualizado_em?: string; semMudanca?: boolean; avisos?: AvisoDoAditivo[]; erro?: string; codigo?: string; reler?: boolean };

const semResposta = 'O banco não respondeu o que era esperado.';

function lerResultadoDoAditivo(data: unknown): ResultadoDoAditivo {
  const r = (data ?? null) as Record<string, unknown> | null;
  if (!r || r.ok !== true) return { ok: false, erro: String(r?.erro || semResposta), codigo: r?.codigo as string | undefined, reler: !!r?.reler };
  const avisos: AvisoDoAditivo[] = Array.isArray(r.avisos) ? r.avisos.map(a => ({ codigo: String(a?.codigo ?? ''), texto: String(a?.texto ?? '') })).filter((a: AvisoDoAditivo) => a.texto) : [];
  return {
    ok: true, id: r.id ? String(r.id) : undefined, numero: r.numero !== undefined && r.numero !== null ? Number(r.numero) : undefined,
    atualizado_em: r.atualizado_em ? String(r.atualizado_em) : undefined, semMudanca: !!r.sem_mudanca, avisos,
  };
}

/**
 * Registra (id vazio, com `instrumento_id` dentro de `dados`) ou edita um aditivo (só identificação, data de assinatura e observação: o que o aditivo FEZ não se edita). O banco trava a ata,
 * confere de verdade o que a tela só estima (a vigência nova, a quantidade que sobra, o que já foi empenhado) e devolve `avisos`. `atualizadoEm` é o carimbo que a tela leu do aditivo
 * (na edição): se outra pessoa mexeu depois, o banco recusa e `reler` diz para reler.
 */
export async function gravarAditivo(id: string | null, dados: Record<string, unknown>, atualizadoEm: string | null): Promise<ResultadoDoAditivo> {
  // `id` nulo = aditivo novo e `atualizadoEm` nulo = sem carimbo para conferir: a função aceita os dois (os tipos gerados só dizem `string`), por isso a anotação
  const { data, error } = await supabase.rpc('licitacao_aditivo_gravar', { p_id: id as string, p_dados: dados as Json, p_atualizado_em: atualizadoEm as string });
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  return lerResultadoDoAditivo(data);
}

/**
 * Cancela o aditivo e desfaz o efeito dele (a vigência volta, as quantidades voltam; nada se apaga). O motivo é obrigatório (5 letras ou mais). O banco recusa o aditivo de prazo que
 * não é o último ativo (LA042) e o acréscimo que deixaria o item abaixo do que já foi empenhado (LA044).
 */
export async function cancelarAditivo(id: string, motivo: string, atualizadoEm: string | null): Promise<ResultadoDoAditivo> {
  const { data, error } = await supabase.rpc('licitacao_aditivo_cancelar', { p_id: id, p_motivo: motivo, p_atualizado_em: atualizadoEm as string });
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  return lerResultadoDoAditivo(data);
}
