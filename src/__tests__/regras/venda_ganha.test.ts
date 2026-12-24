// Fechar a venda (Onda 1 do PLANO_COMERCIAL.md): PV obrigatório, itens da formação somados e divididos por carro, selo "Sem OP" e o aviso. Dados inventados.
import { describe, it, expect } from 'vitest';
import { erroDoPv, temPvValido, pvParaGravar, somarRepetidos, avisoDosItensDaFormacao, mostraSemOp, textoDaVendaSemOp,
  itensDaVendaPorCarro, redividir, jaEstaPorCarro, semDividir, semMarcaDaFormacao, trocarItensDaFormacao, temOpNasChaves, type ItemDaVenda } from '../../VendaGanha';

describe('PV para ir a Empenhado', () => {
  it('aceita de 1 a 4 dígitos e completa com zeros', () => {
    expect(erroDoPv('1838')).toBe('');
    expect(erroDoPv(' 45 ')).toBe('');
    expect(pvParaGravar('45')).toBe('0045');
  });
  it('recusa vazio, zero, letra e mais de 4 dígitos', () => {
    expect(erroDoPv('')).toMatch(/Informe/);
    expect(erroDoPv(null)).toMatch(/Informe/);
    expect(erroDoPv('0000')).toMatch(/zero/);
    expect(erroDoPv('12A4')).toMatch(/número/);
    expect(erroDoPv('12345')).toMatch(/4 dígitos/);
    expect(temPvValido('0000')).toBe(false);
    expect(temPvValido('9999')).toBe(true);
  });
});

describe('itens da formação na Nova OP', () => {
  const itens = [
    { item_id: 'a', nome: 'SIRENE', quantidade: 2, descricao: 'Lote 1' },
    { item_id: 'b', nome: 'BARRA', quantidade: 3, descricao: '' },
    { item_id: 'a', nome: 'SIRENE', quantidade: '4', descricao: 'Lote 2' },
    { item_id: 'a', nome: 'SIRENE', quantidade: 1, descricao: 'Lote 1', setor: 'Telecom' },
    { nome: 'Cabo  extra', quantidade: 0.5 },
    { nome: 'CABO EXTRA', quantidade: 1.25 },
  ];
  it('soma o mesmo item (por cadastro, ou por nome sem acento), mas não o que outro setor separa', () => {
    const s = somarRepetidos(itens);
    expect(s.map(i => [i.nome, i.quantidade, i.setor || ''])).toEqual([
      ['SIRENE', 6, ''], ['BARRA', 3, ''], ['SIRENE', 1, 'Telecom'], ['Cabo  extra', 1.75, ''],
    ]);
    expect(s[0].descricao).toBe('Lote 1 · Lote 2');
  });
  it('não mexe na lista recebida', () => {
    somarRepetidos(itens);
    expect(itens[0].quantidade).toBe(2);
  });
  const q = (l: { quantidade?: unknown }[]) => l.map(x => x.quantidade);
  const venda: ItemDaVenda[] = [{ nome: 'SIRENE', quantidade: 6 }, { nome: 'BARRA', quantidade: 3 }, { nome: 'KIT', quantidade: 2 }];
  it('divide por carro só o que dá número inteiro e diz o resto', () => {
    const r = itensDaVendaPorCarro(venda, 2);
    expect(q(r)).toEqual([3, 3, 1]);
    expect(semDividir(r)).toEqual([{ nome: 'BARRA', quantidade: 3 }]);
    expect(r[0].da_formacao).toEqual({ total: 6, carros: 2, qtd: 3 });
  });
  it('um carro só não divide nada', () => {
    for (const carros of [1, 0]) {
      const r = itensDaVendaPorCarro([{ nome: 'CABO', quantidade: 1.5 }, { nome: 'X', quantidade: 7 }], carros);
      expect(q(r)).toEqual([1.5, 7]);
      expect(semDividir(r)).toEqual([]);
      expect(r.some(jaEstaPorCarro)).toBe(false);
    }
  });
  it('mudar o número de carros refaz só o que a pessoa não mexeu, mesmo com o item trocado pelo do cadastro', () => {
    const dois = itensDaVendaPorCarro(venda, 2);
    const mexidos = [{ ...dois[0], nome: 'SIRENE DO CADASTRO', item_id: 'x' }, { ...dois[1], quantidade: 5 }, dois[2], { nome: 'À MÃO', quantidade: 8 }];
    const tres = redividir(mexidos, 3);
    expect(q(tres)).toEqual([2, 5, 2, 8]);   // 6/3; o 5 digitado fica; 2 não divide por 3; o digitado à mão não é da formação
    expect(semDividir(tres)).toEqual([{ nome: 'KIT', quantidade: 2 }]);
    expect(q(redividir(itensDaVendaPorCarro(venda, 1), 3))).toEqual([2, 1, 2]);
    expect(redividir(dois, 2)).toBe(dois);   // nada mudou: a mesma lista (senão a tela se redesenha à toa)
  });
  it('o que foi dividido não é acusado nem redividido; o que a pessoa mexeu e o que não deu exato, sim', () => {
    const [sirene, barra] = itensDaVendaPorCarro(venda, 2);
    expect(jaEstaPorCarro(sirene)).toBe(true);
    expect(jaEstaPorCarro({ ...sirene, quantidade: '3' })).toBe(true);
    expect(jaEstaPorCarro({ ...sirene, quantidade: 6 })).toBe(false);
    expect(jaEstaPorCarro(barra)).toBe(false);
    expect(jaEstaPorCarro({ nome: 'SIRENE', quantidade: 3 })).toBe(false);
  });
  it('no lote por grupos a linha que não divide aparece uma vez só', () => {
    const r = itensDaVendaPorCarro(venda, 2);
    expect(semDividir([...r, ...r])).toEqual([{ nome: 'BARRA', quantidade: 3 }]);
  });
  it('a marca não vai ao banco', () => {
    const r = semMarcaDaFormacao(itensDaVendaPorCarro(venda, 2));
    expect(r.every(i => !('da_formacao' in i))).toBe(true);
    expect(q(r)).toEqual([3, 3, 1]);
  });
  it('carregar de novo troca o que veio da formação e não repete item', () => {
    const naTela = [...itensDaVendaPorCarro(venda, 2), { nome: 'à mão', quantidade: 1 }, { nome: 'kit', quantidade: 9 }, { nome: '', quantidade: 1 }];
    const r = trocarItensDaFormacao(naTela, venda, 2);
    expect(r.map(i => [i.nome, i.quantidade])).toEqual([['à mão', 1], ['kit', 9], ['SIRENE', 3], ['BARRA', 3]]);
  });
  it('OP lançada pela licitação conta para o card dela', () => {
    const chaves = new Set(['c1', 'lic:L2']);
    expect(temOpNasChaves(chaves, { id: 'c1' })).toBe(true);
    expect(temOpNasChaves(chaves, { id: 'c2', licitacao_processo_id: 'L2' })).toBe(true);
    expect(temOpNasChaves(chaves, { id: 'c2', licitacao_processo_id: 'L9' })).toBe(false);
    expect(temOpNasChaves(chaves, { id: 'c2' })).toBe(false);
  });
  it('avisa quando não deu para ler quem separa cada item', () => {
    const a = avisoDosItensDaFormacao({ nome: 'P', versao: 1, vencedora: true, erroSetor: 'leitura recusada' }, 1, []);
    expect(a.erro).toBe(true);
    expect(a.texto).toMatch(/quem separa/);
  });
  it('o aviso fica em vermelho quando há o que corrigir', () => {
    expect(avisoDosItensDaFormacao({ nome: 'Proposta', versao: 2, vencedora: true }, 1, [])).toEqual({ texto: 'Itens trazidos da formação de preços "Proposta" v2. Confira.', erro: false });
    const a = avisoDosItensDaFormacao({ nome: 'Proposta', versao: 1 }, 20, [{ nome: 'BARRA', quantidade: 3 }]);
    expect(a.erro).toBe(true);
    expect(a.texto).toMatch(/nenhuma está marcada como oficial/);
    expect(a.texto).toMatch(/pelos 20 carros/);
    expect(a.texto).toMatch(/BARRA \(3\)/);
  });
});

describe('card ganho sem OP', () => {
  it('o selo só aparece em venda ganha, com a leitura feita e sem OP nem OS', () => {
    expect(mostraSemOp({ ganho: true, lidas: true, temOpOuOs: false })).toBe(true);
    expect(mostraSemOp({ ganho: false, lidas: true, temOpOuOs: false })).toBe(false);
    expect(mostraSemOp({ ganho: true, lidas: false, temOpOuOs: false })).toBe(false);
    expect(mostraSemOp({ ganho: true, lidas: true, temOpOuOs: true })).toBe(false);
  });
  it('o texto da Menção leva o título e o PV que vale', () => {
    expect(textoDaVendaSemOp({ titulo: 'ZZ Venda', numero_pv: '1838' })).toBe('Venda ganha sem OP: "ZZ Venda" (PV 1838) está em Empenhado e ninguém lançou a OP. Abra o card e use "Lançar OP".');
    expect(textoDaVendaSemOp({ titulo: 'ZZ', numero_pv: '0000' })).not.toMatch(/PV/);
  });
});
