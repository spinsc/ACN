// Regras da carga das contas do Focco (24/12/2026). Planilhas INVENTADAS; a conta esperada está feita à mão.
import { describe, expect, it } from 'vitest';
import {
  acharCabecalho, emOrdemDeAtencao, erroDaCarga, itensParaOBanco, lerConferencia, lerDia, lerDocumento, lerNumeroEParcela, lerValorDaCelula,
  letraDaColuna, montarLinhas, prontas, resumoDaCarga, semMapa, situacaoNaTela, sugerirMapa,
} from '../../CargaDoFocco';

const HOJE = '2026-12-24';
const planilha: unknown[][] = [
  ['Relatório de contas a pagar em aberto'],
  ['Filial: 1'],
  ['Fornecedor', 'CNPJ', 'Documento', 'Parcela', 'Emissão', 'Vencimento', 'Valor original', 'Saldo'],
  ['ZZ ALFA LTDA', '11.222.333/0001-81', '001234', '1/3', '01/12/2026', '20/12/2026', '1.000,00', '900,00'],
  ['ZZ BETA', 11222333000262, 77, '', 46357, 46381, 55.5, 55.5],
  ['ZZ GAMA', '', 'NF 88-02', '', '', '30/11/2026', '10,00', '10,00'],
  ['ZZ DELTA', '', '', '', '', '31/02/2027', '10,00', '10,00'],
  ['ZZ EPSILON', '', '', '', '', '05/01/2027', '-10,00', '-10,00'],
  ['', '', '', '', '', '05/01/2027', '7,00', '7,00'],
  ['Total do fornecedor', '', '', '', '', '', '', '965,50'],
  ['', '', '', '', '', '', '1.082,50', '965,50'],
  [''],
];

describe('cabeçalho e colunas', () => {
  it('acha a linha dos títulos abaixo do nome do relatório', () => {
    expect(acharCabecalho(planilha)).toBe(2);
    expect(acharCabecalho([['ZZ', '20/12/2026', 10]])).toBe(-1);
    expect(acharCabecalho([['Contas por vencimento'], ['Nome', 'Vencimento', 'Saldo']])).toBe(1);
  });
  it('sugere as colunas pelos títulos, preferindo o saldo ao valor original', () => {
    expect(sugerirMapa(planilha[2], 'pagar')).toEqual({ nome: 0, doc: 1, numero: 2, parcela: 3, emissao: 4, vencimento: 5, valor: 7 });
  });
  it('no a receber o nome é o cliente, e não o fornecedor', () => {
    const m = sugerirMapa(['Nº da Nota', 'Cliente', 'Vcto', 'Vlr em aberto'], 'receber');
    expect(m).toEqual({ ...semMapa(), numero: 0, nome: 1, vencimento: 2, valor: 3 });
  });
});

describe('o que cada célula vale', () => {
  it('datas: número do Excel, dia/mês/ano e ano-mês-dia; dia que não existe não vale', () => {
    expect(lerDia(46381)).toBe('2026-12-25');
    expect(lerDia('5/1/27')).toBe('2027-01-05');
    expect(lerDia('2026-12-24 00:00:00')).toBe('2026-12-24');
    expect(lerDia('31/02/2027')).toBeNull();
    expect(lerDia('dezembro')).toBeNull();
    expect(lerDia(12)).toBeNull();
    expect(lerDia('05/01/1999')).toBeNull();
    expect(lerDia('')).toBeNull();
  });
  it('valores: texto brasileiro, número do Excel, negativo e o que não se entende', () => {
    expect(lerValorDaCelula('R$ 1.234,56')).toEqual({ vazio: false, valor: 1234.56 });
    expect(lerValorDaCelula(10.005000000001)).toEqual({ vazio: false, valor: 10.01 });
    expect(lerValorDaCelula('(10,00)')).toEqual({ vazio: false, valor: -10 });
    expect(lerValorDaCelula('10,00-')).toEqual({ vazio: false, valor: -10 });
    expect(lerValorDaCelula('1,234.56')).toEqual({ vazio: false, valor: null });
    expect(lerValorDaCelula('  ')).toEqual({ vazio: true, valor: null });
  });
  it('CNPJ que veio como número recupera o zero da frente; documento pela metade some', () => {
    expect(lerDocumento(1222333000181)).toBe('01222333000181');
    expect(lerDocumento('11.222.333/0001-81')).toBe('11222333000181');
    expect(lerDocumento('123456789-01')).toBe('12345678901');
    expect(lerDocumento('1234')).toBe('');
  });
  it('nota e parcela juntas ou separadas', () => {
    expect(lerNumeroEParcela('001234/2', '')).toEqual({ numero: '1234', parcela: 2, parcelaTexto: '2' });
    expect(lerNumeroEParcela('NF 88-02', '')).toEqual({ numero: '88', parcela: 2, parcelaTexto: '02' });
    expect(lerNumeroEParcela('1234', '1/3')).toEqual({ numero: '1234', parcela: 1, parcelaTexto: '1/3' });
    expect(lerNumeroEParcela('1234-2026', '')).toEqual({ numero: '12342026', parcela: null, parcelaTexto: '' });
    expect(lerNumeroEParcela('35261212345678000190550010000012341000012340', '')).toEqual({ numero: '', parcela: null, parcelaTexto: '' });
  });
});

describe('a planilha inteira', () => {
  const mapa = sugerirMapa(planilha[2], 'pagar');
  const lidas = montarLinhas(planilha, 2, mapa, HOJE);
  it('separa o que entra, o que vence antes do início e o que tem problema; total e linha em branco só são contados', () => {
    expect(lidas.ignoradas).toBe(2);
    expect(lidas.linhas.map(l => [l.linha, l.antes, l.problema !== ''])).toEqual([
      [4, false, false], [5, false, false], [6, true, false], [7, false, true], [8, false, true], [9, false, true],
    ]);
    expect(prontas(lidas.linhas).map(l => l.nome)).toEqual(['ZZ ALFA LTDA', 'ZZ BETA']);
  });
  it('leva ao banco só o que pode entrar, com o saldo (e não o valor original)', () => {
    expect(itensParaOBanco(lidas.linhas)).toEqual([
      { linha: 4, nome: 'ZZ ALFA LTDA', doc: '11222333000181', numero: '1234', parcela: 1, parcela_texto: '1/3', emissao: '2026-12-01', vencimento: '2026-12-20', valor: 900 },
      { linha: 5, nome: 'ZZ BETA', doc: '11222333000262', numero: '77', parcela: null, parcela_texto: '', emissao: '2026-12-01', vencimento: '2026-12-25', valor: 55.5 },
    ]);
  });
  it('o dia 01/12 entra; valor zero não', () => {
    const r = montarLinhas([['ZZ', '01/12/2026', '1,00'], ['ZZ', '02/12/2026', '0,00']], -1, { ...semMapa(), nome: 0, vencimento: 1, valor: 2 }, HOJE);
    expect(r.linhas.map(l => [l.antes, l.problema !== ''])).toEqual([[false, false], [false, true]]);
    expect(r.linhas[1].problema).toContain('zero');
  });
  it('diz o motivo de cada linha com problema', () => {
    expect(lidas.linhas[3].problema).toContain('31/02/2027');
    expect(lidas.linhas[4].problema).toContain('negativo');
    expect(lidas.linhas[5].problema).toBe('Sem o nome.');
  });
  it('a resposta do banco marca o que já existe; o resumo soma em centavos e o que pede atenção vem primeiro', () => {
    const c = lerConferencia({ ok: true, criadas: 1, repetidas: 1, linhas: [{ linha: 4, situacao: 'repetida', numero: 'TP-00001' }, { linha: 5, situacao: 'entra' }] });
    expect(c?.porLinha[4]).toEqual({ situacao: 'repetida', numero: 'TP-00001' });
    expect(situacaoNaTela(lidas.linhas[0], c)).toBe('repetida');
    expect(situacaoNaTela(lidas.linhas[0], null)).toBe('a_conferir');
    const r = resumoDaCarga(lidas.linhas, c);
    expect([r.entra, r.repetida, r.antes.n, r.problema.n]).toEqual([{ n: 1, centavos: 5550 }, { n: 1, centavos: 90000 }, 1, 3]);
    expect(emOrdemDeAtencao(lidas.linhas, c).map(l => l.linha)).toEqual([7, 8, 9, 4, 6, 5]);
  });
  it('resposta fora do formato é nulo, nunca "nada já existe"', () => {
    expect(lerConferencia(null)).toBeNull();
    expect(lerConferencia({ ok: true, criadas: 1, repetidas: 0 })).toBeNull();
    expect(lerConferencia({ ok: true, criadas: 1, repetidas: 0, linhas: [{ linha: 4, situacao: 'talvez' }] })).toBeNull();
  });
  it('só deixa conferir com empresa, colunas obrigatórias e ao menos uma linha boa', () => {
    expect(erroDaCarga(null, mapa, lidas, 'pagar')).toContain('empresa');
    expect(erroDaCarga('ACN', { ...mapa, valor: -1, nome: -1 }, lidas, 'receber')).toBe('Diga em que coluna está: Cliente, Valor em aberto.');
    expect(erroDaCarga('ACN', mapa, { linhas: lidas.linhas.slice(2), ignoradas: 0 }, 'pagar')).toContain('Nenhuma linha');
    expect(erroDaCarga('ACN', mapa, lidas, 'pagar')).toBe('');
    const muitas = { linhas: Array.from({ length: 2001 }, () => lidas.linhas[0]), ignoradas: 0 };
    expect(erroDaCarga('ACN', mapa, muitas, 'pagar')).toContain('no máximo 2000');
  });
  it('coluna sem título ganha a letra do Excel', () => {
    expect([0, 25, 26, 27].map(letraDaColuna)).toEqual(['A', 'Z', 'AA', 'AB']);
  });
});
