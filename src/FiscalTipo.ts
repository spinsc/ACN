// As regras PURAS do tipo da nota de entrada (08/12/2026, decisões do Matheus: o tipo é guardado em palavras, o CFOP de entrada é CALCULADO pelo tipo e pelo estado, confirma o Fiscal ou o
// Financeiro e a planilha que a empresa já classificou à mão pode ser solta na tela). O sistema só SUGERE: quem decide é a pessoa.
// Sem importar nada do projeto (roda direto no Node nos testes). Banco e gravação: supabase/sql/fiscal_entrada_tipos.sql e FiscalTipoDados.ts.

const soDigitos = (s: unknown): string => String(s ?? '').replace(/\D/g, '');
const normalizar = (s: unknown): string => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();

export type Tipo = 'industrializacao' | 'revenda' | 'uso_consumo' | 'ativo' | 'remessa_cliente' | 'outra';
export const TIPOS: { id: Tipo; rotulo: string; cfop: string }[] = [
  { id: 'industrializacao', rotulo: 'Industrialização', cfop: '101' },
  { id: 'revenda', rotulo: 'Revenda', cfop: '102' },
  { id: 'uso_consumo', rotulo: 'Uso e consumo', cfop: '556' },
  { id: 'ativo', rotulo: 'Ativo imobilizado', cfop: '551' },
  { id: 'remessa_cliente', rotulo: 'Remessa de cliente', cfop: '901' },
  { id: 'outra', rotulo: 'Outra (devolução, bonificação, conserto…)', cfop: '' },
];
/** Só o uso e consumo tem detalhe (para o Financeiro saber em que se gastou). */
export const DETALHES: { id: string; rotulo: string }[] = [
  { id: 'combustivel', rotulo: 'Combustível' }, { id: 'alimentacao', rotulo: 'Alimentação' }, { id: 'maquinario', rotulo: 'Maquinário' }, { id: 'ferramenta', rotulo: 'Ferramenta' },
  { id: 'frota', rotulo: 'Manutenção da frota' }, { id: 'benfeitoria', rotulo: 'Benfeitoria' }, { id: 'limpeza', rotulo: 'Limpeza' }, { id: 'escritorio', rotulo: 'Material de escritório' },
  { id: 'copa', rotulo: 'Copa e cozinha' }, { id: 'epi', rotulo: 'EPI' }, { id: 'administrativo', rotulo: 'Administrativo' },
];
export const ehTipo = (t: unknown): t is Tipo => TIPOS.some(x => x.id === t);
const rotuloDoDetalhe = (d: string | null | undefined) => DETALHES.find(x => x.id === d)?.rotulo || '';
export function rotuloDoTipo(tipo: string, detalhe?: string | null): string {
  const t = TIPOS.find(x => x.id === tipo);
  if (!t) return '—';
  const nome = t.id === 'outra' ? 'Outra' : t.rotulo;
  return t.id === 'uso_consumo' && rotuloDoDetalhe(detalhe) ? `${nome} · ${rotuloDoDetalhe(detalhe)}` : nome;
}

/** O CFOP de ENTRADA que o tipo pede: 1 dentro do estado, 2 de fora, 3 do exterior. Sem saber o estado dos dois lados não se inventa (vazio). A confirmar com a contabilidade. */
export function cfopDeEntrada(tipo: string, ufEmitente: string | null | undefined, ufNossa: string | null | undefined): string {
  const fim = TIPOS.find(x => x.id === tipo)?.cfop || '';
  const deles = normalizar(ufEmitente), nossa = normalizar(ufNossa);
  if (!fim || !deles) return '';
  if (deles === 'EX') return fim === '901' ? '' : `3${fim}`;
  if (!nossa) return '';
  return `${deles === nossa ? '1' : '2'}${fim}`;
}

// ═══ A classificação de uma nota ═══════════════════════════════════════════════════════════════
export type ItemDiferente = { tipo: string; detalhe?: string | null };
export type Classificacao = {
  chave: string; tipo: string; detalhe: string | null; itens: Record<string, ItemDiferente>; cfop_planilha: string | null; origem: string; confirmado_em: string; confirmado_por_id: string | null;
};

/** Os tipos que a nota tem de fato: o dela e os dos itens que são diferentes (o dela sai quando TODOS os itens são de outro). */
export function tiposDaNota(c: Pick<Classificacao, 'tipo' | 'detalhe' | 'itens'>, qtdItens: number): { tipo: string; detalhe: string | null }[] {
  const diferentes = Object.values(c.itens || {});
  const lista: { tipo: string; detalhe: string | null }[] = [];
  const por = (tipo: string, detalhe: string | null | undefined) => { if (!lista.some(x => x.tipo === tipo && x.detalhe === (detalhe || null))) lista.push({ tipo, detalhe: detalhe || null }); };
  if (!(qtdItens > 0 && diferentes.length >= qtdItens)) por(c.tipo, c.detalhe);
  for (const d of diferentes) por(d.tipo, d.detalhe);
  return lista;
}
export const rotuloDaClassificacao = (c: Pick<Classificacao, 'tipo' | 'detalhe' | 'itens'>, qtdItens: number): string => tiposDaNota(c, qtdItens).map(x => rotuloDoTipo(x.tipo, x.detalhe)).join(' + ');
export const cfopsDaClassificacao = (c: Pick<Classificacao, 'tipo' | 'detalhe' | 'itens'>, qtdItens: number, ufEmitente: string | null | undefined, ufNossa: string | null | undefined): string[] =>
  [...new Set(tiposDaNota(c, qtdItens).map(x => cfopDeEntrada(x.tipo, ufEmitente, ufNossa)).filter(Boolean))];

// ═══ Sugerir ═══════════════════════════════════════════════════════════════════════════════════
export type NotaParaSugerir = { chave: string; emitente_cnpj: string; fin_nfe?: string | null };
export type Sugestao = { tipo: Tipo; detalhe: string | null; forca: 'regra' | 'historico' | 'provavel'; motivo: string };
export type Passado = { chave: string; cnpj: string; cfops: string[]; tipo: Tipo; detalhe: string | null };

const REMESSA = ['5901', '6901'];
const COMBUSTIVEL = ['5656', '6656'];
const todosEm = (cfops: string[], lista: string[]) => cfops.length > 0 && cfops.every(c => lista.includes(c));
const mesmaLista = (a: string[], b: string[]) => a.length > 0 && [...a].sort().join() === [...b].sort().join();

/** O que as notas já classificadas ensinam. */
export function montarHistorico(notas: NotaParaSugerir[], classificacoes: Map<string, Classificacao>, cfops: Record<string, string[]>): Passado[] {
  const saida: Passado[] = [];
  for (const n of notas) {
    const c = classificacoes.get(n.chave);
    if (c && ehTipo(c.tipo)) saida.push({ chave: n.chave, cnpj: soDigitos(n.emitente_cnpj), cfops: cfops[n.chave] || [], tipo: c.tipo, detalhe: c.detalhe });
  }
  return saida;
}

/**
 * Sugere o tipo. Primeiro o que o próprio documento diz com certeza (devolução, remessa para industrialização, combustível); depois o que as notas do MESMO fornecedor já classificadas
 * ensinam (de preferência as que vieram com os mesmos CFOPs). Sem pista suficiente não sugere nada.
 */
export function sugerirTipo(nota: NotaParaSugerir, cfopsDaNota: string[], historico: Passado[]): Sugestao | null {
  const cfops = cfopsDaNota || [];
  if (String(nota.fin_nfe || '') === '4') return { tipo: 'outra', detalhe: null, forca: 'regra', motivo: 'É uma nota de devolução.' };
  if (todosEm(cfops, REMESSA)) return { tipo: 'remessa_cliente', detalhe: null, forca: 'regra', motivo: `Remessa para industrialização (CFOP ${cfops.join(', ')}).` };
  if (todosEm(cfops, COMBUSTIVEL)) return { tipo: 'uso_consumo', detalhe: 'combustivel', forca: 'regra', motivo: `Combustível (CFOP ${cfops.join(', ')}).` };

  const cnpj = soDigitos(nota.emitente_cnpj);
  const temRemessa = cfops.some(c => REMESSA.includes(c));
  const doFornecedor = historico.filter(h => h.cnpj === cnpj && h.chave !== nota.chave && (h.tipo !== 'remessa_cliente' || temRemessa));
  if (!cnpj || !doFornecedor.length) return null;
  const iguais = doFornecedor.filter(h => mesmaLista(h.cfops, cfops));
  const base = iguais.length ? iguais : doFornecedor;
  const conta = new Map<Tipo, number>();
  for (const h of base) conta.set(h.tipo, (conta.get(h.tipo) || 0) + 1);
  const [tipo, vezes] = [...conta].sort((a, b) => b[1] - a[1])[0];
  const doTipo = base.filter(h => h.tipo === tipo);
  const detalhe = doTipo.every(h => h.detalhe === doTipo[0].detalhe) ? doTipo[0].detalhe : null;
  const quais = iguais.length ? 'deste fornecedor com os mesmos CFOPs' : 'deste fornecedor';
  // uma nota só é pouca prova: a sugestão aparece, mas não vem marcada para confirmar em lote
  if (base.length === 1) return { tipo, detalhe, forca: 'provavel', motivo: `A outra nota ${quais} é ${rotuloDoTipo(tipo, detalhe)}.` };
  if (vezes === base.length) return { tipo, detalhe, forca: 'historico', motivo: `As ${base.length} notas já classificadas ${quais} são ${rotuloDoTipo(tipo, detalhe)}.` };
  if (base.length >= 3 && vezes * 3 >= base.length * 2) return { tipo, detalhe, forca: 'provavel', motivo: `${vezes} de ${base.length} notas ${quais} são ${rotuloDoTipo(tipo, detalhe)}.` };
  return null;
}

// ═══ Filtrar e contar ══════════════════════════════════════════════════════════════════════════
export type FiltroDeTipo = 'todos' | 'a_classificar' | Tipo;
export function passaNoTipo(chave: string, filtro: string, classificacoes: Map<string, Classificacao>, cancelada: boolean): boolean {
  if (filtro === 'todos') return true;
  const c = classificacoes.get(chave);
  if (filtro === 'a_classificar') return !c && !cancelada;
  return !!c && (c.tipo === filtro || Object.values(c.itens || {}).some(i => i.tipo === filtro));
}

// ═══ O chassi e a OP ═══════════════════════════════════════════════════════════════════════════
export type OpComChassi = { id: string; opl: string; chassi: string | null; status_geral?: string | null };
const limparChassi = (s: unknown) => normalizar(s).replace(/[^A-Z0-9]/g, '');
/** As OPs de cada chassi. A cancelada só aparece quando não há outra. */
export function opsDosChassis(chassis: string[], ops: OpComChassi[]): { chassi: string; ops: OpComChassi[] }[] {
  return chassis.map(chassi => {
    const todas = ops.filter(o => limparChassi(o.chassi) === limparChassi(chassi));
    const vivas = todas.filter(o => o.status_geral !== 'Cancelado');
    return { chassi, ops: vivas.length ? vivas : todas };
  });
}

// ═══ A planilha que a empresa classificou à mão ════════════════════════════════════════════════
export type LinhaDaPlanilha = { chave: string; tipo: Tipo | null; detalhe: string | null; cfop: string; descricao: string; numero: string; emitente: string; duvida: string };

const TIPO_PELO_CFOP: Record<string, Tipo> = { '101': 'industrializacao', '102': 'revenda', '556': 'uso_consumo', '653': 'uso_consumo', '551': 'ativo', '901': 'remessa_cliente' };
function tipoPelaDescricao(d: string): Tipo | null {
  if (/REMESSA (DE|PARA) INDUSTRIALIZACAO/.test(d)) return 'remessa_cliente';
  if (/ATIVO IMOBILIZADO|^IMOBILIZADO/.test(d)) return 'ativo';
  if (/^USO E CONSUMO/.test(d)) return 'uso_consumo';
  if (/^REVENDA/.test(d)) return 'revenda';
  if (/INDUSTRIALIZACAO/.test(d)) return 'industrializacao';
  return null;
}
function detalhePelaDescricao(d: string): string | null {
  const resto = d.replace(/^USO E CONSUMO\W*/, '');
  const regras: [RegExp, string][] = [[/FROTA/, 'frota'], [/FERRAMENTA/, 'ferramenta'], [/MAQUINARIO/, 'maquinario'], [/COMBUSTIVEL/, 'combustivel'], [/ALIMENTACAO/, 'alimentacao'],
    [/BENFEITORI/, 'benfeitoria'], [/LIMPEZA/, 'limpeza'], [/ESCRITORIO/, 'escritorio'], [/COPA|COZINHA/, 'copa'], [/\bEPI\b/, 'epi'], [/ADMINISTRATIVO/, 'administrativo']];
  return regras.find(([re]) => re.test(resto))?.[1] || null;
}

/** Entende uma linha: o CFOP de remessa manda; quando a descrição e o CFOP discordam, ou há dois tipos, fica a DÚVIDA para a pessoa decidir. */
export function tipoDaLinha(descricao: unknown, cfopTexto: unknown): { tipo: Tipo | null; detalhe: string | null; duvida: string } {
  const d = normalizar(descricao);
  const cfops = [...new Set(String(cfopTexto ?? '').match(/\d{4}/g) || [])];
  if (/NAO LANCADA|CANCELADA/.test(d)) return { tipo: null, detalhe: null, duvida: '' };
  const peloCfop = [...new Set(cfops.map(c => TIPO_PELO_CFOP[c.slice(1)]).filter(Boolean))] as Tipo[];
  const pelaDesc = tipoPelaDescricao(d);
  const detalhe = (t: Tipo) => (t === 'uso_consumo' ? detalhePelaDescricao(d) || (cfops.some(c => c.slice(1) === '653') ? 'combustivel' : null) : null);
  const saida = (t: Tipo, duvida = '') => ({ tipo: t, detalhe: detalhe(t), duvida });
  if (peloCfop.length === 1 && peloCfop[0] === 'remessa_cliente') return saida('remessa_cliente');
  if (peloCfop.length > 1) return saida(pelaDesc && peloCfop.includes(pelaDesc) ? pelaDesc : peloCfop[0], `A planilha traz dois CFOPs (${cfops.join(' e ')}).`);
  if (pelaDesc && peloCfop.length && peloCfop[0] !== pelaDesc) return saida(pelaDesc, `A planilha diz "${rotuloDoTipo(pelaDesc)}", mas o CFOP é ${cfops.join(', ')} (${rotuloDoTipo(peloCfop[0])}).`);
  const t = pelaDesc || peloCfop[0] || null;
  return t ? saida(t) : { tipo: null, detalhe: null, duvida: '' };
}

/** A planilha inteira (as linhas como a biblioteca de planilha as entrega). `erro` quando não é a planilha com a classificação. */
export function lerPlanilhaDeTipos(linhas: Record<string, unknown>[]): { linhas: LinhaDaPlanilha[]; erro: string } {
  if (!linhas.length) return { linhas: [], erro: 'A planilha está vazia.' };
  const titulos = Object.keys(linhas[0]);
  const achar = (re: RegExp) => titulos.find(t => re.test(normalizar(t)));
  const cChave = achar(/CHAVE/), cDesc = achar(/DESCRICAO.*TIPO|TIPO.*DESCRICAO/), cCfop = achar(/^CFOP$/), cNum = achar(/^NUMERO ?DOCUMENTO|^NUMERO$/), cEmit = achar(/^NOME ?EMITENTE|^EMITENTE$/);
  if (!cChave || !cDesc) return { linhas: [], erro: 'Esta não é a planilha com a classificação: faltam as colunas "ChaveAcesso" e "DESCRIÇÃO TIPO NF".' };
  const vistas = new Set<string>();
  const saida: LinhaDaPlanilha[] = [];
  for (const l of linhas) {
    const chave = soDigitos(l[cChave]);
    if (chave.length !== 44 || vistas.has(chave)) continue;
    vistas.add(chave);
    const descricao = String(l[cDesc] ?? '').trim();
    const cfop = cCfop ? String(l[cCfop] ?? '').trim() : '';
    saida.push({ chave, descricao, cfop, numero: cNum ? String(l[cNum] ?? '') : '', emitente: cEmit ? String(l[cEmit] ?? '').trim() : '', ...tipoDaLinha(descricao, cfop) });
  }
  return saida.length ? { linhas: saida, erro: '' } : { linhas: [], erro: 'Nenhuma linha da planilha traz uma chave de acesso de 44 dígitos.' };
}

export type SituacaoNaImportacao = 'pronta' | 'conferir' | 'ja_classificada' | 'sem_tipo' | 'cancelada' | 'fora';
export const ROTULO_DA_IMPORTACAO: Record<SituacaoNaImportacao, string> = {
  pronta: 'Pronta', conferir: 'Conferir', ja_classificada: 'Já classificada', sem_tipo: 'Sem tipo na planilha', cancelada: 'Nota cancelada', fora: 'Nota não guardada',
};
/** O que a planilha faria em cada nota. Só entra o que é 'pronta' (e o 'conferir' que a pessoa marcar); o que já está classificado nunca é mexido. */
export function planoDaImportacao(linhas: LinhaDaPlanilha[], guardadas: Set<string>, canceladas: Set<string>, classificacoes: Map<string, Classificacao>) {
  return linhas.map(l => {
    const situacao: SituacaoNaImportacao = !guardadas.has(l.chave) ? 'fora' : canceladas.has(l.chave) ? 'cancelada' : classificacoes.has(l.chave) ? 'ja_classificada' : !l.tipo ? 'sem_tipo' : l.duvida ? 'conferir' : 'pronta';
    return { ...l, situacao };
  });
}
