// Onda 0 do plano do Almoxarifado (PLANO_ALMOXARIFADO.md, 11/12/2026): proteger o trabalho e o estoque, sem mudar o desenho da tela.
// Regras puras (sem import em tempo de execução, sem banco, sem React), para o teste das regras exercitar cada uma e os defeitos plantados provarem que ele as pega.
// A tela (`AlmoxarifadoTab.tsx`) só chama estas funções; o que mexe no banco continua nela.

import type { PedidoDeFreteMontado } from './PlanoDaEmbalagem';

type Livre = Record<string, unknown>;

// ── 0.1 Uma ação por vez ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Um clique duplo em "CONFIRMAR KITING 100%" gravava duas vezes (duas linhas de histórico, dois recados, duas baixas): o botão não desligava no 1º clique e a ação tem várias
// esperas (pausa da OP, saldo, baixa) antes de mudar a OP. A trava é por chave: a mesma ação não entra enquanto a anterior não terminou; ações diferentes seguem em paralelo.
export function criarTrava(): Set<string> { return new Set<string>(); }

/** Roda `fn` só se a ação `chave` não está em curso. Devolve `undefined` quando recusou (quem chama não precisa fazer nada: o 1º clique já está cuidando). A trava sempre se solta (inclusive se `fn` falha). */
export async function rodarUmaVez<R>(trava: Set<string>, chave: string, fn: () => Promise<R>, aoMudar?: (emCurso: string[]) => void): Promise<R | undefined> {
  if (trava.has(chave)) return undefined;
  trava.add(chave);
  aoMudar?.([...trava]);
  try { return await fn(); }
  finally { trava.delete(chave); aoMudar?.([...trava]); }
}

// ── 0.2 A OP pode ter mudado enquanto a janela estava aberta ──────────────────────────────────────────────────────────────────────────────────────────
export const FRASE_OP_MUDOU = (numero: string) =>
  `Não foi possível gravar: a OP ${numero} mudou de etapa desde que você abriu esta tela (ou foi cancelada, pausada ou excluída). Nada foi gravado. A lista foi atualizada: confira a OP e repita se ainda fizer sentido.`;

/** Gravar só vale se a OP ainda está na etapa que a tela mostrava. Etapa desconhecida (OP sem `status_geral` lido) não impõe a conferência: nunca barrar por falta de dado. */
export const deveConferirEtapa = (statusGeral: unknown): statusGeral is string => typeof statusGeral === 'string' && statusGeral.trim() !== '';

// ── 0.6 A baixa do estoque falhou ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Decisão do Matheus em 11/12/2026 (D1): o kit FECHA mesmo com a baixa falhando (não se trava o chão de fábrica), mas a falha fica marcada na OP, em vermelho, até alguém "refazer a baixa".
// Refazer é seguro: a baixa trabalha por diferença (o que já baixou não baixa de novo). A marca mora no próprio registro da conferência (`kit_conferencia.baixa_pendente`), então
// não pede coluna nova; uma conferência gravada de novo (outra confirmação, que refaz a baixa) já nasce sem a marca, ou com a marca nova se falhar de novo.
export type ResumoDaBaixa = { erros?: string[] } | null | undefined;
export type BaixaPendente = { em: string; por: string | null; erros: string[] };

export const baixaFalhou = (b: ResumoDaBaixa): boolean => !!b?.erros?.length;

export function marcaDaBaixa(b: ResumoDaBaixa, agoraISO: string, por: string | null | undefined): BaixaPendente | null {
  if (!baixaFalhou(b)) return null;
  return { em: agoraISO, por: por || null, erros: (b!.erros || []).map(e => String(e)) };
}

/** Acrescenta a marca da falha ao que vai ser gravado na OP (dentro do registro da conferência). Sem falha, devolve `extra` como veio. Sem registro de conferência para levar a marca, também. */
export function comMarcaDaBaixa<T extends Livre>(extra: T, b: ResumoDaBaixa, agoraISO: string, por: string | null | undefined): T {
  const marca = marcaDaBaixa(b, agoraISO, por);
  const reg = extra?.kit_conferencia;
  if (!marca || !reg || typeof reg !== 'object') return extra;
  return { ...extra, kit_conferencia: { ...(reg as Livre), baixa_pendente: marca } };
}

/** Lê a marca da OP; resposta fora do formato vale como "sem marca" (nunca derruba a tela). */
export function baixaPendenteDaOp(op: unknown): BaixaPendente | null {
  const reg = (op as { kit_conferencia?: unknown } | null | undefined)?.kit_conferencia as Livre | null | undefined;
  const m = reg && typeof reg === 'object' ? (reg.baixa_pendente as Livre | undefined) : undefined;
  if (!m || typeof m !== 'object' || !Array.isArray(m.erros) || !m.erros.length) return null;
  return { em: String(m.em ?? ''), por: m.por ? String(m.por) : null, erros: m.erros.map(e => String(e)) };
}

/** A conferência sem a marca (depois de a baixa ser refeita com sucesso). Não mexe em mais nada do registro. */
export function semMarcaDaBaixa(reg: unknown): Livre {
  const { baixa_pendente: _tirada, ...resto } = ((reg && typeof reg === 'object') ? reg : {}) as Livre;
  return resto;
}

/** A frase vermelha que a pessoa vê quando fecha o kit e a baixa falhou. Contém "falha" de propósito: é isso que a deixa vermelha e parada na tela (Feedback.tsx). */
export function avisoDaBaixa(b: ResumoDaBaixa, numeroOp: string): string {
  if (!baixaFalhou(b)) return '';
  return `Houve falha na baixa do estoque da OP ${numeroOp}: ${(b!.erros || []).join(' · ')}.\n\nO kit foi fechado mesmo assim, mas o material NÃO baixou por completo. A OP fica marcada no topo desta tela, em vermelho, até você usar "Refazer a baixa" (é seguro repetir: o que já baixou não baixa de novo).`;
}

export const textoDaBaixaPendente = (m: BaixaPendente): string => m.erros.join(' · ');

/** O registro da conferência depois de tentar a baixa de novo: com a marca de agora se falhou outra vez, sem marca nenhuma se deu certo. */
export function registroDepoisDeRefazerABaixa(registro: unknown, b: ResumoDaBaixa, agoraISO: string, por: string | null | undefined): unknown {
  const semMarca = semMarcaDaBaixa(registro);
  return baixaFalhou(b) ? comMarcaDaBaixa({ kit_conferencia: semMarca }, b, agoraISO, por).kit_conferencia : semMarca;
}

/** A linha do histórico da OP quando se refaz a baixa de um kit que já estava fechado. */
export const eventoDaBaixaRefeita = (b: ResumoDaBaixa): string =>
  baixaFalhou(b) ? `Baixa do estoque refeita, mas ainda com falha: ${(b!.erros || []).join(' · ')}` : 'Baixa do estoque refeita com sucesso (o kit já estava fechado)';

// ── 0.3 Não perder o que foi digitado ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Retrato do que a pessoa digitou na conferência do kit (o que ela marcou, os seriais e as observações): comparado com o retrato de quando a janela abriu, diz se há trabalho a perder. */
export function retratoDaConferencia(linhas: Livre[] | null | undefined, outros: unknown = ''): string {
  return JSON.stringify({
    l: (linhas || []).map(l => [l?.item_id ?? l?.nome ?? '', Number(l?.separado) || 0, String(l?.seriais ?? '').trim(), String(l?.obs ?? '').trim(), l?.sem_serial == null ? null : String(l.sem_serial).trim()]),
    o: String(outros ?? '').trim(),
  });
}

/** O que sobra de um lote que parou no meio: as OPs que ainda não gravaram e as linhas coladas que ainda não foram usadas, na mesma ordem. */
export function restoDoLote<T>(linhas: string[], irmaos: T[], aplicadas: number): { linhas: string[]; irmaos: T[]; texto: string } {
  const n = Math.max(0, Math.floor(aplicadas) || 0);
  const resto = linhas.slice(n);
  return { linhas: resto, irmaos: irmaos.slice(n), texto: resto.join('\n') };
}

/** O recado de um lote que parou: diz até onde foi e o que continua como estava. */
export function frasePararDoLote(parouEm: string, aplicadas: number, oQueFez: string): string {
  return `Não foi possível concluir o lote: parou na OP ${parouEm}. ${aplicadas} unidade(s) ${oQueFez} e as demais continuam como estavam. A janela segue aberta com o que falta: confira e repita.`;
}

// ── 0.4 Frete que não abriu ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// A embalagem anda a OP para "Aguardando Cotacao Frete" e DEPOIS abre o pedido de frete; se o pedido falha, a OP fica esperando uma cotação que ninguém vai ver. A falha vira faixa
// vermelha fixa com "Tentar de novo" (o pedido montado fica guardado), e não um aviso que some.
export type FretePorAbrir = { opId: string; numeroOp: string; payload: PedidoDeFreteMontado; remessaId: string | null; numeroRemessa: number | null; motivo: string };

export const textoDoFretePorAbrir = (f: FretePorAbrir): string =>
  `O pedido de frete da OP ${f.numeroOp}${f.numeroRemessa ? ` (remessa ${f.numeroRemessa})` : ''} NÃO foi aberto: ${f.motivo}. A OP já está esperando a cotação, mas a Logística não vai ver o pedido.`;

/** O que fica na lista de fretes por abrir depois de uma tentativa: sai o que abriu; o que falhou de novo continua (com o motivo novo). */
export function fretesQueSobram(lista: FretePorAbrir[], opId: string, deuCerto: boolean, motivoNovo = ''): FretePorAbrir[] {
  if (deuCerto) return lista.filter(f => f.opId !== opId);
  return lista.map(f => f.opId === opId ? { ...f, motivo: motivoNovo || f.motivo } : f);
}
