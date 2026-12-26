// Vistorias de pátio no visual novo (etapa 13): grupos, filtros, busca e ordem da lista. Dados inventados, contas feitas à mão.
import { describe, expect, it } from 'vitest';
import { estaAtrasada, grupoDaVistoria, grupoNaLista, gruposDaLista, ordenarDaLista, passaNaBusca, passaNoFiltro, situacaoDaVistoria, type Vistoria } from '../../VistoriasRegras';

const HOJE = '2026-12-25';
const v = (id: string, status: string | null, previsao: string | null, mais: Partial<Vistoria> = {}) => ({ id, status, previsao_retorno: previsao, ...mais }) as Vistoria;

describe('vistorias de pátio', () => {
  it('atrasada só depois do dia previsto; o próprio dia ainda está no prazo; quem voltou nunca atrasa', () => {
    expect(estaAtrasada(v('a', 'Saiu', '2026-12-24'), HOJE)).toBe(true);
    expect(estaAtrasada(v('a', 'Saiu', '2026-12-25'), HOJE)).toBe(false);
    expect(estaAtrasada(v('a', 'Saiu', null), HOJE)).toBe(false);
    expect(estaAtrasada(v('a', 'Retornou', '2026-12-01'), HOJE)).toBe(false);
  });
  it('cada vistoria cai num grupo só', () => {
    expect([v('a', 'Saiu', '2026-12-01'), v('b', 'Saiu', HOJE), v('c', 'Saiu', '2026-12-26'), v('d', 'Saiu', null), v('e', 'Retornou', '2026-12-01'), v('f', null, null)].map(x => grupoDaVistoria(x, HOJE)))
      .toEqual(['atrasada', 'hoje', 'campo', 'sem', 'voltou', 'sem']);
    expect(situacaoDaVistoria(v('a', 'Saiu', '2026-12-01'), HOJE)).toEqual({ tom: 'ruim', texto: 'Retorno atrasado' });
    expect(situacaoDaVistoria(v('a', 'Saiu', '2027-01-05'), HOJE)).toEqual({ tom: 'neutro', texto: 'Saiu' });
  });
  it('os retornados começam recolhidos, menos na busca', () => {
    expect(gruposDaLista(false).find(g => g.id === 'voltou')?.fechado).toBe(true);
    expect(gruposDaLista(true).find(g => g.id === 'voltou-achados')?.fechado).toBe(false);
    for (const abrir of [true, false]) expect(gruposDaLista(abrir).some(g => g.id === grupoNaLista(v('a', 'Retornou', null), HOJE, abrir))).toBe(true);
  });
  it('os filtros: sem situação conta como em campo, como sempre foi', () => {
    const l = [v('a', 'Saiu', '2026-12-01'), v('b', null, null), v('c', 'Retornou', null)], quais = (f: string) => l.filter(x => passaNoFiltro(x, f, HOJE)).map(x => x.id).join('');
    expect([quais('todas'), quais('campo'), quais('atrasadas'), quais('retornadas')]).toEqual(['abc', 'ab', 'a', 'c']);
  });
  it('a busca olha placa, destino, documento e observação, sem acento', () => {
    const x = v('a', 'Saiu', null, { veiculo_placa: 'ABC1D23', destino: 'Lavação Inventada', numero_documento: '1230', observacoes: 'riscado' });
    expect(['abc1d', 'lavacao', '1230', 'riscado', ''].every(b => passaNaBusca(x, b))).toBe(true);
    expect(passaNaBusca(x, 'funilaria')).toBe(false);
  });
  it('quem devia voltar primeiro vem primeiro; os retornados ficam na ordem da leitura', () => {
    const l = [v('r2', 'Retornou', '2026-01-01'), v('c', 'Saiu', '2026-12-30'), v('s', 'Saiu', null), v('a', 'Saiu', '2026-12-10'), v('r1', 'Retornou', '2025-01-01')];
    expect(ordenarDaLista(l).map(x => x.id)).toEqual(['a', 'c', 'r2', 's', 'r1']);
  });
});
