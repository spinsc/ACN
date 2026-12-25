import { describe, it, expect } from 'vitest';
import { motivoQueNaoDesmembra, numerosDasUnidades, valoresDasUnidades, ajusteDaUnidade, ETAPAS_QUE_DESMEMBRAM } from '../../DesmembrarOp';

const base = { numero: 'A0001.2612', status: 'Em Espera PCP', envio: false, veValores: true };

describe('desmembrar uma OP', () => {
  it('só antes de o PCP liberar a lista', () => {
    for (const s of ETAPAS_QUE_DESMEMBRAM) expect(motivoQueNaoDesmembra({ ...base, status: s })).toBe('');
    for (const s of ['Aguardando Almox', 'Aguardando Inicio Producao', 'Em Producao', 'Faturado', 'Cancelado']) {
      expect(motivoQueNaoDesmembra({ ...base, status: s })).toContain('antes de o PCP liberar');
    }
  });
  it('não desmembra envio, unidade de lote nem sem ver valores', () => {
    expect(motivoQueNaoDesmembra({ ...base, envio: true })).toContain('envio');
    expect(motivoQueNaoDesmembra({ ...base, numero: 'A0001.2612/02' })).toContain('unidade de um lote');
    expect(motivoQueNaoDesmembra({ ...base, veValores: false })).toContain('Ver valores');
  });
  it('números das unidades novas', () => {
    expect(numerosDasUnidades('A0001.2612', 3)).toEqual(['A0001.2612/02', 'A0001.2612/03']);
    expect(numerosDasUnidades('A0001.2612', 1)).toEqual([]);
  });
  it('o valor é dividido em centavos, o resto na última, e nada some', () => {
    const v = valoresDasUnidades({ valor_total: 100, valor_mao_de_obra: 10, valor_mao_de_obra_serralheria: null }, 3);
    expect(v.map(x => x.valor_total)).toEqual([33.33, 33.33, 33.34]);
    expect(v.map(x => x.valor_mao_de_obra)).toEqual([3.33, 3.33, 3.34]);
    expect(v.map(x => x.valor_mao_de_obra_serralheria)).toEqual([null, null, null]);
  });
  const original = { status_geral: 'Em Espera PCP', data_entrada: '2026-12-01', data_chegada_veiculo: '2027-01-10', data_chegada_pcp: '2026-12-02T12:00:00Z', obs_devolucao: null, obs_devolucao_pcp: null };
  const unidade = (o: typeof original | Record<string, unknown>, faltam: string[] = []) =>
    ajusteDaUnidade({ original: o as typeof original, valores: { valor_total: 50 }, faltam, motivoFaltam: 'faltam dados', agora: '2026-12-24T12:00:00Z' });
  it('leva a data prometida ao cliente: em dias sem a data, e nada quando a original não tem', () => {
    const base = { original: { status_geral: 'Em Espera PCP' }, valores: {}, faltam: [], motivoFaltam: '', agora: '2026-12-24T12:00:00Z' };
    expect(ajusteDaUnidade({ ...base, original: { ...base.original, data_prometida: '2027-02-20' } })).toMatchObject({ data_prometida: '2027-02-20' });
    expect(ajusteDaUnidade({ ...base, original: { ...base.original, data_prometida: '2027-02-20', prometida_dias: 30 } })).toMatchObject({ prometida_dias: 30, data_prometida: null });
    expect('data_prometida' in ajusteDaUnidade(base)).toBe(false);
  });
  it('a unidade nova fica na situação da original, sem chassi nem placa', () => {
    const u = unidade(original);
    expect(u).toMatchObject({ quantidade: 1, chassi: null, placa: null, valor_total: 50, status_geral: 'Em Espera PCP', data_chegada_pcp: '2026-12-24T12:00:00Z', data_entrada: '2026-12-01', data_chegada_veiculo: '2027-01-10' });
  });
  it('devolvida continua devolvida, com o motivo dela', () => {
    expect(unidade({ ...original, status_geral: 'Devolvida Comercial', obs_devolucao: 'falta o carro' })).toMatchObject({ status_geral: 'Devolvida Comercial', obs_devolucao: 'falta o carro' });
    expect(unidade({ ...original, status_geral: 'Devolvida PCP', obs_devolucao_pcp: 'rever' })).toMatchObject({ status_geral: 'Devolvida PCP', obs_devolucao_pcp: 'rever', obs_devolucao: null });
  });
  it('sem os dados obrigatórios vai ao Comercial, não ao PCP', () => {
    expect(unidade(original, ['fluxo de entrega'])).toMatchObject({ status_geral: 'Devolvida Comercial', obs_devolucao: 'faltam dados', data_chegada_pcp: null });
  });
});
