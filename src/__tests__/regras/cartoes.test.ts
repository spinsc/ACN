// Cartões (16/12/2026): em que fatura cai cada parcela, a divisão dos centavos e o que trava o preenchimento. Conta feita à mão; dados inventados.
// Os mesmos casos de datas estão em supabase/sql/cartoes_c1_teste.sql: a tela e o banco têm de dar o mesmo resultado.
import { describe, it, expect } from 'vitest';
import {
  parcelasDaCompra, valoresDasParcelas, erroDoPagamento, erroDoCartao, faturasDoMes, mesesComFatura, entreEmpresas, formVazio, nomeDoMes, diaDoFechamento, motivoQueNaoFecha, tirarAsDoCartao, type LancamentoDoCartao,
} from '../../CartoesRegras';

describe('a fatura de cada parcela', () => {
  it('antes do fechamento cai no mês; no dia do fechamento, no seguinte (e vira o ano)', () => {
    expect(parcelasDaCompra('2026-12-09', 10, 17, 1)).toEqual([{ n: 1, fatura_mes: '2026-12-01', vencimento: '2026-12-17' }]);
    expect(parcelasDaCompra('2026-12-10', 10, 17, 1)).toEqual([{ n: 1, fatura_mes: '2027-01-01', vencimento: '2027-01-17' }]);
  });
  it('vencimento antes do fechamento é no mês seguinte', () => {
    expect(parcelasDaCompra('2026-12-20', 25, 5, 3).map(p => p.vencimento)).toEqual(['2027-01-05', '2027-02-05', '2027-03-05']);
  });
  it('dia que o mês não tem vale o último', () => {
    expect(parcelasDaCompra('2027-01-15', 31, 31, 3).map(p => p.vencimento)).toEqual(['2027-02-28', '2027-03-31', '2027-04-30']);
    expect(parcelasDaCompra('2027-02-28', 30, 10, 1)[0].fatura_mes).toBe('2027-03-01');
  });
  it('data que não se lê não inventa parcela', () => {
    expect(parcelasDaCompra('', 10, 17, 3)).toEqual([]);
  });
});

describe('dinheiro e o que se preenche', () => {
  it('os centavos que sobram vão na primeira', () => {
    expect(valoresDasParcelas(100, 3)).toEqual([33.34, 33.33, 33.33]);
    expect(valoresDasParcelas(0.05, 2)).toEqual([0.03, 0.02]);
    expect(valoresDasParcelas(0, 3)).toEqual([]);
  });
  it('o que falta para gravar', () => {
    const f = { ...formVazio('2026-12-16', '100'), forma: 'credito' as const, cartao_id: 'c1' };
    expect(erroDoPagamento(f, '2026-12-16', true)).toBe('');
    expect(erroDoPagamento({ ...f, forma: '' }, '2026-12-16', true)).toMatch(/forma/);
    expect(erroDoPagamento({ ...f, forma: 'pix', cartao_id: '' }, '2026-12-16', true)).toBe('');
    expect(erroDoPagamento({ ...f, cartao_id: '' }, '2026-12-16', true)).toMatch(/cartão/);
    expect(erroDoPagamento({ ...f, parcelas: '0' }, '2026-12-16', true)).toMatch(/vezes/);
    expect(erroDoPagamento({ ...f, dia_compra: '2026-12-17' }, '2026-12-16', true)).toMatch(/futuro/);
    expect(erroDoPagamento({ ...f, valor: '' }, '2026-12-16', true)).toMatch(/valor/);
    expect(erroDoPagamento({ ...f, valor: '' }, '2026-12-16', false)).toBe('');
  });
  it('só os 4 últimos dígitos do cartão', () => {
    const c = { empresa: 'ACN', apelido: 'Compras', banco: '', final4: '1234', dia_fechamento: '10', dia_vencimento: '17' };
    expect(erroDoCartao(c)).toBe('');
    expect(erroDoCartao({ ...c, final4: '4111111111111111' })).toMatch(/4 últimos/);
    expect(erroDoCartao({ ...c, empresa: '' })).toMatch(/empresa/);
    expect(erroDoCartao({ ...c, dia_fechamento: '32' })).toMatch(/fechamento/);
  });
  it('cartão de uma empresa pagando compra da outra', () => {
    expect(entreEmpresas('DETECH', 'ACN')).toBe(true);
    expect(entreEmpresas('ACN', 'ACN')).toBe(false);
    expect(entreEmpresas('ACN', null)).toBe(false);
  });
});

describe('previsão sem o que foi no cartão', () => {
  const linhas = [{ pedido_id: 'p1', cotacao_id: 'a' }, { pedido_id: 'p1', cotacao_id: 'b' }, { pedido_id: 'p2', cotacao_id: 'c' }];
  it('sai só o fornecedor pago no cartão; com um fornecedor só, qualquer lançamento do pedido vale', () => {
    expect(tirarAsDoCartao(linhas, [{ pedido_id: 'p1', cotacao_id: 'b' }])).toEqual({ ficam: [linhas[0], linhas[2]], saem: 1 });
    expect(tirarAsDoCartao(linhas, [{ pedido_id: 'p2', cotacao_id: null }]).saem).toBe(1);
    expect(tirarAsDoCartao(linhas, [{ pedido_id: 'p1', cotacao_id: null }]).saem).toBe(0);
  });
});

describe('fechar a fatura', () => {
  it('o dia do fechamento é o último do mês quando o mês não tem o dia', () => {
    expect(diaDoFechamento('2027-02-01', 30)).toBe('2027-02-28');
    expect(diaDoFechamento('2026-12-01', 10)).toBe('2026-12-10');
  });
  it('só fecha depois do dia do fechamento e com um valor a pagar (estorno desconta)', () => {
    const f = { cartao_id: 'c1', fatura_mes: '2026-12-01', vencimento: '2026-12-17', itens: [], total: 73.34, semValor: 0 };
    expect(motivoQueNaoFecha(f, 10, '2026-12-16')).toBe('');
    expect(motivoQueNaoFecha(f, 20, '2026-12-16')).toMatch(/fecha em 20\/12/);
    expect(motivoQueNaoFecha({ ...f, total: 0 }, 10, '2026-12-16')).toMatch(/valor a pagar/);
    expect(motivoQueNaoFecha({ ...f, semValor: 1 }, 10, '2026-12-16')).toMatch(/sem valor/);
  });
});

describe('a fatura do mês', () => {
  const lanc = (x: Partial<LancamentoDoCartao>): LancamentoDoCartao => ({
    id: 'a', pedido_id: '', numero_pedido: '', pedido_fora: false, estorno: false, descricao: '', fornecedor: '', cartao_id: 'c1', mercado_livre: false, parcelas: 2, dia_compra: '2026-12-01', empresa: 'ACN', empresa_compra: 'ACN', conta_fixa_id: '',
    valor: 100.01, parcelas_valores: [50.01, 50], faturas: parcelasDaCompra('2026-12-01', 10, 17, 2), ...x,
  });
  it('soma por cartão só as parcelas do mês; o que não tem valor é contado à parte', () => {
    const lista = [lanc({}), lanc({ id: 'b', parcelas: 1, parcelas_valores: [10], faturas: parcelasDaCompra('2026-12-05', 10, 17, 1) }), lanc({ id: 'c', cartao_id: 'c2', parcelas_valores: [], valor: null })];
    const dez = faturasDoMes(lista, '2026-12-01');
    expect(dez.map(f => [f.cartao_id, f.total, f.semValor, f.itens.length])).toEqual([['c1', 60.01, 0, 2], ['c2', 0, 1, 1]]);
    expect(faturasDoMes(lista, '2027-01-01').map(f => [f.cartao_id, f.total])).toEqual([['c1', 50], ['c2', 0]]);
    expect(mesesComFatura(lista, '2026-11-16')).toEqual(['2026-11-01', '2026-12-01', '2027-01-01']);
    expect(nomeDoMes('2027-01-01')).toBe('janeiro de 2027');
  });
});
