// Contas da Mesa de Cotações com vários itens (pedido do diretor em 08/12/2026): trocar a vencedora de um item de uma cotação para outra
// e o quadro comparativo itens × cotações. Tudo puro: sem banco e sem tela.
import type { CotacaoDoPedido, ItemCotado, VencedoraDoPedido } from './ComprasTipos';

export type ItemDoComparativo = { indice: number; nome: string; quantidade: number };

/** Fatia de uma cotação que vence só parte dos itens: frete, serviços, taxas e desconto entram na mesma proporção dos itens. */
export function valorDaFatia(valor: unknown, itensCot: ItemCotado[], indices: number[]): number {
  const sub = (arr: ItemCotado[]) => arr.reduce((s, i) => s + (Number(i.valor_unitario) || 0) * (Number(i.quantidade) || 0), 0);
  const total = sub(itensCot);
  if (!total || indices.length === itensCot.length) return Number(valor);
  return Number((Number(valor) * sub(itensCot.filter((i) => indices.includes(i.indice))) / total).toFixed(2));
}

/** Quem é dono de cada um desses itens, como texto: serve para saber se a mesa mudou entre a tela abrir e a gravação. */
export const donosDosItens = (vencedoras: VencedoraDoPedido[], indices: number[]): string =>
  indices.map((ix) => vencedoras.find((v) => v.itens.includes(ix))?.cotacao_id || '').join('|');

/**
 * A nova lista de vencedoras quando `nova` fica com os seus itens: item que era de outra cotação SAI dela (o valor da outra é refeito
 * pela fatia que sobra; sem item nenhum, ela deixa de ser vencedora). Antes a janela travava a caixinha e não havia como aprovar
 * uma cotação nova que cobrisse itens já escolhidos (PC-00242: a FJS mais barata chegou depois da primeira).
 */
export function trocarVencedoras(atuais: VencedoraDoPedido[], cotacoes: CotacaoDoPedido[], nova: VencedoraDoPedido):
  { erro: string } | { erro?: undefined; lista: VencedoraDoPedido[]; sairam: { fornecedor: string; quantos: number }[] } {
  const lista: VencedoraDoPedido[] = [];
  const sairam: { fornecedor: string; quantos: number }[] = [];
  for (const v of atuais) {
    if (v.cotacao_id === nova.cotacao_id) continue;
    const ficam = v.itens.filter((ix) => !nova.itens.includes(ix));
    if (ficam.length === v.itens.length) { lista.push(v); continue; }
    sairam.push({ fornecedor: v.fornecedor || 'outra cotação', quantos: v.itens.length - ficam.length });
    if (!ficam.length) continue;
    const c = cotacoes.find((x) => x.id === v.cotacao_id);
    if (!c || !Array.isArray(c.itens)) return { erro: `Não achei a cotação de ${v.fornecedor || 'outro fornecedor'} para refazer o valor dela. Feche e abra a mesa de novo.` };
    lista.push({ ...v, itens: ficam, valor: valorDaFatia(c.valor, c.itens, ficam) });
  }
  return { lista: [...lista, nova], sairam };
}

export type CelulaDoComparativo = { unitario: number; quantidade: number; total: number; menor: boolean; escolhida: boolean };
export type ColunaDoComparativo = {
  id: string; fornecedor: string; quando: string; porItens: boolean; escolhida: boolean; cobertos: number;
  itens: number | null; frete: number; extras: number; desconto: number; total: number; pagamento: string; prazo: string; menorTotal: boolean;
};
export type Comparativo = {
  colunas: ColunaDoComparativo[];
  linhas: { item: ItemDoComparativo; celulas: (CelulaDoComparativo | null)[]; escolhida: string }[];
  /** Soma, item a item, do menor preço cotado × a quantidade pedida (sem frete e taxas). `itens` = quantos têm preço. */
  menorPreco: { total: number; itens: number };
  /** Os itens já escolhidos, pelo preço da cotação escolhida, e quanto o menor preço daria nos MESMOS itens. */
  escolha: { total: number; menor: number; itens: number };
};

const dia = (v: unknown) => { const s = String(v || ''); return s ? new Date(s).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : ''; };
const centavos = (v: number) => Math.round(v * 100) / 100;

export function montarComparativo(itens: ItemDoComparativo[], cotacoes: CotacaoDoPedido[], vencedoras: VencedoraDoPedido[], vencedoraId: string | null): Comparativo {
  const umItemSo = itens.length === 1;
  const preco = (c: CotacaoDoPedido, item: ItemDoComparativo): { unitario: number; quantidade: number } | null => {
    if (Array.isArray(c.itens) && c.itens.length) {
      const it = c.itens.find((x) => x.indice === item.indice);
      return it && Number(it.valor_unitario) > 0 ? { unitario: Number(it.valor_unitario), quantidade: Number(it.quantidade) || item.quantidade } : null;
    }
    if (!umItemSo) return null;   // cotação antiga, só com o total do pedido: não há preço por item para comparar
    const qtd = Number(c.quantidade) || item.quantidade || 1;
    const unit = Number(c.valor_unitario) || (Number(c.valor) || 0) / qtd;
    return unit > 0 ? { unitario: centavos(unit), quantidade: qtd } : null;
  };
  const donoDe = (indice: number) => vencedoras.find((v) => v.itens.includes(indice))?.cotacao_id || (vencedoras.length ? '' : vencedoraId || '');

  const repetidos = new Set(cotacoes.map((c) => String(c.fornecedor_nome || '').trim().toLowerCase()).filter((n, i, l) => l.indexOf(n) !== i));
  const linhas = itens.map((item) => {
    const precos = cotacoes.map((c) => preco(c, item));
    const validos = precos.flatMap((p) => (p ? [p.unitario] : []));
    const menor = validos.length ? Math.min(...validos) : 0;
    const dono = donoDe(item.indice);
    return {
      item, escolhida: dono,
      celulas: precos.map((p, i): CelulaDoComparativo | null => p ? {
        ...p, total: centavos(p.unitario * p.quantidade), menor: validos.length > 1 && p.unitario === menor, escolhida: cotacoes[i].id === dono,
      } : null),
    };
  });

  const colunas = cotacoes.map((c, i): ColunaDoComparativo => {
    const celulas = linhas.map((l) => l.celulas[i]);
    const cobertas = celulas.filter((x): x is CelulaDoComparativo => !!x);
    const servicos = Array.isArray(c.servicos) ? c.servicos.reduce((s, x) => s + (Number(x.valor) || 0), 0) : 0;
    return {
      id: c.id, fornecedor: c.fornecedor_nome || '—', porItens: cobertas.length > 0,
      quando: repetidos.has(String(c.fornecedor_nome || '').trim().toLowerCase()) ? dia(c.criado_em) : '',
      escolhida: vencedoraId === c.id || vencedoras.some((v) => v.cotacao_id === c.id),
      cobertos: cobertas.length,
      itens: cobertas.length ? centavos(cobertas.reduce((s, x) => s + x.total, 0)) : null,
      frete: c.frete_tipo === 'pago' ? Number(c.frete_valor) || 0 : 0,
      extras: centavos(servicos + (Number(c.outras_taxas) || 0)),
      desconto: Number(c.desconto_valor) || 0,
      total: Number(c.valor) || 0,
      pagamento: c.condicao_pagamento || '', prazo: c.prazo_entrega || '',
      menorTotal: false,
    };
  });
  // "Menor total" só vale entre cotações que cobrem TODOS os itens: comparar o total de quem cotou 1 item com o de quem cotou 5 engana (foi o relato)
  const completas = colunas.filter((c) => c.total > 0 && (c.cobertos === itens.length || !c.porItens));
  if (completas.length > 1) { const m = Math.min(...completas.map((c) => c.total)); for (const c of completas) c.menorTotal = c.total === m; }

  let menorTotal = 0, comPreco = 0, escolhido = 0, escolhidoMenor = 0, escolhidos = 0;
  for (const l of linhas) {
    const validos = l.celulas.flatMap((x) => (x ? [x.unitario] : []));
    if (!validos.length) continue;
    const qtd = l.item.quantidade || 1;
    menorTotal += Math.min(...validos) * qtd; comPreco++;
    const sel = l.celulas.find((x) => x?.escolhida);
    if (sel) { escolhido += sel.unitario * qtd; escolhidoMenor += Math.min(...validos) * qtd; escolhidos++; }
  }
  return {
    colunas, linhas,
    menorPreco: { total: centavos(menorTotal), itens: comPreco },
    escolha: { total: centavos(escolhido), menor: centavos(escolhidoMenor), itens: escolhidos },
  };
}
