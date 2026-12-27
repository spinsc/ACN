// O Aprovar da comissão grava no mês do CÁLCULO, nunca no do filtro (RhComum.ts, 27/12/2026).
import { describe, it, expect } from 'vitest';
import { aprovadoComOutroValor, porQueOValorMudou, mesQueSeAprova, type CalculoDaComissao } from '../../RhComum';
import { montarModeloTecnicos } from '../../ComissaoDocumento';

const calculo: CalculoDaComissao = { mes: 11, ano: 2026, dataDe: '', dataAte: '', modoPeriodo: 'mes', modoFatura: 'faturada', filtroOrigem: 'todos' };

describe('o mês em que a comissão é aprovada', () => {
  it('é o mês e o ano do cálculo', () => { expect(mesQueSeAprova(calculo)).toEqual({ mes: 11, ano: 2026 }); });
  it('sem cálculo, por intervalo de datas ou com valores estimados não se aprova', () => {
    expect(mesQueSeAprova(null)).toBeNull();
    expect(mesQueSeAprova({ ...calculo, modoPeriodo: 'intervalo' })).toBeNull();
    expect(mesQueSeAprova({ ...calculo, modoFatura: 'a_faturar' })).toBeNull();
  });
});

// 27/12/2026: o aprovado não se recalcula. Uma nota lançada depois ou a equipe corrigida mudam a conta de hoje, e a tela e o PDF diziam "Aprovado por Fulano" ao lado do valor que ele não aprovou
describe('comissão aprovada com um valor e recalculada com outro', () => {
  it('só acusa quando há aprovação e o valor é mesmo outro', () => {
    expect(aprovadoComOutroValor({ total_comissao: 500 }, 620)).toBe(500);
    expect(aprovadoComOutroValor({ total_comissao: 0 }, 20)).toBe(0);
    expect(aprovadoComOutroValor({ total_comissao: 20.004 }, 20)).toBeNull();   // diferença de arredondamento
    expect(aprovadoComOutroValor({ total_comissao: null }, 20)).toBeNull();
    expect(aprovadoComOutroValor(undefined, 20)).toBeNull();
  });
  it('diz a causa certa: o cadastro que mudou de percentual não é "nota ou equipe"', () => {
    const hoje = { percentual: 3, incideEm: 'Mão de Obra' };
    expect(porQueOValorMudou({ percentual: 2, incide_em: 'Mão de Obra' }, hoje)).toBe('a regra no cadastro era 2% sobre Mão de Obra na aprovação e hoje é 3% sobre Mão de Obra');
    expect(porQueOValorMudou({ percentual: 3, incide_em: 'Faturamento' }, hoje)).toMatch(/era 3% sobre Faturamento/);
    expect(porQueOValorMudou({ percentual: 3, incide_em: 'Mão de Obra' }, hoje)).toMatch(/nota, OP, OS ou equipe/);
    expect(porQueOValorMudou({ percentual: null, incide_em: null }, hoje)).toMatch(/nota, OP, OS ou equipe/);   // fechamento sem a regra guardada: não se afirma que o cadastro mudou
  });
  it('o documento diz os dois valores, e nada a mais quando são iguais', () => {
    const tecnico = { tecnicoId: 't1', tecnicoNome: 'Ana Inventada', incideEm: 'Mão de Obra', percentual: 2, ops: [], oss: [], totalBase: 31000, totalComissao: 620 };
    const situacao = (total_comissao: number) => String(montarModeloTecnicos({ periodo: 'nov/2026', situacao: 'faturadas', origem: 'todas', tecnicos: [tecnico], aprovados: { t1: { aprovado_por: 'Rita Exemplo', aprovado_em: '2026-12-01T15:00:00Z', total_comissao } } }).resumo.body[0].at(-1)).replace(/\u00a0/g, ' ');
    expect(situacao(500)).toBe('Aprovado por Rita Exemplo em 01/12/2026 no valor de R$ 500,00 (a conta de hoje dá R$ 620,00)');
    expect(situacao(620)).toBe('Aprovado por Rita Exemplo em 01/12/2026');
  });
});
