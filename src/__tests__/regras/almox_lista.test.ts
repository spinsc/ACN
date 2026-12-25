// A fila do Almoxarifado em lista e detalhe (etapa 4 do visual novo): o que se diz na linha estreita, o lote e o quadro da separação. Tudo inventado.
import { describe, expect, it } from 'vitest';
import { agruparAFila, idDoItem, linhasDaSeparacao, numeroDaUnidade, quantosSeparados, resumoDoLoteNaFila, resumoNaFila, unidadesDoLote, type SituacaoNaFila } from '../../AlmoxLista';
import type { Opl } from '../../OpTipo';

const op = (opl: string): Opl => ({ id: 'id-' + opl, opl });
const nada: SituacaoNaFila = { pausada: false, esperaOGrupo: false, naSaidaConjunta: false, soComplemento: false, embalar: false, envio: false, statusAlmox: null, motivo: '', esperandoMaterial: false, semBom: false, separados: 0, itens: 5 };
const diz = (x: Partial<SituacaoNaFila>) => resumoNaFila({ ...nada, ...x });

describe('fila do Almoxarifado: lote', () => {
  const fila = [op('A1.2612/10'), op('A2.2612'), op('A1.2612/2'), op('A1.2612/1'), op('A3.2612/1')];
  it('junta as unidades na ordem do número e deixa solta a unidade que está sozinha na fila', () => {
    const itens = agruparAFila(fila, fila);
    expect(itens.map(idDoItem)).toEqual(['lote:A1.2612', 'op:id-A2.2612', 'op:id-A3.2612/1']);
    expect(unidadesDoLote(fila, 'A1.2612').map((o) => numeroDaUnidade(o.opl))).toEqual([1, 2, 10]);
  });
  it('o filtro que deixa passar uma unidade mostra o lote inteiro, uma vez só', () => {
    const itens = agruparAFila([fila[0], fila[2]], fila);
    expect(itens).toHaveLength(1);
    expect(itens[0].tipo === 'lote' && itens[0].irmaos).toHaveLength(3);
  });
  it('OP sem unidade vale zero', () => { expect(numeroDaUnidade('A2.2612')).toBe(0); expect(numeroDaUnidade(null)).toBe(0); });
  it('o resumo do lote só diz o que existe', () => {
    expect(resumoDoLoteNaFila({ total: 3, pendente: 2, kitOk: 0, falta: 1, comPendencia: 0, envio: 0 })).toBe('Lote de 3 · 2 a separar · 1 com falta');
    expect(resumoDoLoteNaFila({ total: 4, pendente: 0, kitOk: 2, falta: 0, comPendencia: 1, envio: 1 })).toBe('Lote de 4 · 2 com kit · 1 com pendência · 1 de envio');
  });
});

describe('fila do Almoxarifado: o que dizer na linha', () => {
  it('o que impede de trabalhar vem antes', () => {
    expect(diz({ pausada: true, embalar: true, statusAlmox: 'Falta de Material' })).toBe('pausada pelo Comercial');
    expect(diz({ esperaOGrupo: true, embalar: true })).toBe('embalada, espera o grupo');
    expect(diz({ soComplemento: true, envio: true })).toBe('falta enviar o complemento');
  });
  it('a situação do kit vence o motivo, e o motivo vence a espera de material', () => {
    expect(diz({ statusAlmox: 'Falta de Material', motivo: 'Falta de material' })).toBe('falta material');
    expect(diz({ statusAlmox: 'Liberado com Pendencia' })).toBe('com pendência');
    expect(diz({ motivo: 'Aguardando o lote', esperandoMaterial: true })).toBe('espera: aguardando o lote');
    expect(diz({ esperandoMaterial: true, semBom: true })).toBe('esperando material');
  });
  it('sem nada pendente diz o próximo passo', () => {
    expect(diz({ semBom: true })).toBe('aguarda a lista do PCP');
    expect(diz({ separados: 2 })).toBe('separando: 2 de 5 itens');
    expect(diz({ envio: true })).toBe('a separar e embalar');
    expect(diz({})).toBe('a separar');
    expect(diz({ embalar: true, statusAlmox: 'Kit OK' })).toBe('a embalar');
  });
  it('kit já fechado nunca manda separar de novo', () => {
    expect(diz({ statusAlmox: 'Kit OK', separados: 5, envio: true })).toBe('kit pronto');
    expect(diz({ statusAlmox: 'Kit OK', envio: true, naSaidaConjunta: true })).toBe('falta concluir na saída conjunta');
  });
});

describe('fila do Almoxarifado: o quadro da separação', () => {
  const linhas = linhasDaSeparacao([
    { nome: 'Barra', codigo: 'E1', unidade: 'UN', planejado: 1, separado: 1 }, { nome: 'Cabo', codigo: null, unidade: 'M', planejado: 12.5, separado: 4 },
    { nome: 'Sirene', codigo: 7, unidade: '', planejado: 2, separado: 0 }, { nome: 'Parafuso', planejado: 4, separado: 5 }, { nome: '  ', planejado: 1, separado: 1 },
  ]);
  it('diz a situação de cada item e pula a linha em branco', () => {
    expect(linhas.map((l) => [l.nome, l.pedido, l.separado, l.situacao])).toEqual([['Barra', '1 UN', '1', 'separado'], ['Cabo', '12,5 M', '4', 'parcial'], ['Sirene', '2', '0', 'a_separar'], ['Parafuso', '4', '5', 'a_mais']]);
    expect(linhas[2].codigo).toBe('7');
  });
  it('conta como pronto só o que tem a quantidade inteira', () => { expect(quantosSeparados(linhas)).toBe(2); });
});
