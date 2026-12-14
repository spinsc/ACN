// ─────────────────────────────────────────────────────────────────────────────
// RECEBIMENTO PARCIAL EM LOTES (decisão do Matheus em 11/12/2026: "Lote parcial: entra o que chegou")
//
// Quando chega só parte de uma entrega, a Logística grava um LOTE (tabela `compras_recebimentos_parciais`): a NF, o dia e o que chegou de cada item.
// O lote entra no estoque e no comprovante e conta como "chegou" para a Engenharia, sem abrir pendência de divergência. A entrega e o pedido
// não mudam: o fornecedor continua na fila, com o selo "Parcial", e o próximo recebimento começa pelo que FALTA. No recebimento final a entrega
// leva as NFs e as quantidades somadas e os lotes são encerrados (nunca contam duas vezes).
//
// Regras puras (sem banco nem tela): o teste as carrega direto no Node. As contas são em milésimos inteiros (0,1 + 0,2 não vira 0,30000000000000004).
// ─────────────────────────────────────────────────────────────────────────────
import type { ItemParaReceber, Conferencia, LinhaConferida } from './RecebimentoItens';
import { quantidadeBr, fraseDaLinha, erroDaConferencia } from './RecebimentoItens';
import { rotuloDaNf } from './RecebimentoNf';

export type ItemDoLote = { posicao: number; nome: string; recebido: number };
export type Lote = {
  id: string; pedido_id: string; cotacao_id: string | null; fornecedor: string; numero_nf: string; dia: string;
  itens: ItemDoLote[]; quantidade: number; observacoes: string | null; fotos: string[]; encerrado_em: string | null; criado_em: string; criado_por_nome: string | null;
};

const mil = (n: unknown) => Math.round(Number(n) * 1000);
const somar = (a: number, b: number) => (mil(a) + mil(b)) / 1000;
const normal = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
const diaBr = (dia: string) => /^\d{4}-\d{2}-\d{2}/.test(dia) ? `${dia.slice(8, 10)}/${dia.slice(5, 7)}` : dia;

/** Uma linha lida do banco, conferida (o que não tem pedido, fornecedor, NF, dia ou quantidade maior que zero não é lote). */
export function lerLote(linha: unknown): Lote | null {
  const l = (linha && typeof linha === 'object' ? linha : {}) as Record<string, unknown>;
  const quantidade = Number(l.quantidade);
  if (!l.id || !l.pedido_id || !String(l.fornecedor ?? '').trim() || !String(l.numero_nf ?? '').trim() || !/^\d{4}-\d{2}-\d{2}/.test(String(l.dia ?? '')) || !(quantidade > 0)) return null;
  const itens = (Array.isArray(l.itens) ? l.itens : []).map((x) => x as Record<string, unknown>)
    .filter((x) => Number.isInteger(Number(x?.posicao)) && Number(x.posicao) >= 0 && Number(x.recebido) > 0)
    .map((x) => ({ posicao: Number(x.posicao), nome: String(x.nome ?? '').trim(), recebido: Number(x.recebido) }));
  return {
    id: String(l.id), pedido_id: String(l.pedido_id), cotacao_id: l.cotacao_id ? String(l.cotacao_id) : null, fornecedor: String(l.fornecedor).trim(),
    numero_nf: String(l.numero_nf).trim(), dia: String(l.dia).slice(0, 10), itens, quantidade, observacoes: l.observacoes ? String(l.observacoes) : null,
    fotos: (Array.isArray(l.fotos) ? l.fotos : []).map(String), encerrado_em: l.encerrado_em ? String(l.encerrado_em) : null,
    criado_em: String(l.criado_em ?? ''), criado_por_nome: l.criado_por_nome ? String(l.criado_por_nome) : null,
  };
}

/**
 * Os lotes ainda abertos de UMA entrega. Pedido de um fornecedor só: todos os lotes abertos do pedido. Vários fornecedores: os da mesma cotação;
 * se um dos lados não tem cotação, o mesmo fornecedor (pelo nome, sem acento nem maiúscula).
 */
export function lotesDaEntrega(lotes: Lote[], pedidoId: string, entrega: { cotacao_id: string | null; fornecedor: string } | null | undefined, varias: boolean): Lote[] {
  return (lotes || []).filter((l) => l.pedido_id === String(pedidoId) && !l.encerrado_em && (!varias || (
    l.cotacao_id && entrega?.cotacao_id ? l.cotacao_id === String(entrega.cotacao_id) : normal(l.fornecedor) === normal(entrega?.fornecedor))))
    .sort((a, b) => a.dia.localeCompare(b.dia) || a.criado_em.localeCompare(b.criado_em));
}

/** O que os lotes já trouxeram de cada item, pela posição na lista do pedido. */
export function recebidoPorPosicao(lotes: Lote[]): Map<number, number> {
  const m = new Map<number, number>();
  for (const l of lotes || []) for (const i of l.itens) m.set(i.posicao, somar(m.get(i.posicao) || 0, i.recebido));
  return m;
}

/** A soma do que os lotes trouxeram. */
export const totalDosLotes = (lotes: Lote[]) => (lotes || []).reduce((s, l) => somar(s, l.quantidade), 0);

/** O item da conferência com o que os lotes já trouxeram: `esperado` passa a ser o que FALTA (nunca negativo); `comprado` guarda o comprado. */
export type ItemComFalta = ItemParaReceber & { comprado: number; jaChegou: number };

export function listaComFalta(itens: ItemParaReceber[], lotes: Lote[]): ItemComFalta[] {
  const rec = recebidoPorPosicao(lotes);
  return (itens || []).map((i) => {
    const ja = rec.get(i.indice) || 0;
    return { ...i, comprado: i.esperado, jaChegou: ja, esperado: Math.max(0, (mil(i.esperado) - mil(ja)) / 1000) };
  });
}

const jaChegou = (l: LinhaConferida) => Number((l.item as Partial<ItemComFalta>).jaChegou) || 0;

/** A frase do que não bateu, dizendo que a conta é sobre o que faltava quando um lote já trouxe parte do item. */
export function fraseDaLinhaComLotes(l: LinhaConferida): string {
  if (!jaChegou(l)) return fraseDaLinha(l);
  const un = l.item.unidade ? ` ${l.item.unidade}` : '';
  const faltava = `${quantidadeBr(l.item.esperado)}${un}`;
  const antes = `já tinham chegado ${quantidadeBr(jaChegou(l))}`;
  if (!l.recebido) return `${l.item.nome}: não chegou nada dos ${faltava} que faltavam (${antes})`;
  if (l.diferenca < 0) return `${l.item.nome}: chegaram ${quantidadeBr(l.recebido)} dos ${faltava} que faltavam (${antes}; ainda faltam ${quantidadeBr(-l.diferenca)})`;
  return `${l.item.nome}: chegaram ${quantidadeBr(l.recebido)}, e só faltavam ${faltava} (${antes}; ${quantidadeBr(l.diferenca)} a mais)`;
}
export const textoDaDivergenciaComLotes = (c: Conferencia) => c.diferentes.map(fraseDaLinhaComLotes).join('; ');
export const divergenciaCompletaComLotes = (c: Conferencia, livre: string) => [textoDaDivergenciaComLotes(c), String(livre || '').trim()].filter(Boolean).join(' — ');

/** O que dá para gravar como lote parcial ('' quando pode): pelo menos um item chegou, nenhum chegou a mais e ainda falta alguma coisa. */
export function erroDoParcial(c: Conferencia): string {
  const basico = erroDaConferencia(c);
  if (basico) return basico;
  if (!(Number(c.total) > 0)) return 'Informe o que chegou neste lote: pelo menos um item com quantidade maior que zero.';
  const aMais = c.linhas.filter((l) => l.diferenca > 0).map((l) => l.item.nome);
  if (aMais.length) return `${aMais.join(', ')}: chegou mais do que falta. O lote parcial é só para o que ainda falta; o que veio a mais é divergência.`;
  if (!c.linhas.some((l) => l.diferenca < 0)) return 'Chegou tudo o que faltava: escolha "Confere com o pedido".';
  return '';
}

/** O mesmo, para o pedido sem lista de itens (um número só). `falta` nulo = não se sabe quanto falta (só exige maior que zero). */
export function erroDoParcialSemItens(quantidade: number | null, falta: number | null): string {
  if (quantidade == null || !Number.isFinite(quantidade) || quantidade <= 0) return 'Informe a quantidade que chegou neste lote (maior que zero).';
  if (falta != null && mil(quantidade) > mil(falta)) return `Chegou mais do que falta (faltavam ${quantidadeBr(falta)}). O lote parcial é só para o que ainda falta; o que veio a mais é divergência.`;
  if (falta != null && mil(quantidade) === mil(falta)) return 'Chegou tudo o que faltava: escolha "Confere com o pedido".';
  return '';
}

/** Os itens que entram no lote: só os que chegaram (quantidade maior que zero). */
export const itensDoLote = (c: Conferencia): ItemDoLote[] => c.linhas.filter((l) => Number(l.recebido) > 0)
  .map((l) => ({ posicao: l.item.indice, nome: l.item.nome, recebido: Number(l.recebido) }));

/** As NFs de todos os lotes e a de agora, sem repetir, na ordem em que chegaram: "123 / 456" (o mesmo separador das remessas). */
export function nfsJuntas(lotes: Lote[], nfAgora: string): string {
  const vistas = new Set<string>(); const nfs: string[] = [];
  for (const nf of [...(lotes || []).map((l) => l.numero_nf), nfAgora]) {
    const t = String(nf ?? '').trim(); if (!t || vistas.has(t.toLowerCase())) continue;
    vistas.add(t.toLowerCase()); nfs.push(t);
  }
  return nfs.join(' / ');
}

/** "NF 123 em 09/12: 8× Parafuso, 2× Cabo" para cada lote: vai para as observações da entrega e para o histórico no recebimento final. */
export function textoDosLotes(lotes: Lote[]): string {
  return (lotes || []).map((l) => `${rotuloDaNf(l.numero_nf)} em ${diaBr(l.dia)}: ${l.itens.length ? l.itens.map((i) => `${quantidadeBr(i.recebido)}× ${i.nome}`).join(', ') : quantidadeBr(l.quantidade)}`).join('; ');
}

/** O selo da fila: "Parcial: 2 lotes (NF 123 em 09/12, NF 456 em 10/12)". */
export function resumoDosLotes(lotes: Lote[]): string {
  if (!lotes?.length) return '';
  return `${lotes.length === 1 ? '1 lote já chegou' : `${lotes.length} lotes já chegaram`} (${lotes.map((l) => `${rotuloDaNf(l.numero_nf)} em ${diaBr(l.dia)}`).join(', ')})`;
}

/** A conferência guardada no histórico, com o comprado de verdade e o que os lotes já tinham trazido (sem lote, igual a itensParaOHistorico). */
export const itensParaOHistoricoComLotes = (c: Conferencia) => c.linhas.map((l) => {
  const it = l.item as Partial<ItemComFalta> & ItemParaReceber;
  // sem lote antes, a linha fica igual à de sempre (itensParaOHistorico); com lote, leva o que já tinha chegado
  const ja = Number(it.jaChegou) || 0;
  return { posicao: it.indice, nome: it.nome, codigo: it.codigo || null, unidade: it.unidade || null, comprado: it.comprado ?? it.esperado, ...(ja ? { ja_chegou: ja } : {}), recebido: l.recebido };
});

/** A quantidade total do recebimento final: o que os lotes trouxeram mais o de agora. */
export const totalComLotes = (lotes: Lote[], agora: number | null) => somar(totalDosLotes(lotes), Number(agora) || 0);
