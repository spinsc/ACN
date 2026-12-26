import { describe, expect, it } from 'vitest';
import { lerFolha, movimentosDaFolha } from '../../FluxoDeCaixa';
import { vistaDaEmpresa } from '../../FluxoDeCaixa';

// A folha (CLT) na previsão do fluxo (26/12/2026). Dados inventados; o banco só manda o total por empresa.

const base = { pode: true, dia_util: 5, encargos_pct: null, atualizado_por: null, sem_salario: 1, pessoas: 3, pagamentos: [
  { dia: '2027-01-07', empresa: 'ACN', total: 10000.5, pessoas: 2, mes: '2026-12' },
  { dia: '2027-01-07', empresa: '', total: 500, pessoas: 1, mes: '2026-12' },
] };

describe('a folha que o banco devolve', () => {
  it('quem não pode não recebe nada', () => {
    expect(lerFolha({ pode: false })).toEqual({ pode: false });
    expect(movimentosDaFolha(lerFolha({ pode: false }))).toEqual([]);
  });
  it('resposta fora do formato é erro, nunca "sem folha"', () => {
    expect(lerFolha(null)).toBeNull();
    expect(lerFolha({ pode: true, dia_util: 5 })).toBeNull();
    expect(lerFolha({ ...base, pagamentos: [{ dia: 'ontem', total: 1 }] })).toBeNull();
  });
  it('cada pagamento vira uma saída prevista, em centavos, com o mês e a marca de sem encargos', () => {
    const m = movimentosDaFolha(lerFolha(base));
    expect(m.map(x => [x.dia, x.empresa, x.centavos, x.certeza, x.fonte])).toEqual([['2027-01-07', 'ACN', -1000050, 'previsto', 'folha'], ['2027-01-07', '', -50000, 'previsto', 'folha']]);
    expect(m[0].detalhe).toBe('salários de 12/2026 · 2 pessoa(s) · sem encargos');
    expect(movimentosDaFolha(lerFolha({ ...base, encargos_pct: 28.5 }))[0].detalhe).toContain('com 28,5% de encargos');
  });
  it('o que não diz empresa não vira ACN: numa empresa só, fica de fora do saldo', () => {
    const m = movimentosDaFolha(lerFolha(base));
    expect(vistaDaEmpresa(m, 'ACN').noSaldo).toHaveLength(1);
    expect(vistaDaEmpresa(m, 'ACN').fora).toHaveLength(1);
  });
});
