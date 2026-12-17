import { describe, expect, it } from 'vitest';
import { linhasDeSeriais, rotuloDosSeriais, seriaisDoFrete, textoDosItensDaRemessa } from '../../SeriaisDaOpRegras';

describe('seriais da OP nas etapas seguintes', () => {
  it('separa as linhas sem interpretar o conteúdo (dois-pontos de MAC e texto antigo ficam como estão)', () => {
    expect(linhasDeSeriais('  RÁDIO: 111, 222 \r\n\n AMPLIFICADOR: AA:BB:CC:DD:EE:FF\n')).toEqual(['RÁDIO: 111, 222', 'AMPLIFICADOR: AA:BB:CC:DD:EE:FF']);
    expect(linhasDeSeriais('SN 1 / SN 2')).toEqual(['SN 1 / SN 2']);
    expect(linhasDeSeriais(null)).toEqual([]);
    expect(linhasDeSeriais('   \n ')).toEqual([]);
  });

  it('a remessa parcial mostra os seriais DELA, sem linha em branco para o que não tem serial', () => {
    const itens = [{ produto: 'RÁDIO', serial: '10' }, { produto: 'RÁDIO', serial: '  ' }, { produto: '', serial: '11' }, null];
    expect(textoDosItensDaRemessa(itens)).toBe('RÁDIO: 10\n11');
    expect(textoDosItensDaRemessa(null)).toBe('');
    expect(textoDosItensDaRemessa('nao é lista')).toBe('');
  });

  it('o frete usa os da remessa quando ela tem serial; senão os da OP; sem nenhum, nada', () => {
    expect(seriaisDoFrete('R: 1', 'R: 1\nR: 2')).toEqual({ texto: 'R: 1', daRemessa: true });
    expect(seriaisDoFrete(undefined, 'R: 1\nR: 2')).toEqual({ texto: 'R: 1\nR: 2', daRemessa: false });
    expect(seriaisDoFrete(undefined, '  ')).toBeNull();
    expect(seriaisDoFrete(null, null)).toBeNull();
  });

  it('remessa que não anotou serial não passa os da OP como se fossem dela', () => {
    const s = seriaisDoFrete('', 'R: 1\nR: 2')!;
    expect(s).toEqual({ texto: 'R: 1\nR: 2', daRemessa: false, remessaSemSerial: true });
    expect(rotuloDosSeriais(s)).toBe('Seriais da OP inteira (a remessa não anotou seriais)');
    expect(rotuloDosSeriais(seriaisDoFrete('R: 1', null)!)).toBe('Seriais desta remessa');
    expect(rotuloDosSeriais(seriaisDoFrete(null, 'R: 1')!)).toBe('Seriais dos equipamentos');
  });
});
