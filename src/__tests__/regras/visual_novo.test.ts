import { describe, expect, it } from 'vitest';
import { agruparItens, itemDoDetalhe, proximoFoco, textoDoPrazo, tomDoPrazo } from '../../VisualNovoRegras';

// Peças do visual novo (PLANO_VISUAL_NOVO.md, etapa 0). Dados inventados.
describe('prazo', () => {
  it('vermelho só para o que passou; sem data não afirma prazo', () => {
    expect([-3, 0, 4, null, undefined, NaN].map(tomDoPrazo)).toEqual(['ruim', 'atencao', 'prazo', 'neutro', 'neutro', 'neutro']);
  });
  it('escreve o prazo', () => {
    expect([-3, -1, 0, 1, 4, null].map(d => textoDoPrazo(d))).toEqual(['Atrasada 3 dias', 'Atrasada 1 dia', 'Vence hoje', 'Em 1 dia', 'Em 4 dias', 'Sem prazo']);
    expect(textoDoPrazo(-2, 'o')).toBe('Atrasado 2 dias');
  });
});

describe('teclado na lista', () => {
  it('anda sem passar das pontas', () => {
    expect(proximoFoco('ArrowDown', 0, 3)).toBe(1);
    expect(proximoFoco('ArrowDown', 2, 3)).toBe(2);
    expect(proximoFoco('ArrowUp', 0, 3)).toBe(0);
    expect(proximoFoco('ArrowUp', 2, 3)).toBe(1);
    expect(proximoFoco('Home', 2, 3)).toBe(0);
    expect(proximoFoco('End', 0, 3)).toBe(2);
  });
  it('outra tecla e lista vazia não são dela', () => {
    expect(proximoFoco('Enter', 1, 3)).toBeNull();
    expect(proximoFoco('ArrowDown', -1, 0)).toBeNull();
  });
});

describe('grupos', () => {
  const grupos = [{ id: 'atrasadas', rotulo: 'Atrasadas' }, { id: 'hoje', rotulo: 'Hoje' }, { id: 'depois', rotulo: 'Depois' }];
  it('segue a ordem dos grupos, esconde o vazio e nunca perde item', () => {
    const itens = [{ id: 1, g: 'depois' }, { id: 2, g: 'atrasadas' }, { id: 3, g: 'novo' }, { id: 4, g: 'atrasadas' }];
    const r = agruparItens(itens, grupos, i => i.g);
    expect(r.map(x => [x.grupo.rotulo, x.itens.map(i => i.id)])).toEqual([['Atrasadas', [2, 4]], ['Depois', [1]], ['Outros', [3]]]);
  });
});

describe('o detalhe não muda debaixo de quem digita (R15)', () => {
  const chave = (i: { id: string; v: number }) => i.id;
  const velho = { id: 'a', v: 1 }, novo = { id: 'a', v: 2 }, outro = { id: 'b', v: 9 };
  const guardado = { id: 'a', item: velho };
  it('sem nada digitado, acompanha a releitura', () => {
    expect(itemDoDetalhe({ escolhido: 'a', itens: [novo, outro], chave, guardado, sujo: false })).toEqual({ item: novo, naLista: true });
  });
  it('com algo digitado, fica o que a pessoa abriu', () => {
    expect(itemDoDetalhe({ escolhido: 'a', itens: [novo, outro], chave, guardado, sujo: true })).toEqual({ item: velho, naLista: true });
  });
  it('saiu da lista: continua aberto', () => {
    expect(itemDoDetalhe({ escolhido: 'a', itens: [outro], chave, guardado, sujo: false })).toEqual({ item: velho, naLista: false });
    expect(itemDoDetalhe({ escolhido: 'a', itens: [], chave, guardado, sujo: true })).toEqual({ item: velho, naLista: false });
  });
  it('trocou de item: o guardado do outro não vale', () => {
    expect(itemDoDetalhe({ escolhido: 'b', itens: [novo, outro], chave, guardado, sujo: true })).toEqual({ item: outro, naLista: true });
    expect(itemDoDetalhe({ escolhido: 'c', itens: [novo, outro], chave, guardado, sujo: false })).toEqual({ item: null, naLista: false });
    expect(itemDoDetalhe({ escolhido: null, itens: [novo], chave, guardado, sujo: false })).toEqual({ item: null, naLista: false });
  });
});
