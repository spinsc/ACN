// 1.8 do PCP (16/12/2026): o que sai da triagem para "Acompanhando", a Serralheria só da liberação parcial e o número das abas. Dados inventados, conta feita à mão.
import { describe, expect, it } from 'vitest';
import { agruparAcompanhadas, naoPassaPeloPcp, numeroDaAba, soDaLiberacaoParcial } from '../../PcpAbas';

const radio = { status_geral: 'Aguardando Almox', data_chegada_pcp: null, tipo_projeto: 'Radio', veiculo_id: null, fluxo_entrega: 'envio_material' };

describe('o que não passa pelo PCP sai da triagem', () => {
  it('Rádio sem veículo que nasceu no Telecom e OP de garantia', () => {
    expect(naoPassaPeloPcp(radio)).toBe(true);
    expect(naoPassaPeloPcp({ ...radio, tipo_projeto: 'Garantia' })).toBe(true);
  });
  it('a que passou pelo PCP, a que já saiu do Almoxarifado e a OP comum ficam', () => {
    expect(naoPassaPeloPcp({ ...radio, data_chegada_pcp: '2026-12-10T12:00:00Z' })).toBe(false);
    expect(naoPassaPeloPcp({ ...radio, tipo_projeto: 'Garantia', data_chegada_pcp: '2026-12-10T12:00:00Z' })).toBe(false);
    expect(naoPassaPeloPcp({ ...radio, status_geral: 'Kit OK - Aguardando PCP' })).toBe(false);
    expect(naoPassaPeloPcp({ ...radio, tipo_projeto: 'Transformacao Veicular', fluxo_entrega: 'adaptacao_matriz' })).toBe(false);
    expect(naoPassaPeloPcp({ ...radio, veiculo_id: 'v1' })).toBe(false);
  });
});

describe('a Serralheria do PCP é só a liberação parcial', () => {
  const ops = [{ opl: 'A1.2612' }, { opl: 'A2.2612' }, { opl: 'A3.2612/2' }];
  it('só as que têm demanda de liberação parcial', () => {
    expect(soDaLiberacaoParcial(ops, [{ numero_opl: 'A2.2612' }, { numero_opl: 'A3.2612/2' }, { numero_opl: null }])).toEqual([{ opl: 'A2.2612' }, { opl: 'A3.2612/2' }]);
  });
  it('sem demanda nenhuma (a marca é da trilha da Produção), nada', () => {
    expect(soDaLiberacaoParcial(ops, [])).toEqual([]);
    expect(soDaLiberacaoParcial([{ opl: null }], [{ numero_opl: null }])).toEqual([]);
  });
});

describe('o número da aba', () => {
  it('quantidade que pede ação; "!" só quando não há nada e a leitura falhou', () => {
    expect(numeroDaAba(3, false)).toBe(3);
    expect(numeroDaAba(3, true)).toBe(3);
    expect(numeroDaAba(0, true)).toBe('!');
    expect(numeroDaAba(0, false)).toBeNull();
  });
});

describe('"Acompanhando": uma linha por venda, prazo mais apertado primeiro', () => {
  const HOJE = '2026-12-16';
  const u = (opl: string, extra: Record<string, unknown> = {}) => ({
    opl, cliente_nome: 'ZZ Cliente', status_geral: 'Aguardando Inicio Producao', data_liberacao_pcp: '2026-12-10', tipo_projeto: 'Transformacao Veicular',
    fluxo_entrega: 'adaptacao_matriz', data_prevista_entrega: null as string | null, veiculo_chegou_em: null as string | null, data_chegada_veiculo: null as string | null, ...extra,
  });

  it('junta o lote, conta os carros e acha o prazo e a espera mais antigos', () => {
    const [g] = agruparAcompanhadas([
      u('A10.2612/2', { data_prevista_entrega: '2026-12-30', data_liberacao_pcp: '2026-12-14', data_chegada_veiculo: '2026-12-20' }),
      u('A10.2612/1', { data_prevista_entrega: '2026-12-22', veiculo_chegou_em: '2026-12-12' }),
      u('A10.2612/10', { status_geral: 'Aguardando Embalagem', fluxo_entrega: 'envio_material' }),
    ], HOJE);
    expect(g.base).toBe('A10.2612');
    expect(g.unidades.map((o) => o.opl)).toEqual(['A10.2612/1', 'A10.2612/2', 'A10.2612/10']);
    expect(g.situacao).toBe('2 sem iniciar na Adaptação · 1 sem embalar');
    expect(g.prazo).toBe('2026-12-22');
    expect(g.liberadaHaDias).toBe(6);                              // desde 10/12 (a mais antiga)
    expect(g.carro).toBe('1 de 2 carros aqui, previsto para 20/12');   // o envio não espera carro
  });

  it('o carro de uma unidade só, o previsto que passou e o envio', () => {
    const [atrasado] = agruparAcompanhadas([u('A11.2612', { data_chegada_veiculo: '2026-12-01' })], HOJE);
    expect(atrasado.carro).toBe('carro não chegou, previsto para 01/12 (passou)');
    expect(agruparAcompanhadas([u('A12.2612')], HOJE)[0].carro).toBe('carro não chegou, sem previsão');
    expect(agruparAcompanhadas([u('A13.2612', { veiculo_chegou_em: '2026-12-02' })], HOJE)[0].carro).toBe('carro aqui');
    expect(agruparAcompanhadas([u('A14.2612', { fluxo_entrega: 'envio_material' })], HOJE)[0].carro).toBe('envio');
  });

  it('ordena por prazo (sem prazo por último) e, no empate, a mais antiga; clientes diferentes no lote', () => {
    const g = agruparAcompanhadas([
      u('A20.2612'),
      u('A21.2612', { data_prevista_entrega: '2026-12-31' }),
      u('A22.2612', { data_prevista_entrega: '2026-12-19', data_liberacao_pcp: '2026-12-15' }),
      u('A23.2612', { data_prevista_entrega: '2026-12-19', data_liberacao_pcp: '2026-12-01' }),
      u('A24.2612/1', { cliente_nome: 'ZZ UM' }), u('A24.2612/2', { cliente_nome: 'ZZ DOIS' }),
    ], HOJE);
    expect(g.map((x) => x.base)).toEqual(['A23.2612', 'A22.2612', 'A21.2612', 'A20.2612', 'A24.2612']);
    expect(g[4].clientes).toBe('vários clientes');
  });
});
