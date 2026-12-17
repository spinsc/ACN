import { describe, it, expect } from 'vitest';
import { conferirBomComEstrutura, bloqueiosDaBom, avisosDaBom, quantidadeValida, fraseDosBloqueios } from '../../FaltasDaBom';

// Material calculado da sirene (pai P1) e do amplificador (pai P2); o parafuso vai nos dois.
const CALC = [
  { item_id: 'paraf', nome: 'ZZ PARAFUSO', quantidade: 4, pai_item_id: 'P1' },
  { item_id: 'sup', nome: 'ZZ SUPORTE', quantidade: 1, pai_item_id: 'P1' },
  { item_id: 'paraf', nome: 'ZZ PARAFUSO', quantidade: 2, pai_item_id: 'P2' },
];
const somar = (bom: { quantidade?: unknown }[]) => bom.reduce((n, l) => n + Number(l.quantidade), 0);

describe('2.1: conferir a BOM com a estrutura não dobra', () => {
  it('BOM vazia: entra tudo', () => {
    const r = conferirBomComEstrutura([], CALC);
    expect(somar(r.faltam)).toBe(7);
    expect(r.cobertas).toBe(0);
    expect(r.aMais).toEqual([]);
  });

  it('jogar duas vezes: na segunda não entra nada', () => {
    const primeira = conferirBomComEstrutura([], CALC).faltam;
    const r = conferirBomComEstrutura(primeira, CALC);
    expect(r.faltam).toEqual([]);
    expect(r.cobertas).toBe(3);
  });

  it('entra só o que falta, sob o pai certo', () => {
    const r = conferirBomComEstrutura([{ item_id: 'paraf', nome: 'ZZ PARAFUSO', quantidade: 3, pai_item_id: 'P1' }], CALC);
    expect(r.faltam.map((l) => [l.item_id, l.pai_item_id, l.quantidade])).toEqual([['paraf', 'P1', 1], ['sup', 'P1', 1], ['paraf', 'P2', 2]]);
  });

  it('BOM antiga sem pai conta pelo item', () => {
    const r = conferirBomComEstrutura([{ item_id: 'paraf', nome: 'ZZ PARAFUSO', quantidade: 6 }, { item_id: 'sup', nome: 'ZZ SUPORTE', quantidade: 1 }], CALC);
    expect(r.faltam).toEqual([]);
    expect(r.aMais).toEqual([]);
  });

  it('a linha do item VENDIDO não vale como material de instalação', () => {
    const r = conferirBomComEstrutura([{ item_id: 'sup', nome: 'ZZ SUPORTE', quantidade: 1 }], CALC, [], ['sup']);
    expect(r.faltam.map((l) => l.item_id)).toContain('sup');
    expect(r.aMais).toEqual([]);
  });

  it('quantidade dobrada aparece como "a mais", e nada é tirado sozinho', () => {
    const r = conferirBomComEstrutura([{ item_id: 'paraf', nome: 'ZZ PARAFUSO', quantidade: 8, pai_item_id: 'P1' }], CALC);
    expect(r.faltam.map((l) => l.item_id)).toEqual(['sup']);   // o total (8) já cobre os dois pais (6): acrescentar dobraria
    expect(r.aMais).toEqual([{ nome: 'ZZ PARAFUSO', excesso: 2 }]);
  });

  it('a linha que já está sob um pai serve primeiro a esse pai', () => {
    const r = conferirBomComEstrutura([{ item_id: 'paraf', nome: 'ZZ PARAFUSO', quantidade: 2, pai_item_id: 'P2' }], CALC);
    expect(r.faltam.map((l) => [l.item_id, l.pai_item_id, l.quantidade])).toEqual([['paraf', 'P1', 4], ['sup', 'P1', 1]]);
  });

  it('o que não é da estrutura (um cabo digitado à mão) não aparece como "a mais"', () => {
    const r = conferirBomComEstrutura([...CALC, { item_id: 'cabo', nome: 'ZZ CABO', quantidade: 5 }], CALC);
    expect(r.faltam).toEqual([]);
    expect(r.aMais).toEqual([]);
  });

  it('o Conjunto Elétrico não entra na conta', () => {
    const r = conferirBomComEstrutura([{ item_id: 'conj', nome: 'CONJUNTO', quantidade: 1 }], [...CALC, { item_id: 'conj', nome: 'CONJUNTO', quantidade: 1 }], ['conj']);
    expect(somar(r.faltam)).toBe(7);
  });
});

describe('2.2: a porteira', () => {
  const ok = { item_id: 'a', nome: 'ZZ CABO', quantidade: 2 };
  const tipos = (l: unknown[], o = {}) => bloqueiosDaBom(l as never, o).map((b) => b.tipo);

  it('BOM boa passa', () => expect(tipos([ok])).toEqual([]));
  it('vazia barra', () => {
    expect(tipos([])).toEqual(['vazia']);
    expect(tipos([{ nome: '  ', quantidade: 1 }])).toEqual(['vazia']);
  });
  it('quantidade em branco, zero, negativa ou texto barra', () => {
    for (const q of ['', 0, '0', -1, 'abc', null]) expect(tipos([{ ...ok, quantidade: q }]), String(q)).toEqual(['quantidade']);
    expect(quantidadeValida('1,5')).toBe(true);
    expect(quantidadeValida(0.5)).toBe(true);
  });
  it('item desativado e Conjunto como linha barram', () => {
    expect(tipos([ok], { desativados: new Set(['a']) })).toEqual(['desativado']);
    expect(tipos([ok], { idsConjunto: ['a'] })).toEqual(['conjunto']);
  });
  it('a frase diz o que acertar', () => {
    expect(fraseDosBloqueios('salvar a BOM', bloqueiosDaBom([{ ...ok, quantidade: 0 }]))).toBe('Não foi possível salvar a BOM. Falta acertar:\n• quantidade em branco ou zero: ZZ CABO');
  });
  it('pergunta, chicote, item nunca adaptado, sem veículo e sem código só avisam', () => {
    const a = avisosDaBom([ok, { nome: 'ZZ SEM CADASTRO', quantidade: 1 }], { pendentes: 2, semRegra: 1, nunca: 3, semVeiculo: true });
    expect(a).toHaveLength(5);
    expect(a[a.length - 1]).toBe('item sem código do cadastro: ZZ SEM CADASTRO');
    expect(avisosDaBom([ok], {})).toEqual([]);
  });
  it('2.3: material calculado fora da BOM avisa o que falta, e some quando ela tem tudo', () => {
    const calculado = { linhas: CALC, idsConj: [], vendidosIds: [] };
    expect(avisosDaBom([ok], { calculado })).toEqual(['material calculado fora da BOM (3): ZZ PARAFUSO, ZZ SUPORTE, ZZ PARAFUSO — use "Jogar na BOM"']);
    expect(avisosDaBom(CALC, { calculado })).toEqual([]);
    // só o que falta entra na conta: 6 parafusos cobrem os dois pais
    expect(avisosDaBom([{ item_id: 'paraf', nome: 'ZZ PARAFUSO', quantidade: 6 }], { calculado })).toEqual(['material calculado fora da BOM (1): ZZ SUPORTE — use "Jogar na BOM"']);
    expect(avisosDaBom([ok], { calculado: { linhas: [], idsConj: [], vendidosIds: [] } })).toEqual([]);
  });
});
