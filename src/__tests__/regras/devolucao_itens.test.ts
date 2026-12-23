import { describe, expect, it } from 'vitest';
import {
  CATEGORIAS_QUE_PEDEM_ITENS, MAXIMO_DE_ITENS_NA_DEVOLUCAO, chaveDoItemDaDevolucao, itensDaListaDaOp, itensParaGravar, lerItens, motivoComItens, pedeItens, rotuloDoItem,
  type ItemDaDevolucao,
} from '../../DevolucaoItens';

const item = (nome: string, codigo: string | null = null, id: string | null = null): ItemDaDevolucao => ({ chave: chaveDoItemDaDevolucao(id, nome), item_id: id, nome, codigo });

describe('PCP 3.5 — os itens apontados na devolução', () => {
  it('só pergunta pelos itens quando a OP volta ao PCP e a categoria fala de item', () => {
    for (const c of ['quantidade', 'item_faltando', 'item_a_mais', 'chicote', 'peca_nao_instala']) expect(pedeItens('pcp', c)).toBe(true);
    expect(CATEGORIAS_QUE_PEDEM_ITENS).toHaveLength(5);
    for (const c of ['venda', 'regra_veiculo', 'radio_telecom', 'outro', 'carro_nao_chegou', '', null, undefined]) expect(pedeItens('pcp', c)).toBe(false);
    expect(pedeItens('comercial', 'quantidade')).toBe(false);
    expect(pedeItens('almox', 'quantidade')).toBe(false);
  });

  it('a chave: o cadastro quando há; senão o nome sem acento, sem maiúscula e sem espaço repetido', () => {
    expect(chaveDoItemDaDevolucao('abc', 'qualquer')).toBe('id:abc');
    expect(chaveDoItemDaDevolucao(null, '  Ração   Úmida ')).toBe('txt:racao umida');
    expect(chaveDoItemDaDevolucao('', 'Terminal Macho')).toBe(chaveDoItemDaDevolucao(null, 'terminal  macho'));
  });

  it('a lista da OP: uma linha por item, os iguais juntos, linha vazia fora', () => {
    const bom = [
      { item_id: '1', nome: 'CABO', codigo: '12', quantidade: 3 },
      { item_id: '1', nome: 'CABO (outra linha do mesmo item)', codigo: '99', quantidade: 2 },   // o mesmo item de novo: vale a primeira linha
      { nome: 'Terminal  Macho' },
      { nome: 'terminal macho' },
      { item_id: '9' },
      {}, null, 'texto',
    ];
    const lista = itensDaListaDaOp(bom);
    expect(lista.map((i) => i.chave)).toEqual(['id:1', 'txt:terminal macho', 'id:9']);
    expect(lista[0]).toEqual({ chave: 'id:1', item_id: '1', nome: 'CABO', codigo: '12' });
    expect(lista[2].nome).toBe('Item sem nome');
    expect(itensDaListaDaOp(null)).toEqual([]);
    expect(itensDaListaDaOp({ nome: 'x' })).toEqual([]);
  });

  it('o que vem do banco: ignora o que não é lista e o que não tem nome nem cadastro, e não repete', () => {
    expect(lerItens(null)).toEqual([]);
    expect(lerItens('lixo')).toEqual([]);
    const lido = lerItens([{ item_id: '1', nome: 'CABO', codigo: ' 12 ' }, { item_id: '1', nome: 'CABO' }, { nome: '' }, 7, null, { nome: 'Conector' }]);
    expect(lido.map((i) => [i.chave, i.codigo])).toEqual([['id:1', '12'], ['txt:conector', null]]);
  });

  it('o que vai ao banco: lista limpa, no máximo 20; vazia vira nula (ninguém informou)', () => {
    expect(itensParaGravar([])).toBeNull();
    expect(itensParaGravar(null)).toBeNull();
    expect(itensParaGravar(undefined)).toBeNull();
    const muitos = Array.from({ length: 25 }, (_, n) => item(`Item ${n}`));
    expect(MAXIMO_DE_ITENS_NA_DEVOLUCAO).toBe(20);
    expect(itensParaGravar(muitos)).toHaveLength(20);
    expect(itensParaGravar([item('A'), item('a'), item('B')])?.map((i) => i.nome)).toEqual(['A', 'B']);
  });

  it('o motivo com os itens ao lado', () => {
    expect(motivoComItens('Faltou cabo', [item('CABO', '12', '1'), item('CONECTOR')])).toBe('Faltou cabo — itens: CABO (cód 12), CONECTOR');
    expect(motivoComItens('  Só o motivo  ', [])).toBe('Só o motivo');
    expect(motivoComItens('Só o motivo', null)).toBe('Só o motivo');
    expect(rotuloDoItem(item('CABO', '12'))).toBe('CABO (cód 12)');
  });
});
