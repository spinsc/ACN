// O Aprovar da comissão grava no mês do CÁLCULO, nunca no do filtro (RhComum.ts, 27/12/2026).
import { describe, it, expect } from 'vitest';
import { mesQueSeAprova, type CalculoDaComissao } from '../../RhComum';

const calculo: CalculoDaComissao = { mes: 11, ano: 2026, dataDe: '', dataAte: '', modoPeriodo: 'mes', modoFatura: 'faturada', filtroOrigem: 'todos' };

describe('o mês em que a comissão é aprovada', () => {
  it('é o mês e o ano do cálculo', () => { expect(mesQueSeAprova(calculo)).toEqual({ mes: 11, ano: 2026 }); });
  it('sem cálculo, por intervalo de datas ou com valores estimados não se aprova', () => {
    expect(mesQueSeAprova(null)).toBeNull();
    expect(mesQueSeAprova({ ...calculo, modoPeriodo: 'intervalo' })).toBeNull();
    expect(mesQueSeAprova({ ...calculo, modoFatura: 'a_faturar' })).toBeNull();
  });
});
