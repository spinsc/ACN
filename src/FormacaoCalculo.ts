// ─────────────────────────────────────────────────────────────────────────────
// ESTRUTURA E TOTAIS DA FORMAÇÃO DE PREÇOS — Lote › Item › (Subgrupo) › Produtos
//
// Regras decididas com o usuário em 13/09/2026:
//  • Item SEM subgrupo — regra trocada em 28/09/2026, a pedido do dono da
//    empresa: o número informado no item DIVIDE, não multiplica mais.
//    Total do item = soma dos produtos; unitário do item = total ÷ o número.
//    É o caso do item comprado em par e vendido por unidade: o custo do par
//    entra inteiro e o unitário sai pela metade. Até aqui o número era "6
//    viaturas" e multiplicava — as 5 formações salvas que usavam isso (entre
//    elas a finalizada PE 258.2026 Floripa, com 28) mudaram de valor, e o
//    usuário decidiu trocar em todas sabendo disso.
//  • Item com SUBGRUPOS (ex.: Nivus 6 un.: 3 com conjunto A, 2 com A + cela,
//    1 só cela): cada subgrupo tem a sua quantidade e os seus produtos;
//    quantidade do item = soma dos subgrupos; total = soma dos subgrupos;
//    unitário do item = MÉDIO (total ÷ quantidade), que é o preço unitário
//    que vai na proposta da licitação.
//  • Lote: total = soma dos itens; unitário = TOTAL DO LOTE ÷ SOMA DAS QUANTIDADES
//    dos itens (média por unidade). Regra trocada em 07/10/2026, a pedido do
//    usuário: antes era a soma dos unitários dos itens (1 de cada), que não fechava
//    com o total quando os itens tinham quantidades diferentes.
//  • "Multiplicador geral" (Parâmetros Globais) continua à parte: multiplica a
//    formação inteira no quadro próprio.
//
// Usado pela tela da formação, pela lista de Preços Formados, pela geração de
// propostas (CotacoesTab) e pela importação de itens do contrato da licitação.
// ─────────────────────────────────────────────────────────────────────────────

import type { ItemDaFormacao, ParamsDaFormacao, ResultadoDoItem } from './FormacaoTipos';

export const loteDe     = (item: Pick<Partial<ItemDaFormacao>, 'lote_nome'> | null | undefined): string => item?.lote_nome || 'Lote 1';
export const grupoDe    = (item: Pick<Partial<ItemDaFormacao>, 'grupo_nome'> | null | undefined): string => item?.grupo_nome || 'Item 1';
export const subgrupoDe = (item: Pick<Partial<ItemDaFormacao>, 'subgrupo_nome'> | null | undefined): string | null => (item?.subgrupo_nome ? String(item.subgrupo_nome) : null);

export const chaveItem = (lote: string, grupo: string) => `${lote}::${grupo}`;
export const chaveSub  = (lote: string, grupo: string, sub: string) => `${lote}::${grupo}::${sub}`;

/** Quantidade do item (antigo "Lote deste Item"). Lê a chave "lote::item" e,
 *  para formação antiga (tudo no Lote 1), a chave velha só com o item. */
export function qtdDoItem(params: Partial<ParamsDaFormacao> | null | undefined, lote: string, grupo: string): number {
  const m: Record<string, number> = params?.lote_por_grupo || {};
  const v = m[chaveItem(lote, grupo)] ?? (lote === 'Lote 1' ? m[grupo] : undefined);
  return Number(v) || 1;
}

export function qtdDoSubgrupo(params: Partial<ParamsDaFormacao> | null | undefined, lote: string, grupo: string, sub: string): number {
  return Number((params?.qtd_subgrupo || {})[chaveSub(lote, grupo, sub)]) || 1;
}

export type Totais = { totVendas: number; totCustos: number; totDifal: number; totImposto: number; totMargem: number; lucroPct: number };

const lucro = (t: Omit<Totais, 'lucroPct'>) => (t.totVendas - t.totDifal) > 0 ? t.totMargem / (t.totVendas - t.totDifal) * 100 : 0;

/** Soma resultados de calcItem() (1 unidade). */
export function somarResultados(results: Partial<ResultadoDoItem>[]): Totais {
  const t = {
    totVendas:  results.reduce((s, r) => s + (r?.valorTotal   || 0), 0),
    totCustos:  results.reduce((s, r) => s + (r?.custoTotal   || 0), 0),
    totDifal:   results.reduce((s, r) => s + (r?.totalDifal   || 0), 0),
    totImposto: results.reduce((s, r) => s + (r?.totalImposto || 0), 0),
    totMargem:  results.reduce((s, r) => s + (r?.margem       || 0), 0),
  };
  return { ...t, lucroPct: lucro(t) };
}

export function escalar(t: Totais, k: number): Totais {
  return { totVendas: t.totVendas * k, totCustos: t.totCustos * k, totDifal: t.totDifal * k,
           totImposto: t.totImposto * k, totMargem: t.totMargem * k, lucroPct: t.lucroPct };
}

export function somarTotais(lista: Totais[]): Totais {
  const t = {
    totVendas:  lista.reduce((s, x) => s + x.totVendas, 0),
    totCustos:  lista.reduce((s, x) => s + x.totCustos, 0),
    totDifal:   lista.reduce((s, x) => s + x.totDifal, 0),
    totImposto: lista.reduce((s, x) => s + x.totImposto, 0),
    totMargem:  lista.reduce((s, x) => s + x.totMargem, 0),
  };
  return { ...t, lucroPct: lucro(t) };
}

export type SubgrupoCalc = { nome: string; qtd: number; indices: number[]; unit: Totais; total: Totais };
export type ItemCalc = { lote: string; nome: string; qtd: number; indices: number[]; subgrupos: SubgrupoCalc[]; unit: Totais; total: Totais };
export type LoteCalc = { nome: string; itens: ItemCalc[]; qtd: number; unit: Totais; total: Totais };
export type EstruturaFormacao<R extends Partial<ResultadoDoItem> = ResultadoDoItem> = { results: R[]; lotes: LoteCalc[]; itens: ItemCalc[]; geral: Totais };

/**
 * Monta a estrutura com totais. `calc` é o calcItem da tela que chama (a tela
 * da formação aplica antes os parâmetros globais em cada componente).
 * `results[i]` corresponde a `componentes[i]`.
 */
export function estruturaFormacao<R extends Partial<ResultadoDoItem> = ResultadoDoItem>(componentes: Partial<ItemDaFormacao>[], params: Partial<ParamsDaFormacao> | null | undefined, calc: (it: Partial<ItemDaFormacao>, p: Partial<ParamsDaFormacao>) => R): EstruturaFormacao<R> {
  const lista = Array.isArray(componentes) ? componentes : [];
  const results = lista.map(it => calc(it, params || {}));

  const ordemLotes: string[] = [];
  const ordemItens: Record<string, string[]> = {};
  lista.forEach(it => {
    const l = loteDe(it), g = grupoDe(it);
    if (!ordemLotes.includes(l)) { ordemLotes.push(l); ordemItens[l] = []; }
    if (!ordemItens[l].includes(g)) ordemItens[l].push(g);
  });

  const todosItens: ItemCalc[] = [];
  const lotes: LoteCalc[] = ordemLotes.map(l => {
    const itens: ItemCalc[] = ordemItens[l].map(g => {
      const indices = lista.map((it, i) => ({ it, i })).filter(({ it }) => loteDe(it) === l && grupoDe(it) === g).map(({ i }) => i);
      const nomesSub: string[] = [];
      indices.forEach(i => { const s = subgrupoDe(lista[i]); if (s && !nomesSub.includes(s)) nomesSub.push(s); });

      let item: ItemCalc;
      if (nomesSub.length === 0) {
        const total = somarResultados(indices.map(i => results[i]));
        const qtd = qtdDoItem(params, l, g);
        item = { lote: l, nome: g, qtd, indices, subgrupos: [], unit: escalar(total, 1 / qtd), total };
      } else {
        // componente sem subgrupo num item que tem subgrupos (não deveria
        // acontecer pela tela) entra como um subgrupo próprio, para não sumir da conta
        const semSub = indices.filter(i => !subgrupoDe(lista[i]));
        const subgrupos: SubgrupoCalc[] = [...nomesSub, ...(semSub.length ? [''] : [])].map(s => {
          const idx = s ? indices.filter(i => subgrupoDe(lista[i]) === s) : semSub;
          const unit = somarResultados(idx.map(i => results[i]));
          const qtd = s ? qtdDoSubgrupo(params, l, g, s) : 1;
          return { nome: s || '(sem subgrupo)', qtd, indices: idx, unit, total: escalar(unit, qtd) };
        });
        const qtd = subgrupos.reduce((s, x) => s + x.qtd, 0) || 1;
        const total = somarTotais(subgrupos.map(x => x.total));
        item = { lote: l, nome: g, qtd, indices, subgrupos, unit: escalar(total, 1 / qtd), total };
      }
      todosItens.push(item);
      return item;
    });
    const total = somarTotais(itens.map(x => x.total));
    const qtd = itens.reduce((s, x) => s + x.qtd, 0) || 1;
    return { nome: l, itens, qtd, unit: escalar(total, 1 / qtd), total };
  });

  return { results, lotes, itens: todosItens, geral: somarTotais(lotes.map(x => x.total)) };
}

/** Quantidade de cada item (lote, item) já considerando subgrupos. */
export function quantidadesDosItens(componentes: Partial<ItemDaFormacao>[], params: Partial<ParamsDaFormacao> | null | undefined): { lote: string; grupo: string; qtd: number; produtos: string[] }[] {
  const est = estruturaFormacao(componentes, params, () => ({}));
  return est.itens.map(it => ({
    lote: it.lote, grupo: it.nome, qtd: it.qtd,
    produtos: it.indices.map(i => componentes[i]?.produto).filter((p): p is string => !!p),
  }));
}

// ─────────────────────────────────────────────────────────────────────────────
// REGRA OFICIAL DO PREÇO DE VENDA — uma conta só para o sistema inteiro
//
// Decidido com o usuário em 21/09/2026: markup, custo e DIFAL são definidos
// DENTRO de cada formação de preços (global ou item a item) — o cadastro de
// itens e de produtos guarda apenas uma sugestão de partida. O preço que
// aparece em qualquer tela é sempre esta conta:
//
//   custo c/ impostos = custo × (1 + IPI%) × (1 + ST%) × câmbio
//   preço unitário    = custo c/ impostos × (1 + markup%) ÷ (1 − DIFAL%)
//
// Impostos sobre a venda e custo fixo NÃO entram no preço: descontam da
// margem (ver calcItem em FormacaoPrecosTab). Antes o Cadastro de Itens e o
// Cadastro de Produtos usavam markup como divisor ("por dentro"), o que dava
// preços diferentes da formação e zerava a tela com markup de 100%.
// ─────────────────────────────────────────────────────────────────────────────

/** Custo com IPI, ST e câmbio aplicados. */
export function custoComImpostos(custo_unit: unknown, ipi_pct: unknown, st_pct: unknown, fx: unknown = 1): number {
  return (Number(custo_unit) || 0)
    * (1 + (Number(ipi_pct) || 0) / 100)
    * (1 + (Number(st_pct)  || 0) / 100)
    * (Number(fx) || 1);
}

/** Preço unitário de venda. No modo TABELA o percentual é DESCONTO sobre o
 *  preço de tabela, não markup — mesmo campo, igual à planilha original. */
export function precoUnitario(custoCImpostos: number, markup_pct: unknown, difal_pct: unknown, modoTabela = false): number {
  const divisor = 1 - (Number(difal_pct) || 0) / 100;
  if (divisor <= 0) return 0;                       // DIFAL de 100% ou mais não tem preço possível
  const fator = modoTabela
    ? 1 - (Number(markup_pct) || 0) / 100
    : 1 + (Number(markup_pct) || 0) / 100;
  return (Number(custoCImpostos) || 0) * fator / divisor;
}
