// Fechar a venda (Onda 1 do PLANO_COMERCIAL.md): PV obrigatório, itens da formação somados e divididos por carro, selo "Sem OP" e o aviso. Dados inventados.
import { describe, it, expect } from 'vitest';
import { erroDoPv, temPvValido, pvParaGravar, somarRepetidos, dividirPorCarro, avisoDosItensDaFormacao, mostraSemOp, textoDaVendaSemOp, quantidadesJaPorCarro, jaEstaPorCarro } from '../../VendaGanha';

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
  it('divide por carro só o que dá número inteiro e diz o resto', () => {
    const r = dividirPorCarro([{ nome: 'SIRENE', quantidade: 6 }, { nome: 'BARRA', quantidade: 3 }, { nome: 'KIT', quantidade: 2 }], 2);
    expect(r.itens.map(i => i.quantidade)).toEqual([3, 3, 1]);
    expect(r.naoDividem).toEqual([{ nome: 'BARRA', quantidade: 3 }]);
  });
  it('um carro só não divide nada', () => {
    expect(dividirPorCarro([{ nome: 'X', quantidade: 7 }], 1)).toEqual({ itens: [{ nome: 'X', quantidade: 7 }], naoDividem: [] });
    expect(dividirPorCarro([{ nome: 'CABO', quantidade: 1.5 }], 1).naoDividem).toEqual([]);
    expect(dividirPorCarro([{ nome: 'CABO', quantidade: 2 }], 0).itens).toEqual([{ nome: 'CABO', quantidade: 2 }]);
  });
  it('o que foi dividido não é acusado nem redividido; o que não deu exato continua', () => {
    const mapa = quantidadesJaPorCarro([{ nome: 'SIRENE', quantidade: 4 }, { nome: 'BARRA', quantidade: 3 }], 2);
    expect(mapa).toEqual({ SIRENE: 2 });
    expect(jaEstaPorCarro(mapa, { nome: ' SIRENE ', quantidade: '2' })).toBe(true);
    expect(jaEstaPorCarro(mapa, { nome: 'SIRENE', quantidade: 4 })).toBe(false);
    expect(jaEstaPorCarro(mapa, { nome: 'BARRA', quantidade: 3 })).toBe(false);
    expect(quantidadesJaPorCarro([{ nome: 'SIRENE', quantidade: 4 }], 1)).toEqual({});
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
