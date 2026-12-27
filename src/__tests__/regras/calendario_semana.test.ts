// A visão Semana do Calendário: nada pode sumir nem ficar escondido atrás de outro. Dados inventados.
import { describe, expect, it } from 'vitest';
import { cabeNaGrade, ladoALado } from '../../CalendarioRegras';

const ev = (id: string, h: number, m = 0) => ({ id, horaOrdem: h * 60 + m });
const mapa = (l: ReturnType<typeof ladoALado<ReturnType<typeof ev>>>) => Object.fromEntries(l.map(x => [x.ev.id, `${x.faixa}/${x.faixas}`]));

describe('Calendário, visão Semana', () => {
  it('a grade vai das 6h até antes das 21h', () => {
    expect([[5, 59], [6, 0], [20, 59], [21, 0]].map(([h, m]) => cabeNaGrade(h * 60 + m))).toEqual([false, true, true, false]);
  });
  it('horários distantes ocupam a coluna inteira', () => {
    expect(mapa(ladoALado([ev('b', 11), ev('a', 9)]))).toEqual({ a: '0/1', b: '0/1' });
  });
  it('três no mesmo horário ficam lado a lado, sem perder nenhum', () => {
    expect(mapa(ladoALado([ev('a', 9), ev('b', 9), ev('c', 9)]))).toEqual({ a: '0/3', b: '1/3', c: '2/3' });
  });
  it('quem encosta em cadeia divide o mesmo grupo e reaproveita a faixa que ficou livre', () => {
    expect(mapa(ladoALado([ev('a', 9), ev('b', 9, 30), ev('c', 10), ev('d', 12)]))).toEqual({ a: '0/2', b: '1/2', c: '0/2', d: '0/1' });
  });
  it('sem evento, sem faixa', () => { expect(ladoALado([])).toEqual([]); });
});
