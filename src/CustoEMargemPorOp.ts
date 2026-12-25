// ─────────────────────────────────────────────────────────────────────────────
// CUSTO E MARGEM POR OP (25/12/2026, decisão do Matheus: SEM mão de obra, com as horas de produção ao lado; nenhum dado de salário)
//
// Faturamento = o valor da OP (no lote, dividido como na comissão) com o frete cobrado. Custos: compras ligadas à OP, material do kit que saiu do estoque
// (ao custo do cadastro), serviços de terceiros realizados, frete pago, custo real de viagem (dividido entre as OPs da viagem) e contas sem nota "referentes à OP".
// Item que também está numa compra ligada à OP não conta de novo no material. O que não tem custo cadastrado é dito (a margem fica "incompleta").
// ─────────────────────────────────────────────────────────────────────────────
import { custoComImpostos } from './FormacaoCalculo';

export type CustoDoItem = { custo_unit: number | null; ipi_pct: number | null; st_pct: number | null; moeda: string | null };
export type MovimentoDeKit = { op_id: string; item_id: string | null; tipo: string; motivo: string | null; quantidade: number | string };

/** Saídas do kit menos o que voltou, por OP e item, em milésimos. Só o que sobrou positivo conta. */
export function materialPorOp(movs: readonly MovimentoDeKit[]): Map<string, Map<string, number>> {
  const r = new Map<string, Map<string, number>>();
  for (const m of movs) {
    if (m.motivo !== 'kiting' || !m.item_id) continue;
    const sinal = m.tipo === 'saida' ? 1 : m.tipo === 'entrada' ? -1 : 0;
    if (!sinal) continue;
    let op = r.get(m.op_id); if (!op) r.set(m.op_id, (op = new Map()));
    op.set(m.item_id, (op.get(m.item_id) || 0) + sinal * Math.round((Number(m.quantidade) || 0) * 1000));
  }
  return r;
}

export function custoDoMaterial(itens: Map<string, number> | undefined, custos: ReadonlyMap<string, CustoDoItem>, comprados: ReadonlySet<string> | undefined): { centavos: number; semCusto: number } {
  let centavos = 0, semCusto = 0;
  for (const [id, milis] of itens ?? []) {
    if (milis <= 0 || comprados?.has(id)) continue;
    const c = custos.get(id);
    const real = !c?.moeda || ['REAL', 'BRL'].includes(c.moeda.toUpperCase());
    if (!c || !real || !(Number(c.custo_unit) > 0)) { semCusto++; continue; }
    centavos += Math.round((milis / 1000) * custoComImpostos(c.custo_unit, c.ipi_pct, c.st_pct) * 100);
  }
  return { centavos, semCusto };
}

/** O custo real de uma viagem lançado pelo Financeiro (os cinco itens da prestação de contas). Nada lançado = nulo, não zero. */
export function custoRealDaViagem(custoReal: unknown): number | null {
  if (!custoReal || typeof custoReal !== 'object') return null;
  const o = custoReal as Record<string, unknown>;
  const lancados = ['combustivel', 'pedagios', 'hospedagem', 'alimentacao', 'outros'].map(k => o[k]).filter(v => v !== null && v !== undefined && v !== '');
  return lancados.length ? lancados.reduce((s: number, v) => s + (Number(v) || 0), 0) : null;
}

/** As OPs de uma viagem: a lista gravada e os vínculos de tipo OP. */
export function opsDaViagem(v: { op_ids?: unknown; vinculos?: unknown }): string[] {
  const ids = new Set<string>();
  if (Array.isArray(v.op_ids)) for (const x of v.op_ids) if (typeof x === 'string' && x) ids.add(x);
  if (Array.isArray(v.vinculos)) for (const x of v.vinculos) if (x && typeof x === 'object' && (x as { tipo?: string }).tipo === 'op' && typeof (x as { id?: unknown }).id === 'string') ids.add((x as { id: string }).id);
  return [...ids];
}

/** O custo de cada viagem repartido por igual entre as OPs dela; o centavo que sobra vai para as primeiras. */
export function viagemPorOp(viagens: readonly { op_ids?: unknown; vinculos?: unknown; custo_real?: unknown }[]): Map<string, number> {
  const r = new Map<string, number>();
  for (const v of viagens) {
    const total = custoRealDaViagem(v.custo_real);
    const ops = opsDaViagem(v).sort();
    if (total == null || !ops.length) continue;
    const c = Math.round(total * 100), base = Math.floor(c / ops.length), sobra = c - base * ops.length;
    ops.forEach((id, i) => r.set(id, (r.get(id) || 0) + base + (i < sobra ? 1 : 0)));
  }
  return r;
}

export type OpDaMargem = {
  id: string; opl: string; cliente_nome: string | null; modelo: string | null; status_geral: string | null; tipo_projeto: string | null; dia_nf: string | null;
  horas_producao: number | null; receita: number | null;
};

export type CustosDaOp = { compras: number; material: number; terceiros: number; frete: number; viagem: number; contas: number; semCusto: number };
export type LinhaDeMargem = OpDaMargem & {
  compras: number; material: number; terceiros: number; frete: number; viagem: number; contas: number; custo: number; margem: number | null; pct: number | null; semCusto: number;
};

/** Faturadas no período (pelo dia da nota), sem garantia nem cancelada. Receita nula = não há valor na OP: a margem não é calculada. */
export function montarMargem(ops: readonly OpDaMargem[], custos: ReadonlyMap<string, Partial<CustosDaOp>>, ano: string, mes: string): LinhaDeMargem[] {
  const noPeriodo = (d: string) => (!ano || d.startsWith(ano)) && (!mes || d.slice(5, 7) === String(mes).padStart(2, '0'));
  return ops.filter(o => o.dia_nf && noPeriodo(o.dia_nf) && o.status_geral !== 'Cancelado' && o.tipo_projeto !== 'Garantia').map(o => {
    const c = custos.get(o.id) || {};
    const partes = { compras: c.compras || 0, material: c.material || 0, terceiros: c.terceiros || 0, frete: c.frete || 0, viagem: c.viagem || 0, contas: c.contas || 0 };
    const custo = Object.values(partes).reduce((s, v) => s + Math.round(v * 100), 0) / 100;
    const margem = o.receita == null || o.receita <= 0 ? null : (Math.round(o.receita * 100) - Math.round(custo * 100)) / 100;
    const pct = margem == null ? null : Math.round((margem / (o.receita as number)) * 1000) / 10;
    return { ...o, ...partes, custo, margem, pct, semCusto: c.semCusto || 0 };
  }).sort((a, b) => (b.dia_nf || '').localeCompare(a.dia_nf || '') || a.opl.localeCompare(b.opl));
}

export function somarMargem(linhas: readonly LinhaDeMargem[]) {
  const comReceita = linhas.filter(l => l.margem != null);
  const soma = (f: (l: LinhaDeMargem) => number) => comReceita.reduce((s, l) => s + Math.round(f(l) * 100), 0) / 100;
  const receita = soma(l => l.receita as number), custo = soma(l => l.custo), margem = soma(l => l.margem as number);
  return {
    ops: linhas.length, comReceita: comReceita.length, semReceita: linhas.length - comReceita.length, incompletas: linhas.filter(l => l.semCusto > 0 || (l.margem != null && l.custo === 0)).length,
    receita, custo, margem, pct: receita > 0 ? Math.round((margem / receita) * 1000) / 10 : null, horas: Math.round(linhas.reduce((s, l) => s + (l.horas_producao || 0), 0) * 10) / 10,
  };
}
