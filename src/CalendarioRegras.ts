// CALENDÁRIO — a conta da visão Semana (etapa 25 do visual novo, 27/12/2026), sem tela e sem banco. Teste: src/__tests__/regras/calendario_semana.test.ts
/** As horas que a grade da semana mostra: das 6h às 20h (a última linha vai até as 21h). */
export const HORAS_GRID = Array.from({ length: 15 }, (_, i) => i + 6);

/** `horaOrdem` em minutos do dia. Fora da grade (madrugada, ou das 21h em diante) o evento vai para a linha de cima, com a hora escrita: antes ele simplesmente não aparecia na semana. */
export const cabeNaGrade = (minutos: number): boolean => minutos >= HORAS_GRID[0] * 60 && minutos < (HORAS_GRID[HORAS_GRID.length - 1] + 1) * 60;

/** Quanto tempo da grade o desenho de um evento ocupa: dois mais próximos do que isto ficariam um por cima do outro. */
export const MINUTOS_DO_DESENHO = 45;

/** Lado a lado o que cairia um por cima do outro: para cada evento, a faixa dele e em quantas faixas o grupo se divide. */
export function ladoALado<T extends { horaOrdem: number }>(eventos: T[]): { ev: T; faixa: number; faixas: number }[] {
  const saida: { ev: T; faixa: number; faixas: number }[] = [];
  let grupo: typeof saida = [], fins: number[] = [];
  const fechar = () => { grupo.forEach(g => { g.faixas = fins.length; }); saida.push(...grupo); grupo = []; fins = []; };
  for (const ev of [...eventos].sort((a, b) => a.horaOrdem - b.horaOrdem)) {
    if (grupo.length && fins.every(f => f <= ev.horaOrdem)) fechar();
    let faixa = fins.findIndex(f => f <= ev.horaOrdem);
    if (faixa < 0) faixa = fins.length;
    fins[faixa] = ev.horaOrdem + MINUTOS_DO_DESENHO;
    grupo.push({ ev, faixa, faixas: 1 });
  }
  fechar();
  return saida;
}
