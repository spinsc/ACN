import { describe, it, expect } from 'vitest';
import { esperaDoPcp, textoDaEspera, type OpEsperando } from '../../PcpEspera';

// 15/12/2026 é uma terça. Horários locais (sem "Z"): o relógio de horas úteis conta 8h às 17h45, seg a sex.
const AGORA = new Date('2026-12-15T12:00:00');
const HA_DUAS_SEMANAS = '2026-12-01T08:00:00';   // muito acima de 48 h úteis
const ONTEM = '2026-12-14T08:00:00';             // 9,75 h de ontem + 4 h de hoje = 13,75 h

const op = (extra: Partial<OpEsperando>): OpEsperando => ({ status_geral: 'Em Espera PCP', data_chegada_pcp: ONTEM, fluxo_entrega: 'adaptacao_matriz', almox_horas_na_fila: 0, ...extra });

describe('quantas OPs esperam o PCP (1.5)', () => {
  it('conta a triagem nova, o kit pronto e o kit com pendência; o resto não', () => {
    const r = esperaDoPcp([
      op({}),
      op({ status_geral: 'Kit OK - Aguardando PCP' }),
      op({ status_geral: 'Aguardando Almox', status_almox: 'Liberado com Pendencia' }),
      op({ status_geral: 'Aguardando Almox', status_almox: null }),
      op({ status_geral: 'Aguardando Inicio Producao' }),
    ], AGORA);
    expect(r.esperando).toBe(3);
  });

  it('a OP de envio só conta com o kit pronto (vai à embalagem), nunca pela pendência', () => {
    const r = esperaDoPcp([
      op({ status_geral: 'Kit OK - Aguardando PCP', fluxo_entrega: 'envio_material' }),
      op({ status_geral: 'Aguardando Almox', status_almox: 'Liberado com Pendencia', fluxo_entrega: 'envio_material' }),
      op({ status_geral: 'Aguardando Almox', status_almox: 'Liberado com Pendencia', tipo_projeto: 'Venda para Envio' }),
    ], AGORA);
    expect(r.esperando).toBe(1);
  });

  it('o que o Comercial pausou não espera o PCP', () => {
    expect(esperaDoPcp([op({ pausa_comercial_em: '2026-12-10T10:00:00' })], AGORA)).toEqual({ esperando: 0, paradas: 0, maiorHoras: null });
  });

  it('parada é a que passou de 48 h úteis, e a maior espera vale', () => {
    const r = esperaDoPcp([op({ data_chegada_pcp: HA_DUAS_SEMANAS }), op({})], AGORA);
    expect(r.paradas).toBe(1);
    expect(r.maiorHoras).toBeCloseTo(10 * 9.75 + 4, 2);   // de 01/12 a 14/12 são 10 dias úteis inteiros, mais 4 h de hoje
  });

  it('o tempo em que o kit esteve na fila do Almoxarifado não conta', () => {
    const r = esperaDoPcp([op({ data_chegada_pcp: HA_DUAS_SEMANAS, almox_horas_na_fila: 100 })], AGORA);
    expect(r.paradas).toBe(0);
    expect(r.maiorHoras).toBeCloseTo(1.5, 2);
  });

  it('OP sem data de chegada conta como esperando, sem tempo', () => {
    expect(esperaDoPcp([op({ data_chegada_pcp: null })], AGORA)).toEqual({ esperando: 1, paradas: 0, maiorHoras: null });
  });

  it('o texto ao lado do número', () => {
    expect(textoDaEspera({ esperando: 46, paradas: 5, maiorHoras: 169 })).toBe('a mais antiga há 17 dias úteis');
    expect(textoDaEspera({ esperando: 1, paradas: 0, maiorHoras: 3.4 })).toBe('a mais antiga há 3 h');
    expect(textoDaEspera({ esperando: 0, paradas: 0, maiorHoras: null })).toBe('');
    expect(textoDaEspera({ esperando: 2, paradas: 0, maiorHoras: null })).toBe('');
  });
});
