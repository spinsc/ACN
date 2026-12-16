// Feriados e férias coletivas na conta de horas úteis (item 6.1 do PLANO_PCP.md, 15/12/2026). Conta feita à mão, datas inventadas de janeiro de 2030
// (1 = terça; 7 = segunda, 8 = terça, 9 = quarta, 11 = sexta, 12 = sábado, 14 = segunda, 18 = sexta, 21 = segunda). Dia útil = 9,75 h (8h às 17h45).
// Os casos são OS MESMOS de supabase/sql/horas_uteis_feriados_teste.sql: a função do banco e esta conta têm de dar o mesmo número.
import { afterEach, describe, expect, it } from 'vitest';
import { definirFeriadosDoRelogio, dentroDoExpediente, ehFeriadoDoRelogio, horasUteis } from '../../utils/horasUteis';
import { conjuntoDeDias } from '../../FeriadosPeriodo';
import { tempoDoPcp } from '../../RelogioDoPcp';

// Só o que o teste de fuso usa do Node (o tsconfig estrito do app não carrega os tipos do Node).
declare const process: { env: Record<string, string | undefined> };

const d = (dia: number, h: number, m = 0, mes = 0, ano = 2030) => new Date(ano, mes, dia, h, m, 0, 0);   // sempre pelo calendário local, como a conta

afterEach(() => definirFeriadosDoRelogio([]));

describe('horasUteis com feriados', () => {
  it('sem feriado a conta é a de sempre: segunda 8h até quarta 17h45 = 3 dias úteis = 29,25 h', () => {
    expect(horasUteis(d(7, 8), d(9, 17, 45))).toBe(29.25);
  });

  it('um feriado de um dia no meio (terça 8) tira o dia inteiro: sobram segunda e quarta = 19,5 h', () => {
    definirFeriadosDoRelogio(['2030-01-08']);
    expect(horasUteis(d(7, 8), d(9, 17, 45))).toBe(19.5);
  });

  it('começar dentro do feriado e terminar no dia útil seguinte conta só o dia útil: quarta 8h às 9h = 1 h', () => {
    definirFeriadosDoRelogio(['2030-01-08']);
    expect(horasUteis(d(8, 10), d(9, 9))).toBe(1);
  });

  it('o intervalo todo dentro do feriado vale zero', () => {
    definirFeriadosDoRelogio(['2030-01-08']);
    expect(horasUteis(d(8, 9), d(8, 16))).toBe(0);
  });

  it('feriado num sábado não tira nada (o fim de semana já não contava): sexta 16h até segunda 9h = 1,75 + 1 = 2,75 h', () => {
    definirFeriadosDoRelogio(['2030-01-12']);
    expect(horasUteis(d(11, 16), d(14, 9))).toBe(2.75);
  });

  it('férias coletivas (período de segunda 14 a sexta 18, as duas pontas contam): sexta 11 às 16h até segunda 21 às 9h = 1,75 + 1 = 2,75 h', () => {
    definirFeriadosDoRelogio(conjuntoDeDias([{ data: '2030-01-14', data_fim: '2030-01-18' }]));
    expect(horasUteis(d(11, 16), d(21, 9))).toBe(2.75);
    // as pontas do período não contam
    expect(horasUteis(d(14, 8), d(14, 17, 45)) + horasUteis(d(18, 8), d(18, 17, 45))).toBe(0);
    // o dia antes e o dia depois continuam úteis, inteiros
    expect(horasUteis(d(11, 8), d(11, 17, 45)) + horasUteis(d(21, 8), d(21, 17, 45))).toBe(19.5);
  });

  it('o Natal de 2026 (sexta): quinta 16h até segunda 9h = 1,75 + 1 = 2,75 h', () => {
    definirFeriadosDoRelogio(['2026-12-25']);
    expect(horasUteis(new Date(2026, 11, 24, 16), new Date(2026, 11, 28, 9))).toBe(2.75);
  });

  it('o que já era regra segue: nulo, invertido e igual valem zero', () => {
    definirFeriadosDoRelogio(['2030-01-09']);
    expect(horasUteis(null, d(9, 9))).toBe(0);
    expect(horasUteis(d(9, 9), null as unknown as Date)).toBe(0);
    expect(horasUteis(d(9, 10), d(9, 9))).toBe(0);
    expect(horasUteis(d(9, 10), d(9, 10))).toBe(0);
  });

  it('trocar a lista substitui a anterior (não soma): quem tirou um feriado do cadastro volta a ter o dia útil', () => {
    definirFeriadosDoRelogio(['2030-01-08']);
    definirFeriadosDoRelogio(['2030-01-09']);
    expect(horasUteis(d(8, 8), d(8, 17, 45))).toBe(9.75);
    expect(horasUteis(d(9, 8), d(9, 17, 45))).toBe(0);
  });
});

describe('o dia do feriado é o do calendário local, não o de Londres', () => {
  // Num fuso adiantado (Tóquio) a meia-noite local ainda é o dia anterior em UTC: com `toISOString` o feriado cairia no dia errado. Aqui o computador é de Brasília (UTC−3), onde isso nunca aparece,
  // então o teste força outro fuso (o Node aceita trocar `TZ` em tempo de execução) e devolve o de antes no fim.
  it('em Tóquio, o feriado de 08/01 tira o dia 08 inteiro (e só ele): 19,5 h entre a segunda 7 e a quarta 9', () => {
    const antes = process.env.TZ;
    process.env.TZ = 'Asia/Tokyo';
    try {
      expect(new Date(2030, 0, 8, 0, 0).getTimezoneOffset()).toBe(-540);   // o fuso mudou mesmo (senão o teste não prova nada)
      definirFeriadosDoRelogio(['2030-01-08']);
      expect(ehFeriadoDoRelogio(new Date(2030, 0, 8, 0, 0))).toBe(true);
      expect(ehFeriadoDoRelogio(new Date(2030, 0, 7, 23, 59))).toBe(false);
      expect(horasUteis(d(7, 8), d(9, 17, 45))).toBe(19.5);
    } finally {
      if (antes === undefined) delete process.env.TZ; else process.env.TZ = antes;
    }
  });
});

describe('dentroDoExpediente e feriado', () => {
  it('terça 10h é expediente; no feriado da terça não é; quarta 10h continua sendo', () => {
    expect(dentroDoExpediente(d(8, 10))).toBe(true);
    definirFeriadosDoRelogio(['2030-01-08']);
    expect(ehFeriadoDoRelogio(d(8, 10))).toBe(true);
    expect(dentroDoExpediente(d(8, 10))).toBe(false);
    expect(dentroDoExpediente(d(9, 10))).toBe(true);
  });
});

describe('o relógio do PCP com feriado', () => {
  it('a OP que chegou na segunda 8h e está agora na quarta 17h45, com a terça de feriado, tem 19,5 h de PCP (e 29,25 h sem o feriado)', () => {
    const op = { opl: 'ZZ1', status_geral: 'Em Espera PCP', data_chegada_pcp: d(7, 8).toISOString(), almox_horas_na_fila: 0 };
    expect(tempoDoPcp(op, d(9, 17, 45))).toBe(29.25);
    definirFeriadosDoRelogio(['2030-01-08']);
    expect(tempoDoPcp(op, d(9, 17, 45))).toBe(19.5);
  });
});
