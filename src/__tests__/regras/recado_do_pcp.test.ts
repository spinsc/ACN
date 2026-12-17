import { describe, it, expect } from 'vitest';
import { recadoDaOp, rotuloDoRecado, recadoInicial, recadoParaGravar, recadoMudouNoBanco, recadosDasOps, numerosCurtos } from '../../RecadoDoPcp';

// PCP 2.5: o recado que o PCP deixa a quem separa o material (`oples.obs_liberacao_bom`). Dados inventados.
const op = (opl: string, obs: string | null, tipo = 'Adaptacao') => ({ opl, obs_liberacao_bom: obs, tipo_projeto: tipo });

describe('o recado da OP', () => {
  it('só conta o que tem texto de verdade', () => {
    expect(recadoDaOp(op('A1.2612', '  usar o chicote da prateleira  '))).toBe('usar o chicote da prateleira');
    expect(recadoDaOp(op('A1.2612', '   '))).toBe('');
    expect(recadoDaOp(op('A1.2612', null))).toBe('');
    expect(recadoDaOp(undefined)).toBe('');
  });

  it('na OP de garantia quem escreve é o SAC', () => {
    expect(rotuloDoRecado(op('A1.2612', 'x', 'Garantia'))).toBe('Recado do SAC');
    expect(rotuloDoRecado(op('A1.2612', 'x'))).toBe('Recado do PCP');
  });
});

describe('o campo da janela', () => {
  it('abre com o texto gravado (antes abria em branco e salvar apagava)', () => {
    expect(recadoInicial([op('A1.2612', 'item especial')])).toEqual({ texto: 'item especial', diferentes: false });
    expect(recadoInicial([op('A1.2612', null)])).toEqual({ texto: '', diferentes: false });
  });

  it('no lote com o mesmo recado abre com ele; com recados diferentes abre em branco', () => {
    expect(recadoInicial([op('A1.2612', 'x'), op('A1.2612/02', ' x ')])).toEqual({ texto: 'x', diferentes: false });
    expect(recadoInicial([op('A1.2612', 'x'), op('A1.2612/02', null)])).toEqual({ texto: '', diferentes: true });
  });

  it('grava o que está no campo; apagar apaga', () => {
    expect(recadoParaGravar('  novo  ', false, op('A1.2612', 'antigo'))).toBe('novo');
    expect(recadoParaGravar('', false, op('A1.2612', 'antigo'))).toBe('');
  });

  it('com recados diferentes, em branco mantém o de cada OP; escrito vale para todas', () => {
    expect(recadoParaGravar('', true, op('A1.2612', 'só da primeira'))).toBe('só da primeira');
    expect(recadoParaGravar('', true, op('A1.2612/02', null))).toBe('');
    expect(recadoParaGravar('para todas', true, op('A1.2612', 'só da primeira'))).toBe('para todas');
  });
});

describe('alguém mudou o recado enquanto a janela estava aberta', () => {
  it('avisa quando o gravado mudou e salvar o trocaria', () => {
    expect(recadoMudouNoBanco('antigo', op('A1.2612', 'de outra pessoa'), 'antigo')).toBe(true);
  });
  it('não avisa quando nada mudou, quando o campo já traz o texto novo ou quando não achou a OP', () => {
    expect(recadoMudouNoBanco('antigo', op('A1.2612', 'antigo'), 'outro')).toBe(false);
    expect(recadoMudouNoBanco('antigo', op('A1.2612', 'novo'), 'novo')).toBe(false);
    expect(recadoMudouNoBanco('antigo', undefined, 'x')).toBe(false);
    expect(recadoMudouNoBanco(undefined, op('A1.2612', null), 'x')).toBe(false);
  });
});

describe('o recado nas janelas do lote', () => {
  it('junta as OPs que têm o mesmo texto e ignora as sem recado', () => {
    const grupos = recadosDasOps([op('A1.2612/01', 'x'), op('A1.2612/02', null), op('A1.2612/03', 'x'), op('A1.2612/04', 'y')]);
    expect(grupos).toEqual([
      { texto: 'x', opls: ['A1.2612/01', 'A1.2612/03'], rotulo: 'Recado do PCP' },
      { texto: 'y', opls: ['A1.2612/04'], rotulo: 'Recado do PCP' },
    ]);
    expect(recadosDasOps([op('A1.2612', '  ')])).toEqual([]);
  });

  it('escreve os números do grupo de forma curta', () => {
    expect(numerosCurtos(['D0800.2610/01'])).toBe('D0800.2610/01');
    expect(numerosCurtos(['D0800.2610/01', 'D0800.2610/02'])).toBe('D0800.2610/01 e /02');
    expect(numerosCurtos(['D0800.2610/01', 'D0800.2610/02', 'D0800.2610/03'])).toBe('D0800.2610/01, /02 e /03');
    expect(numerosCurtos(['D0800.2610', 'D0800.2610/02'])).toBe('D0800.2610 e /02');
  });
});
