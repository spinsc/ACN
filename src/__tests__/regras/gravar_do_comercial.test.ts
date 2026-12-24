import { describe, it, expect, vi, beforeEach } from 'vitest';

// banco de mentira: um card num estágio e uma OP com uma lista de itens; a gravação só acha a linha se os filtros baterem
const card = { id: 'c1', estagio_id: 'est-enviado' };
const op = { id: 'o1', itens_vendidos: [{ nome: 'ZZ Item', quantidade: 2 }] as unknown[] };
const gravadas: unknown[] = [];
let erroDeLeitura: { message: string } | null = null;
let etapaNoBanco = 'Aguardando Almox';

vi.mock('../../banco', () => {
  const update = (tabela: 'card' | 'op') => (mudanca: Record<string, unknown>) => {
    const filtros: [string, unknown][] = [];
    const q = {
      eq: (c: string, v: unknown) => { filtros.push([c, v]); return q; },
      is: (c: string, v: unknown) => { filtros.push([c, v]); return q; },
      select: async () => {
        const linha = (tabela === 'card' ? card : op) as Record<string, unknown>;
        const bate = filtros.every(([c, v]) => (linha[c] ?? null) === v);
        if (bate) gravadas.push(mudanca);
        return { data: bate ? [{ id: linha.id }] : [], error: null };
      },
    };
    return q;
  };
  return {
    bancoCrm: { from: () => ({ update: update('card') }) },
    bancoOp: { from: () => ({
      update: update('op'),
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: erroDeLeitura ? null : { itens_vendidos: op.itens_vendidos, status_geral: etapaNoBanco }, error: erroDeLeitura }) }) }),
    }) },
  };
});

const { gravarCardNoEstagio, gravarItensVendidos, itensIguais, FRASE_CARD_MUDOU, FRASE_ITENS_MUDARAM } = await import('../../GravarDoComercial');

beforeEach(() => { gravadas.length = 0; erroDeLeitura = null; etapaNoBanco = 'Aguardando Almox'; });

describe('o card só muda se ainda está onde a tela o mostrava', () => {
  it('no mesmo estágio grava', async () => {
    expect((await gravarCardNoEstagio(card, { estagio_id: 'x' })).erro).toBe('');
    expect(gravadas).toHaveLength(1);
  });
  it('outra pessoa moveu o card: nada é gravado e a tela diz por quê', async () => {
    expect((await gravarCardNoEstagio({ id: 'c1', estagio_id: 'est-lead' }, { estagio_id: 'x' })).erro).toBe(FRASE_CARD_MUDOU);
    expect(gravadas).toHaveLength(0);
  });
});

describe('os itens vendidos só se gravam se ninguém os mudou', () => {
  const novos = [{ nome: 'ZZ Item', quantidade: 3 }];
  it('lista igual à lida: grava (chave vazia e ordem das chaves não contam)', async () => {
    expect((await gravarItensVendidos('o1', [{ quantidade: 2, nome: 'ZZ Item', sem_estrutura: undefined }], novos)).erro).toBe('');
    expect(gravadas).toHaveLength(1);
  });
  it('outra pessoa mudou a lista: não grava', async () => {
    expect((await gravarItensVendidos('o1', [{ nome: 'ZZ Item', quantidade: 1 }], novos)).erro).toBe(FRASE_ITENS_MUDARAM);
    expect(gravadas).toHaveLength(0);
  });
  it('o kit fechou enquanto a pessoa editava: quem não é gerente não grava, o gerente grava', async () => {
    etapaNoBanco = 'Aguardando Inicio Producao';
    expect((await gravarItensVendidos('o1', op.itens_vendidos, novos, { travarNoKit: true })).erro).toContain('kit desta OP foi fechado');
    expect(gravadas).toHaveLength(0);
    expect((await gravarItensVendidos('o1', op.itens_vendidos, novos)).erro).toBe('');
    expect(gravadas).toHaveLength(1);
  });
  it('sem conseguir ler, não grava', async () => {
    erroDeLeitura = { message: 'sem resposta' };
    expect((await gravarItensVendidos('o1', op.itens_vendidos, novos)).erro).toContain('Não consegui conferir');
    expect(gravadas).toHaveLength(0);
  });
  it('comparação de listas', () => {
    expect(itensIguais([], null)).toBe(true);
    expect(itensIguais([{ a: 1 }], [{ a: 1, b: null }])).toBe(true);
    expect(itensIguais([{ a: 1 }, { a: 2 }], [{ a: 2 }, { a: 1 }])).toBe(false);
  });
});
