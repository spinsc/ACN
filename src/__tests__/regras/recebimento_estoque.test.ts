import { describe, it, expect } from 'vitest';
import { linhasDaEntrada, resolver, erroDaEntrada, paraOBanco, vaiEntrar, textoDaEntrada, lerFator } from '../../RecebimentoEstoque';

const lista = [{ indice: 0, nome: 'Parafuso', itemId: 'p', recebido: 2 }, { indice: 1, nome: 'Serviço', itemId: null, recebido: 1 }, { indice: 2, nome: 'Não veio', itemId: 'x', recebido: 0 }];
const linhas = linhasDaEntrada({ itens: lista, dosLotes: new Map([[0, 1]]), semLista: null, itemDaReposicao: null });

describe('a compra recebida entra no saldo', () => {
  it('soma os lotes ao que chega agora e deixa de fora o que não veio', () => {
    expect(linhas.map((l) => [l.indice, l.totalCompra])).toEqual([[0, 3], [1, 1]]);
  });
  it('pede o item (ou "não é de estoque") e converte a unidade', () => {
    const r = resolver(linhas, '', [], new Map([['p', 100]]), {});
    expect(erroDaEntrada(r)).toContain('Serviço');
    const ok = resolver(linhas, '', [], new Map([['p', 100]]), { 1: { fora: true } });
    expect(erroDaEntrada(ok)).toBe('');
    expect(vaiEntrar(ok[0])).toBe(300);
    expect(paraOBanco(ok)).toEqual([{ indice: 0, item_id: 'p', total_compra: 3, fator: 100 }, { indice: 1, item_id: null, total_compra: 1, fator: 1 }]);
  });
  it('lembra o que já entrou nesta linha deste pedido e não soma de novo', () => {
    const r = resolver(linhas, '', [{ parte: '', indice: 0, item_id: 'p', fator: 100, quantidade: 100 }, { parte: '', indice: 1, item_id: null, fator: 1, quantidade: 0 }], new Map(), {});
    expect([r[0].jaEntrou, vaiEntrar(r[0]), r[1].fora]).toEqual([100, 200, true]);
    expect(erroDaEntrada(r)).toBe('');
  });
  it('pedido sem lista usa o item da reposição', () => {
    expect(linhasDaEntrada({ itens: [], dosLotes: new Map(), semLista: { nome: 'Cabo', total: 2.5, agora: 2.5 }, itemDaReposicao: 'c' })).toEqual([{ indice: 0, nome: 'Cabo', itemDoPedido: 'c', totalCompra: 2.5, agora: 2.5, lotes: 0 }]);
  });
  it('lote parcial depois de divergência soma o que chega agora ao que já entrou', () => {
    const dois = linhasDaEntrada({ itens: [{ indice: 0, nome: 'Parafuso', itemId: 'p', recebido: 2 }], dosLotes: new Map(), semLista: null, itemDaReposicao: null });
    const r = resolver(dois, '', [{ parte: '', indice: 0, item_id: 'p', fator: 1, quantidade: 8 }], new Map(), {}, true);
    expect([r[0].totalCompra, vaiEntrar(r[0])]).toEqual([10, 2]);
  });
  it('leitura recusada barra o recebimento', () => {
    expect(erroDaEntrada(resolver(linhas, '', [], new Map(), { 1: { fora: true } }), 'sem conexão')).toContain('Nada foi salvo');
  });
  it('fator inválido barra', () => {
    expect([lerFator('0'), lerFator(''), lerFator('2,5')]).toEqual([null, null, 2.5]);
    expect(erroDaEntrada(resolver(linhas, '', [], new Map(), { 0: { fator: '0' }, 1: { fora: true } }))).toContain('Parafuso');
  });
  it('avisa o saldo novo e a contagem a menor', () => {
    const r = resolver(linhas, '', [{ parte: '', indice: 0, item_id: 'p', fator: 1, quantidade: 5 }], new Map(), { 1: { fora: true } });
    expect(textoDaEntrada(r, [{ indice: 0, entrou: 0, ja_tinha: 5, movimento: null }])).toContain('já tinham entrado 5');
    expect(textoDaEntrada(r, [{ indice: 0, entrou: 2, ja_tinha: 0, movimento: { ok: true, saldo_depois: 9 } }])).toContain('Parafuso: entraram 2, saldo agora 9.');
  });
});
