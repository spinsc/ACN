// PCP, item 4.2 (16/12/2026, D7 do Matheus): a Produção devolve pela mesma porta. "O carro não chegou" só antes de começar e volta com o kit pronto.
import { describe, it, expect } from 'vitest';
import {
  categoriasDaDevolucao, voltaComKitPronto, categoriaValida, erroDaDevolucao, textoDoAvisoDeDevolucao, devolucaoDoHistorico, rotuloDaCategoria, agruparPorVeiculo,
  CATEGORIAS_DE_DEVOLUCAO, CARRO_NAO_CHEGOU,
} from '../../Devolucao';

const ids = (status: string | null, carro: boolean) => categoriasDaDevolucao(status, carro).map((c) => c.id);

describe('as categorias de cada momento', () => {
  it('fora da produção (Almoxarifado, Telecom separando) as oito de sempre', () => {
    expect(ids('Aguardando Almox', true)).toEqual(CATEGORIAS_DE_DEVOLUCAO.map((c) => c.id));
    expect(ids(null, true)).toEqual(CATEGORIAS_DE_DEVOLUCAO.map((c) => c.id));
  });
  it('antes de começar, com carro que vem à fábrica: o carro e a peça', () => {
    expect(ids('Aguardando Inicio Producao', true).slice(0, 2)).toEqual(['carro_nao_chegou', 'peca_nao_instala']);
  });
  it('antes de começar, na externa: sem "o carro não chegou"', () => {
    expect(ids('Aguardando Inicio Producao', false)).not.toContain('carro_nao_chegou');
    expect(ids('Aguardando Inicio Producao', false)).toContain('peca_nao_instala');
  });
  it('em produção e no retrabalho não se diz que o carro não chegou', () => {
    for (const s of ['Em Producao', 'Retrabalho', 'Em Retrabalho']) {
      expect(ids(s, true)).not.toContain('carro_nao_chegou');
      expect(ids(s, true)).toContain('peca_nao_instala');
    }
  });
});

describe('o que cada categoria faz', () => {
  it('só "o carro não chegou", e só para o PCP, deixa o kit pronto', () => {
    expect(voltaComKitPronto('pcp', CARRO_NAO_CHEGOU)).toBe(true);
    expect(voltaComKitPronto('pcp', 'peca_nao_instala')).toBe(false);
    expect(voltaComKitPronto('comercial', CARRO_NAO_CHEGOU)).toBe(false);
  });
  it('as duas novas valem, têm rótulo e entram no relatório', () => {
    expect(categoriaValida('carro_nao_chegou')).toBe(true);
    expect(categoriaValida('peca_nao_instala')).toBe(true);
    expect(erroDaDevolucao({ setorOrigem: 'Produção', destino: 'pcp', categoria: 'peca_nao_instala', motivo: 'o suporte não encaixa' })).toBe('');
    expect(rotuloDaCategoria('carro_nao_chegou')).toBe('O carro não chegou');
    const g = agruparPorVeiculo([{ opl_id: '1', destino: 'pcp', categoria: 'peca_nao_instala', motivo: 'm', criado_em: '2026-12-16T10:00:00Z', veiculo: 'X' }])[0];
    expect(g.porCategoria.peca_nao_instala).toBe(1);
    expect(g.semCategoria).toBe(0);
  });
});

describe('o que se diz', () => {
  it('a Produção é "pela", e o aviso do carro diz que o kit continua pronto', () => {
    expect(textoDoAvisoDeDevolucao({ opl: 'A1', origem: 'Produção', destino: 'pcp', categoria: CARRO_NAO_CHEGOU, motivo: 'não veio' }))
      .toBe('OP A1 devolvida ao PCP pela Produção: [O carro não chegou] não veio. O kit continua pronto: libere a produção quando o carro chegar.');
    expect(textoDoAvisoDeDevolucao({ opl: 'A1', origem: 'Almoxarifado', destino: 'pcp', categoria: 'chicote', motivo: 'x' })).toBe('OP A1 devolvida ao PCP pelo Almoxarifado: [Chicote] x');
  });
  it('a frase antiga da Produção ("para PCP") entra no relatório como devolução sem categoria', () => {
    const d = devolucaoDoHistorico({ opl_id: '1', numero_opl: 'A1', evento: 'Devolvida para PCP. Motivo: peça errada', data_hora: '2026-10-01T10:00:00Z', setor: 'Producao' });
    expect(d?.motivo).toBe('peça errada');
    expect(d?.origem).toBe('Produção');
    expect(devolucaoDoHistorico({ opl_id: '1', evento: 'Devolvida para Engenharia. Motivo: x', data_hora: '2026-10-01T10:00:00Z' })).toBeNull();
    expect(devolucaoDoHistorico({ opl_id: '1', evento: 'Devolvida ao PCP porque o carro não chegou; o kit continua pronto. Motivo: x', data_hora: '2026-10-01T10:00:00Z' })).toBeNull();   // a registrada em op_devolucoes já cobre
  });
});
