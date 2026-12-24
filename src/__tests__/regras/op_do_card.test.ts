import { describe, it, expect } from 'vitest';
import { numeroDaOpDoPv, valorDoCard, moldeDaOpDoCard } from '../../OpDoCard';

const card = { id: 'c1', valor_registrado: '1.234,56', orgao: 'ZZ Órgão', titulo: 'ZZ Venda', responsavel_nome: 'ZZ Vendedor' };
const montar = (empresa: 'ACN' | 'DETECH', c = card) => moldeDaOpDoCard({ card: c, empresa, numero: 'D0850.2612', itens: [], origemVenda: 'venda_direta', usuario: { nome: 'ZZ', email: 'zz@x.invalid' }, hoje: '2026-12-24' });

describe('a OP criada sozinha a partir do card', () => {
  it('número: A ou D, PV com 4 dígitos, ano e mês', () => {
    expect(numeroDaOpDoPv('ACN', '850', new Date(2026, 11, 24))).toBe('A0850.2612');
    expect(numeroDaOpDoPv('DETECH', '1838', new Date(2027, 0, 5))).toBe('D1838.2701');
  });
  it('leva a empresa que venceu (antes o banco punha ACN na venda da DETECH)', () => {
    expect(montar('DETECH').faturamento_empresa).toBe('Detech');
    expect(montar('ACN').faturamento_empresa).toBe('ACN');
  });
  it('o valor vai como número, venha da janela (texto) ou do banco (número)', () => {
    expect(montar('ACN').valor_total).toBe(1234.56);
    expect(montar('ACN', { ...card, valor_registrado: 900 as unknown as string }).valor_total).toBe(900);
    expect(valorDoCard('')).toBeNull();
    expect(valorDoCard('abc')).toBeNull();
    expect(valorDoCard(undefined)).toBeNull();
  });
  it('cliente: o órgão, ou o título quando não há órgão', () => {
    expect(montar('ACN').cliente_nome).toBe('ZZ Órgão');
    expect(montar('ACN', { ...card, orgao: '' }).cliente_nome).toBe('ZZ Venda');
  });
});
