// Desistência ou perda com OP viva (Onda 3 do PLANO_COMERCIAL.md, 3.2). Dados inventados.
import { describe, it, expect } from 'vitest';
import { opsQueVaoAoPedido, numerosDas, avisoNaJanela, textoAoSetor, textoAoGerente, textoDaConfirmacao } from '../../CancelamentoVenda';
import { avisoDeBloqueio } from '../../PausaDaOpRegras';

const op = (opl: string, status_geral: string, extra: Record<string, unknown> = {}) => ({ id: opl, opl, status_geral, ...extra });

describe('pedido de cancelamento', () => {
  it('entram só as OPs vivas e ainda sem pedido', () => {
    const todas = [op('A1/1', 'Em Producao'), op('A1/2', 'Faturado'), op('A1/3', 'Faturado e Disponivel para Entrega'), op('A1/4', 'Cancelado'),
      op('A1/5', 'Aguardando Almox', { cancel_pedido_em: '2026-12-24' }), op('A1/6', 'Aguarda Emissao NF')];
    expect(opsQueVaoAoPedido(todas).map(o => o.opl)).toEqual(['A1/1', 'A1/6']);
  });
  it('a janela diz quais OPs e que o gerente confirma; sem OP, não diz nada', () => {
    expect(avisoNaJanela([])).toBe('');
    expect(avisoNaJanela([op('A2', 'Em Producao')])).toContain('A OP A2 deste card');
    expect(avisoNaJanela([op('A2/2', 'x'), op('A2/1', 'x')])).toContain('2 OPs deste card estão em andamento (A2/1, A2/2)');
    expect(numerosDas(Array.from({ length: 8 }, (_, i) => op(`A3/${i + 1}`, 'x')))).toBe('A3/1, A3/2, A3/3, A3/4, A3/5, A3/6 e mais 2');
  });
  it('com o cancelamento pedido a OP não anda, mesmo sem ter sido pausada', () => {
    const aviso = avisoDeBloqueio([{ opl: 'A5', cancel_pedido_em: '2026-12-24' }]);
    expect(aviso).toContain('OP A5: CANCELAMENTO PEDIDO');
    expect(aviso).toContain('até o gerente responder');
    expect(avisoDeBloqueio([{ opl: 'A5', pausa_comercial_em: '2026-12-24T10:00:00Z', cancel_pedido_em: '2026-12-24' }])).toContain('até o Comercial retomar');
    expect(avisoDeBloqueio([{ opl: 'A6' }])).toBe('');
  });
  it('os textos dizem o que fazer, e o do gerente leva o motivo', () => {
    expect(textoAoSetor('A4', 'Cliente desistiu')).toBe('Cancelamento pedido pelo Comercial na OP A4: não seguir até o gerente decidir. Motivo: Cliente desistiu');
    expect(textoAoGerente('Venda ZZ', [op('A4', 'x')], 'Cliente desistiu')).toContain('Venda ZZ (A4). Motivo: Cliente desistiu');
    const conf = textoDaConfirmacao('A4', { bloqueios: [], desligados: ['1 reserva(s) de estoque liberada(s)'], avisos: ['1 compra(s) em andamento'] });
    expect(conf).toBe('Cancelar a OP A4?\n\nSai sozinho:\n• 1 reserva(s) de estoque liberada(s)\n\nFica como está:\n• 1 compra(s) em andamento');
  });
});
