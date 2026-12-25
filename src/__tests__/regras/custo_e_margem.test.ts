import { describe, expect, it } from 'vitest';
import {
  custoDoMaterial, custoRealDaViagem, materialPorOp, montarMargem, opsDaViagem, somarMargem, viagemPorOp, type OpDaMargem,
} from '../../CustoEMargemPorOp';

const op = (extra: Partial<OpDaMargem> = {}): OpDaMargem => ({
  id: 'o1', opl: 'A1', cliente_nome: 'Cliente', modelo: null, status_geral: 'Faturado', tipo_projeto: 'Adaptação', dia_nf: '2026-12-10', horas_producao: 8, receita: 1000, ...extra,
});

describe('o material que saiu do estoque', () => {
  it('saída menos o que voltou; outros motivos não contam', () => {
    const r = materialPorOp([
      { op_id: 'o1', item_id: 'i1', tipo: 'saida', motivo: 'kiting', quantidade: 5 }, { op_id: 'o1', item_id: 'i1', tipo: 'entrada', motivo: 'kiting', quantidade: '2' },
      { op_id: 'o1', item_id: 'i2', tipo: 'saida', motivo: 'retirada', quantidade: 9 },
    ]);
    expect([...r.get('o1')!]).toEqual([['i1', 3000]]);
  });
  it('ao custo com IPI e ST; sem custo ou moeda estrangeira é dito; item de compra ligada não repete', () => {
    const custos = new Map([['i1', { custo_unit: 10, ipi_pct: 10, st_pct: 0, moeda: null }], ['i2', { custo_unit: 0, ipi_pct: 0, st_pct: 0, moeda: 'REAL' }], ['i3', { custo_unit: 5, ipi_pct: 0, st_pct: 0, moeda: 'DOLAR' }], ['i4', { custo_unit: 1, ipi_pct: 0, st_pct: 0, moeda: 'BRL' }]]);
    const r = custoDoMaterial(new Map([['i1', 3000], ['i2', 1000], ['i3', 1000], ['i4', 2000], ['i5', 0]]), custos, new Set(['i4']));
    expect(r).toEqual({ centavos: 3300, semCusto: 2 });
  });
});

describe('a viagem', () => {
  it('soma os cinco itens lançados; nada lançado não é zero', () => {
    expect(custoRealDaViagem({ combustivel: 100, pedagios: '20', observacoes: 'x' })).toBe(120);
    expect(custoRealDaViagem({})).toBeNull();
    expect(custoRealDaViagem(null)).toBeNull();
  });
  it('reparte entre as OPs sem perder centavo', () => {
    expect(opsDaViagem({ op_ids: ['a'], vinculos: [{ tipo: 'op', id: 'b' }, { tipo: 'pv', id: 'c' }, { tipo: 'op', id: 'a' }] }).sort()).toEqual(['a', 'b']);
    const r = viagemPorOp([{ op_ids: ['a', 'b', 'c'], custo_real: { outros: 100 } }]);
    expect([r.get('a'), r.get('b'), r.get('c')]).toEqual([3334, 3333, 3333]);
  });
});

describe('a margem', () => {
  it('faturadas do período, sem garantia e sem cancelada; margem = receita − custos', () => {
    const linhas = montarMargem(
      [op(), op({ id: 'o2', dia_nf: '2026-11-01' }), op({ id: 'o3', tipo_projeto: 'Garantia' }), op({ id: 'o4', status_geral: 'Cancelado' }), op({ id: 'o5', dia_nf: null })],
      new Map([['o1', { compras: 100, material: 50.55, frete: 10, semCusto: 1 }]]), '2026', '12',
    );
    expect(linhas.map(l => l.id)).toEqual(['o1']);
    expect(linhas[0]).toMatchObject({ custo: 160.55, margem: 839.45, pct: 83.9, semCusto: 1 });
  });
  it('sem valor na OP não calcula margem e fica fora das somas', () => {
    const linhas = montarMargem([op(), op({ id: 'o2', receita: null, horas_producao: 4 })], new Map([['o2', { compras: 30 }]]), '2026', '');
    expect(linhas.find(l => l.id === 'o2')!.margem).toBeNull();
    expect(somarMargem(linhas)).toMatchObject({ ops: 2, comReceita: 1, semReceita: 1, receita: 1000, custo: 0, margem: 1000, pct: 100, horas: 12, incompletas: 1 });
  });
});
