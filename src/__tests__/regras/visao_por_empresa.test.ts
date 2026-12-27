import { describe, it, expect } from 'vitest';
import {
  abertoPorEmpresa, lancamentosDasDespesas, lancamentosDasOps, lancamentosDasOs, lancamentosDaLocacao, lancamentosDosTitulos, montarVisao, temSemEmpresa, totalDaCelula,
  type Lancamento, type OpDaVisao, type TituloDaVisao,
} from '../../VisaoPorEmpresa';

const NOSSOS = new Set(['11111111000111', '22222222000122']);
const op = (o: Partial<OpDaVisao> = {}): OpDaVisao => ({ opl: 'A1.2612', status_geral: 'Faturado', tipo_projeto: 'Sinalização', fluxo_entrega: null, faturamento_empresa: 'ACN', dia: '2026-12-10', cliente_doc: '99', valor_total: 1000, valor_mao_de_obra: null, frete_cobrado: null, ...o });
const titulo = (o: Partial<TituloDaVisao> = {}): TituloDaVisao => ({ situacao: 'aberto', origem: 'nota_parcela', competencia: null, emissao_dia: '2026-12-05', empresa: 'DETECH', valor: 200, entre_empresas: false, antes_do_inicio: false, ...o });

describe('faturamento', () => {
  it('lê a empresa escrita de qualquer jeito e não inventa quando não há', () => {
    expect(lancamentosDasOps([op({ faturamento_empresa: 'Detech' }), op({ faturamento_empresa: null })], {}, NOSSOS).map(l => l.empresa)).toEqual(['DETECH', null]);
  });
  it('o valor do lote é dividido pelas unidades e o frete é de cada uma', () => {
    const lote = [op({ opl: 'A2.2612/01', valor_total: 1100, frete_cobrado: 100 }), op({ opl: 'A2.2612/02', valor_total: 1100, frete_cobrado: 100 })];
    expect(lancamentosDasOps(lote, { 'A2.2612': 2 }, NOSSOS).map(l => l.centavos)).toEqual([60000, 60000]);
  });
  it('garantia, cancelada, sem nota e sem valor não entram', () => {
    expect(lancamentosDasOps([op({ tipo_projeto: 'Garantia' }), op({ status_geral: 'Cancelado' }), op({ dia: null }), op({ valor_total: 0 })], {}, NOSSOS)).toEqual([]);
  });
  it('venda para a outra empresa é marcada como entre as duas', () => {
    expect(lancamentosDasOps([op({ cliente_doc: '22.222.222/0001-22' })], {}, NOSSOS)[0].entre).toBe(true);
    expect(lancamentosDasOs([{ status: 'Entregue', empresa: 'ACN', valor_total: 50, dia: '2026-12-01', cliente_doc: '11111111000111' }], NOSSOS)[0].entre).toBe(true);
  });
  it('o aluguel de rádios entra no mês alugado, com a empresa; o cancelado não; entre as duas fica marcado', () => {
    const c = { situacao: 'aberto', empresa: 'ACN', valor: 154.84, entre_empresas: false, competencia: '2026-12-01', emissao_dia: '2027-01-01' };
    const r = lancamentosDaLocacao([c, { ...c, situacao: 'cancelado' }, { ...c, empresa: 'DETECH', entre_empresas: true, competencia: null }, { ...c, valor: 0 }]);
    expect(r).toEqual([
      { tipo: 'faturamento', origem: 'locacao', dia: '2026-12-01', empresa: 'ACN', centavos: 15484, entre: false },
      { tipo: 'faturamento', origem: 'locacao', dia: '2027-01-01', empresa: 'DETECH', centavos: 15484, entre: true },
    ]);
    const m = montarVisao(r.slice(0, 1), '2026-12').meses[0];
    expect([m.fat.ACN, m.origens.map(o => o.origem)]).toEqual([15484, ['locacao']]);
  });
  it('a OS entra pelo valor, menos a cancelada', () => {
    const r = lancamentosDasOs([{ status: 'Entregue', empresa: 'DETECH', valor_total: 50.5, dia: '2026-12-01', cliente_doc: null }, { status: 'Cancelado', empresa: 'ACN', valor_total: 70, dia: '2026-12-01', cliente_doc: null }], NOSSOS);
    expect(r).toEqual([{ tipo: 'faturamento', origem: 'os', dia: '2026-12-01', empresa: 'DETECH', centavos: 5050, entre: false }]);
  });
});

describe('gastos', () => {
  it('a conta entra no mês de referência ou no da nota, por origem; a cancelada não', () => {
    const r = lancamentosDosTitulos([titulo(), titulo({ origem: 'conta_fixa', competencia: '2026-11-01' }), titulo({ origem: 'cte_parcela' }), titulo({ situacao: 'cancelado' }), titulo({ situacao: 'pago', antes_do_inicio: true })]);
    expect(r.map(l => [l.origem, l.dia])).toEqual([['nota', '2026-12-05'], ['conta', '2026-11-01'], ['cte', '2026-12-05'], ['nota', '2026-12-05']]);
  });
  it('a despesa que veio de uma conta não conta duas vezes, e o contrato parcelado conta pelas medições', () => {
    const base = { valor: 10, competencia: null, data: '2026-10-01', empresa: null, titulo_id: null, parcelado: false };
    expect(lancamentosDasDespesas([base, { ...base, titulo_id: 't1' }, { ...base, parcelado: true, valor: 500 }]).map(l => [l.origem, l.centavos, l.empresa])).toEqual([['centro', 1000, null]]);
  });
  it('o em aberto de hoje deixa de fora o pago, o de antes do início e o que é entre as duas', () => {
    expect(abertoPorEmpresa([titulo(), titulo({ empresa: 'ACN', valor: 30 }), titulo({ situacao: 'pago' }), titulo({ antes_do_inicio: true }), titulo({ entre_empresas: true })])).toEqual({ ACN: 3000, DETECH: 20000, sem: 0 });
  });
});

const lanc = (o: Partial<Lancamento> = {}): Lancamento => ({ tipo: 'gasto', origem: 'nota', dia: '2026-12-05', empresa: 'ACN', centavos: 100, entre: false, ...o });

describe('a visão mês a mês', () => {
  const v = montarVisao([
    lanc({ tipo: 'faturamento', origem: 'op', centavos: 1000 }), lanc({ centavos: 100 }), lanc({ empresa: 'DETECH', centavos: 200 }), lanc({ empresa: null, origem: 'centro', centavos: 50 }),
    lanc({ dia: '2026-10-20', centavos: 7 }), lanc({ entre: true, centavos: 999 }), lanc({ dia: null }), lanc({ dia: '2027-02-01' }), lanc({ dia: '2025-01-01' }),
  ], '2026-12');
  it('vai do mês de hoje para trás, sem buraco, e marca os meses incompletos', () => {
    expect(v.meses.map(m => [m.mes, m.parcial])).toEqual([['2026-12', false], ['2026-11', true], ['2026-10', true]]);
  });
  it('soma por empresa, guarda o sem empresa à parte e o total inclui os três', () => {
    const d = v.meses[0];
    expect(d.gas).toEqual({ ACN: 100, DETECH: 200, sem: 50 });
    expect(d.fat).toEqual({ ACN: 1000, DETECH: 0, sem: 0 });
    expect([totalDaCelula(d.gas, 'todas'), totalDaCelula(d.gas, 'DETECH')]).toEqual([350, 200]);
    expect([temSemEmpresa(v, 'gasto'), temSemEmpresa(v, 'faturamento')]).toEqual([true, false]);
  });
  it('o que é entre as duas, sem data ou de mês futuro fica fora e é contado', () => {
    expect([v.entre.gasto, v.semData, v.futuros]).toEqual([999, 1, 1]);
  });
  it('abre o mês por origem, faturamento primeiro', () => {
    expect(v.meses[0].origens.map(o => `${o.tipo}:${o.origem}`)).toEqual(['faturamento:op', 'gasto:nota', 'gasto:centro']);
  });
  it('guarda só os últimos 12 meses', () => {
    const longa = montarVisao([lanc({ dia: '2026-01-10' }), lanc({ dia: '2025-12-10' })], '2026-12');
    expect([longa.meses.length, longa.meses[longa.meses.length - 1].mes]).toEqual([12, '2026-01']);
  });
  it('sem lançamento nenhum, mostra só o mês de hoje', () => {
    expect(montarVisao([], '2026-12').meses.map(m => m.mes)).toEqual(['2026-12']);
  });
});
