import { describe, it, expect } from 'vitest';
import { assuntoDoEmailAoFiscal, corpoDoEmailAoFiscal } from '../../EmailAoFiscalTexto';

const ops = [
  { opl: 'A0001.2612', cliente_nome: 'ZZ <Cliente>', data_prevista_entrega: '2027-01-05', seriais_equipamentos: 'ITEM: 1\nITEM: 2', valor_total: 1500 },
  { opl: 'D0002.2612', cliente_nome: null, data_prevista_entrega: null, seriais_equipamentos: null, valor_total: null },
];

describe('o e-mail ao Fiscal', () => {
  it('um e-mail com todas as OPs da liberação', () => {
    const corpo = corpoDoEmailAoFiscal(ops, 'ZZ Vendedor', false);
    expect(corpo).toContain('A0001.2612');
    expect(corpo).toContain('D0002.2612');
    expect(corpo).toContain('2 OPs prontas');
    expect(assuntoDoEmailAoFiscal(ops, false)).toBe('2 OPs (A0001.2612, D0002.2612) liberadas para emissão de NF');
    expect(assuntoDoEmailAoFiscal([ops[0]], false)).toBe('OP/OS A0001.2612 liberada para emissão de NF');
  });
  it('o que se digitou não vira código, o dia não anda e sem valor fica "—"', () => {
    const corpo = corpoDoEmailAoFiscal(ops, 'ZZ', false);
    expect(corpo).toContain('ZZ &lt;Cliente&gt;');
    expect(corpo).toContain('05/01/2027');
    expect(corpo).toContain('ITEM: 1<br>ITEM: 2');
    expect(corpo).toContain('<td>—</td>');
  });
  it('o reenvio diz que é reenvio', () => {
    expect(assuntoDoEmailAoFiscal([ops[0]], true)).toBe('OP/OS A0001.2612 reenviada ao Fiscal após correção');
    expect(corpoDoEmailAoFiscal([ops[0]], 'ZZ', true)).toContain('Reenviado ao Fiscal');
  });
});
