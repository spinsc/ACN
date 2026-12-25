import { describe, expect, it } from 'vitest';
import { colunaDe, contarLote, diasAteAEntrega, itensDaColuna, itensDaLista, itensDaTabela, nomeDeQuemExecuta, ordenar, resumoDaOp, resumoDoLote, tomDaOp } from '../../ProducaoLista';
import type { Opl } from '../../OpTipo';

// Adaptação no visual novo (etapa 5): o quadro e a lista. OPs inventadas; "hoje" é sexta, 25/12/2026.
const HOJE = '2026-12-25';
const op = (opl: string, prazo: string | null, extra: Partial<Opl> = {}): Opl => ({ id: opl, opl, data_prevista_entrega: prazo, status_geral: 'Aguardando Inicio Producao', ...extra });

describe('a coluna é a urgência da data', () => {
  it.each([[null, 'sem_prazo'], ['2026-12-24', 'atrasadas'], ['2026-12-25', 'hoje'], ['2026-12-26', 'amanha'], ['2026-12-27', 'semana'], ['2027-01-01', 'semana'], ['2027-01-02', 'depois']])('%s → %s', (prazo, coluna) => {
    expect(colunaDe(op('A1', prazo), HOJE)).toBe(coluna);
  });
  it('dias até a entrega: passou é negativo, sem data não afirma nada', () => {
    expect([diasAteAEntrega('2026-12-21', HOJE), diasAteAEntrega(HOJE, HOJE), diasAteAEntrega('2027-01-01', HOJE), diasAteAEntrega(null, HOJE), diasAteAEntrega('torta', HOJE)]).toEqual([-4, 0, 7, null, null]);
  });
});

describe('a ordem', () => {
  it('a data manda; a prioridade só desempata o mesmo dia', () => {
    const l = [op('C', '2026-12-28'), op('B', '2026-12-27', { prioridade_dia: 2 }), op('A', '2026-12-27'), op('D', '2026-12-27', { prioridade_dia: 1 }), op('E', '2026-12-29', { prioridade_dia: 1 }), op('F', null)];
    expect(l.sort(ordenar).map((o) => o.opl)).toEqual(['D', 'B', 'A', 'C', 'E', 'F']);
  });
});

describe('o lote', () => {
  const lote = [op('A9/02', '2026-12-28'), op('A9/01', '2026-12-28'), op('A9/03', '2026-12-20'), op('A8', '2026-12-28')];
  it('no quadro junta as unidades da MESMA coluna, em ordem', () => {
    const semana = itensDaColuna(lote, 'semana', HOJE);
    expect(semana.map((i) => (i.tipo === 'lote' ? i.irmaos.map((o) => o.opl).join('+') : i.o.opl))).toEqual(['A8', 'A9/01+A9/02']);
    expect(itensDaColuna(lote, 'atrasadas', HOJE)).toMatchObject([{ tipo: 'op', o: { opl: 'A9/03' } }]);   // sozinha na coluna não é lote
  });
  it('na lista, o lote aberto mostra as unidades logo abaixo', () => {
    const nomes = (abertos: Record<string, boolean>) => itensDaLista(lote, abertos, HOJE).map((i) => (i.tipo === 'lote' ? 'lote' : i.o.opl + (i.doLote ? '*' : '')));
    expect(nomes({})).toEqual(['A9/03', 'A8', 'lote']);
    expect(nomes({ 'lote:semana:A9': true })).toEqual(['A9/03', 'A8', 'lote', 'A9/01*', 'A9/02*']);
  });
  it('na tabela junta as unidades de qualquer data, na ordem da leitura', () => {
    expect(itensDaTabela(lote).map((g) => g.irmaos.map((o) => o.opl).join('+'))).toEqual(['A9/01+A9/02+A9/03', 'A8']);
  });
  it('conta cada situação e quem está sem dono', () => {
    const l = [op('A9/01', null), op('A9/02', null, { status_geral: 'Em Producao', responsavel_producao: 'X' }), op('A9/03', null, { status_geral: 'Retrabalho', equipe_nome: 'E' }), op('A9/04', null, { status_geral: 'Em Retrabalho' })];
    expect(contarLote(l)).toEqual({ aguardando: 1, emProducao: 1, retrabalho: 2, semDono: 2 });
    expect(resumoDoLote(l)).toBe('Lote de 4 · 1 para iniciar · 1 em produção · 2 em retrabalho · 2 sem responsável');
  });
});

describe('o que a linha diz', () => {
  it('em que pé está', () => {
    expect(resumoDaOp(op('A', null))).toBe('para iniciar');
    expect(resumoDaOp(op('A', null), 'Carro chega em 27/12')).toBe('carro chega em 27/12');
    expect(resumoDaOp(op('A', null, { status_geral: 'Em Producao', boxes: ['BOX 03'] }))).toBe('em produção · BOX 03');
    expect(resumoDaOp(op('A', null, { status_geral: 'Em Producao', pausado: true }))).toBe('pausada · sem BOX');
    expect(resumoDaOp(op('A', null, { status_geral: 'Retrabalho' }))).toBe('retrabalho para iniciar');
    expect(resumoDaOp(op('A', null, { status_geral: 'Em Retrabalho', boxes: ['BOX 01', 'BOX 02'] }))).toBe('em retrabalho · BOX 01 + BOX 02');
  });
  it('quem executa', () => {
    expect(nomeDeQuemExecuta(op('A', null))).toBeNull();
    expect(nomeDeQuemExecuta(op('A', null, { modo_execucao: 'equipe', equipe_nome: 'Norte', responsavel_producao: 'X' }))).toBe('Norte (equipe)');
    expect(nomeDeQuemExecuta(op('A', null, { modo_execucao: 'equipe', responsavel_producao: 'X' }))).toBeNull();
    expect(nomeDeQuemExecuta(op('A', null, { modo_execucao: 'dupla', responsavel_producao: 'X', tecnico_producao_2_nome: 'Y' }))).toBe('X + Y');
    expect(nomeDeQuemExecuta(op('A', null, { responsavel_producao: 'X', tecnico_producao_2_nome: 'Y' }))).toBe('X');
  });
  it('vermelho só para a vencida e a reprovada; âmbar para a que vence hoje', () => {
    expect([tomDaOp(op('A', '2026-12-20'), HOJE), tomDaOp(op('A', HOJE), HOJE), tomDaOp(op('A', '2026-12-26'), HOJE), tomDaOp(op('A', null, { status_geral: 'Retrabalho' }), HOJE)]).toEqual(['ruim', 'atencao', 'neutro', 'ruim']);
  });
});
