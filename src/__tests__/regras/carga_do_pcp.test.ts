// PCP 6.4 (D15, 16/12/2026): a carga por semana, só contando. OPs inventadas; datas e contas feitas à mão. Hoje de referência: quarta-feira, 23/12/2026.
import { describe, expect, it } from 'vitest';
import { unidadesDaOp, segundaDaSemana, ultimasSemanas, contarPorSemana, tiposEncontrados, mediaDasSemanasFechadas, saldoDaSemana, textoDoNumero, primeiroDiaDaCarga, SEM_TIPO } from '../../CargaDoPcp';

const HOJE = '2026-12-23';   // quarta-feira; a semana em curso vai de 21/12 a 27/12
// instante UTC que cai no dia de Brasília pedido, ao meio-dia (longe da virada de dia)
const ao = (dia: string) => `${dia}T15:00:00Z`;

describe('unidadesDaOp', () => {
  it('a quantidade da OP; sem quantidade válida conta 1', () => {
    expect(unidadesDaOp(3)).toBe(3);
    expect(unidadesDaOp('4')).toBe(4);
    expect(unidadesDaOp(2.9)).toBe(2);
    for (const v of [0, -1, null, undefined, '', 'x', NaN]) expect(unidadesDaOp(v)).toBe(1);
  });
});

describe('segundaDaSemana', () => {
  it('cada dia da semana volta à segunda', () => {
    for (const d of ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']) expect(segundaDaSemana(d)).toBe('2026-12-21');
    expect(segundaDaSemana('2026-12-28')).toBe('2026-12-28');
  });
  it('atravessa o mês e o ano', () => {
    expect(segundaDaSemana('2027-01-01')).toBe('2026-12-28');   // sexta
    expect(segundaDaSemana('2026-03-01')).toBe('2026-02-23');   // domingo
  });
  it('texto que não é data devolve vazio', () => {
    expect(segundaDaSemana('')).toBe('');
    expect(segundaDaSemana('23/12/2026')).toBe('');
  });
});

describe('ultimasSemanas', () => {
  it('da mais antiga à atual; só a última está em curso', () => {
    const s = ultimasSemanas(HOJE, 3);
    expect(s.map((x) => x.inicio)).toEqual(['2026-12-07', '2026-12-14', '2026-12-21']);
    expect(s.map((x) => x.fim)).toEqual(['2026-12-13', '2026-12-20', '2026-12-27']);
    expect(s.map((x) => x.emCurso)).toEqual([false, false, true]);
    expect(s[2].rotulo).toBe('21/12 a 27/12');
  });
  it('quantidade inválida ou hoje inválido não inventa semana', () => {
    expect(ultimasSemanas(HOJE, 0)).toEqual([]);
    expect(ultimasSemanas('', 4)).toEqual([]);
  });
  it('o primeiro dia da leitura é o começo da primeira semana', () => {
    expect(primeiroDiaDaCarga(ultimasSemanas(HOJE, 12))).toBe('2026-10-05');
    expect(primeiroDiaDaCarga([])).toBe('');
  });
});

describe('contarPorSemana', () => {
  const semanas = ultimasSemanas(HOJE, 3);   // 07/12, 14/12 e 21/12
  const ops = [
    // chegou na semana de 07/12, foi ao kiting na de 14/12 e à produção na de 21/12
    { id: 'a', tipo_projeto: 'Adaptação', quantidade: 1, data_chegada_pcp: ao('2026-12-08'), pcp_kiting_em: ao('2026-12-15'), pcp_producao_em: ao('2026-12-22') },
    // lote com 3 unidades: chegou e saiu na mesma semana
    { id: 'b', tipo_projeto: 'Adaptação', quantidade: 3, data_chegada_pcp: ao('2026-12-15'), pcp_kiting_em: ao('2026-12-16'), pcp_producao_em: null },
    // rádio: só chegou
    { id: 'c', tipo_projeto: 'Rádio', quantidade: 2, data_chegada_pcp: ao('2026-12-22'), pcp_kiting_em: null, pcp_producao_em: null },
    // sem tipo, sem quantidade; chegou antes das semanas mostradas e saiu na primeira
    { id: 'd', tipo_projeto: null, quantidade: null, data_chegada_pcp: ao('2026-11-01'), pcp_kiting_em: ao('2026-12-07'), pcp_producao_em: null },
    // sem nenhuma data (OP que nasceu direto no Telecom): não conta em lugar nenhum
    { id: 'e', tipo_projeto: 'Rádio', quantidade: 1, data_chegada_pcp: null, pcp_kiting_em: null, pcp_producao_em: null },
  ];
  const linhas = contarPorSemana(ops, semanas);

  it('conta as chegadas de cada semana (OPs e unidades)', () => {
    expect(linhas.map((l) => [l.chegaram.ops, l.chegaram.unidades])).toEqual([[1, 1], [1, 3], [1, 2]]);
  });
  it('conta as liberações ao kiting de cada semana', () => {
    expect(linhas.map((l) => [l.liberadas.ops, l.liberadas.unidades])).toEqual([[1, 1], [2, 4], [0, 0]]);
  });
  it('conta as idas à produção', () => {
    expect(linhas.map((l) => l.naProducao.ops)).toEqual([0, 0, 1]);
  });
  it('quebra por tipo de projeto; sem tipo vira "Sem tipo"', () => {
    expect(linhas[0].liberadas.porTipo).toEqual({ [SEM_TIPO]: 1 });
    expect(linhas[1].liberadas.porTipo).toEqual({ Adaptação: 2 });
    expect(linhas[2].chegaram.porTipo).toEqual({ Rádio: 1 });
  });
  it('a data fora das semanas mostradas e a OP sem data não entram', () => {
    const total = linhas.reduce((s, l) => s + l.chegaram.ops + l.liberadas.ops + l.naProducao.ops, 0);
    expect(total).toBe(3 + 3 + 1);   // chegadas a, b, c; kiting a, b, d; produção a
  });
  it('o dia é o de Brasília: 23h de segunda em Brasília (02h de terça em UTC) é segunda', () => {
    const l = contarPorSemana([{ id: 'x', data_chegada_pcp: '2026-12-22T02:00:00Z' }], semanas);   // segunda 21/12 às 23h em Brasília
    expect(l[2].chegaram.ops).toBe(1);
    const domingo = contarPorSemana([{ id: 'y', data_chegada_pcp: '2026-12-21T02:00:00Z' }], semanas);   // domingo 20/12 às 23h em Brasília: semana de 14/12
    expect([domingo[1].chegaram.ops, domingo[2].chegaram.ops]).toEqual([1, 0]);
  });
  it('lista vazia ou nula', () => {
    expect(contarPorSemana([], semanas).every((l) => l.chegaram.ops === 0)).toBe(true);
    expect(contarPorSemana(null as unknown as [], semanas).length).toBe(3);
  });
  it('o saldo é chegaram menos liberadas ao kiting', () => {
    expect(linhas.map(saldoDaSemana)).toEqual([0, -1, 1]);
  });
});

describe('tiposEncontrados', () => {
  it('do que mais apareceu ao que menos, empate em ordem alfabética', () => {
    const semanas = ultimasSemanas(HOJE, 2);
    const ops = [
      { id: '1', tipo_projeto: 'Rádio', data_chegada_pcp: ao('2026-12-22') },
      { id: '2', tipo_projeto: 'Adaptação', data_chegada_pcp: ao('2026-12-22'), pcp_kiting_em: ao('2026-12-22') },
      { id: '3', tipo_projeto: 'Adaptação', data_chegada_pcp: ao('2026-12-15') },
      { id: '4', tipo_projeto: 'Zeta', data_chegada_pcp: ao('2026-12-15') },
      { id: '5', tipo_projeto: 'Zeta', data_chegada_pcp: ao('2026-12-15') },
      { id: '6', tipo_projeto: 'Zeta', data_chegada_pcp: ao('2026-12-22') },
      { id: '7', tipo_projeto: 'Zeta', data_chegada_pcp: ao('2026-12-22') },
      { id: '8', tipo_projeto: 'Beta', data_chegada_pcp: ao('2026-12-22') },
    ];
    // Zeta 4, Adaptação 3 (a chegada e a liberação de uma contam as duas), Beta 1 e Rádio 1 (empate: ordem alfabética)
    expect(tiposEncontrados(contarPorSemana(ops, semanas))).toEqual(['Zeta', 'Adaptação', 'Beta', 'Rádio']);
  });
  it('sem OPs devolve vazio', () => {
    expect(tiposEncontrados(contarPorSemana([], ultimasSemanas(HOJE, 2)))).toEqual([]);
  });
});

describe('mediaDasSemanasFechadas', () => {
  it('não conta a semana em curso', () => {
    const semanas = ultimasSemanas(HOJE, 3);
    const ops = [
      { id: '1', data_chegada_pcp: ao('2026-12-08'), pcp_kiting_em: ao('2026-12-09') },
      { id: '2', data_chegada_pcp: ao('2026-12-15') },
      { id: '3', data_chegada_pcp: ao('2026-12-15') },
      { id: '4', data_chegada_pcp: ao('2026-12-22') },   // semana em curso: fora da média
      { id: '5', data_chegada_pcp: ao('2026-12-22') },
    ];
    // duas semanas fechadas: chegaram 1 e 2 (média 1,5); liberadas 1 e 0 (média 0,5)
    expect(mediaDasSemanasFechadas(contarPorSemana(ops, semanas))).toEqual({ semanas: 2, chegam: 1.5, saemParaKiting: 0.5, vaoParaProducao: 0 });
  });
  it('sem semana fechada a média é zero', () => {
    expect(mediaDasSemanasFechadas(contarPorSemana([], ultimasSemanas(HOJE, 1)))).toEqual({ semanas: 0, chegam: 0, saemParaKiting: 0, vaoParaProducao: 0 });
  });
});

describe('textoDoNumero', () => {
  it('vírgula nos decimais, inteiro sem ela', () => {
    expect(textoDoNumero(1.5)).toBe('1,5');
    expect(textoDoNumero(4)).toBe('4');
    expect(textoDoNumero(0)).toBe('0');
  });
});
