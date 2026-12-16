// 16/12/2026 (pedido do Matheus): o Controle de Qualidade saiu do fluxo. Concluir a produção leva a OP direto à etapa seguinte; a OS veicular vai ao Fiscal (cobrada) ou a Concluído.
import { describe, it, expect } from 'vitest';
import { statusAposProducao, oQueVemDepoisDaProducao } from '../../FluxoEntrega';
import { statusAposExecucao, CAMINHOS_DA_OS } from '../../SacFluxo';
import { ETAPAS_OP } from '../../EtapasOp';

describe('para onde vai a OP quando a Adaptação conclui', () => {
  it('a venda comum espera o Comercial', () => {
    expect(statusAposProducao({ fluxo_entrega: 'adaptacao_matriz' })).toBe('Aguardando Liberacao Comercial');
  });
  it('a serralheria com envio vai embalar', () => {
    expect(statusAposProducao({ fluxo_entrega: 'fabricacao_serralheria_envio' })).toBe('Aguardando Embalagem');
  });
  it('com faturamento antecipado vai ao Fiscal ou, com a nota emitida, à entrega', () => {
    expect(statusAposProducao({ fluxo_entrega: 'adaptacao_matriz', fat_antecipado_em: '2026-12-01' })).toBe('Aguarda Emissao NF');
    expect(statusAposProducao({ fluxo_entrega: 'adaptacao_matriz', fat_antecipado_em: '2026-12-01', data_emissao_nf: '2026-12-02' })).toBe('Faturado e Disponivel para Entrega');
  });
  it('a OP de garantia vai direto ao Fiscal', () => {
    expect(statusAposProducao({ fluxo_entrega: 'envio_material', tipo_projeto: 'Garantia' })).toBe('Aguarda Emissao NF');
  });
  it('a frase diz para onde foi', () => {
    expect(oQueVemDepoisDaProducao('Aguardando Liberacao Comercial')).toBe('segue para a liberação do Comercial');
    expect(oQueVemDepoisDaProducao('Aguardando Embalagem')).toBe('segue para a embalagem e o frete');
    expect(oQueVemDepoisDaProducao('Aguarda Emissao NF')).toBe('segue para o Fiscal');
  });
});

describe('a OS veicular do SAC', () => {
  it('cobrada vai ao SAC enviar ao Fiscal; sem cobrança já está concluída', () => {
    expect(statusAposExecucao({ cobranca: 'cobrada' } as never)).toBe('Aguardando Envio Fiscal');
    expect(statusAposExecucao({ cobranca: 'garantia' } as never)).toBe('Concluído');
  });
  it('nenhum caminho da OS passa pelo CQ, e nenhuma etapa da OP é o CQ', () => {
    expect(Object.values(CAMINHOS_DA_OS).flat()).not.toContain('Aguardando CQ');
    expect(ETAPAS_OP.flatMap((e) => e.match)).not.toContain('Aguardando CQ');
  });
});
