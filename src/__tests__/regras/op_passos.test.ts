// Os passos da janela da OP (OpPassos.ts): o caminho de cada tipo de OP e a etapa de agora. OPs inventadas.
import { describe, expect, it } from 'vitest';
import { passosDaOp } from '../../OpPassos';
import { ETAPAS_OP } from '../../EtapasOp';

const op = (extra: Record<string, unknown>) => ({ id: '1', opl: 'A9001.2612', tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', data_chegada_pcp: '2026-12-01', veiculo_id: 'v', itens_vendidos: [], ...extra });
const ver = (extra: Record<string, unknown>) => { const r = passosDaOp(op(extra)); return r && r.etapas.map((e, i) => (i === r.atual ? `[${e}]` : e)).join(' > '); };

describe('passos da OP', () => {
  it('adaptação na matriz', () => {
    expect(ver({ status_geral: 'Em Espera PCP' })).toBe('Comercial > [PCP] > Almoxarifado > Adaptação > Liberação > Fiscal > Entrega');
    expect(ver({ status_geral: 'Kit OK - Aguardando PCP' })).toContain('[Almoxarifado: kit pronto]');
    expect(ver({ status_geral: 'Em Producao' })).toContain('[Adaptação]');
    expect(ver({ status_geral: 'Devolvida Comercial' })).toContain('[Comercial]');
  });
  it('envio de material: quem separa também embala; o cliente que paga o frete não tem cotação', () => {
    expect(ver({ fluxo_entrega: 'envio_material', status_geral: 'Aguardando Embalagem' })).toBe('Comercial > PCP > [Almoxarifado] > Frete > Liberação > Fiscal > Entrega');
    expect(ver({ fluxo_entrega: 'envio_material', frete_responsavel: 'FOB', status_geral: 'Aguardando Almox' })).toBe('Comercial > PCP > [Almoxarifado] > Liberação > Fiscal > Entrega');
    expect(ver({ tipo_projeto: 'Venda para Envio', fluxo_entrega: null, status_geral: 'Aguardando Cotacao Frete' })).toBe('Comercial > PCP > Almoxarifado > [Frete] > Liberação > Fiscal > Entrega');
  });
  it('OP antiga sem fluxo, de um tipo que só se envia, não mostra a Adaptação', () => {
    expect(ver({ tipo_projeto: 'Envio de Produto Vendido', fluxo_entrega: null, status_geral: 'Aguardando Almox' })).toBe('Comercial > PCP > [Almoxarifado] > Frete > Liberação > Fiscal > Entrega');
  });
  it('fabricação da serralheria passa pela adaptação, embala e tem frete', () => {
    expect(ver({ fluxo_entrega: 'fabricacao_serralheria_envio', status_geral: 'Aguardando Embalagem' })).toBe('Comercial > PCP > Almoxarifado > Adaptação > [Embalagem] > Frete > Liberação > Fiscal > Entrega');
  });
  it('rádio: o Telecom separa e instala; sem veículo não passa pelo PCP', () => {
    expect(ver({ tipo_projeto: 'Radio', status_geral: 'Em Producao' })).toBe('Comercial > PCP > Telecom > [Instalação] > Liberação > Fiscal > Entrega');
    expect(ver({ tipo_projeto: 'Radio', veiculo_id: null, data_chegada_pcp: null, status_geral: 'Aguardando Almox' })).toBe('Comercial > [Telecom] > Liberação > Fiscal > Entrega');
  });
  it('OP mista mostra os dois setores', () => {
    expect(ver({ itens_vendidos: [{ nome: 'Barra', setor: 'Almoxarifado' }, { nome: 'Rádio', setor: 'Telecom' }], status_geral: 'Em Producao' }))
      .toBe('Comercial > PCP > Almoxarifado e Telecom > [Adaptação e Telecom] > Liberação > Fiscal > Entrega');
  });
  it('garantia nasce no Almoxarifado e não passa pela liberação', () => {
    expect(ver({ tipo_projeto: 'Garantia', fluxo_entrega: 'envio_material', data_chegada_pcp: null, status_geral: 'Aguardando Almox' })).toBe('[Almoxarifado] > Frete > Fiscal > Entrega');
  });
  it('só serviço de terceiro', () => {
    expect(ver({ fluxo_entrega: 'somente_servico_terceiro', status_geral: 'Aguardando Servico de Terceiro' })).toBe('Comercial > [Serviço de terceiro] > Liberação > Fiscal > Entrega');
  });
  it('faturamento antecipado pula a liberação, mas a etapa de agora aparece sempre', () => {
    expect(ver({ fat_antecipado_em: '2026-12-01', status_geral: 'Em Producao' })).not.toContain('Liberação');
    expect(ver({ fat_antecipado_em: '2026-12-01', status_geral: 'Aguardando Liberacao Comercial' })).toContain('[Liberação]');
    expect(ver({ status_geral: 'Em Analise Engenharia' })).toContain('[Engenharia]');
  });
  it('terminada tem todos os passos feitos; cancelada e situação desconhecida não têm passos', () => {
    const r = passosDaOp(op({ status_geral: 'Faturado' }))!;
    expect(r.atual).toBe(r.etapas.length);
    expect(passosDaOp(op({ status_geral: 'Cancelado' }))).toBeNull();
    expect(passosDaOp(op({ status_geral: 'Situação nova' }))).toBeNull();
  });
  it('toda etapa que o sistema conhece tem passo, e nenhum nome se repete', () => {
    for (const s of ETAPAS_OP.flatMap(e => e.match)) for (const fluxo of ['adaptacao_matriz', 'adaptacao_externa', 'fabricacao_serralheria_envio', 'envio_adaptacao_terceiro', 'envio_material', 'somente_servico_terceiro', null]) for (const tipo of ['Adaptação', 'Radio', 'Garantia', 'Venda para Envio']) {
      const r = passosDaOp(op({ status_geral: s, fluxo_entrega: fluxo, tipo_projeto: tipo }));
      expect(r, `${s} ${fluxo} ${tipo}`).not.toBeNull();
      expect(new Set(r!.etapas).size).toBe(r!.etapas.length);
      expect(r!.atual).toBeGreaterThanOrEqual(0);
    }
  });
});
