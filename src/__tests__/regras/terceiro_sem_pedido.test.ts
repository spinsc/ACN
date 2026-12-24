// Serviço de terceiro marcado e sem pedido (item 5.5 do PLANO_PCP.md, 23/12/2026): quais OPs levam o selo, o que conta como "já pedido" e o que o lote diz.
// OPs inventadas; conta feita à mão.
import { describe, expect, it } from 'vitest';
import { estaMarcada, opsParaConferir, temServicoAtivo, semPedido, unidadesSemPedido, fraseDoLote, TEXTO_DO_SELO, TITULO_DO_SELO } from '../../TerceiroSemPedido';

const op = (id: string, extra: Record<string, unknown> = {}) => ({ id, servico_terceiro: true, status_geral: 'Em Espera PCP', ...extra });

describe('a marca "Necessita serviço de terceiro"', () => {
  it('só vale quando é verdadeira: nula, falsa e ausente são "ninguém marcou"', () => {
    expect(estaMarcada(op('a'))).toBe(true);
    expect(estaMarcada(op('a', { servico_terceiro: false }))).toBe(false);
    expect(estaMarcada(op('a', { servico_terceiro: null }))).toBe(false);
    expect(estaMarcada({ id: 'a' })).toBe(false);
    // a coluna é booleana: um valor de outro tipo (texto, número) não é "marcou", é dado estranho e não vira selo
    expect(estaMarcada(op('a', { servico_terceiro: 'true' }))).toBe(false);
    expect(estaMarcada(op('a', { servico_terceiro: 1 }))).toBe(false);
    expect(estaMarcada(null)).toBe(false);
    expect(estaMarcada(undefined)).toBe(false);
  });
});

describe('opsParaConferir: o que se lê no banco', () => {
  it('só as OPs marcadas e vivas, sem repetir', () => {
    const ops = [op('1'), op('2', { servico_terceiro: false }), op('3'), op('1'), op('4', { servico_terceiro: null })];
    expect(opsParaConferir(ops)).toEqual(['1', '3']);
  });
  it('a OP faturada, entregue para faturar ou cancelada fica de fora', () => {
    const ops = [op('1', { status_geral: 'Faturado' }), op('2', { status_geral: 'Faturado e Disponivel para Entrega' }), op('3', { status_geral: 'Cancelado' }), op('4', { status_geral: 'Aguardando Almox' })];
    expect(opsParaConferir(ops)).toEqual(['4']);
  });
  it('OP sem id não entra (não há o que perguntar ao banco)', () => {
    expect(opsParaConferir([{ servico_terceiro: true, status_geral: 'Em Espera PCP' }, op('7')])).toEqual(['7']);
  });
  it('lista vazia ou nula devolve vazio', () => {
    expect(opsParaConferir([])).toEqual([]);
    expect(opsParaConferir(null as unknown as [])).toEqual([]);
  });
});

describe('temServicoAtivo: o que conta como "já pedido"', () => {
  it('sem nenhum serviço, não', () => {
    expect(temServicoAtivo([])).toBe(false);
    expect(temServicoAtivo(null)).toBe(false);
    expect(temServicoAtivo(undefined)).toBe(false);
  });
  it('só serviço cancelado não conta: quem cancelou e não pediu outro continua devendo o pedido', () => {
    expect(temServicoAtivo([{ status: 'cancelado' }, { status: 'cancelado' }])).toBe(false);
  });
  it('qualquer serviço que não seja cancelado conta (a definir, agendado, realizado)', () => {
    expect(temServicoAtivo([{ status: 'cancelado' }, { status: 'a_definir' }])).toBe(true);
    expect(temServicoAtivo([{ status: 'agendado' }])).toBe(true);
    expect(temServicoAtivo([{ status: 'realizado' }])).toBe(true);
  });
});

describe('semPedido: a OP leva o selo', () => {
  const comPedido = new Set(['2']);
  it('marcada, viva e fora do conjunto das que têm pedido: leva', () => {
    expect(semPedido(op('1'), comPedido)).toBe(true);
  });
  it('marcada e com pedido: não leva', () => {
    expect(semPedido(op('2'), comPedido)).toBe(false);
  });
  it('sem a leitura (conjunto nulo ou ausente) nunca se afirma "sem pedido"', () => {
    expect(semPedido(op('1'), null)).toBe(false);
    expect(semPedido(op('1'), undefined)).toBe(false);
  });
  it('conjunto vazio lido de verdade (ninguém tem pedido): leva', () => {
    expect(semPedido(op('1'), new Set())).toBe(true);
  });
  it('OP sem a marca, encerrada ou sem id: não leva', () => {
    expect(semPedido(op('1', { servico_terceiro: false }), comPedido)).toBe(false);
    expect(semPedido(op('1', { status_geral: 'Cancelado' }), comPedido)).toBe(false);
    expect(semPedido(op('1', { status_geral: 'Faturado' }), comPedido)).toBe(false);
    expect(semPedido({ servico_terceiro: true, status_geral: 'Em Espera PCP' }, comPedido)).toBe(false);
    expect(semPedido(null, comPedido)).toBe(false);
  });
  it('o id numérico e o texto valem o mesmo', () => {
    expect(semPedido({ id: 12, servico_terceiro: true, status_geral: 'Em Espera PCP' }, new Set(['12']))).toBe(false);
  });
});

describe('o lote', () => {
  const comPedido = new Set(['2']);
  it('conta as unidades com selo', () => {
    expect(unidadesSemPedido([op('1'), op('2'), op('3'), op('4', { servico_terceiro: false })], comPedido)).toBe(2);
    expect(unidadesSemPedido([op('2')], comPedido)).toBe(0);
    expect(unidadesSemPedido([op('1')], null)).toBe(0);
  });
  it('a frase vai no singular e no plural', () => {
    expect(fraseDoLote(1)).toBe('1 unidade com terceiro sem pedido');
    expect(fraseDoLote(3)).toBe('3 unidades com terceiro sem pedido');
  });
});

describe('os textos', () => {
  it('o selo e a dica dizem o que é e que não trava', () => {
    expect(TEXTO_DO_SELO).toBe('Terceiro sem pedido');
    expect(TITULO_DO_SELO).toContain('Necessita serviço de terceiro');
    expect(TITULO_DO_SELO).toContain('Não trava nada');
  });
});
