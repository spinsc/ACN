import { describe, it, expect, vi, beforeEach } from 'vitest';

// banco de mentira: uma OS que está numa etapa; a gravação só acha a linha se os filtros baterem
const linha = { id: '1', status: 'Cancelada' };
const filtros: [string, unknown][] = [];
vi.mock('../../banco', () => ({
  bancoSac: { from: () => ({ update: () => {
    const q = {
      eq: (c: string, v: unknown) => { filtros.push([c, v]); return q; },
      select: async () => ({ data: filtros.every(([c, v]) => (linha as Record<string, unknown>)[c] === v) ? [{ id: '1' }] : [], error: null }),
    };
    return q;
  } }) },
}));
vi.mock('../../PcpSeguroDados', () => ({ gravarSeAindaEstiver: async () => ({ resultado: 'mudou', erro: '' }) }));

const { gravarOSSeNaEtapa, gravarOPSeNaEtapa } = await import('../../GravarSeNaEtapa');

describe('passagem de etapa só vale onde a tela viu', () => {
  beforeEach(() => { filtros.length = 0; });
  it('OS cancelada enquanto a janela estava aberta não volta', async () => {
    const r = await gravarOSSeNaEtapa({ id: '1', status: 'Em Execução', numero_os: 'OS-1' }, { status: 'Concluído' });
    expect(filtros).toContainEqual(['status', 'Em Execução']);
    expect(r.error?.message).toContain('Não foi possível gravar: a OS OS-1');
  });
  it('OS na mesma etapa grava', async () => {
    expect((await gravarOSSeNaEtapa({ id: '1', status: 'Cancelada' }, { status: 'Aprovado' })).error).toBeNull();
  });
  it('OP que mudou devolve o motivo', async () => {
    const r = await gravarOPSeNaEtapa({ id: '2', opl: 'A1', status_geral: 'Em Analise Engenharia' }, { status_geral: 'Em Espera PCP' });
    expect(r.error?.message).toContain('a OP A1 mudou de etapa');
  });
});
