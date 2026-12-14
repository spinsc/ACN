// Carga do saldo inicial por planilha (Almoxarifado, 5.3 do PLANO_ALMOXARIFADO.md, 14/12/2026): ler o que a pessoa colou ou soltou, casar pelo CÓDIGO com o cadastro
// e separar o que pode ser gravado do que tem problema. Regras puras: nada aqui fala com o banco.
// Decidido com o Matheus em 14/12/2026: o Almoxarifado também carrega, e a carga NÃO pede compra sozinha (o aviso do fim manda usar "Conferir mínimos").
// Quantidade em branco NUNCA vale zero: a linha fica de fora e o saldo do item não muda.
import { lerValorDigitado } from './LerValor';
import { normalizarLocal, TAMANHO_DO_LOCAL } from './LocalDeEstoque';

export const LINHAS_POR_BLOCO = 200;
export const LIMITE_DE_LINHAS = 5000;

export type LinhaLida = { linha: number; codigo: string; quantidade: string | number; local: string; unidade: string };
export type Leitura = { linhas: LinhaLida[]; erro: string };

/** O item do cadastro, só com o que a conferência precisa. */
export type ItemDaCarga = {
  id: string; codigo: string | null; nome: string; unidade: string | null; categoria: string | null; ativo: boolean | null;
  controla_estoque: boolean | null; estoque_atual: number | null; local_estoque: string | null; tem_inacabado: boolean | null; eh_conjunto_instalacao: boolean | null;
};

export type LinhaPronta = {
  linha: number; itemId: string; codigo: string; nome: string; unidade: string;
  saldoVisto: number; contado: number; diferenca: number; local: string | null; localAtual: string | null; entra: boolean; avisos: string[];
};
export type LinhaComProblema = { linha: number; codigo: string; nome: string; motivo: string };
export type Conferencia = { prontas: LinhaPronta[]; problemas: LinhaComProblema[]; semQuantidade: number };

const semAcento = (t: unknown) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const celula = (v: unknown) => String(v ?? '').replace(/\s+/g, ' ').trim();
const semAspas = (t: string) => (t.length > 1 && t.startsWith('"') && t.endsWith('"') ? t.slice(1, -1).replace(/""/g, '"') : t);

/** Texto colado do Excel (separado por tabulação), salvo em CSV brasileiro (ponto e vírgula) ou digitado à mão (espaço) em linhas de células. */
export function celulasDoTexto(colado: string): string[][] {
  const linhas = String(colado || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n').split('\n');
  const sep = linhas.some((l) => l.includes('\t')) ? '\t' : linhas.some((l) => l.includes(';')) ? ';' : null;
  return linhas.map((l) => {
    if (sep) return l.split(sep).map((c) => semAspas(c.trim()));
    const m = /^\s*(\S+)(?:\s+(\S+))?(?:\s+(.*))?$/.exec(l);
    return m ? [m[1], m[2] || '', (m[3] || '').trim()] : [''];
  });
}

/** Acha as colunas pelos títulos. Sem linha de títulos, vale a ordem código, quantidade, endereço. */
export function lerLinhas(celulas: unknown[][]): Leitura {
  const vazia = (l: unknown[]) => l.every((c) => celula(c) === '');
  const inicio = celulas.findIndex((l) => !vazia(l));
  if (inicio < 0) return { linhas: [], erro: 'Não há nada para ler.' };
  const titulos = celulas[inicio].map(semAcento);
  // "cod" ou "c�d": planilha salva em CSV por um Excel antigo pode chegar com o acento estragado
  const ehTituloDeCodigo = (t: string) => /^c.?d(igo)?\b|^c.digo/.test(t);
  const temTitulos = titulos.some(ehTituloDeCodigo);
  const achar = (re: RegExp) => titulos.findIndex((t) => re.test(t));
  const col = temTitulos
    ? { codigo: titulos.findIndex(ehTituloDeCodigo), quantidade: achar(/contad|quant|^qtde?\b|contagem/), local: achar(/local|endere|prateleira/), unidade: achar(/^un(id|idade)?\.?$|^unid/) }
    : { codigo: 0, quantidade: 1, local: 2, unidade: -1 };
  if (temTitulos && col.quantidade < 0) return { linhas: [], erro: 'Não achei a coluna da quantidade. O título dela deve ser "Quantidade contada".' };
  if (!temTitulos && celulas.some((l) => l.filter((c) => celula(c) !== '').length > 3)) {
    return { linhas: [], erro: 'Sem a linha de títulos só sei ler três colunas: código, quantidade e endereço. Copie também a linha de títulos (Código, Quantidade contada, Local).' };
  }
  const linhas: LinhaLida[] = [];
  for (let i = temTitulos ? inicio + 1 : inicio; i < celulas.length; i++) {
    const l = celulas[i];
    if (vazia(l)) continue;
    const bruta = l[col.quantidade];
    linhas.push({
      linha: i + 1,
      codigo: celula(l[col.codigo]),
      quantidade: typeof bruta === 'number' ? bruta : celula(bruta),
      local: col.local >= 0 ? celula(l[col.local]) : '',
      unidade: col.unidade >= 0 ? celula(l[col.unidade]) : '',
    });
  }
  if (!linhas.length) return { linhas: [], erro: 'Só achei os títulos: não há nenhuma linha de item.' };
  if (linhas.length > LIMITE_DE_LINHAS) return { linhas: [], erro: `São ${linhas.length} linhas. Divida a planilha: leio no máximo ${LIMITE_DE_LINHAS} por vez.` };
  return { linhas, erro: '' };
}

/** "UND", "unid." e "UN" são a mesma unidade; "PÇ" é "PC"; "M" é "MT". */
export function unidadeCanonica(u: unknown): string {
  const t = semAcento(String(u ?? '').replace('²', '2').replace('³', '3')).replace(/\./g, '');
  const iguais: Record<string, string> = {
    und: 'un', unid: 'un', unidade: 'un', unidades: 'un', pca: 'pc', peca: 'pc', pecas: 'pc', m: 'mt', metro: 'mt', metros: 'mt',
    kilo: 'kg', quilo: 'kg', quilos: 'kg', lt: 'l', litro: 'l', litros: 'l', conj: 'cj', conjunto: 'cj', pares: 'par', rolo: 'rl',
  };
  return (iguais[t] || t).toUpperCase();
}

const tresCasas = (n: number) => Math.round(n * 1000) / 1000;

/** Cruza o que foi lido com o cadastro. Só o que está em `prontas` é gravado. */
export function conferir(linhas: LinhaLida[], itens: ItemDaCarga[]): Conferencia {
  const porCodigo = new Map<string, ItemDaCarga>();
  // código repetido entre um item ativo e um desativado: vale o ativo
  for (const i of itens) {
    const c = celula(i.codigo);
    if (c && (!porCodigo.has(c) || i.ativo)) porCodigo.set(c, i);
  }
  const semNumero = (l: LinhaLida) => typeof l.quantidade !== 'number' && l.quantidade === '';
  const vezes = new Map<string, number>();
  for (const l of linhas) if (l.codigo && !semNumero(l)) vezes.set(l.codigo, (vezes.get(l.codigo) || 0) + 1);

  const prontas: LinhaPronta[] = [];
  const problemas: LinhaComProblema[] = [];
  let semQuantidade = 0;
  for (const l of linhas) {
    const item = porCodigo.get(l.codigo);
    const problema = (motivo: string) => problemas.push({ linha: l.linha, codigo: l.codigo, nome: item?.nome || '', motivo });
    if (semNumero(l)) { semQuantidade++; continue; }
    if (!l.codigo) { problema('Linha sem código.'); continue; }
    let contado: number;
    if (typeof l.quantidade === 'number') contado = l.quantidade;
    else {
      const lida = lerValorDigitado(l.quantidade);
      if (lida.valor === undefined) { problema(`Quantidade inválida: "${l.quantidade}".`); continue; }
      contado = lida.valor;
    }
    if (!Number.isFinite(contado) || contado < 0) { problema(`Quantidade inválida: "${l.quantidade}".`); continue; }
    if (!item) { problema('Código não encontrado no cadastro.'); continue; }
    if (!item.ativo) { problema('Item desativado no cadastro.'); continue; }
    if (item.eh_conjunto_instalacao) { problema('O Conjunto Elétrico não é material de prateleira.'); continue; }
    if ((vezes.get(l.codigo) || 0) > 1) { problema('Código em mais de uma linha: some as quantidades e deixe uma linha só.'); continue; }
    const unidade = item.unidade || 'UN';
    if (l.unidade && unidadeCanonica(l.unidade) !== unidadeCanonica(unidade)) { problema(`Unidade diferente: a planilha diz ${l.unidade} e o cadastro diz ${unidade}.`); continue; }

    contado = tresCasas(contado);
    const avisos: string[] = [];
    const categoria = celula(item.categoria).toUpperCase();
    if (categoria === 'GENERICO' || categoria === 'ATIVO IMOBILIZADO') avisos.push(`categoria ${categoria}: confira se é material de prateleira`);
    if (item.tem_inacabado) avisos.push('a contagem vale só para a peça acabada');
    if (l.local && l.local.length > TAMANHO_DO_LOCAL) avisos.push(`endereço cortado em ${TAMANHO_DO_LOCAL} letras`);
    if (!Number.isInteger(contado) && ['UN', 'PC', 'CJ', 'PAR', 'CX'].includes(unidadeCanonica(unidade))) avisos.push('quantidade quebrada em item contado por unidade');
    const saldoVisto = Number(item.estoque_atual) || 0;
    prontas.push({
      linha: l.linha, itemId: item.id, codigo: l.codigo, nome: item.nome, unidade,
      saldoVisto, contado, diferenca: tresCasas(contado - saldoVisto),
      local: normalizarLocal(l.local), localAtual: item.local_estoque || null,
      entra: !item.controla_estoque, avisos,
    });
  }
  return { prontas, problemas, semQuantidade };
}

export function resumoDaConferencia(c: Conferencia) {
  return {
    prontas: c.prontas.length,
    problemas: c.problemas.length,
    semQuantidade: c.semQuantidade,
    entram: c.prontas.filter((p) => p.entra).length,
    mudam: c.prontas.filter((p) => p.diferenca !== 0).length,
    enderecos: c.prontas.filter((p) => p.local && p.local !== p.localAtual).length,
  };
}

export type LinhaParaGravar = { item_id: string; quantidade: number; local: string | null; saldo_visto: number };

/** As linhas em blocos: cada bloco é gravado tudo ou nada. */
export function blocosParaGravar(prontas: LinhaPronta[], tamanho = LINHAS_POR_BLOCO): LinhaParaGravar[][] {
  const blocos: LinhaParaGravar[][] = [];
  for (let i = 0; i < prontas.length; i += tamanho) {
    blocos.push(prontas.slice(i, i + tamanho).map((p) => ({ item_id: p.itemId, quantidade: p.contado, local: p.local, saldo_visto: p.saldoVisto })));
  }
  return blocos;
}

export type LinhaGravada = { item_id: string; saldo_anterior: number; saldo_depois: number; entrou: boolean; no_minimo: boolean };

const itensDe = (n: number) => (n === 1 ? '1 item' : `${n} itens`);

/** O que a tela diz depois de gravar (ou de parar no meio). */
export function textoDoResultado({ gravadas, total, erro }: { gravadas: LinhaGravada[]; total: number; erro: string }): string {
  const n = gravadas.length;
  if (erro && !n) return `Nada foi gravado: ${erro}`;
  const entraram = gravadas.filter((g) => g.entrou).length;
  const noMinimo = gravadas.filter((g) => g.no_minimo).length;
  const partes = [erro
    ? `Gravei ${n} de ${itensDe(total)} e parei: ${erro} O que já foi gravado fica; envie a mesma planilha de novo para gravar o resto.`
    : `Saldo gravado para ${itensDe(n)}.`];
  if (entraram) partes.push(entraram === 1 ? '1 item entrou no controle de estoque.' : `${entraram} itens entraram no controle de estoque.`);
  if (noMinimo) partes.push(`${noMinimo === 1 ? '1 item ficou' : `${noMinimo} itens ficaram`} no mínimo ou abaixo. Nada foi pedido sozinho: clique em "Conferir mínimos" para pedir a reposição.`);
  return partes.join('\n\n');
}
