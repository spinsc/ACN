import { describe, expect, it } from 'vitest';
import { contaDoEstoquePorEmpresa, resumoDosEmprestimos, type Movimento } from '../../EstoquePorEmpresa';

let n = 0;
const m = (extra: Partial<Movimento>): Movimento => ({
  id: String(++n).padStart(4, '0'), item_id: 'i1', item_codigo: '10', item_nome: 'Cabo', tipo: 'saida', motivo: 'kiting', quantidade: 1,
  saldo_anterior: 0, saldo_depois: 0, empresa: null, vinculo_id: null, vinculo_descricao: null, criado_em: `2026-12-${String(n % 28 + 1).padStart(2, '0')}T10:00:00Z`, ...extra,
});
const compra = (empresa: string, quantidade: number, quando: string) => m({ tipo: 'entrada', motivo: 'compra_recebida', empresa, quantidade, criado_em: quando });
const usa = (empresa: string, quantidade: number, quando: string, op = 'op1') => m({ empresa, quantidade, criado_em: quando, vinculo_id: op, vinculo_descricao: 'OP A1' });

describe('uma usou o que a outra comprou', () => {
  it('só quando passa do próprio e do que não tem dono', () => {
    const r = contaDoEstoquePorEmpresa([
      compra('ACN', 10, '2026-12-01T09:00:00Z'), compra('DETECH', 5, '2026-12-01T10:00:00Z'),
      usa('DETECH', 8, '2026-12-02T09:00:00Z'),
    ]);
    expect(r.emprestimos).toEqual([expect.objectContaining({ usou: 'DETECH', de: 'ACN', quantidade: 3, op: 'OP A1' })]);
    expect(r.itens[0].usou).toEqual({ ACN: 0, DETECH: 8 });
    expect(r.itens[0].comprou).toEqual({ ACN: 10, DETECH: 5 });
  });
  it('o saldo de antes (sem dono) é consumido antes do da outra', () => {
    const r = contaDoEstoquePorEmpresa([
      m({ tipo: 'entrada', motivo: 'compra_recebida', empresa: 'ACN', quantidade: 4, criado_em: '2026-12-01T09:00:00Z', saldo_anterior: 6, saldo_depois: 10 }),
      usa('DETECH', 8, '2026-12-02T09:00:00Z'),
    ]);
    expect(r.emprestimos).toEqual([expect.objectContaining({ quantidade: 2 })]);
  });
  it('a contagem que sobra não tem dono; a que falta tira primeiro o sem dono', () => {
    const r = contaDoEstoquePorEmpresa([
      compra('ACN', 2, '2026-12-01T09:00:00Z'),
      m({ tipo: 'contagem', motivo: 'contagem', quantidade: 7, saldo_anterior: 2, saldo_depois: 7, criado_em: '2026-12-02T09:00:00Z' }),
      usa('DETECH', 5, '2026-12-03T09:00:00Z'),
    ]);
    expect(r.emprestimos).toEqual([]);
  });
  it('a sobra que volta apaga o empréstimo daquela OP', () => {
    const r = contaDoEstoquePorEmpresa([
      compra('ACN', 10, '2026-12-01T09:00:00Z'), usa('DETECH', 4, '2026-12-02T09:00:00Z'),
      m({ tipo: 'entrada', motivo: 'kiting', quantidade: 3, vinculo_id: 'op1', criado_em: '2026-12-03T09:00:00Z' }),
    ]);
    expect(r.emprestimos).toEqual([expect.objectContaining({ quantidade: 1 })]);
    expect(r.itens[0].usou.DETECH).toBe(1);
  });
  it('saída sem empresa (retirada) não vira aviso', () => {
    const r = contaDoEstoquePorEmpresa([compra('ACN', 2, '2026-12-01T09:00:00Z'), m({ motivo: 'retirada', quantidade: 2, criado_em: '2026-12-02T09:00:00Z' }), usa('DETECH', 1, '2026-12-03T09:00:00Z')]);
    expect(r.emprestimos).toEqual([]);
  });
  it('fração soma sem sobra de centavo e o resumo conta por direção', () => {
    const r = contaDoEstoquePorEmpresa([compra('ACN', 0.3, '2026-12-01T09:00:00Z'), usa('DETECH', 0.1, '2026-12-02T09:00:00Z', 'a'), usa('DETECH', 0.2, '2026-12-03T09:00:00Z', 'b')]);
    expect(r.emprestimos.reduce((s, e) => s + e.quantidade, 0)).toBeCloseTo(0.3, 10);
    expect(resumoDosEmprestimos(r.emprestimos)).toEqual({ emprestimos: 2, porDirecao: { 'DETECH←ACN': 2 } });
  });
});
