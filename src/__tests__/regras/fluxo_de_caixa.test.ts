// Fluxo de caixa previsto (R4): conta feita à mão, dados inventados. Hoje = quinta, 24/12/2026.
import { describe, expect, it } from 'vitest';
import { TODAS_AS_EMPRESAS } from '../../Empresas';
import { filtrar, levantar, periodos, primeiroDiaNegativo, saldoDaConta, saldoDePartida, saldoVelho, type Fontes } from '../../FluxoDeCaixa';

const HOJE = '2026-12-24';
const ATE = '2027-01-23';
type Titulo = Fontes['titulos'][number];
type Receber = Fontes['receber'][number];
type Fixa = Fontes['fixas'][number];
const titulo = (x: object = {}) => ({ id: 't1', numero: 'TP-1', empresa: 'ACN', credor_nome: 'F', situacao: 'aberto', antes_do_inicio: false, valor: 100, vencimento: '2026-12-28', programado_para: null, entre_empresas: false, ...x }) as unknown as Titulo;
const receber = (x: object = {}) => ({ id: 'r1', numero: 'TR-1', empresa: 'ACN', cliente_nome: 'C', situacao: 'aberto', antes_do_inicio: false, onde: 'carteira', valor: 500, recebido: 0, retido: 0, desconto: 0, juros: 0, vencimento: '2026-12-30', entre_empresas: false, ...x }) as unknown as Receber;
const fixa = (x: object = {}) => ({ id: 'f1', numero: 'CF-1', descricao: 'Aluguel', empresa: 'ACN', credor_nome: 'Dono', valor: 1000, valor_muda: false, dia_vencimento: 5, inicio: '2026-12-01', fim: null, ativo: true, cartao_id: null, ultimo: null, ultimo_cartao: null, ...x }) as unknown as Fixa;
const fontes = (x: Partial<Fontes> = {}): Fontes => ({ titulos: [], receber: [], previsoes: [], cartoes: [], lancamentos: [], faturasFechadas: new Set(), fixas: [], ...x });

describe('o que entra e o que sai', () => {
  it('a pagar vencida sai hoje; a receber vencida fica à parte e não soma', () => {
    const l = levantar(fontes({ titulos: [titulo({ vencimento: '2026-12-10' })], receber: [receber({ vencimento: '2026-12-20' })] }), HOJE, ATE);
    expect(l.movimentos.map(m => [m.dia, m.centavos, m.vencida])).toEqual([[HOJE, 10000, true]]);
    expect(l.vencidasAReceber.map(m => m.centavos)).toEqual([50000]);
  });
  it('usa o dia programado, o saldo que falta receber e deixa de fora paga, antecipada e antes do início', () => {
    const l = levantar(fontes({
      titulos: [titulo({ programado_para: '2027-01-04' }), titulo({ id: 't2', situacao: 'pago' }), titulo({ id: 't3', antes_do_inicio: true })],
      receber: [receber({ recebido: 200, retido: 50 }), receber({ id: 'r2', onde: 'antecipado' }), receber({ id: 'r3', vencimento: null })],
    }), HOJE, ATE);
    expect(l.movimentos.map(m => [m.chave, m.dia, m.centavos])).toEqual([['r:r1', '2026-12-30', 25000], ['t:t1', '2027-01-04', 10000]]);
    expect(l.semData.map(m => m.chave)).toEqual(['r:r3']);
  });
  it('conta fixa: estima só os meses sem título e nunca o que já passou', () => {
    const l = levantar(fontes({ fixas: [fixa()] }), HOJE, '2027-02-23');
    expect(l.movimentos.map(m => [m.dia, m.centavos])).toEqual([['2027-01-05', 100000], ['2027-02-05', 100000]]);
    const comTitulo = titulo({ conta_fixa_id: 'f1', competencia: '2027-01-01', vencimento: '2027-01-05', valor: 1100 });
    const l2 = levantar(fontes({ fixas: [fixa()], titulos: [comTitulo] }), HOJE, '2027-02-23');
    expect(l2.movimentos.map(m => [m.origem, m.dia, m.centavos])).toEqual([['pagar', '2027-01-05', 110000], ['fixa', '2027-02-05', 100000]]);
  });
  it('fatura aberta entra no vencimento; a fechada não entra duas vezes', () => {
    const cartoes = [{ id: 'c1', empresa: 'ACN', apelido: 'X', final4: '1111', dia_fechamento: 20, dia_vencimento: 28, ativo: true }] as unknown as Fontes['cartoes'];
    const lancamentos = [{ id: 'l1', cartao_id: 'c1', dia_compra: '2026-12-15', numero_pedido: '', parcelas_valores: [300, 300], conta_fixa_id: '',
      faturas: [{ n: 1, fatura_mes: '2026-12-01', vencimento: '2026-12-28' }, { n: 2, fatura_mes: '2027-01-01', vencimento: '2027-01-28' }] }] as unknown as Fontes['lancamentos'];
    const l = levantar(fontes({ cartoes, lancamentos, faturasFechadas: new Set(['cartao:c1:2026-12-01']) }), HOJE, '2027-01-31');
    expect(l.movimentos.map(m => [m.origem, m.dia, m.centavos])).toEqual([['cartao', '2027-01-28', 30000]]);
  });
});

describe('empresa e pedidos', () => {
  const l = levantar(fontes({
    titulos: [titulo(), titulo({ id: 't2', empresa: 'DETECH', entre_empresas: true })],
    previsoes: [{ pedido_id: 'p1', cotacao_id: null, fornecedor: 'F', numero_pedido: 'PC-1', empresa: null, valor: 90, condicao: '30/60', data_recebimento: '2026-12-01', data_prevista: null, dispensa: null }] as unknown as Fontes['previsoes'],
  }), HOJE, ATE);
  it('com "Todas" o que é entre as duas não soma; a chave dos pedidos tira a previsão', () => {
    expect(filtrar(l, TODAS_AS_EMPRESAS, true).movimentos.map(m => m.centavos).sort()).toEqual([10000, 4500]);
    expect(filtrar(l, TODAS_AS_EMPRESAS, true).entreEmpresas).toBe(1);
    expect(filtrar(l, TODAS_AS_EMPRESAS, false).movimentos.map(m => m.centavos)).toEqual([10000]);
  });
  it('com uma empresa, o entre empresas conta e o sem empresa some', () => {
    expect(filtrar(l, 'DETECH', true).movimentos.map(m => m.centavos)).toEqual([10000]);
  });
});

describe('saldo', () => {
  const ext = [{ conta_id: 'a', dia: '2026-12-22', saldo: 100 }];
  const inf = [{ id: '1', conta_id: 'a', dia: '2026-12-22', saldo: 150, criado_em: '1', criado_por_nome: 'M' }];
  it('vale o mais novo; no mesmo dia, o informado', () => {
    expect(saldoDaConta('a', ext, inf)?.centavos).toBe(15000);
    expect(saldoDaConta('a', [{ conta_id: 'a', dia: '2026-12-23', saldo: 80 }], inf)?.centavos).toBe(8000);
    expect(saldoDaConta('b', ext, inf)).toBeNull();
  });
  it('faltando o saldo de uma conta, a soma é parcial', () => {
    const contas = [{ id: 'a', empresa: 'ACN', apelido: 'A', ativo: true }, { id: 'b', empresa: 'ACN', apelido: 'B', ativo: true }, { id: 'z', empresa: 'ACN', apelido: 'Z', ativo: false }];
    const s = saldoDePartida(contas, TODAS_AS_EMPRESAS, ext, inf);
    expect([s.centavos, s.completo, s.linhas.length]).toEqual([15000, false, 2]);
    expect(saldoDePartida([], TODAS_AS_EMPRESAS, ext, inf)).toMatchObject({ centavos: null, completo: false });
  });
  it('saldo de mais de 3 dias é velho', () => { expect([saldoVelho('2026-12-21', HOJE), saldoVelho('2026-12-20', HOJE)]).toEqual([false, true]); });
});

describe('linha do tempo', () => {
  const l = levantar(fontes({ titulos: [titulo({ valor: 700, vencimento: '2026-12-28' })], receber: [receber()] }), HOJE, ATE);
  it('semana de segunda a domingo, com o saldo corrido', () => {
    const p = periodos(l.movimentos, HOJE, '2027-01-03', 'semana', 60000);
    expect(p.map(x => [x.de, x.ate, x.entra, x.sai, x.saldo])).toEqual([['2026-12-24', '2026-12-27', 0, 0, 60000], ['2026-12-28', '2027-01-03', 50000, 70000, 40000]]);
  });
  it('diz o primeiro dia negativo, e não diz nada sem saldo de partida', () => {
    expect(primeiroDiaNegativo(l.movimentos, HOJE, ATE, 60000)).toEqual({ dia: '2026-12-28', centavos: -10000 });
    expect(primeiroDiaNegativo(l.movimentos, HOJE, ATE, null)).toBeNull();
    expect(primeiroDiaNegativo(l.movimentos, HOJE, ATE, 90000)).toBeNull();
  });
});
