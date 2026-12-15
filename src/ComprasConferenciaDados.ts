// Leitura e gravação da conferência "nota de entrada × pedido de compra" (09/12/2026, E7; regras em ComprasConferencia.ts, banco em supabase/sql/compras_conferencia_de_notas.sql).
// As ÚNICAS portas de gravação são as funções do banco `compras_nota_ligar`, `compras_notas_ligar_sozinhas` e `compras_tolerancia_gravar` (tudo ou nada, conferem quem pode e a situação de agora):
// nada daqui faz `insert` ou `update` direto nas tabelas. Leitura recusada devolve `erro`, nunca "nenhum pedido a conferir".
import { bancoCompras as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import {
  lerCandidatas, lerConferencia, textoDosAvisos, traduzirErroDaConferencia,
  type Candidatas, type Conferencia, type SituacaoDaConferencia,
} from './ComprasConferencia';
import type { UsuarioLogado } from './UsuarioLogado';

export type ConferenciaLida = { conferencia: Conferencia | null; erro: string };

/** A conferência dos pedidos pedidos (ou, sem lista, de todos os comprados e dos recebidos nos últimos 90 dias). Quem não vê valores recebe o veredito, sem os valores em reais. */
export async function lerConferenciaDosPedidos(pedidoIds?: string[]): Promise<ConferenciaLida> {
  const { data, error } = await supabase.rpc('compras_conferencia', pedidoIds?.length ? { p_pedido_ids: pedidoIds } : {});
  if (error) return { conferencia: null, erro: explicarErroDoBanco(error) };
  return lerConferencia(data);
}

export type CandidatasLidas = { candidatas: Candidatas | null; erro: string };

/** As notas guardadas que podem ser a deste fornecedor do pedido (pelo número digitado no recebimento e pelo fornecedor da nota), com o veredito de cada uma se for ligada. */
export async function lerNotasCandidatas(pedidoId: string, cotacaoId: string | null): Promise<CandidatasLidas> {
  const { data, error } = await supabase.rpc('compras_notas_candidatas', { p_pedido_id: pedidoId, p_cotacao_id: cotacaoId as string });   // sempre manda a chave: a função não tem default e aceita NULL (pedido sem cotação)
  if (error) return { candidatas: null, erro: explicarErroDoBanco(error) };
  return lerCandidatas(data);
}

export type ResultadoDaLigacao =
  | { ok: true; avisos: string[]; situacao: SituacaoDaConferencia | null; diferencaPct: number | null; toleranciaPct: number | null }
  | { ok: false; erro: string; reler: boolean };

const eSituacao = (v: unknown): v is SituacaoDaConferencia => ['sem_nota', 'dentro', 'fora', 'atencao', 'nao_conferivel', 'nota_cancelada'].includes(String(v));

async function gravarLigacao(p: Record<string, unknown>, usuario: UsuarioLogado, contexto: { numeroPedido: string | null; fornecedor: string; numeroNota: number | null; acao: 'ligar' | 'desligar' }): Promise<ResultadoDaLigacao> {
  const { data, error } = await supabase.rpc('compras_nota_ligar', { p: JSON.parse(JSON.stringify(p)) });
  if (error) { const t = traduzirErroDaConferencia(error.code, error.message); return { ok: false, erro: t.texto, reler: t.reler }; }
  const d = data as { ok?: unknown; avisos?: unknown; situacao?: unknown; diferenca_pct?: unknown; tolerancia_pct?: unknown } | null;
  if (!d || d.ok !== true) return { ok: false, erro: 'O banco não confirmou a ligação. Atualize a tela e confira antes de tentar de novo.', reler: true };
  logChange({
    module: 'compras', entityType: 'pcp_pedidos_compra', entityId: String(p.pedido_id), changeType: 'UPDATE', user: usuario,
    oldRow: {}, newRow: { nota_de_entrada: contexto.numeroNota, acao: contexto.acao },
    metadata: { origem: 'conferência da nota de entrada', pedido: contexto.numeroPedido, fornecedor: contexto.fornecedor, motivo: p.motivo ?? null },
  });
  return {
    ok: true, avisos: textoDosAvisos(d.avisos), situacao: eSituacao(d.situacao) ? d.situacao : null,
    diferencaPct: d.diferenca_pct == null ? null : Number(d.diferenca_pct), toleranciaPct: d.tolerancia_pct == null ? null : Number(d.tolerancia_pct),
  };
}

/** Liga uma nota guardada a um fornecedor do pedido (à mão, por uma pessoa). Nota de outro fornecedor ou empresa liga com aviso; nota cancelada ou inexistente é recusada pelo banco. */
export function ligarNotaAoPedido(pedidoId: string, cotacaoId: string | null, chave: string, usuario: UsuarioLogado, contexto: { numeroPedido: string | null; fornecedor: string; numeroNota: number | null }): Promise<ResultadoDaLigacao> {
  return gravarLigacao({ acao: 'ligar', pedido_id: pedidoId, cotacao_id: cotacaoId, chave }, usuario, { ...contexto, acao: 'ligar' });
}

/** Desliga a nota (com motivo). Nada se apaga: a ligação fica guardada, com quem desligou e por quê, e o sistema não a religa sozinho. */
export function desligarNotaDoPedido(pedidoId: string, cotacaoId: string | null, chave: string, motivo: string, usuario: UsuarioLogado, contexto: { numeroPedido: string | null; fornecedor: string; numeroNota: number | null }): Promise<ResultadoDaLigacao> {
  return gravarLigacao({ acao: 'desligar', pedido_id: pedidoId, cotacao_id: cotacaoId, chave, motivo }, usuario, { ...contexto, acao: 'desligar' });
}

export type ResultadoDaVarredura = { ok: true; ligadas: number; ambiguas: number; avaliadas: number } | { ok: false; erro: string };

/**
 * Liga SOZINHO as notas que já estão guardadas aos pedidos cujo número digitado no recebimento bate com UMA só nota do mesmo fornecedor. Só liga com prova do fornecedor, nunca religa o que uma pessoa
 * desligou e pode ser repetida sem efeito. Sem lista, olha todos os pedidos comprados e os recebidos nos últimos 90 dias. Chamar depois de guardar notas e depois de receber um pedido.
 */
export async function ligarNotasSozinho(pedidoIds?: string[]): Promise<ResultadoDaVarredura> {
  const { data, error } = await supabase.rpc('compras_notas_ligar_sozinhas', pedidoIds?.length ? { p_pedido_ids: pedidoIds } : {});
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  const d = data as { ligadas?: unknown; ambiguas?: unknown; avaliadas?: unknown } | null;
  if (!d || typeof d !== 'object') return { ok: false, erro: 'O banco não respondeu o que era esperado.' };
  return { ok: true, ligadas: Number(d.ligadas) || 0, ambiguas: Number(d.ambiguas) || 0, avaliadas: Number(d.avaliadas) || 0 };
}

export type ToleranciaLida = {
  atual: { pct: number; motivo: string | null; em: string | null; por: string | null } | null;
  historico: { pct: number; motivo: string | null; em: string | null; por: string | null }[];
  podeAlterar: boolean; erro: string;
};

const linhaDaTolerancia = (x: unknown) => {
  const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  return { pct: Number(o.pct), motivo: o.motivo == null ? null : String(o.motivo), em: o.em == null ? null : String(o.em), por: o.por == null ? null : String(o.por) };
};

export async function lerTolerancia(): Promise<ToleranciaLida> {
  const { data, error } = await supabase.rpc('compras_tolerancia_ler');
  if (error) return { atual: null, historico: [], podeAlterar: false, erro: explicarErroDoBanco(error) };
  const d = data as { atual?: unknown; historico?: unknown; pode_alterar?: unknown } | null;
  if (!d || !d.atual || !Array.isArray(d.historico)) return { atual: null, historico: [], podeAlterar: false, erro: 'O banco não respondeu o que era esperado.' };
  return { atual: linhaDaTolerancia(d.atual), historico: d.historico.map(linhaDaTolerancia), podeAlterar: d.pode_alterar === true, erro: '' };
}

export type ResultadoDaTolerancia = { ok: true; antes: number | null; depois: number | null } | { ok: false; erro: string };

/** Muda a tolerância (só Admin e o gerente do Financeiro, com motivo; o banco confere). A mudança vale para toda a conferência, na hora; o histórico guarda a de antes. */
export async function gravarTolerancia(pct: number, motivo: string, usuario: UsuarioLogado): Promise<ResultadoDaTolerancia> {
  const { data, error } = await supabase.rpc('compras_tolerancia_gravar', { p_pct: pct, p_motivo: motivo });
  if (error) return { ok: false, erro: traduzirErroDaConferencia(error.code, error.message).texto };
  const d = data as { ok?: unknown; antes?: unknown; depois?: unknown } | null;
  if (!d || d.ok !== true) return { ok: false, erro: 'O banco não confirmou a mudança. Atualize a tela e confira.' };
  const antes = d.antes == null ? null : Number(d.antes), depois = d.depois == null ? null : Number(d.depois);
  logChange({
    module: 'compras', entityType: 'compras_conferencia_tolerancias', entityId: 'tolerancia', changeType: 'UPDATE', user: usuario,
    oldRow: { tolerancia_pct: antes }, newRow: { tolerancia_pct: depois }, metadata: { origem: 'conferência da nota de entrada', motivo },
  });
  return { ok: true, antes, depois };
}
