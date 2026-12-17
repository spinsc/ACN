import { describe, it, expect } from 'vitest';
import { indiceDoCodigo, pareceCodigo, moverMarcado, linhaIntocada, depoisDaQuantidade } from '../../BomTeclado';

const lista = [
  { tipo: 'item', codigo: '1330', nome: 'ZZ CABO' },
  { tipo: 'item', codigo: '33', nome: 'ZZ TERMINAL' },
  { tipo: 'produto', codigo: '33', nome: 'ZZ KIT' },
];

describe('PCP 2.4: o teclado da BOM', () => {
  it('o Enter só pega sozinho o código EXATO (33 não é 1330)', () => {
    expect(indiceDoCodigo(lista, '33')).toBe(1);
    expect(indiceDoCodigo(lista, ' 33 ')).toBe(1);
    expect(indiceDoCodigo(lista, '133')).toBe(-1);
    expect(indiceDoCodigo(lista, 'zz terminal')).toBe(-1);
    expect(indiceDoCodigo(lista, '')).toBe(-1);
  });
  it('dois itens com o mesmo código não se adivinham', () => {
    expect(indiceDoCodigo([{ tipo: 'item', codigo: '7' }, { tipo: 'item', codigo: '7' }], '7')).toBe(-1);
  });
  it('só pede o código exato quando o texto tem cara de código', () => {
    expect(pareceCodigo('33')).toBe(true);
    expect(pareceCodigo('DES0012')).toBe(true);
    expect(pareceCodigo('parafuso 4 mm')).toBe(false);
    expect(pareceCodigo('sirene')).toBe(false);
  });
  it('as setas dão a volta e sem nada marcado vão à ponta certa', () => {
    expect(moverMarcado(-1, 3, 1)).toBe(0);
    expect(moverMarcado(-1, 3, -1)).toBe(2);
    expect(moverMarcado(2, 3, 1)).toBe(0);
    expect(moverMarcado(0, 3, -1)).toBe(2);
    expect(moverMarcado(0, 0, 1)).toBe(-1);
  });
  it('linha em branco sai sem perguntar; com nome, código, descrição ou item, pergunta', () => {
    expect(linhaIntocada({ nome: '', quantidade: 1 } as never)).toBe(true);
    expect(linhaIntocada({ nome: '  ' })).toBe(true);
    expect(linhaIntocada({ nome: 'ZZ' })).toBe(false);
    expect(linhaIntocada({ nome: '', descricao: 'ZZ' })).toBe(false);
    expect(linhaIntocada({ nome: '', codigo: '33' })).toBe(false);
    expect(linhaIntocada({ nome: '', item_id: 'x' })).toBe(false);
  });
  it('Enter na quantidade: vai à de baixo, ou à busca da linha em branco, ou abre uma nova', () => {
    const l = [{ nome: 'A' }, { nome: 'B' }, { nome: '' }];
    expect(depoisDaQuantidade([0, 1, 2], 0, l)).toEqual({ tipo: 'linha', indice: 1, campo: 'qtd' });
    expect(depoisDaQuantidade([0, 1, 2], 1, l)).toEqual({ tipo: 'linha', indice: 2, campo: 'busca' });
    expect(depoisDaQuantidade([0, 1], 1, l.slice(0, 2))).toEqual({ tipo: 'nova' });
    expect(depoisDaQuantidade([0], 0, [{ nome: '' }])).toEqual({ tipo: 'nada' });
  });
  it('em árvore a linha "de baixo" é a da tela, não a da lista', () => {
    // na tela: 1 (pai), 0 (filha)
    const l = [{ nome: 'FILHA' }, { nome: 'PAI' }];
    expect(depoisDaQuantidade([1, 0], 1, l)).toEqual({ tipo: 'linha', indice: 0, campo: 'qtd' });
    expect(depoisDaQuantidade([1, 0], 0, l)).toEqual({ tipo: 'nova' });
  });
});
