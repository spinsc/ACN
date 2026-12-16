import { describe, expect, it } from 'vitest';
import { TRECHOS_DO_PCP, desdeDoIndicadorDoPcp, medianaDasHoras } from '../../MedicaoDoPcp';

describe('indicador do PCP em dois trechos', () => {
  it('mediana: par e ímpar, zero conta, vazio não', () => {
    expect(medianaDasHoras([0, 4, '2', null, '', undefined])).toEqual({ mediana: 2, n: 3 });
    expect(medianaDasHoras([1, 3, 5, 100])).toEqual({ mediana: 4, n: 4 });
    expect(medianaDasHoras([])).toEqual({ mediana: null, n: 0 });
  });
  it('a janela é de 30 dias para trás', () => {
    expect(desdeDoIndicadorDoPcp(new Date('2026-12-31T12:00:00Z'))).toBe('2026-12-01T12:00:00.000Z');
  });
  it('as metas escolhidas em 16/12/2026', () => {
    expect(TRECHOS_DO_PCP.map((t) => [t.chave, t.meta, t.tol])).toEqual([['pcp_kiting', 8, 24], ['pcp_producao', 4, 8]]);
  });
});
