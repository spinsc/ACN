// Hora extra das demandas por pessoa (24/12/2026). Demandas inventadas; a conta de cada trecho foi feita à mão pela regra de 16/10 e 22/10/2026:
// começou entre 8:00 e 17:48 de segunda a sexta = hora útil; começou fora disso = o trecho inteiro é hora extra, até a pessoa parar ou até as 22:00.
import { describe, expect, it } from 'vitest';
import { diaDoTrecho, horaExtraPorPessoa, SEM_NOME, type TrabalhoComRelogio } from '../../HorasExtrasDasDemandas';
import type { Trecho } from '../../HorarioDemanda';

// relógio local, como a tela: 2026-12-14 é segunda-feira
const em = (dia: string, hora: string) => new Date(`${dia}T${hora}:00`).toISOString();
const trecho = (dia: string, de: string, ate: string | null, por?: string): Trecho => ({ de: em(dia, de), ate: ate ? em(dia, ate) : null, ...(por ? { por } : {}) });
const demanda = (id: string, trechos: Trecho[] | null, resto: Partial<TrabalhoComRelogio> = {}): TrabalhoComRelogio =>
  ({ id, titulo: `ZZ ${id}`, onde: 'Demanda · Engenharia', responsavel: 'ZZ Resp', data_inicio: em('2026-12-14', '08:00'), data_fim: null, trechos, ...resto });
const AGORA = new Date('2026-12-20T12:00:00');
const h = 3600000, min = 60000;

describe('hora extra por pessoa', () => {
  it('soma só o trecho que começou fora do expediente, por pessoa e do maior para o menor', () => {
    const r = horaExtraPorPessoa([
      demanda('a', [trecho('2026-12-14', '09:00', '12:00', 'ZZ Ana'), trecho('2026-12-14', '18:00', '19:30', 'ZZ Ana')]),
      demanda('b', [trecho('2026-12-15', '18:00', '22:00', 'ZZ Bia'), trecho('2026-12-16', '07:00', '08:30', 'ZZ Ana')]),
    ], '2026-12-01', '2026-12-31', AGORA);
    expect(r.map(p => [p.nome, p.ms])).toEqual([['ZZ Bia', 4 * h], ['ZZ Ana', 3 * h]]);
    expect(r[1].partes.map(x => [x.titulo, x.ms, x.dias])).toEqual([['ZZ a', 90 * min, ['2026-12-14']], ['ZZ b', 90 * min, ['2026-12-16']]]);
  });
  it('quem mudou de nome sai numa linha só, com o nome de hoje e o total inteiro', () => {
    const w = [demanda('a', [trecho('2026-12-14', '18:00', '19:00', 'ZZ Ana Antiga')]), demanda('b', [trecho('2026-12-15', '18:00', '20:00', 'ZZ Ana')])];
    const r = horaExtraPorPessoa(w, '2026-12-01', '2026-12-31', AGORA, new Map([['ZZ Ana Antiga', 'ZZ Ana']]));
    expect(r.map(p => [p.nome, p.ms, p.partes.length])).toEqual([['ZZ Ana', 3 * h, 2]]);
    expect(horaExtraPorPessoa(w, '2026-12-01', '2026-12-31', AGORA).length).toBe(2);   // sem saber o nome de hoje, ficam como estão escritos
  });
  it('empate sai na ordem do nome', () => {
    const t = (por: string) => [trecho('2026-12-14', '18:00', '19:00', por)];
    expect(horaExtraPorPessoa([demanda('a', t('ZZ Bia')), demanda('b', t('ZZ Ana'))], '2026-12-01', '2026-12-31', AGORA).map(p => p.nome)).toEqual(['ZZ Ana', 'ZZ Bia']);
  });
  it('fim de semana é todo extra e o trecho esquecido aberto para às 22:00', () => {
    const r = horaExtraPorPessoa([demanda('a', [trecho('2026-12-19', '20:00', null, 'ZZ Ana')])], '2026-12-01', '2026-12-31', AGORA);
    expect(r).toHaveLength(1);
    expect(r[0].ms).toBe(2 * h);
  });
  it('só hora útil não põe ninguém na lista', () => {
    expect(horaExtraPorPessoa([demanda('a', [trecho('2026-12-14', '09:00', '17:00', 'ZZ Ana')]), demanda('b', null)], '2026-12-01', '2026-12-31', AGORA)).toEqual([]);
  });
  it('os dois dias do período valem e o que está fora não conta', () => {
    const t = [trecho('2026-12-13', '10:00', '11:00', 'ZZ Ana'), trecho('2026-12-14', '18:00', '19:00', 'ZZ Ana'), trecho('2026-12-15', '18:00', '19:00', 'ZZ Ana'), trecho('2026-12-16', '18:00', '19:00', 'ZZ Ana')];
    const r = horaExtraPorPessoa([demanda('a', t)], '2026-12-14', '2026-12-15', AGORA);
    expect(r[0].ms).toBe(2 * h);
    expect(r[0].partes[0].dias).toEqual(['2026-12-14', '2026-12-15']);
  });
  it('sem o nome no trecho vale o responsável; sem nenhum dos dois, diz que não sabe quem foi', () => {
    const t = [trecho('2026-12-14', '18:00', '19:00')];
    expect(horaExtraPorPessoa([demanda('a', t)], '2026-12-01', '2026-12-31', AGORA)[0].nome).toBe('ZZ Resp');
    expect(horaExtraPorPessoa([demanda('a', t, { responsavel: null })], '2026-12-01', '2026-12-31', AGORA)[0].nome).toBe(SEM_NOME);
  });
  it('o mesmo código em lugares diferentes não se junta', () => {
    const t = [trecho('2026-12-14', '18:00', '19:00', 'ZZ Ana')];
    expect(horaExtraPorPessoa([demanda('a', t), demanda('a', t, { onde: 'Desenvolvimento' })], '2026-12-01', '2026-12-31', AGORA)[0].partes).toHaveLength(2);
  });
  it('o trecho conta no dia em que começou, no relógio da tela', () => expect(diaDoTrecho(trecho('2026-12-14', '21:30', '22:00'))).toBe('2026-12-14'));
});
