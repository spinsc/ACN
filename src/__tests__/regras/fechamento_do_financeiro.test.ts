import { describe, expect, it } from 'vitest';
import { fraseDoMesFechado, mesDaContaAReceber, mesDoTituloAPagar, noMesFechado } from '../../FechamentoDoFinanceiro';
import type { Fechamento } from '../../CentroCustoFechamento';

const f = (ano: number, mes: number, extra: Partial<Fechamento> = {}): Fechamento => ({
  id: `${ano}-${mes}`, ano, mes, fechado_em: '2026-12-10T12:00:00Z', fechado_por_email: null, fechado_por_nome: 'Fulana de Teste',
  reaberto_em: null, reaberto_por_email: null, reaberto_por_nome: null, motivo_reabertura: null, ...extra,
});

describe('o mês de uma conta', () => {
  it('a pagar: competência; sem ela, o dia da nota; sem os dois, o vencimento', () => {
    expect(mesDoTituloAPagar({ competencia: '2026-10-01', emissao_dia: '2026-11-05', vencimento: '2026-12-05' })).toEqual({ ano: 2026, mes: 10 });
    expect(mesDoTituloAPagar({ competencia: null, emissao_dia: '2026-11-05', vencimento: '2026-12-05' })).toEqual({ ano: 2026, mes: 11 });
    expect(mesDoTituloAPagar({ competencia: null, emissao_dia: null, vencimento: '2026-12-05' })).toEqual({ ano: 2026, mes: 12 });
    expect(mesDoTituloAPagar({})).toBeNull();
  });
  it('a receber: o dia da nota; sem ele, o vencimento', () => {
    expect(mesDaContaAReceber({ emissao_dia: '2026-11-30', vencimento: '2027-01-02' })).toEqual({ ano: 2026, mes: 11 });
    expect(mesDaContaAReceber({ emissao_dia: null, vencimento: '2027-01-02' })).toEqual({ ano: 2027, mes: 1 });
  });
});

describe('conta em mês fechado', () => {
  const lista = [f(2026, 11)];
  it('mês aberto ou sem mês não marca nada', () => {
    expect(noMesFechado({ ano: 2026, mes: 12 }, '2026-12-20T00:00:00Z', lista)).toBeNull();
    expect(noMesFechado(null, '2026-12-20T00:00:00Z', lista)).toBeNull();
  });
  it('o mês reaberto deixa de contar', () => {
    expect(noMesFechado({ ano: 2026, mes: 11 }, null, [f(2026, 11, { reaberto_em: '2026-12-11T00:00:00Z' })])).toBeNull();
  });
  it('só a conta que nasceu DEPOIS do fechamento é marcada', () => {
    expect(noMesFechado({ ano: 2026, mes: 11 }, '2026-12-09T23:00:00Z', lista)?.chegouDepois).toBe(false);
    expect(noMesFechado({ ano: 2026, mes: 11 }, '2026-12-10T12:00:01Z', lista)?.chegouDepois).toBe(true);
    expect(noMesFechado({ ano: 2026, mes: 11 }, undefined, lista)?.chegouDepois).toBe(false);
  });
  it('a frase diz o mês, quem fechou, o verbo e avisa a que chegou depois', () => {
    const antes = noMesFechado({ ano: 2026, mes: 11 }, '2026-12-01T00:00:00Z', lista)!;
    const depois = noMesFechado({ ano: 2026, mes: 11 }, '2026-12-20T00:00:00Z', lista)!;
    expect(fraseDoMesFechado(antes, 'pagar')).toContain('novembro de 2026 está fechado (fechado por Fulana de Teste)');
    expect(fraseDoMesFechado(antes, 'pagar')).toContain('Pagar com data de um mês aberto continua valendo.');
    expect(fraseDoMesFechado(antes, 'pagar')).not.toContain('DEPOIS');
    expect(fraseDoMesFechado(depois, 'receber')).toContain('Receber com data');
    expect(fraseDoMesFechado(depois, 'receber')).toContain('chegou DEPOIS do fechamento');
  });
});
