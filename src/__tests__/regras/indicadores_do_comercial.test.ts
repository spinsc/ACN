// Indicadores do Comercial (Onda 7.4 do PLANO_COMERCIAL.md; D45 a D48). Contas feitas à mão, dados inventados.
import { describe, it, expect } from 'vitest';
import { conversaoDasPropostas, diasPorEtapa, esperaDaLiberacao, mediana, noventa, type TrocaDeEtapa, type MovimentoDaOp, type CardDoIndicador } from '../../IndicadoresDoComercial';

const etapas = [
  { id: 'e1', nome: 'Lead', tipo: 'lead', ordem: 1 }, { id: 'e2', nome: 'Proposta enviada', tipo: 'enviado', ordem: 2 },
  { id: 'e3', nome: 'Empenhado', tipo: 'ganho', ordem: 3 }, { id: 'e4', nome: 'Perdido', tipo: 'perdido', ordem: 4 }, { id: 'e5', nome: 'Desistência', tipo: 'desistencia', ordem: 5 },
];
const AGORA = new Date('2026-12-25T12:00:00Z').getTime();
const em = (dia: string) => `${dia}T12:00:00Z`;
const card = (id: string, estagio_id: string, criado: string, extra: Partial<CardDoIndicador> = {}): CardDoIndicador => ({ id, estagio_id, criado_em: em(criado), ...extra });
const troca = (card: string, de: string | null, para: string, dia: string): TrocaDeEtapa => ({ oportunidade_id: card, estagio_anterior: de, estagio_novo: para, criado_em: em(dia) });

describe('mediana e 9 em cada 10', () => {
  it('contas à mão', () => {
    expect(mediana([])).toBeNull();
    expect(mediana([5, 1, 3])).toBe(3);
    expect(mediana([1, 2, 3, 10])).toBe(2.5);
    expect(noventa([1, 2, 3, 4, 5, 6, 7, 8, 9, 30])).toBe(9);
    expect(noventa([7])).toBe(7);
  });
});

describe('das propostas enviadas, quantas viraram venda', () => {
  const cards = [
    card('a', 'e3', '2026-12-01'), card('b', 'e4', '2026-12-01', { motivo_perda: 'Preço' }), card('c', 'e2', '2026-12-10'),
    card('d', 'e3', '2026-12-01'), card('e', 'e5', '2026-12-01', { motivo_desistencia: 'Lançado por engano ou repetido' }), card('f', 'e3', '2026-05-01'),
  ];
  const trocas = [
    troca('a', 'Lead', 'Proposta enviada', '2026-12-05'), troca('b', 'Lead', 'Proposta enviada', '2026-12-05'),
    troca('e', 'Lead', 'Proposta enviada', '2026-12-05'), troca('f', 'Lead', 'Proposta enviada', '2026-05-05'),
  ];
  it('a venda que só tem a SAÍDA da etapa de envio também conta (entrou antes do histórico ou nasceu nela)', () => {
    const c = [card('s', 'e3', '2026-12-01'), card('p', 'e4', '2026-12-01', { motivo_perda: 'Prazo' })];
    const t = [troca('s', 'Proposta enviada', 'Empenhado', '2026-12-10'), troca('p', 'Proposta enviada', 'Perdido', '2026-12-11')];
    expect(conversaoDasPropostas(c, etapas, t, AGORA, 90)).toEqual({ enviadas: 2, vendas: 1, perdidas: 1, abertas: 0, taxa: 50 });
  });
  it('só quem passou pela proposta; ganho, perdido e aberto; o engano fica fora', () => {
    // a: vendida · b: perdida · c: está na proposta (aberta) · d: nunca passou pela proposta · e: engano · f: fora dos 90 dias
    expect(conversaoDasPropostas(cards, etapas, trocas, AGORA, 90)).toEqual({ enviadas: 3, vendas: 1, perdidas: 1, abertas: 1, taxa: 50 });
    expect(conversaoDasPropostas(cards, etapas, trocas, AGORA, 0)).toEqual({ enviadas: 4, vendas: 2, perdidas: 1, abertas: 1, taxa: 67 });
    expect(conversaoDasPropostas([], etapas, trocas, AGORA, 0).taxa).toBeNull();
  });
});

describe('dias em cada etapa', () => {
  const cards = [card('a', 'e3', '2026-12-01'), card('b', 'e2', '2026-12-02')];
  const trocas = [
    troca('x', 'Lead', 'Proposta enviada', '2026-11-01'),   // marca o começo do histórico
    troca('a', 'Lead', 'Proposta enviada', '2026-12-03'), troca('a', 'Proposta enviada', 'Empenhado', '2026-12-13'),
    troca('b', 'Lead', 'Proposta enviada', '2026-12-08'),
    troca('b', null, 'Proposta enviada', '2026-12-08'),   // a segunda linha antiga, sem etapa anterior, não conta
  ];
  it('passagem de menos de 1 hora (lançado e movido na hora) fica fora e é contada à parte', () => {
    const c = [card('n', 'e2', '2026-12-05')];
    const t = [...trocas, { oportunidade_id: 'n', estagio_anterior: 'Lead', estagio_novo: 'Proposta enviada', criado_em: '2026-12-05T12:30:00Z' }];
    expect(diasPorEtapa(c, etapas, t, AGORA, 90).map(x => [x.etapa, x.saidas, x.naHora])).toEqual([['Lead', 0, 1], ['Proposta enviada', 0, 0]]);
  });
  it('mede só as passagens que terminaram, da criação ou da troca anterior até sair', () => {
    const r = diasPorEtapa(cards, etapas, trocas, AGORA, 90);
    expect(r.map(t => [t.etapa, t.saidas, t.dias])).toEqual([['Lead', 2, 4], ['Proposta enviada', 1, 10]]);
  });
  it('card de antes do histórico não tem a primeira passagem contada', () => {
    const antigo = [card('a', 'e3', '2026-01-01')];
    expect(diasPorEtapa(antigo, etapas, trocas, AGORA, 90).map(t => [t.etapa, t.saidas])).toEqual([['Lead', 0], ['Proposta enviada', 1]]);
  });
});

describe('a espera pela liberação ao Fiscal', () => {
  const E = 'Aguardando Liberacao Comercial', ANTIGA = 'Aprovado CQ - Aguardando Liberacao Comercial';
  const mov = (op: string, de: string, para: string, dia: string): MovimentoDaOp => ({ opl_id: op, status_anterior: de, status_novo: para, data_hora: em(dia) });
  const movimentos = [
    mov('1', 'Em Producao', E, '2026-12-01'), mov('1', E, 'Aguarda Emissao NF', '2026-12-02'),
    mov('2', 'Em Producao', E, '2026-12-01'), mov('2', E, 'Aguarda Emissao NF', '2026-12-15'),
    mov('3', 'Em Producao', E, '2026-12-20'),
    mov('4', 'Em Producao', E, '2026-12-10'),   // saiu sem registro: a OP já não está lá, não conta como esperando
    mov('5', 'Em Producao', E, '2026-12-10'),   // OP excluída (não lida)
  ];
  const ops = new Map([
    ['1', { status_geral: 'Faturado', responsavel_comercial: 'Ana' }], ['2', { status_geral: 'Faturado', responsavel_comercial: 'Beto' }],
    ['3', { status_geral: E, responsavel_comercial: 'Ana' }], ['4', { status_geral: 'Faturado', responsavel_comercial: 'Ana' }],
  ]);
  it('soma as liberações e quem espera agora', () => {
    expect(esperaDaLiberacao(movimentos, ops, AGORA, 90, '')).toEqual({ saidas: 2, mediana: 7.5, noventa: 14, esperando: 1, maisAntiga: 5 });
  });
  it('o nome antigo da etapa é a mesma espera; voltar à produção não é liberação', () => {
    const m = [mov('a', 'Em Producao', ANTIGA, '2026-12-01'), mov('a', ANTIGA, E, '2026-12-03'), mov('a', E, 'Aguarda Emissao NF', '2026-12-05'),
      mov('b', 'Em Producao', E, '2026-12-01'), mov('b', E, 'Em Producao', '2026-12-04')];
    const o = new Map([['a', { status_geral: 'Faturado' }], ['b', { status_geral: 'Em Producao' }]]);
    expect(esperaDaLiberacao(m, o, AGORA, 90, '')).toEqual({ saidas: 1, mediana: 4, noventa: 4, esperando: 0, maisAntiga: null });
  });
  it('o filtro de responsável vale também para o vendedor da OP', () => {
    const o = new Map([['1', { status_geral: 'Faturado', responsavel_comercial: 'Beto', vendedor: 'Ana' }]]);
    expect(esperaDaLiberacao(movimentos, o, AGORA, 90, 'Ana').saidas).toBe(1);
  });
  it('o filtro de responsável vale', () => {
    expect(esperaDaLiberacao(movimentos, ops, AGORA, 90, 'Ana')).toEqual({ saidas: 1, mediana: 1, noventa: 1, esperando: 1, maisAntiga: 5 });
    expect(esperaDaLiberacao(movimentos, ops, AGORA, 90, 'Ninguém')).toEqual({ saidas: 0, mediana: null, noventa: null, esperando: 0, maisAntiga: null });
  });
});
