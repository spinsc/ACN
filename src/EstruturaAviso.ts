// PCP D12 (decidida pelo Matheus em 16/12/2026): "PCP e Engenharia continuam mexendo na estrutura do veículo; quando o PCP mudar, a Engenharia é avisada". Regras puras, sem banco.
// A mudança é registrada na hora (histórico da estrutura, `registrarNaEstrutura`); aqui só se junta o que o PCP mudou numa fila e se monta UM aviso para a caixa de Menções da Engenharia
// depois de um tempo sem mexer (ou ao sair da tela), para quem muda dez materiais seguidos não encher a caixa com dez avisos.
import type { Pessoa } from './PedidoDevRegras';

/** Quanto tempo sem nova mudança antes de o aviso sair (ao sair da tela ele sai na hora). */
export const ESPERA_DO_AVISO_MS = 45000;
/** Quantas mudanças a frase do aviso lista antes de dizer "e mais N". */
const MAXIMO_NA_FRASE = 6;

const semAcento = (t: unknown): string => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** A pessoa é do PCP: o perfil tem "PCP" (PCP, Gerente PCP…). Admin, Engenharia e os outros gerentes não contam: o aviso é só para o que o PCP mexe. */
export function ehDoPcp(usuario: { perfil?: unknown } | null | undefined): boolean {
  return /(^|[^a-z0-9])pcp([^a-z0-9]|$)/.test(semAcento(usuario?.perfil));
}

// A fila mora no módulo (não no estado da tela): a tela de estruturas e o registro de cada mudança não se enxergam, e a fila tem de sobreviver a uma troca de tela.
let fila: string[] = [];

/** Anota uma mudança feita por alguém do PCP. Quem não é do PCP não entra na fila. Devolve se anotou. */
export function anotarMudanca(usuario: { perfil?: unknown } | null | undefined, descricao: unknown): boolean {
  const frase = String(descricao ?? '').replace(/\s+/g, ' ').trim();
  if (!frase || !ehDoPcp(usuario)) return false;
  fila.push(frase);
  return true;
}

export const quantasNaFila = (): number => fila.length;

/** Entrega tudo o que está na fila e a esvazia. */
export function levarMudancas(): string[] {
  const todas = fila;
  fila = [];
  return todas;
}

/** Devolve à fila (na frente) o que não saiu: o aviso que falha não pode perder o que o PCP mudou. */
export function devolverMudancas(mudancas: readonly string[]): void {
  fila = [...mudancas, ...fila];
}

/** Repetidas viram "(×N)" e a lista respeita o limite da frase. */
export function resumirMudancas(mudancas: readonly string[]): string[] {
  const contagem = new Map<string, number>();
  for (const m of mudancas) { const f = String(m || '').replace(/\s+/g, ' ').trim(); if (f) contagem.set(f, (contagem.get(f) || 0) + 1); }
  return [...contagem.entries()].map(([f, n]) => (n > 1 ? `${f} (×${n})` : f));
}

/** O texto da Menção: quem mudou, o que mudou e, se a conta de OPs desatualizadas já saiu, quais OPs ficaram com a lista velha. */
export function textoDoAviso({ quem, veiculo, mudancas, afetadas }: { quem: string; veiculo?: string | null; mudancas: readonly string[]; afetadas?: string | null }): string {
  const lista = resumirMudancas(mudancas);
  const mostradas = lista.slice(0, MAXIMO_NA_FRASE);
  const resto = lista.length - mostradas.length;
  const onde = String(veiculo || '').trim();
  return [
    `${quem || 'O PCP'} (PCP) mudou a estrutura de instalação${onde ? ` do veículo ${onde}` : ''}: ${mostradas.join('; ')}${resto > 0 ? `; e mais ${resto}` : ''}.`,
    String(afetadas || '').trim(),
  ].filter(Boolean).join(' ');
}

/** Quem recebe: a Engenharia (a mesma conta do pedido de desenvolvimento), menos quem mudou. */
export function destinatarios(pessoasDaEng: readonly Pessoa[], autorId: unknown): Pessoa[] {
  return pessoasDaEng.filter((p) => p && p.id && p.id !== String(autorId ?? ''));
}
