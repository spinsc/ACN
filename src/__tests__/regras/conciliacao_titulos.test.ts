import { describe, expect, it } from 'vitest';
import { SEM_AJUSTE, ajusteDePartida, candidatosDoReceber, candidatosDosTitulos, erroDoAjuste, motivoQueNaoBaixa, nomeBate, sugerirDoFinanceiro } from '../../ConciliacaoTitulos';
import type { CandidatoDoFinanceiro } from '../../ConciliacaoTitulos';
import type { Titulo } from '../../ContasAPagar';
import type { ContaReceber } from '../../ContasAReceber';

// Conciliação com as contas a pagar e a receber (26/12/2026). Dados inventados.

const titulo = (x: Partial<Titulo>): Titulo => ({
  id: 't1', numero: 'TP-00001', empresa: 'ACN', situacao: 'aberto', valor: 100, valor_pago: null, vencimento: '2026-12-20', programado_para: null, pago_em: null, pago_conta_id: null,
  credor_nome: 'METALURGICA ZEBRA LTDA', credor_doc: '12345678000190', nota_numero: 555, atualizado_em: 'c1', aprovado_em: null, travado: false, valor_a_confirmar: false, ...x,
} as unknown as Titulo);
const conta = (x: Partial<ContaReceber>): ContaReceber => ({
  id: 'r1', numero: 'TR-00001', empresa: 'ACN', situacao: 'aberto', valor: 100, recebido: 0, retido: 0, desconto: 0, juros: 0, onde: 'carteira', bordero_situacao: null,
  cliente_nome: 'PREFEITURA INVENTADA', cliente_doc: '99888777000155', nota_numero: 9, vencimento: '2026-12-22', baixas: [], atualizado_em: 'c2', ...x,
} as unknown as ContaReceber);
const lanc = (valor: number, x: Partial<{ data: string; descricao: string; documento: string; conta_id: string }> = {}) =>
  ({ valor, data: '2026-12-21', descricao: 'PAGAMENTO', documento: null, conta_id: 'cb1', ...x } as { valor: number; data: string; descricao: string; documento: string | null; conta_id: string });

describe('os candidatos', () => {
  it('a conta a pagar aberta vale o título; a paga vale o que saiu, na conta que saiu; a cancelada não entra', () => {
    const c = candidatosDosTitulos([titulo({}), titulo({ id: 't2', situacao: 'pago', valor_pago: 110, pago_em: '2026-12-18', pago_conta_id: 'cb2' }), titulo({ id: 't3', situacao: 'cancelado' })]);
    expect(c.map(x => [x.id, x.valor, x.quitado, x.conta_id])).toEqual([['t1', 100, false, null], ['t2', 110, true, 'cb2']]);
    expect(c[0].aprovado).toBe(false);
  });
  it('a conta a receber aberta vale o que falta; o recebimento já feito também aparece; antecipada e reservada em borderô ficam de fora', () => {
    const c = candidatosDoReceber([
      conta({ recebido: 40, baixas: [{ id: 'b', dia: '2026-12-10', conta_id: 'cb1', recebido: 40, retido: 0, desconto: 0, juros: 0, estornada_em: null }] as ContaReceber['baixas'] }),
      conta({ id: 'r2', onde: 'antecipado' }), conta({ id: 'r3', bordero_situacao: 'montado' }),
    ]);
    expect(c.map(x => [x.id, x.valor, x.quitado])).toEqual([['r1', 60, false], ['r1', 40, true]]);
  });
});

describe('o nome que o banco cita', () => {
  it('acha uma palavra própria do nome, ou o CNPJ (inteiro ou a raiz)', () => {
    const c = { nome: 'METALURGICA ZEBRA LTDA', doc: '12345678000190' };
    expect(nomeBate({ descricao: 'PIX ENVIADO ZEBRA', documento: null }, c)).toBe(true);
    expect(nomeBate({ descricao: 'TED 12.345.678/0001-90', documento: null }, c)).toBe(true);
    expect(nomeBate({ descricao: 'PAGAMENTO LTDA COMERCIO', documento: null }, c)).toBe(false);
    expect(nomeBate({ descricao: 'Metalúrgica qualquer', documento: null }, { nome: 'METALURGICA ZEBRA', doc: null })).toBe(true);   // "METALURGICA" é palavra própria
  });
});

describe('a sugestão', () => {
  const c = candidatosDosTitulos([titulo({}), titulo({ id: 't2', numero: 'TP-00002', credor_nome: 'OUTRO FORNECEDOR', credor_doc: null, valor: 100, vencimento: '2026-12-21' }), titulo({ id: 't3', empresa: 'DETECH' })]);
  it('valor igual primeiro; no empate, quem o banco cita; a empresa da conta manda', () => {
    const s = sugerirDoFinanceiro(lanc(-100, { descricao: 'BOLETO ZEBRA' }), c, 'ACN', new Set());
    expect(s.map(x => x.id)).toEqual(['t1', 't2']);
  });
  it('título já ligado a outro lançamento não volta; entrada não casa com conta a pagar', () => {
    expect(sugerirDoFinanceiro(lanc(-100), c, 'ACN', new Set(['titulo:t1'])).map(x => x.id)).toEqual(['t2']);
    expect(sugerirDoFinanceiro(lanc(100), c, 'ACN', new Set())).toEqual([]);
  });
  it('valor diferente só entra até 2%, ou até 10% quando o nome bate', () => {
    expect(sugerirDoFinanceiro(lanc(-108), c, 'ACN', new Set())).toEqual([]);
    expect(sugerirDoFinanceiro(lanc(-108, { descricao: 'ZEBRA' }), c, 'ACN', new Set()).map(x => x.id)).toEqual(['t1']);
  });
  it('a paga só casa na conta que pagou e com o valor exato', () => {
    const p = candidatosDosTitulos([titulo({ situacao: 'pago', valor_pago: 100, pago_em: '2026-12-21', pago_conta_id: 'cb2' })]);
    expect(sugerirDoFinanceiro(lanc(-100), p, 'ACN', new Set())).toEqual([]);
    expect(sugerirDoFinanceiro(lanc(-100, { conta_id: 'cb2' }), p, 'ACN', new Set())).toHaveLength(1);
  });
});

describe('quem pode dar a baixa', () => {
  const aberto = (x: Partial<CandidatoDoFinanceiro>): CandidatoDoFinanceiro => ({ tipo: 'titulo', quitado: false, aprovado: false, travado: false, aConfirmar: false, ...x } as CandidatoDoFinanceiro);
  it('não aprovado só com Admin ou gerente; travado e valor estimado ninguém', () => {
    expect(motivoQueNaoBaixa(aberto({}), { admin: false, gerente: false } as never)).toMatch(/Admin ou o gerente/);
    expect(motivoQueNaoBaixa(aberto({}), { admin: false, gerente: true } as never)).toBeNull();
    expect(motivoQueNaoBaixa(aberto({ aprovado: true }), null)).toBeNull();
    expect(motivoQueNaoBaixa(aberto({ travado: true }), { admin: true, gerente: false } as never)).toMatch(/Travado/);
    expect(motivoQueNaoBaixa(aberto({ aConfirmar: true }), { admin: true } as never)).toMatch(/estimado/);
  });
});

describe('a diferença', () => {
  it('a pagar: o que saiu a mais é juros, a menos é desconto, e a conta tem de fechar', () => {
    expect(ajusteDePartida('titulo', 100, 103.5)).toEqual({ juros: 3.5, multa: 0, desconto: 0, retido: 0 });
    expect(ajusteDePartida('titulo', 100, 95)).toEqual({ juros: 0, multa: 0, desconto: 5, retido: 0 });
    expect(erroDoAjuste('titulo', 100, 103.5, { juros: 2, multa: 1.5, desconto: 0, retido: 0 })).toBe('');
    expect(erroDoAjuste('titulo', 100, 103.5, SEM_AJUSTE)).toMatch(/não fecha/);
    expect(erroDoAjuste('titulo', 0.3, 0.1 + 0.2, SEM_AJUSTE)).toBe('');   // centavos: 0,1 + 0,2 = 0,30
  });
  it('a receber: por padrão o resto fica em aberto; imposto retido e desconto fecham o que faltou', () => {
    expect(ajusteDePartida('receber', 100, 90)).toEqual(SEM_AJUSTE);
    expect(ajusteDePartida('receber', 100, 90, 'retido')).toEqual({ ...SEM_AJUSTE, retido: 10 });
    expect(ajusteDePartida('receber', 100, 90, 'desconto')).toEqual({ ...SEM_AJUSTE, desconto: 10 });
    expect(ajusteDePartida('receber', 100, 105)).toEqual({ ...SEM_AJUSTE, juros: 5 });
    expect(erroDoAjuste('receber', 100, 105, SEM_AJUSTE)).toMatch(/passa do que falta/);
    expect(erroDoAjuste('receber', 100, 105, { ...SEM_AJUSTE, juros: 5 })).toBe('');
    expect(erroDoAjuste('receber', 100, 90, { ...SEM_AJUSTE, retido: -1 })).toMatch(/negativo/);
  });
});
