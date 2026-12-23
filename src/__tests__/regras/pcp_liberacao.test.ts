// PLANO_PCP 7.3 (23/12/2026): o que o PCP grava e escreve no histórico ao liberar uma OP (produção, embalagem do envio, kiting; uma OP ou o lote).
// As frases e as etapas são as que o sistema sempre gravou: o histórico das OPs antigas e as telas que o leem dependem delas, então o teste as fixa texto por texto.
import { describe, expect, it } from 'vitest';
import { camposDaLiberacao, descricaoDaFalha, ETAPA_DA_LIBERACAO, eventoDaLiberacao, linhaDoHistoricoDaLiberacao, oQueFoiFeito, oQueOLoteFez } from '../../PcpLiberacao';
import { STATUS_EMBALAGEM } from '../../FluxoEntrega';

const AGORA = '2026-12-23T15:00:00.000Z';

describe('a etapa e as colunas que a liberação grava', () => {
  it('cada destino tem a sua etapa', () => {
    expect(ETAPA_DA_LIBERACAO.producao).toBe('Aguardando Inicio Producao');
    expect(ETAPA_DA_LIBERACAO.kiting).toBe('Aguardando Almox');
    expect(ETAPA_DA_LIBERACAO.embalagem).toBe(STATUS_EMBALAGEM);
  });
  it('grava a etapa, o dia e quem liberou (três colunas, nada a mais)', () => {
    expect(camposDaLiberacao('producao', AGORA, 'Fulano')).toEqual({ status_geral: 'Aguardando Inicio Producao', data_liberacao_pcp: AGORA, liberado_producao_por: 'Fulano' });
    expect(camposDaLiberacao('kiting', AGORA, 'Fulano')).toEqual({ status_geral: 'Aguardando Almox', data_liberacao_pcp: AGORA, liberado_producao_por: 'Fulano' });
    expect(Object.keys(camposDaLiberacao('embalagem', AGORA, 'Fulano'))).toEqual(['status_geral', 'data_liberacao_pcp', 'liberado_producao_por']);
  });
  it('quem libera pode faltar (undefined fica como está: o banco não recebe texto inventado)', () => {
    expect(camposDaLiberacao('producao', AGORA, undefined).liberado_producao_por).toBeUndefined();
  });
});

describe('a frase do histórico, uma OP', () => {
  it('produção', () => { expect(eventoDaLiberacao('producao', 'Fulano')).toBe('OP liberada para Producao por Fulano'); });
  it('embalagem', () => { expect(eventoDaLiberacao('embalagem', 'Fulano')).toBe('OP de envio liberada para embalagem no Almoxarifado por Fulano'); });
  it('kiting', () => { expect(eventoDaLiberacao('kiting', 'Fulano')).toBe('Liberado para Kiting — Almoxarifado. PCP: Fulano'); });
});

describe('a frase do histórico, o lote', () => {
  const lote = { quantas: 3, base: 'A1234.2610' };
  it('produção', () => { expect(eventoDaLiberacao('producao', 'Fulano', lote)).toBe('OP liberada para Producao em lote (3 OPs do grupo A1234.2610) por Fulano.'); });
  it('embalagem', () => { expect(eventoDaLiberacao('embalagem', 'Fulano', lote)).toBe('OP de envio liberada para embalagem em lote (3 OPs do grupo A1234.2610) por Fulano.'); });
  it('kiting', () => { expect(eventoDaLiberacao('kiting', 'Fulano', lote)).toBe('Liberado para Kiting em lote (3 OPs do grupo A1234.2610). PCP: Fulano.'); });
});

describe('a linha do histórico de movimentação', () => {
  const opl = { id: 'id-1', opl: 'A1234.2610/01', status_geral: 'Kit OK - Aguardando PCP' };
  it('leva a OP, a etapa de antes e a de depois, o setor PCP, quem e quando', () => {
    expect(linhaDoHistoricoDaLiberacao({ destino: 'producao', opl, nomeDeQuem: 'Fulano', agora: AGORA })).toEqual({
      opl_id: 'id-1', numero_opl: 'A1234.2610/01', setor: 'PCP', evento: 'OP liberada para Producao por Fulano',
      status_anterior: 'Kit OK - Aguardando PCP', status_novo: 'Aguardando Inicio Producao', usuario_nome: 'Fulano', data_hora: AGORA,
    });
  });
  it('no lote a frase diz o grupo e quantas', () => {
    const l = linhaDoHistoricoDaLiberacao({ destino: 'kiting', opl: { ...opl, status_geral: 'Em Espera PCP' }, nomeDeQuem: 'Fulano', agora: AGORA, lote: { quantas: 2, base: 'A1234.2610' } });
    expect(l.evento).toBe('Liberado para Kiting em lote (2 OPs do grupo A1234.2610). PCP: Fulano.');
    expect(l.status_anterior).toBe('Em Espera PCP');
    expect(l.status_novo).toBe('Aguardando Almox');
  });
});

describe('as frases de aviso da tela', () => {
  it('o que foi feito, uma OP', () => {
    expect(oQueFoiFeito('producao', 'A1')).toBe('A OP A1 foi liberada para a Produção');
    expect(oQueFoiFeito('embalagem', 'A1')).toBe('A embalagem da OP A1 foi liberada');
    expect(oQueFoiFeito('kiting', 'A1')).toBe('A OP A1 foi liberada para o Kiting');
  });
  it('o que foi feito, o lote', () => {
    expect(oQueFoiFeito('producao')).toBe('As unidades foram liberadas para a Produção');
    expect(oQueFoiFeito('embalagem')).toBe('As unidades foram liberadas para a embalagem');
    expect(oQueFoiFeito('kiting')).toBe('As unidades foram liberadas para o Kiting');
  });
  it('a falha de uma gravação', () => {
    expect(descricaoDaFalha('producao', 'A1')).toBe('liberar a OP A1 para a Produção');
    expect(descricaoDaFalha('embalagem', 'A1')).toBe('liberar a embalagem da OP A1');
    expect(descricaoDaFalha('kiting', 'A1')).toBe('liberar a OP A1 para o Kiting');
  });
  it('a parada do lote', () => {
    expect(oQueOLoteFez('producao')).toBe('foram liberadas para a Produção');
    expect(oQueOLoteFez('embalagem')).toBe('foram liberadas para a embalagem');
    expect(oQueOLoteFez('kiting')).toBe('foram liberadas para o Kiting');
  });
});
