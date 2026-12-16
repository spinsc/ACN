// Sobra de OP cancelada ou devolvida (Almoxarifado 5.11, decidido pelo Matheus em 16/12/2026): o Almoxarifado diz quanto do material baixado voltou à prateleira.
// Regras puras; a gravação é a função do banco `estoque_sobra_decidir` (SobraDeOpDados.ts).
import { lerValorDigitado } from './LerValor';

export type ItemDaSobra = { item_id: string; codigo?: string | null; nome?: string | null; unidade?: string | null; quantidade: number };
export type OpComSobra = { opl_id: string; opl: string; cliente?: string | null; status: string; excluida?: boolean; ultima_baixa?: string | null; itens: ItemDaSobra[] };

const qtd = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 3 });
export const fmtSobra = qtd;

/** A resposta do banco conferida: formato errado é erro, nunca "nenhuma sobra". */
export function lerSobras(resposta: unknown): { ops: OpComSobra[]; erro: string } {
  const r = resposta as { erro?: unknown; ok?: unknown; ops?: unknown } | null;
  if (r && typeof r.erro === 'string') return { ops: [], erro: r.erro };
  if (!r || r.ok !== true || !Array.isArray(r.ops)) return { ops: [], erro: 'O banco não respondeu o que era esperado.' };
  const ops = r.ops as OpComSobra[];
  if (ops.some((o) => !o || !o.opl_id || !Array.isArray(o.itens))) return { ops: [], erro: 'O banco não respondeu o que era esperado.' };
  return { ops: ops.map((o) => ({ ...o, itens: o.itens.map((i) => ({ ...i, quantidade: Number(i.quantidade) || 0 })) })), erro: '' };
}

export function situacaoDaSobra(o: Pick<OpComSobra, 'status' | 'excluida'>): string {
  if (o.excluida) return 'Excluída';
  if (o.status === 'Cancelado') return 'Cancelada';
  if (o.status === 'Devolvida PCP') return 'Devolvida ao PCP';
  if (o.status === 'Devolvida Comercial') return 'Devolvida ao Comercial';
  return o.status;
}

/** A OP devolvida deve voltar: o material pode ficar guardado com ela. A cancelada (ou excluída) não volta. */
export const podeFicarGuardado = (o: Pick<OpComSobra, 'status'>): boolean => o.status !== 'Cancelado';

export const resumoDaSobra = (o: Pick<OpComSobra, 'itens'>): string => o.itens.map((i) => `${qtd(i.quantidade)} ${i.unidade || 'un'} ${i.nome || 'item'}`).join(' · ');

/** O que já vem escrito em "voltou": tudo o que está baixado (o comum é voltar tudo). */
export const camposIniciais = (o: Pick<OpComSobra, 'itens'>): Record<string, string> =>
  Object.fromEntries(o.itens.map((i) => [i.item_id, String(i.quantidade).replace('.', ',')]));

export type Devolucao = { linhas: { item_id: string; quantidade: number }[]; erro: string };

/** O que vai devolver. Campo vazio não vale zero; mais do que o baixado é recusado; tudo zero não é devolução (há o botão próprio para isso). */
export function montarDevolucao(o: Pick<OpComSobra, 'itens' | 'status'>, digitado: Record<string, string>): Devolucao {
  const linhas: Devolucao['linhas'] = [];
  for (const i of o.itens) {
    const nome = i.nome || 'item';
    const v = lerValorDigitado(digitado[i.item_id]);
    if (v.vazio) return { linhas: [], erro: `Informe quanto voltou de ${nome} (0 se não voltou nada).` };
    if (v.invalido) return { linhas: [], erro: `A quantidade de ${nome} não é um número.` };
    if (v.valor! > i.quantidade + 0.0005) return { linhas: [], erro: `De ${nome} só há ${qtd(i.quantidade)} ${i.unidade || 'un'} baixado para esta OP.` };
    if (v.valor! > 0) linhas.push({ item_id: i.item_id, quantidade: Math.round(v.valor! * 1000) / 1000 });
  }
  if (!linhas.length) return { linhas: [], erro: `Nada para devolver. Se nada voltou, use "${podeFicarGuardado(o) ? 'Fica guardado com a OP' : 'Nada voltou'}".` };
  return { linhas, erro: '' };
}

/** A pergunta antes de gravar: o que entra no estoque e o que acontece com o resto. */
export function perguntaDaDevolucao(o: OpComSobra, linhas: Devolucao['linhas']): string {
  const porItem = new Map(linhas.map((l) => [l.item_id, l.quantidade]));
  const volta = o.itens.filter((i) => porItem.has(i.item_id)).map((i) => `${qtd(porItem.get(i.item_id)!)} ${i.unidade || 'un'} ${i.nome || 'item'}`);
  const sobra = o.itens.some((i) => i.quantidade - (porItem.get(i.item_id) || 0) > 0.0005);
  const resto = !sobra ? '' : podeFicarGuardado(o) ? '\n\nO que não voltou continua guardado com a OP.' : '\n\nO que não voltou fica como usado.';
  return `Devolver ao estoque (OP ${o.opl}):\n\n${volta.join('\n')}${resto}`;
}

/** A pergunta de "nada voltou" / "fica guardado". */
export const perguntaSemDevolver = (o: OpComSobra): string => podeFicarGuardado(o)
  ? `O material da OP ${o.opl} fica guardado com ela e o estoque não muda. Confirmar?`
  : `Nada do material da OP ${o.opl} voltou à prateleira: ele fica como usado e o estoque não muda. Confirmar?`;
