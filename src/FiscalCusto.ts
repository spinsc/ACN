// As regras PURAS do histórico de custo das notas de entrada (09/12/2026, fatia E5 de `MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md`): para cada item nosso, o que cada nota de entrada
// cobrou POR UNIDADE DO NOSSO ITEM, já convertida pelo fator da ligação do produto (E4). Só LÊ e conta: nada daqui grava no cadastro (aplicar o custo ao cadastro é a E6, com confirmação).
// Decisões (a confirmar com o Matheus e com a contabilidade, ver o plano):
//  * o custo da entrada é o BRUTO, o mesmo conceito da Formação de Preços (`custoComImpostos`: preço × (1 + IPI) × (1 + ST)): preço líquido = valor da nota − desconto + frete + outras
//    despesas da própria linha; IPI e ST entram em cima. Crédito de ICMS, PIS e COFINS NÃO é abatido (a ACN é do regime normal e a DETECH do Simples: quando a contabilidade disser
//    como abater, a conta nasce aqui, e a nota guardada já tem os dados). O frete do CT-e (pago à transportadora) NÃO entra: não está na nota do fornecedor.
//  * os percentuais de IPI e ST saem no formato do cadastro (custo_unit + ipi_pct + st_pct), de modo que `custo_unit × (1 + ipi_pct/100) × (1 + st_pct/100)` dá EXATAMENTE o custo total da
//    entrada; assim a E6 grava o mesmo número que a formação vai usar. O ST se calcula sobre o preço com IPI (é assim que a conta encadeada funciona).
//  * "uma operação, dois CNPJ": cada entrada leva a empresa da nota e a última entrada é a de CADA empresa (o mesmo item pode custar diferente por regime).
// Sem importar nada do projeto (roda direto no Node nos testes). A leitura é a função do banco `fiscal_custo_das_entradas` (supabase/sql/fiscal_custo_das_entradas.sql).

/** Uma linha de nota de entrada de um produto LIGADO ao item, como o banco a entrega. Os valores vêm vazios para quem não vê valores (e então nem vêm linhas). */
export type LinhaDeCusto = {
  item_id: string; fator: number | string; chave: string; n: number; numero: number | null; serie: number | null; emissao_dia: string | null;
  empresa: string | null; fornecedor: string | null; cnpj: string; tipo: string | null; codigo: string | null; unidade: string | null; descricao: string | null;
  quantidade: number | string | null; ncm: string | null; cest: string | null; cfop: string | null; origem: string | null;
  valor_total: number | string | null; valor_desconto: number | string | null; valor_frete: number | string | null; valor_outras: number | string | null;
  valor_ipi: number | string | null; valor_st: number | string | null;
};

export type CustoDaEntrada = LinhaDeCusto & {
  /** quantidade comprada × fator: quantas unidades do NOSSO item a linha trouxe */
  quantidadeNossa: number;
  /** o que a linha custou sem IPI e ST: valor − desconto + frete + outras */
  liquidoTotal: number;
  /** o mesmo, por unidade nossa: é o `custo_unit` do cadastro */
  precoUnit: number;
  brutoUnit: number; descontoUnit: number; freteOutrasUnit: number; ipiUnit: number; stUnit: number;
  /** o custo com IPI e ST por unidade nossa (o que a formação de preços chama de custo com impostos) */
  totalUnit: number;
  /** IPI e ST no formato do cadastro (`ipi_pct`, `st_pct`) */
  ipiPct: number; stPct: number;
  /** quanto o custo total mudou em relação à entrada anterior do MESMO item e da MESMA empresa (nulo na primeira) */
  variacaoPct: number | null;
};

const numeroOuNulo = (v: unknown): number | null => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const numeroOuZero = (v: unknown): number => numeroOuNulo(v) ?? 0;
const so = (v: unknown): string => String(v ?? '').replace(/\D/g, '');

/** A chave de uma linha para a tela (a mesma nota pode trazer o produto em mais de uma linha). */
export const chaveDaLinha = (l: { chave: string; n: number }): string => `${l.chave}|${l.n}`;

/** O custo de UMA linha na nossa unidade. Devolve `null` quando a linha não dá para calcular (sem quantidade, sem fator, sem valor, ou de valor zero como a bonificação):
 *  a tela conta essas linhas à parte em vez de mostrar um custo inventado. */
export function custoDaLinha(l: LinhaDeCusto): Omit<CustoDaEntrada, 'variacaoPct'> | null {
  const fator = numeroOuNulo(l.fator);
  const quantidade = numeroOuNulo(l.quantidade);
  const valor = numeroOuNulo(l.valor_total);
  if (fator == null || fator <= 0 || quantidade == null || quantidade <= 0 || valor == null || valor < 0) return null;
  const desconto = numeroOuZero(l.valor_desconto);
  const frete = numeroOuZero(l.valor_frete) + numeroOuZero(l.valor_outras);
  const ipi = numeroOuZero(l.valor_ipi);
  const st = numeroOuZero(l.valor_st);
  const liquidoTotal = valor - desconto + frete;
  const quantidadeNossa = quantidade * fator;
  if (!(liquidoTotal > 0) || !(quantidadeNossa > 0)) return null;
  const precoUnit = liquidoTotal / quantidadeNossa;
  const ipiUnit = ipi / quantidadeNossa;
  const stUnit = st / quantidadeNossa;
  return {
    ...l, quantidadeNossa, liquidoTotal, precoUnit,
    brutoUnit: valor / quantidadeNossa, descontoUnit: desconto / quantidadeNossa, freteOutrasUnit: frete / quantidadeNossa,
    ipiUnit, stUnit, totalUnit: precoUnit + ipiUnit + stUnit,
    ipiPct: (ipi / liquidoTotal) * 100,
    stPct: (st / (liquidoTotal + ipi)) * 100,
  };
}

/** Do mais novo para o mais velho: pelo DIA da nota, depois pelo número e pela posição (a mesma ordem do banco). */
function maisNovoPrimeiro(a: LinhaDeCusto, b: LinhaDeCusto): number {
  const da = a.emissao_dia || '', db = b.emissao_dia || '';
  if (da !== db) return da < db ? 1 : -1;        // sem dia vai para o fim
  const na = numeroOuZero(a.numero), nb = numeroOuZero(b.numero);
  if (na !== nb) return nb - na;
  return b.n - a.n;
}

export type CustosDoItem = { entradas: CustoDaEntrada[]; semCalculo: LinhaDeCusto[] };

/** As entradas de UM item, da mais nova para a mais velha, cada uma com a variação sobre a anterior da mesma empresa. As linhas que não dão para calcular vão para `semCalculo`. */
export function custosDoItem(linhas: readonly LinhaDeCusto[], itemId: string): CustosDoItem {
  const doItem = linhas.filter(l => l.item_id === itemId).slice().sort(maisNovoPrimeiro);
  const calculadas: Omit<CustoDaEntrada, 'variacaoPct'>[] = [];
  const semCalculo: LinhaDeCusto[] = [];
  for (const l of doItem) {
    const c = custoDaLinha(l);
    if (c) calculadas.push(c); else semCalculo.push(l);
  }
  const entradas: CustoDaEntrada[] = calculadas.map((c, i) => {
    const anterior = calculadas.slice(i + 1).find(o => (o.empresa || '') === (c.empresa || ''));
    const variacaoPct = anterior && anterior.totalUnit > 0 ? ((c.totalUnit - anterior.totalUnit) / anterior.totalUnit) * 100 : null;
    return { ...c, variacaoPct };
  });
  return { entradas, semCalculo };
}

/** A última entrada de CADA empresa (a que manda para o custo daquela empresa). `ordem` põe as empresas conhecidas na ordem do sistema; a nota sem empresa vem por último. */
export function ultimaPorEmpresa(entradas: readonly CustoDaEntrada[], ordem: readonly string[] = []): { empresa: string | null; entrada: CustoDaEntrada }[] {
  const vistas = new Map<string, CustoDaEntrada>();
  for (const e of entradas) { const k = e.empresa || ''; if (!vistas.has(k)) vistas.set(k, e); }
  const lugar = (k: string): number => (k === '' ? 2e9 : ordem.indexOf(k) >= 0 ? ordem.indexOf(k) : 1e9);
  return [...vistas.entries()].sort((a, b) => lugar(a[0]) - lugar(b[0]) || a[0].localeCompare(b[0])).map(([k, entrada]) => ({ empresa: k || null, entrada }));
}

/** A diferença acima da qual a tela avisa em vermelho (a "trava" do plano: custo que mudou mais de 30% merece conferência antes de ir para o cadastro). */
export const LIMITE_DA_DIFERENCA_PCT = 30;

export type ComparacaoComOCadastro = {
  situacao: 'sem_custo' | 'moeda_diferente' | 'igual' | 'diferente' | 'trava';
  /** o custo do cadastro com IPI e ST, como a formação de preços o conta */
  cadastroTotal: number | null;
  /** (custo da nota − custo do cadastro) ÷ custo do cadastro, em % */
  diferencaPct: number | null;
};

/** O custo da entrada contra o que o cadastro do item tem hoje. Cadastro sem custo (37 dos 4.721 itens ativos têm) ou em outra moeda não se compara. */
export function compararComOCadastro(cad: { custo_unit?: unknown; ipi_pct?: unknown; st_pct?: unknown; moeda?: unknown }, entrada: Pick<CustoDaEntrada, 'totalUnit'>): ComparacaoComOCadastro {
  const moeda = String(cad.moeda ?? '').trim().toUpperCase();
  if (moeda && moeda !== 'REAL' && moeda !== 'BRL') return { situacao: 'moeda_diferente', cadastroTotal: null, diferencaPct: null };
  const custo = numeroOuZero(cad.custo_unit);
  if (!(custo > 0)) return { situacao: 'sem_custo', cadastroTotal: null, diferencaPct: null };
  const cadastroTotal = custo * (1 + numeroOuZero(cad.ipi_pct) / 100) * (1 + numeroOuZero(cad.st_pct) / 100);
  const diferencaPct = ((entrada.totalUnit - cadastroTotal) / cadastroTotal) * 100;
  if (Math.abs(entrada.totalUnit - cadastroTotal) < 0.00005) return { situacao: 'igual', cadastroTotal, diferencaPct: 0 };
  // a tolerância de 1e-9 é do ponto flutuante: (1,30 − 1) ÷ 1 × 100 dá 30,000000000000004, e 30% exatos não trava
  return { situacao: Math.abs(diferencaPct) - LIMITE_DA_DIFERENCA_PCT > 1e-9 ? 'trava' : 'diferente', cadastroTotal, diferencaPct };
}

export type AvisoFiscal = { campo: 'ncm' | 'cest' | 'origem'; cadastro: string; nota: string; texto: string };

/** 7318.15.00 */
export const formatarNcm = (v: unknown): string => { const d = so(v); return d.length === 8 ? `${d.slice(0, 4)}.${d.slice(4, 6)}.${d.slice(6)}` : d; };
/** 17.003.00 */
export const formatarCestDaNota = (v: unknown): string => { const d = so(v); return d.length === 7 ? `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5)}` : d; };

/** Origem 1 (importada, direta) e 2 (importada, comprada no mercado interno) e também 6 e 7 dizem a mesma coisa de lados diferentes da cadeia: não é divergência (a confirmar com a contabilidade). */
const ORIGENS_IRMAS: Record<string, string> = { '1': '2', '2': '1', '6': '7', '7': '6' };

/** O que a última nota diz do item e o cadastro (ou os dados fiscais) não confere. É só aviso: quem decide é o Fiscal. */
export function avisosFiscais(cad: { ncm?: unknown; cest?: unknown; cest_nao_se_aplica?: unknown; origem_fiscal?: unknown }, entrada: Pick<CustoDaEntrada, 'ncm' | 'cest' | 'origem'>): AvisoFiscal[] {
  const avisos: AvisoFiscal[] = [];
  const ncmCad = so(cad.ncm), ncmNota = so(entrada.ncm);
  if (ncmNota && ncmCad && ncmNota !== ncmCad) avisos.push({ campo: 'ncm', cadastro: formatarNcm(ncmCad), nota: formatarNcm(ncmNota), texto: `A última nota traz o NCM ${formatarNcm(ncmNota)} e o cadastro tem ${formatarNcm(ncmCad)}.` });
  else if (ncmNota && !ncmCad) avisos.push({ campo: 'ncm', cadastro: '', nota: formatarNcm(ncmNota), texto: `O cadastro está sem NCM; a última nota traz ${formatarNcm(ncmNota)}.` });
  const cestCad = so(cad.cest), cestNota = so(entrada.cest);
  if (cestNota && cestCad && cestNota !== cestCad) avisos.push({ campo: 'cest', cadastro: formatarCestDaNota(cestCad), nota: formatarCestDaNota(cestNota), texto: `A última nota traz o CEST ${formatarCestDaNota(cestNota)} e o cadastro fiscal tem ${formatarCestDaNota(cestCad)}.` });
  else if (cestNota && !cestCad && !cad.cest_nao_se_aplica) avisos.push({ campo: 'cest', cadastro: '', nota: formatarCestDaNota(cestNota), texto: `O cadastro fiscal está sem CEST; a última nota traz ${formatarCestDaNota(cestNota)}.` });
  const origemCad = String(cad.origem_fiscal ?? '').trim(), origemNota = String(entrada.origem ?? '').trim();
  if (origemCad !== '' && origemNota !== '' && origemCad !== origemNota && ORIGENS_IRMAS[origemNota] !== origemCad)
    avisos.push({ campo: 'origem', cadastro: origemCad, nota: origemNota, texto: `A última nota traz a origem ${origemNota} e o cadastro fiscal tem ${origemCad}.` });
  return avisos;
}

/** Quem pode ver o histórico. `sem_aba` = não é do Fiscal, Financeiro nem Compras; `sem_valores` = tem a aba mas não a caixa "Ver valores". */
export function situacaoDoAcesso(resposta: { pode_ler: boolean; ver_valores: boolean }): 'ok' | 'sem_aba' | 'sem_valores' {
  if (!resposta.pode_ler) return 'sem_aba';
  if (!resposta.ver_valores) return 'sem_valores';
  return 'ok';
}

export type ResumoDasEntradas = { entradas: number; fornecedores: number; primeira: string | null; ultima: string | null; menor: number; maior: number };

export function resumoDasEntradas(entradas: readonly CustoDaEntrada[]): ResumoDasEntradas | null {
  if (!entradas.length) return null;
  const dias = entradas.map(e => e.emissao_dia).filter((d): d is string => !!d).sort();
  const totais = entradas.map(e => e.totalUnit);
  return {
    entradas: entradas.length, fornecedores: new Set(entradas.map(e => e.cnpj)).size,
    primeira: dias[0] ?? null, ultima: dias[dias.length - 1] ?? null, menor: Math.min(...totais), maior: Math.max(...totais),
  };
}
