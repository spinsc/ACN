import { describe, it, expect } from 'vitest';
import {
  chegadasDosPedidos, emPedidoDosPedidos, linhasSemLigacao, montarComparado, montarLinha, textoDaSituacao, contarFiltros, passaNoFiltro, itemDaLinha, ultimoFatorPorItem,
  reservaEmAberto, type ItemDoComparado, type PedidoLido, type LinhaLida, type EntradaLida,
} from '../../EstoqueComparado';
import type { Lote } from '../../RecebimentoLotes';

const HOJE = '2026-12-25';
const item = (o: Partial<ItemDoComparado> = {}): ItemDoComparado => ({ id: 'i1', codigo: '10', nome: 'CABO', unidade: 'm', controla: true, saldo: 100, minimo: 20, ideal: 50, semAcabamento: 0, fabricacaoInterna: false, ...o });
const linha = (o: Partial<LinhaLida> = {}): LinhaLida => ({ indice: 0, item_id: 'i1', nome: 'CABO', quantidade: 10, unidade: 'm', ...o });
const pedido = (o: Partial<PedidoLido> = {}): PedidoLido => ({ id: 'p1', numero: 'PC-00001', status: 'Comprado', opl: null, vinculo_tipo: null, vinculo_id: null, fornecedor: 'ALFA', linhas: [linha()], entregas: [{ itens: null, recebida: false, data_prevista: '2027-01-05', fornecedor: 'ALFA' }], ...o });
const lote = (o: Partial<Lote> = {}): Lote => ({ id: 'l1', pedido_id: 'p1', cotacao_id: null, fornecedor: 'ALFA', numero_nf: '1', dia: '2026-12-20', itens: [{ posicao: 0, nome: 'CABO', recebido: 4 }], quantidade: 4, observacoes: null, fotos: [], encerrado_em: null, criado_em: '', criado_por_nome: null, ...o });
const unidades = new Map([['i1', 'm']]);
const chegam = (ps: PedidoLido[], lotes: Lote[] = [], entradas: EntradaLida[] = []) => chegadasDosPedidos(ps, lotes, entradas, unidades, HOJE);

describe('o que vai chegar (só o comprado)', () => {
  it('conta o pedido comprado com a data da entrega', () => {
    expect(chegam([pedido()])).toEqual([expect.objectContaining({ item_id: 'i1', quantidade: 10, quando: '2027-01-05', atrasada: false, numero: 'PC-00001', fornecedor: 'ALFA', conferirUnidade: false })]);
  });
  it('não conta pedido em cotação, aprovação, devolvido, recebido ou descartado', () => {
    for (const status of ['Pendente', 'Em Andamento', 'Aguardando Aprovação', 'Aprovado', 'Devolvida', 'Recebido', 'Descartada']) expect(chegam([pedido({ status })])).toEqual([]);
  });
  it('desconta o que o lote parcial já trouxe (10 comprados, 4 no lote = 6)', () => {
    expect(chegam([pedido()], [lote()])[0].quantidade).toBe(6);
    expect(chegam([pedido()], [lote({ encerrado_em: '2026-12-21' })])[0].quantidade).toBe(10);
  });
  it('desconta o que já entrou no estoque, sem somar de novo o mesmo lote (o maior dos dois)', () => {
    const entrada: EntradaLida = { pedido_id: 'p1', indice: 0, item_id: 'i1', total_compra: 7, fator: 1, id: 2 };
    expect(chegam([pedido()], [lote()], [entrada])[0].quantidade).toBe(3);
    expect(chegam([pedido()], [], [{ ...entrada, total_compra: 10 }])).toEqual([]);
  });
  it('a entrega recebida não conta; com duas entregas, só a linha da aberta', () => {
    const p = pedido({ linhas: [linha(), linha({ indice: 1, item_id: 'i1', quantidade: 5 })], entregas: [{ itens: [0], recebida: true, data_prevista: '2026-12-10', fornecedor: 'ALFA' }, { itens: [1], recebida: false, data_prevista: '2026-12-20', fornecedor: 'BETA' }] });
    const c = chegam([p]);
    expect(c.map(x => [x.quantidade, x.fornecedor, x.atrasada])).toEqual([[5, 'BETA', true]]);
  });
  it('usa o fator da unidade: a entrada da linha, senão a última do item; sem pista e unidade diferente, avisa', () => {
    expect(chegam([pedido()], [], [{ pedido_id: 'outro', indice: 3, item_id: 'i1', total_compra: 1, fator: 100, id: 1 }])[0].quantidade).toBe(1000);
    const c = chegam([pedido({ linhas: [linha({ unidade: 'cx', quantidade: 2 })] })]);
    expect([c[0].quantidade, c[0].conferirUnidade]).toEqual([2, true]);
    expect(chegam([pedido({ linhas: [linha({ unidade: 'Unid.' })] })], [], []).map(x => x.conferirUnidade)).toEqual([true]);
  });
  it('unidade escrita de outro jeito não é diferença', () => {
    const un = new Map([['i1', 'UN']]);
    expect(chegadasDosPedidos([pedido({ linhas: [linha({ unidade: 'Unid.' })] })], [], [], un, HOJE)[0].conferirUnidade).toBe(false);
  });
  it('o fator mais novo vale', () => {
    expect(ultimoFatorPorItem([{ pedido_id: 'a', indice: 0, item_id: 'i1', total_compra: 1, fator: 12, id: 5 }, { pedido_id: 'b', indice: 0, item_id: 'i1', total_compra: 1, fator: 10, id: 2 }]).get('i1')).toBe(12);
  });
});

describe('a linha sem item', () => {
  it('pedido de reposição de um item só usa o item do vínculo', () => {
    const p = pedido({ vinculo_tipo: 'estoque', vinculo_id: 'i1', linhas: [linha({ item_id: null })] });
    expect(itemDaLinha(p, p.linhas[0])).toBe('i1');
    expect(chegam([p])[0].quantidade).toBe(10);
  });
  it('com mais de uma linha ou sem vínculo de estoque, fica de fora e aparece na lista', () => {
    const p = pedido({ vinculo_tipo: 'op', vinculo_id: 'x', linhas: [linha({ item_id: null, nome: 'PARAFUSO' })] });
    expect(chegam([p])).toEqual([]);
    expect(linhasSemLigacao([p, pedido({ status: 'Recebido', linhas: [linha({ item_id: null })] })])).toEqual([{ pedidoId: 'p1', numero: 'PC-00001', status: 'Comprado', nome: 'PARAFUSO', quantidade: 10 }]);
  });
  it('o ainda não comprado aparece à parte', () => {
    expect(emPedidoDosPedidos([pedido({ status: 'Aprovado', opl: 'A1' }), pedido(), pedido({ status: 'Descartada' })], [])).toEqual([{ item_id: 'i1', quantidade: 10, pedidoId: 'p1', numero: 'PC-00001', status: 'Aprovado', opl: 'A1' }]);
  });
});

describe('vai faltar ou sobrar (a mesma conta da reposição: no mínimo ou abaixo)', () => {
  const reserva = (q: number) => [{ item_id: 'i1', quantidade: q, numero_opl: 'A1' }];
  const chega = (q: number) => chegam([pedido({ linhas: [linha({ quantidade: q })] })]);
  it('100 em estoque, 30 reservados: sobra 70, em dia', () => {
    const l = montarLinha(item(), reserva(30), [], [], []);
    expect([l.disponivel, l.projetado, l.situacao, l.sugerido]).toEqual([70, 70, 'ok', 0]);
  });
  it('100 em estoque, 80 reservados: disponível 20 = o mínimo; vai faltar 30 até o ideal', () => {
    const l = montarLinha(item(), reserva(80), [], [], []);
    expect([l.disponivel, l.situacao, l.sugerido]).toEqual([20, 'falta', 30]);
    expect(textoDaSituacao(l)).toBe('Vai faltar: pedir 30');
  });
  it('o que vai chegar cobre: 20 disponíveis + 15 comprados passa do mínimo (âmbar, não vermelho)', () => {
    const l = montarLinha(item(), reserva(80), chega(15), [], []);
    expect([l.projetado, l.situacao, l.sugerido]).toEqual([35, 'coberto', 0]);
  });
  it('chega pouco: 100 − 130 reservados + 10 = −20: pedir 20 para as OPs e 50 para o ideal', () => {
    const l = montarLinha(item(), reserva(130), chega(10), [], []);
    expect([l.projetado, l.situacao, l.sugerido]).toEqual([-20, 'falta', 70]);
  });
  it('a fabricação em aberto conta como chegando', () => {
    const l = montarLinha(item(), reserva(80), [], [], [{ item_id: 'i1', quantidade: 40, numero: 'D1', setor: 'Chicotes', pronta: false }]);
    expect([l.fabricacao, l.projetado, l.situacao]).toEqual([40, 60, 'coberto']);
  });
  it('o que está só em cotação não entra na conta', () => {
    const l = montarLinha(item(), reserva(80), [], [{ item_id: 'i1', quantidade: 500, pedidoId: 'p', numero: 'PC', status: 'Aprovado', opl: null }], []);
    expect([l.emPedido, l.situacao]).toEqual([500, 'falta']);
  });
  it('sem mínimo cadastrado, só é vermelho se faltar para as reservas', () => {
    expect(montarLinha(item({ minimo: null, ideal: null }), reserva(100), [], [], []).situacao).toBe('ok');
    const l = montarLinha(item({ minimo: null, ideal: null }), reserva(101), [], [], []);
    expect([l.situacao, l.sugerido]).toEqual(['falta', 1]);
  });
  it('sem controle: nunca vira zero nem vermelho', () => {
    const l = montarLinha(item({ controla: false, saldo: 0 }), reserva(5), chega(3), [], []);
    expect([l.disponivel, l.projetado, l.situacao, l.reservado, l.compra]).toEqual([null, null, 'sem_saldo', 5, 3]);
    expect(textoDaSituacao(l)).toBe('Sem saldo controlado');
  });
  it('soma quantidades quebradas sem erro de arredondamento', () => {
    expect(montarLinha(item({ saldo: 0.3 }), [{ item_id: 'i1', quantidade: 0.1, numero_opl: null }, { item_id: 'i1', quantidade: 0.2, numero_opl: null }], [], [], []).disponivel).toBe(0);
  });
});

describe('a lista', () => {
  const itens = [item({ id: 'ok', nome: 'B EM DIA' }), item({ id: 'falta', nome: 'Z FALTA', saldo: 0 }), item({ id: 'solto', nome: 'SEM NADA', controla: false }), item({ id: 'livre', nome: 'SEM CONTROLE', controla: false })];
  const linhas = montarComparado(itens, [{ item_id: 'livre', quantidade: 1, numero_opl: null }], [], [], []);
  it('item sem controle só com pedido ainda não comprado não entra; com compra a caminho, entra', () => {
    const d = item({ id: 'x', controla: false });
    const pedidoAberto = [{ item_id: 'x', quantidade: 5, pedidoId: 'p', numero: 'PC', status: 'Pendente', opl: null }];
    expect(montarComparado([d], [], [], pedidoAberto, [])).toEqual([]);
    expect(montarComparado([d], [], chegam([pedido({ linhas: [linha({ item_id: 'x' })] })]), pedidoAberto, []).map(l => l.emPedido)).toEqual([5]);
  });
  it('traz os controlados e os sem controle que têm algo, com o que falta primeiro', () => {
    expect(linhas.map(l => l.item.id)).toEqual(['falta', 'ok', 'livre']);
  });
  it('o item só com fabricação entra no "com algo a chegar"', () => {
    const l = montarLinha(item(), [], [], [], [{ item_id: 'i1', quantidade: 5, numero: 'D1', setor: 'Chicotes', pronta: true }]);
    expect(passaNoFiltro(l, 'chegando')).toBe(true);
    expect(passaNoFiltro(montarLinha(item(), [], [], [], []), 'chegando')).toBe(false);
  });
  it('a reserva vale pelo que ainda não saiu do estoque', () => {
    expect(reservaEmAberto(10, 4)).toBe(6);
    expect(reservaEmAberto(2.5, 0)).toBe(2.5);
    expect(reservaEmAberto(5, 5)).toBe(0);
    expect(reservaEmAberto(5, 7)).toBe(0);
  });
  it('conta e filtra', () => {
    expect(contarFiltros(linhas)).toEqual({ todos: 3, falta: 1, coberto: 0, chegando: 0, sem_controle: 1 });
    expect(linhas.filter(l => passaNoFiltro(l, 'falta')).map(l => l.item.id)).toEqual(['falta']);
  });
});
