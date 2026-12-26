// As OPs em aberto do Comercial em lista e detalhe (etapa 15 do visual novo): em que grupo a OP ou o lote aparece, o passo da linha e as chaves. Tudo inventado.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GRUPOS_DAS_OPS, chaveDaOp, chaveDoLote, ehVisaoDasOps, grupoDasOps, lembrarVisao, menorPrazo, passoDasOps, visaoLembrada } from '../../CrmLista';
import { FILA, type OpDaFila } from '../../FilaDeOps';
import type { Opl } from '../../OpTipo';

const HOJE = '2026-12-26';
const op = (x: Record<string, unknown>) => ({ id: 'x', opl: 'A1.2612', ...x }) as unknown as OpDaFila;
const produzindo = op({ status_geral: 'Em Producao' });
const devolvida = op({ status_geral: 'Devolvida Comercial' });
const liberar = op({ status_geral: 'Aguardando Liberacao Comercial' });
const pausada = op({ status_geral: 'Aguardando Almox', pausa_comercial_em: '2026-12-20T12:00:00Z' });

describe('OPs em aberto do Comercial: o grupo', () => {
  it('há um grupo por passo da fila, na mesma ordem dos chips, e o de quem não pede nada no fim', () => {
    expect(GRUPOS_DAS_OPS.map(g => g.id)).toEqual([...FILA.map(f => f.id), 'andamento']);
  });
  it('vermelho só no que é problema; pausada e a que segue o caminho ficam sem cor', () => {
    expect(GRUPOS_DAS_OPS.filter(g => g.tom === 'ruim').map(g => g.id)).toEqual(['devolvidas', 'prometida', 'almox']);
    expect(GRUPOS_DAS_OPS.filter(g => !g.tom).map(g => g.id)).toEqual(['pausadas', 'andamento']);
  });
  it('cada OP cai no passo que pede, e todo grupo devolvido existe', () => {
    expect([produzindo, devolvida, liberar, pausada].map(o => grupoDasOps([o], HOJE))).toEqual(['andamento', 'devolvidas', 'liberar', 'pausadas']);
  });
  it('o lote vale pelo passo mais urgente das unidades, em qualquer ordem', () => {
    expect(grupoDasOps([produzindo, liberar, devolvida], HOJE)).toBe('devolvidas');
    expect(grupoDasOps([pausada, liberar], HOJE)).toBe('liberar');
    expect(grupoDasOps([], HOJE)).toBe('andamento');
  });
  it('a linha diz o passo, ou nada quando a OP segue o caminho', () => {
    expect(passoDasOps([liberar, produzindo], HOJE)).toBe('Liberar ao Fiscal');
    expect(passoDasOps([produzindo], HOJE)).toBeNull();
  });
});

describe('OPs em aberto do Comercial: prazo, chaves e visão', () => {
  it('o prazo do lote é a entrega mais próxima; sem data não conta', () => {
    const l = (d: string | null) => ({ id: 'x', opl: 'A1', data_prevista_entrega: d }) as Opl;
    expect(menorPrazo([l('2027-01-10'), l(null), l('2026-12-30')])).toBe('2026-12-30');
    expect(menorPrazo([l(null)])).toBeNull();
  });
  it('abrir uma unidade não se confunde com abrir o lote', () => { expect(chaveDaOp('A1')).not.toBe(chaveDoLote('A1')); });
  describe('visão lembrada', () => {
    afterEach(() => vi.unstubAllGlobals());
    const comArmazenamento = () => { const m = new Map<string, string>(); vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v) }); };
    it('abre na Lista e lembra só Lista e Tabela (Excluídas não)', () => {
      comArmazenamento();
      expect(visaoLembrada()).toBe('lista');
      lembrarVisao('tabela'); expect(visaoLembrada()).toBe('tabela');
      lembrarVisao('excluidas'); expect(visaoLembrada()).toBe('tabela');
      expect(ehVisaoDasOps('excluidas')).toBe(false);
    });
    it('navegador sem armazenamento abre na Lista e não quebra', () => {
      vi.stubGlobal('localStorage', { getItem: () => { throw new Error('bloqueado'); }, setItem: () => { throw new Error('bloqueado'); } });
      expect(visaoLembrada()).toBe('lista'); expect(() => lembrarVisao('tabela')).not.toThrow();
    });
  });
});
