import { describe, expect, it } from 'vitest';
import { faltasDeSerial, fraseDaFaltaDeSerial, motivoValido, seriaisPrecisos, textoDaLinhaDeSerial } from '../../SerialObrigatorio';

const marcados = new Set(['sirene', 'cabo']);

describe('serial obrigatório nos itens que o PCP marcou', () => {
  it('um por unidade separada; o que não foi separado não pede; item sem marca não pede', () => {
    expect(seriaisPrecisos({ item_id: 'sirene', unidade: 'UN', separado: 4 }, marcados)).toBe(4);
    expect(seriaisPrecisos({ item_id: 'sirene', unidade: 'UN', separado: 0 }, marcados)).toBe(0);
    expect(seriaisPrecisos({ item_id: 'sirene', unidade: 'PC', separado: '2' }, marcados)).toBe(2);
    expect(seriaisPrecisos({ item_id: 'parafuso', unidade: 'UN', separado: 4 }, marcados)).toBe(0);
    expect(seriaisPrecisos({ item_id: null, unidade: 'UN', separado: 4 }, marcados)).toBe(0);
    expect(seriaisPrecisos({ item_id: 'sirene', unidade: 'UN', separado: 4 }, null)).toBe(0);
  });

  it('metro, quilo e litro pedem um só', () => {
    expect(seriaisPrecisos({ item_id: 'cabo', unidade: 'M', separado: '12,5' }, marcados)).toBe(1);
  });

  it('barra o que falta, conta sem repetir o mesmo número, e o "sem número" só dispensa com motivo escrito', () => {
    const linhas = [
      { item_id: 'sirene', nome: 'SIRENE', unidade: 'UN', separado: 2, seriais: 'A1, A1' },
      { item_id: 'sirene', nome: 'SIRENE B', unidade: 'UN', separado: 2, seriais: 'B1, B2' },
      { item_id: 'sirene', nome: 'SIRENE C', unidade: 'UN', separado: 1, seriais: '', sem_serial: 'ab' },
      { item_id: 'sirene', nome: 'SIRENE D', unidade: 'UN', separado: 1, seriais: '', sem_serial: 'etiqueta apagada' },
      { item_id: 'parafuso', nome: 'PARAFUSO', unidade: 'UN', separado: 9, seriais: '' },
    ];
    expect(faltasDeSerial(linhas, marcados)).toEqual([
      { indice: 0, nome: 'SIRENE', precisa: 2, tem: 1 },
      { indice: 2, nome: 'SIRENE C', precisa: 1, tem: 0 },
    ]);
  });

  it('a frase diz o item e quanto falta, e fica vazia quando nada falta', () => {
    expect(fraseDaFaltaDeSerial([])).toBe('');
    const f = fraseDaFaltaDeSerial([{ indice: 0, nome: 'SIRENE', precisa: 2, tem: 1 }]);
    expect(f).toContain('• SIRENE: 1 de 2');
    expect(f).toContain('Não foi possível fechar');
  });

  it('o motivo precisa de 5 letras', () => {
    expect(motivoValido('    ')).toBe(false);
    expect(motivoValido('abcd')).toBe(false);
    expect(motivoValido(' velha ')).toBe(true);
  });

  it('o texto dos seriais leva o "sem número" e o motivo', () => {
    expect(textoDaLinhaDeSerial('SIRENE', 'A1, A2')).toBe('SIRENE: A1, A2');
    expect(textoDaLinhaDeSerial('SIRENE', 'A1', 'etiqueta apagada')).toBe('SIRENE: A1 (sem número: etiqueta apagada)');
    expect(textoDaLinhaDeSerial('SIRENE', '', 'peça antiga')).toBe('SIRENE: sem número — peça antiga');
    expect(textoDaLinhaDeSerial('SIRENE', '', '')).toBe('');
    expect(textoDaLinhaDeSerial('', 'A1')).toBe('A1');
  });
});
