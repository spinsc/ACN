// Etapa 4 do visual novo: a lista de itens sob controle (EstoqueLista.ts). Dados inventados.
import { describe, expect, it } from 'vitest';
import { cortarGrupos, ehVisaoDoEstoque, pedeReposicao, rotuloDoGrupo, tomDaSituacao, visaoDoComparado } from '../../EstoqueLista';

describe('lista do estoque', () => {
  const grupos = [{ id: 'a', nome: 'Parafusos', itens: [1, 2, 3] }, { id: 'b', nome: 'Fios', itens: [4, 5] }, { id: 'c', nome: 'Sem categoria', itens: [6] }];

  it('corta no limite, na ordem dos grupos, e some com o grupo que não coube', () => {
    expect(cortarGrupos(grupos, 4).map(g => [g.id, g.mostrar])).toEqual([['a', [1, 2, 3]], ['b', [4]]]);
  });
  it('com folga mostra tudo, e o total de cada grupo não muda', () => {
    const r = cortarGrupos(grupos, 300);
    expect(r.flatMap(g => g.mostrar)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(r.map(g => g.itens.length)).toEqual([3, 2, 1]);
  });
  it('o nome do grupo diz quantos precisam de reposição e quantos são quando foi cortado', () => {
    expect(rotuloDoGrupo({ nome: 'Fios', itens: [4, 5], mostrar: [4, 5] }, 0)).toBe('Fios');
    expect(rotuloDoGrupo({ nome: 'Fios', itens: [4, 5], mostrar: [4, 5] }, 1)).toBe('Fios (1 precisa de reposição)');
    expect(rotuloDoGrupo({ nome: 'Fios', itens: [4, 5], mostrar: [4] }, 2)).toBe('Fios (2 precisam de reposição; 2 ao todo, na tela)');
  });
  it('negativo e zerado são alerta, abaixo do mínimo é atenção; os três pedem reposição', () => {
    expect(['negativo', 'zerado', 'abaixo', 'ok'].map(tomDaSituacao)).toEqual(['ruim', 'ruim', 'atencao', 'bom']);
    expect(['negativo', 'zerado', 'abaixo', 'ok'].map(pedeReposicao)).toEqual([true, true, true, false]);
  });
  it('o comparado só tem lista e tabela', () => {
    expect((['lista', 'tabela', 'movimentos'] as const).map(visaoDoComparado)).toEqual(['lista', 'tabela', 'lista']);
    expect(ehVisaoDoEstoque('fechados')).toBe(false);
  });
});
