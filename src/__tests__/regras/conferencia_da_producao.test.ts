// Onda 5, item 5.1 (16/12/2026, D5): o que o PCP vê ao liberar a produção. Só avisa.
import { describe, it, expect } from 'vitest';
import { esperaCarroNaFabrica, pontosDaOp, fraseDaConferencia } from '../../ConferenciaDaProducao';

const matriz = { id: '1', opl: 'A1', tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz' };
const externa = { ...matriz, fluxo_entrega: 'adaptacao_externa' };

describe('a chegada do carro', () => {
  it('só na adaptação na matriz', () => {
    expect(esperaCarroNaFabrica(matriz)).toBe(true);
    expect(esperaCarroNaFabrica(externa)).toBe(false);
    expect(esperaCarroNaFabrica({ ...matriz, fluxo_entrega: 'envio_material' })).toBe(false);
    expect(pontosDaOp(externa, {})).toEqual([]);
  });
  it('chegou: nada a avisar; sem registro: avisa com a previsão ou sem ela', () => {
    expect(pontosDaOp({ ...matriz, veiculo_chegou_em: '2026-12-15T15:00:00Z' }, {})).toEqual([]);
    expect(pontosDaOp({ ...matriz, data_chegada_veiculo: '2026-12-20' }, {})).toEqual(['chegada do carro não registrada (previsão 20/12)']);
    expect(pontosDaOp(matriz, {})).toEqual(['chegada do carro não registrada (sem previsão)']);
  });
});

describe('os pontos a avisar', () => {
  it('tudo certo não diz nada', () => {
    expect(pontosDaOp({ ...matriz, veiculo_chegou_em: '2026-12-15T15:00:00Z' }, {})).toEqual([]);
  });
  it('carro, terceiro sem pedido e pendências', () => {
    const p = pontosDaOp({ ...matriz, servico_terceiro: true }, { temServicoPedido: false, pendencias: [{ setor: 'Compras', titulo: 'cabo' }, { setor: 'Chicotes', titulo: 'x' }] });
    expect(p).toEqual(['chegada do carro não registrada (sem previsão)', 'serviço de terceiro marcado e sem pedido', '2 pendências abertas (Compras: cabo; Chicotes: x)']);
  });
  it('serviço pedido, ou sem conferência, não acusa "sem pedido"', () => {
    const op = { ...matriz, veiculo_chegou_em: '2026-12-15T15:00:00Z', servico_terceiro: true };
    expect(pontosDaOp(op, { temServicoPedido: true })).toEqual([]);
    expect(pontosDaOp(op, { temServicoPedido: null })).toEqual([]);
  });
  it('só mostra 3 pendências e conta as outras', () => {
    const pend = [1, 2, 3, 4, 5].map((n) => ({ setor: 'S', titulo: `t${n}` }));
    expect(pontosDaOp({ ...matriz, veiculo_chegou_em: '2026-12-15T15:00:00Z' }, { pendencias: pend })[0]).toBe('5 pendências abertas (S: t1; S: t2; S: t3; e mais 2)');
  });
  it('viagem da OP externa: avisa enquanto não aprovada, e só na externa', () => {
    expect(pontosDaOp(externa, { viagem: { status: 'em_aprovacao' } })[0]).toContain('viagem aguardando aprovação (Em aprovação)');
    expect(pontosDaOp(externa, { viagem: { status: 'provisionamento' } })).toEqual([]);
    expect(pontosDaOp(externa, { viagem: null })).toEqual([]);
  });
});

describe('a pergunta', () => {
  it('nada a avisar = sem pergunta', () => { expect(fraseDaConferencia([{ opl: 'A1', pontos: [] }])).toBe(''); });
  it('lista só as OPs com ponto e o que não se conferiu', () => {
    const f = fraseDaConferencia([{ opl: 'A1', pontos: ['x'] }, { opl: 'A2', pontos: [] }], ['a viagem (falha)']);
    expect(f).toBe('Antes de liberar a Produção, confira:\n• OP A1: x\n• não foi possível conferir: a viagem (falha)');
  });
  it('só o que não se conferiu também avisa', () => { expect(fraseDaConferencia([], ['as pendências'])).toContain('não foi possível conferir: as pendências'); });
});
