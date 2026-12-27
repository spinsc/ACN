// Visão por empresa: faturamento e gastos da ACN e da DETECH, mês a mês. Regras puras (sem banco).
// Decisões do Matheus Spinelli em 25/12/2026: o gasto entra no mês da nota (ou no mês de referência da conta sem nota); entra tudo o que passa pelo financeiro (contas a pagar e
// despesas lançadas direto nos centros de custo, sem contar duas vezes); faturamento e gastos aparecem lado a lado, SEM subtrair; vê quem vê as contas a pagar.
// Valores em centavos inteiros. O que não diz empresa fica em `sem` (nunca vira ACN); o que é entre a ACN e a DETECH fica fora da soma e é contado à parte.
import { familiaDaOrigem, type Titulo } from './ContasAPagar';
import { codigoDaEmpresa, TODAS_AS_EMPRESAS, type CodigoDeEmpresa, type FiltroDeEmpresa } from './Empresas';
import { valorDaUnidade } from './FluxoDeCaixa';

export type Tipo = 'faturamento' | 'gasto';
export type Origem = 'op' | 'os' | 'locacao' | 'nota' | 'conta' | 'terceiro' | 'servico' | 'cte' | 'viagem' | 'cartao' | 'focco' | 'centro';
export const ROTULO_DA_ORIGEM: Record<Origem, string> = {
  op: 'Ordens de produção', os: 'Ordens de serviço (SAC)', locacao: 'Locação de rádios', nota: 'Notas de entrada', conta: 'Contas sem nota', terceiro: 'Serviços de terceiros', servico: 'Notas de serviço',
  cte: 'Fretes (CT-e)', viagem: 'Verbas de viagem', cartao: 'Cartões', focco: 'Carga do Focco', centro: 'Despesas lançadas nos centros de custo',
};
export type Lancamento = { tipo: Tipo; origem: Origem; dia: string | null; empresa: CodigoDeEmpresa | null; centavos: number; entre: boolean };

/** Antes deste mês o sistema não controlava as contas: os gastos estão incompletos (só o que veio das notas carregadas e das despesas lançadas). */
export const PRIMEIRO_MES_COMPLETO = '2026-12';
export const MESES_NA_VISAO = 12;

const centavos = (v: unknown) => Math.round((Number(v) || 0) * 100);
const digitos = (v: unknown) => String(v ?? '').replace(/\D/g, '');

export type OpDaVisao = {
  opl: string; status_geral: string | null; tipo_projeto: string | null; fluxo_entrega: string | null; faturamento_empresa: string | null; dia: string | null; cliente_doc: string | null;
  valor_total: number | null; valor_mao_de_obra: number | null; frete_cobrado: number | null;
};
/** As OPs com nota: o valor do lote vem repetido em cada unidade e é dividido (`divisor`, a mesma regra da comissão); garantia e cancelada não são faturamento. */
export function lancamentosDasOps(ops: readonly OpDaVisao[], divisor: Readonly<Record<string, number>>, cnpjsNossos: ReadonlySet<string>): Lancamento[] {
  return ops.filter(o => o.dia && o.status_geral !== 'Cancelado' && o.tipo_projeto !== 'Garantia').flatMap(o => {
    const valor = valorDaUnidade(o as unknown as Parameters<typeof valorDaUnidade>[0], divisor);
    if (!valor) return [];
    return [{ tipo: 'faturamento' as const, origem: 'op' as const, dia: o.dia, empresa: codigoDaEmpresa(o.faturamento_empresa), centavos: centavos(valor), entre: cnpjsNossos.has(digitos(o.cliente_doc)) }];
  });
}

export type OsDaVisao = { status: string | null; empresa: string | null; valor_total: number | null; dia: string | null; cliente_doc: string | null };
export function lancamentosDasOs(os: readonly OsDaVisao[], cnpjsNossos: ReadonlySet<string>): Lancamento[] {
  return os.filter(o => o.dia && o.status !== 'Cancelado' && centavos(o.valor_total) > 0)
    .map(o => ({ tipo: 'faturamento', origem: 'os', dia: o.dia, empresa: codigoDaEmpresa(o.empresa), centavos: centavos(o.valor_total), entre: cnpjsNossos.has(digitos(o.cliente_doc)) }));
}

/** O aluguel de rádios (27/12/2026, decisão do Matheus: em linha própria, somado no faturamento): as contas a receber da locação, no mês em que o rádio esteve alugado. */
export type LocacaoDaVisao = { situacao: string; empresa: string | null; valor: number | null; entre_empresas: boolean | null; competencia: string | null; emissao_dia: string | null };
export function lancamentosDaLocacao(contas: readonly LocacaoDaVisao[]): Lancamento[] {
  return contas.filter(c => c.situacao !== 'cancelado' && centavos(c.valor) > 0)
    .map(c => ({ tipo: 'faturamento', origem: 'locacao', dia: c.competencia || c.emissao_dia || null, empresa: codigoDaEmpresa(c.empresa), centavos: centavos(c.valor), entre: !!c.entre_empresas }));
}

export type TituloDaVisao = Pick<Titulo, 'situacao' | 'origem' | 'competencia' | 'emissao_dia' | 'empresa' | 'valor' | 'entre_empresas' | 'antes_do_inicio'>;
/** As contas a pagar (pagas ou não; o cancelado não conta): no mês de referência ou, sem ele, no mês da emissão da nota. */
export function lancamentosDosTitulos(titulos: readonly TituloDaVisao[]): Lancamento[] {
  return titulos.filter(t => t.situacao !== 'cancelado')
    .map(t => ({ tipo: 'gasto', origem: familiaDaOrigem(t.origem), dia: t.competencia || t.emissao_dia || null, empresa: codigoDaEmpresa(t.empresa), centavos: centavos(t.valor), entre: !!t.entre_empresas }));
}

export type DespesaDaVisao = { valor: number | null; competencia: string | null; data: string | null; empresa: string | null; titulo_id: string | null; parcelado: boolean | null };
/** As despesas lançadas direto no centro de custo. A que veio de uma conta a pagar já está na conta; o contrato parcelado conta pelas medições, não pelo contrato. */
export function lancamentosDasDespesas(despesas: readonly DespesaDaVisao[]): Lancamento[] {
  return despesas.filter(d => !d.titulo_id && !d.parcelado && centavos(d.valor) !== 0)
    .map(d => ({ tipo: 'gasto', origem: 'centro', dia: d.competencia || d.data || null, empresa: codigoDaEmpresa(d.empresa), centavos: centavos(d.valor), entre: false }));
}

export type Celula = { ACN: number; DETECH: number; sem: number };
const vazia = (): Celula => ({ ACN: 0, DETECH: 0, sem: 0 });
const somarNa = (c: Celula, l: Lancamento) => { c[l.empresa ?? 'sem'] += l.centavos; };
export const totalDaCelula = (c: Celula, filtro: FiltroDeEmpresa) => (filtro === TODAS_AS_EMPRESAS ? c.ACN + c.DETECH + c.sem : c[filtro]);

export type MesDaVisao = { mes: string; parcial: boolean; fat: Celula; gas: Celula; origens: { tipo: Tipo; origem: Origem; celula: Celula }[] };
export type Visao = { meses: MesDaVisao[]; entre: { faturamento: number; gasto: number }; semData: number; futuros: number };

function mesesEntre(primeiro: string, ultimo: string): string[] {
  const saida: string[] = [];
  let [a, m] = primeiro.split('-').map(Number);
  while (`${a}-${String(m).padStart(2, '0')}` <= ultimo && saida.length < 600) {
    saida.push(`${a}-${String(m).padStart(2, '0')}`);
    m += 1; if (m > 12) { m = 1; a += 1; }
  }
  return saida;
}
const mesesAtras = (mes: string, n: number) => {
  const [a, m] = mes.split('-').map(Number);
  const total = a * 12 + (m - 1) - n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
};

/** Os últimos 12 meses até o mês de hoje, do mais novo para o mais velho. O que é de mês futuro, sem data ou entre as duas é contado à parte. */
export function montarVisao(lancamentos: readonly Lancamento[], mesAtual: string): Visao {
  const limite = mesesAtras(mesAtual, MESES_NA_VISAO - 1);
  const entre = { faturamento: 0, gasto: 0 };
  let semData = 0, futuros = 0;
  const dentro: Lancamento[] = [];
  for (const l of lancamentos) {
    if (!l.dia) { semData += 1; continue; }
    const mes = l.dia.slice(0, 7);
    if (mes > mesAtual) { futuros += 1; continue; }
    if (mes < limite) continue;
    if (l.entre) { entre[l.tipo] += l.centavos; continue; }
    dentro.push(l);
  }
  const primeiro = dentro.reduce((p, l) => (l.dia!.slice(0, 7) < p ? l.dia!.slice(0, 7) : p), mesAtual);
  const meses = mesesEntre(primeiro, mesAtual).map((mes): MesDaVisao => ({ mes, parcial: mes < PRIMEIRO_MES_COMPLETO, fat: vazia(), gas: vazia(), origens: [] }));
  const porMes = new Map(meses.map(m => [m.mes, m]));
  for (const l of dentro) {
    const m = porMes.get(l.dia!.slice(0, 7))!;
    somarNa(l.tipo === 'faturamento' ? m.fat : m.gas, l);
    let o = m.origens.find(x => x.tipo === l.tipo && x.origem === l.origem);
    if (!o) { o = { tipo: l.tipo, origem: l.origem, celula: vazia() }; m.origens.push(o); }
    somarNa(o.celula, l);
  }
  const ordem = Object.keys(ROTULO_DA_ORIGEM);
  for (const m of meses) m.origens.sort((a, b) => (a.tipo === b.tipo ? ordem.indexOf(a.origem) - ordem.indexOf(b.origem) : a.tipo === 'faturamento' ? -1 : 1));
  return { meses: meses.reverse(), entre, semData, futuros };
}

/** O que há em aberto a pagar hoje, por empresa (dentro do período controlado e sem o que é entre as duas). */
export function abertoPorEmpresa(titulos: readonly TituloDaVisao[]): Celula {
  const c = vazia();
  for (const t of titulos) if (t.situacao === 'aberto' && !t.antes_do_inicio && !t.entre_empresas) c[codigoDaEmpresa(t.empresa) ?? 'sem'] += centavos(t.valor);
  return c;
}

/** Há algum valor sem empresa no que a tela mostra? Só então a coluna "Sem empresa" aparece. */
export const temSemEmpresa = (v: Visao, tipo: Tipo) => v.meses.some(m => (tipo === 'faturamento' ? m.fat.sem : m.gas.sem) !== 0);

export const nomeDoMes = (mes: string) => `${['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][Number(mes.slice(5, 7)) - 1] || '?'}/${mes.slice(0, 4)}`;
