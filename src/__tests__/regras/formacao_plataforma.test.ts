// A plataforma da formação de preços não se perde ao salvar (24/12/2026). Plataformas inventadas.
import { describe, expect, it } from 'vitest';
import { motivoQueNaoGeraPdf, plataformaDoRascunho, plataformaEscolhida, plataformaNaoMostrada, plataformasParaEscolher, rotuloDaPlataforma } from '../../FormacaoPlataforma';
import type { PlataformaDaFormacao } from '../../FormacaoTipos';

const plat = (id: string, nome: string, resto: Partial<PlataformaDaFormacao> = {}) => ({ id, nome, ativo: true, desconto_pct: 0, retencao_pct: 0, ...resto }) as PlataformaDaFormacao;
const LISTA = [plat('a', 'Alfa', { desconto_pct: 5 }), plat('b', 'Beta', { ativo: false, desconto_pct: 2.5, retencao_pct: 6 }), plat('c', 'Gama')];

describe('a plataforma da formação', () => {
  it('acha a escolhida mesmo desativada, para o desconto e a retenção continuarem na conta', () => {
    expect(plataformaEscolhida(LISTA, 'b')?.nome).toBe('Beta');
    expect(plataformaEscolhida(LISTA, 'a')?.nome).toBe('Alfa');
  });
  it('sem código, sem lista ou com código que não existe não inventa plataforma', () => {
    expect(plataformaEscolhida(LISTA, null)).toBeNull();
    expect(plataformaEscolhida([], 'a')).toBeNull();
    expect(plataformaEscolhida(LISTA, 'z')).toBeNull();
  });
  it('a lista de escolha traz as ativas e só a desativada que é da própria formação', () => {
    expect(plataformasParaEscolher(LISTA, null, null).map(p => p.id)).toEqual(['a', 'c']);
    expect(plataformasParaEscolher(LISTA, 'b', null).map(p => p.id)).toEqual(['a', 'b', 'c']);
  });
  it('trocou a desativada por outra: ela segue na lista porque é a que está gravada', () => {
    expect(plataformasParaEscolher(LISTA, 'a', 'b').map(p => p.id)).toEqual(['a', 'b', 'c']);
  });
  it('o texto da opção diz o desconto, a retenção e que está desativada', () => {
    expect(rotuloDaPlataforma(LISTA[0])).toBe('Alfa (desc: 5%)');
    expect(rotuloDaPlataforma(LISTA[1])).toBe('Beta (desc: 2.5%) (ret: 6%) (desativada)');
    expect(rotuloDaPlataforma(LISTA[2])).toBe('Gama');
  });
  it('só diz que a plataforma não existe mais depois de ler a lista', () => {
    expect(plataformaNaoMostrada([], 'a', false)).toBe(false);
    expect(plataformaNaoMostrada(LISTA, 'z', true)).toBe(true);
    expect(plataformaNaoMostrada(LISTA, 'b', true)).toBe(false);
    expect(plataformaNaoMostrada(LISTA, null, true)).toBe(false);
  });
  it('rascunho antigo sem plataforma não apaga a que está gravada, e avisa; o novo vale como está', () => {
    expect(plataformaDoRascunho(null, false, 'b')).toEqual({ id: 'b', mantida: true });
    expect(plataformaDoRascunho(undefined, false, 'b')).toEqual({ id: 'b', mantida: true });
    expect(plataformaDoRascunho(null, true, 'b')).toEqual({ id: null, mantida: false });      // "Sem Plataforma" escolhido por alguém
    expect(plataformaDoRascunho('a', false, 'b')).toEqual({ id: 'a', mantida: false });
    expect(plataformaDoRascunho('a', true, 'b')).toEqual({ id: 'a', mantida: false });
    expect(plataformaDoRascunho(null, false, null)).toEqual({ id: null, mantida: false });    // formação que nunca teve plataforma
  });
  it('o PDF não sai sem o desconto e a retenção da plataforma da formação', () => {
    expect(motivoQueNaoGeraPdf(LISTA, null, false)).toBe('');
    expect(motivoQueNaoGeraPdf(LISTA, 'b', true)).toBe('');
    expect(motivoQueNaoGeraPdf([], 'a', false)).toMatch(/ainda não foi lida/);
    expect(motivoQueNaoGeraPdf(LISTA, 'z', true)).toMatch(/não existe mais no cadastro/);
  });
});
