// Data prometida ao cliente (Onda 4 do PLANO_COMERCIAL.md). Dados inventados, contas feitas à mão; hoje = 10/01/2027.
import { describe, it, expect } from 'vitest';
import {
  situacaoDaPrometida, textoDaPrometida, resumoDaPrometida, explicacaoDoRisco, podeMudarPrometida, permiteDias, formInicial, erroDoForm, pedidoParaGravar,
  diasParados, perguntaDaRetomada, cardsEmRisco, textoDoCarroDaOp, unidadesEsperandoCarro,
} from '../../DataPrometida';
import { situacaoDoAvisoDoCalendario } from '../../CalendarioAviso';
import type { UsuarioLogado } from '../../UsuarioLogado';
import type { Opl } from '../../OpTipo';

const HOJE = '2027-01-10';
const op = (extra: Record<string, unknown> = {}) => ({ id: '1', opl: 'ZZ1.2701', status_geral: 'Em Producao', ...extra }) as unknown as Opl;

describe('situação da data prometida', () => {
  it('com data: no prazo, vencida e previsão depois', () => {
    expect(situacaoDaPrometida(op({ data_prometida: '2027-01-20', data_prevista_entrega: '2027-01-20' }), HOJE)).toMatchObject({ tipo: 'data', risco: null });
    expect(situacaoDaPrometida(op({ data_prometida: '2027-01-09' }), HOJE)).toMatchObject({ risco: 'vencida' });
    expect(situacaoDaPrometida(op({ data_prometida: '2027-01-10' }), HOJE)).toMatchObject({ risco: null });
    expect(situacaoDaPrometida(op({ data_prometida: '2027-01-20', data_prevista_entrega: '2027-01-21' }), HOJE)).toMatchObject({ risco: 'previsao' });
  });
  it('entregue ou cancelada não tem risco', () => {
    for (const status_geral of ['Faturado', 'Cancelado']) expect(situacaoDaPrometida(op({ data_prometida: '2027-01-01', status_geral }), HOJE)).toMatchObject({ risco: null });
  });
  it('em dias: a referência vem da previsão de chegada e só há risco antes dela vencer', () => {
    // chegada prevista 15/01 + 10 dias = 25/01; previsão 28/01 passa
    const s = situacaoDaPrometida(op({ prometida_dias: 10, data_chegada_veiculo: '2027-01-15', data_prevista_entrega: '2027-01-28' }), HOJE);
    expect(s).toMatchObject({ tipo: 'dias', referencia: '2027-01-25', risco: 'previsao' });
    // chegada prevista que já passou sem o carro: a referência (05/01) ficou para trás, não avisa
    expect(situacaoDaPrometida(op({ prometida_dias: 4, data_chegada_veiculo: '2027-01-01', data_prevista_entrega: '2027-02-01' }), HOJE)).toMatchObject({ referencia: '2027-01-05', risco: null });
    // o carro já chegou e a data ainda não saiu: não há referência
    expect(situacaoDaPrometida(op({ prometida_dias: 10, veiculo_chegou_em: '2027-01-05T12:00:00Z', data_chegada_veiculo: '2027-01-15', data_prevista_entrega: '2027-01-28' }), HOJE)).toMatchObject({ referencia: null });
    // sem previsão de chegada não há referência
    expect(situacaoDaPrometida(op({ prometida_dias: 10 }), HOJE)).toMatchObject({ tipo: 'dias', referencia: null, risco: null });
  });
  it('fábrica pronta: a previsão não é risco, mas a data ainda vence', () => {
    for (const status_geral of ['Aguardando Liberacao Comercial', 'Aguarda Emissao NF', 'Faturado e Disponivel para Entrega']) {
      expect(situacaoDaPrometida(op({ data_prometida: '2027-01-20', data_prevista_entrega: '2027-01-25', status_geral }), HOJE)).toMatchObject({ risco: null });
      expect(situacaoDaPrometida(op({ data_prometida: '2027-01-02', status_geral }), HOJE)).toMatchObject({ risco: 'vencida' });
    }
  });
  it('sem promessa', () => {
    expect(situacaoDaPrometida(op(), HOJE)).toEqual({ tipo: 'sem' });
    expect(textoDaPrometida(op())).toBe('sem data prometida');
    expect(textoDaPrometida(op({ prometida_dias: 30 }))).toBe('30 dia(s) depois da chegada do carro');
    expect(textoDaPrometida(op({ prometida_dias: 30, data_prometida: '2027-02-02' }))).toBe('02/02/2027');
  });
  it('o selo é vermelho só com risco', () => {
    expect(resumoDaPrometida(situacaoDaPrometida(op({ data_prometida: '2027-01-20', data_prevista_entrega: '2027-01-22' }), HOJE)))
      .toEqual({ texto: 'Prometida 20/01/2027 · previsão 22/01/2027', alerta: true });
    expect(resumoDaPrometida(situacaoDaPrometida(op({ data_prometida: '2027-01-20' }), HOJE))).toEqual({ texto: 'Prometida 20/01/2027', alerta: false });
    expect(explicacaoDoRisco(situacaoDaPrometida(op({ data_prometida: '2027-01-02' }), HOJE))).toContain('já passou');
    expect(explicacaoDoRisco(situacaoDaPrometida(op(), HOJE))).toBe('');
  });
});

describe('quem muda e o que grava', () => {
  const usuario = (extra: Record<string, unknown>) => ({ id: 'u1', nome: 'Vendedora ZZ', perfil: 'Comercial', ...extra }) as unknown as UsuarioLogado;
  it('gerente, Admin, vendedor ou responsável da OP; mais ninguém', () => {
    expect(podeMudarPrometida(usuario({ perfil: 'Gerente Comercial' }), op())).toBe(true);
    expect(podeMudarPrometida(usuario({ perfil: 'Admin' }), op())).toBe(true);
    expect(podeMudarPrometida(usuario({}), op({ vendedor_pessoa_id: 'u1' }))).toBe(true);
    expect(podeMudarPrometida(usuario({}), op({ responsavel_comercial: 'Vendedora ZZ' }))).toBe(true);
    expect(podeMudarPrometida(usuario({}), op({ vendedor_pessoa_id: 'u2', vendedor: 'Outra ZZ' }))).toBe(false);
  });
  it('promessa em dias só onde há carro', () => {
    expect(permiteDias(op({ fluxo_entrega: 'adaptacao_matriz' }))).toBe(true);
    expect(permiteDias(op({ fluxo_entrega: 'envio_material' }))).toBe(false);
    expect(permiteDias(op({ tipo_projeto: 'Venda para Envio' }))).toBe(false);
  });
  it('a janela exige valor novo e motivo', () => {
    const o = op({ data_prometida: '2027-01-20' });
    const f = formInicial(o);
    expect(f).toEqual({ modo: 'data', data: '2027-01-20', dias: '', motivo: '' });
    expect(erroDoForm({ ...f, motivo: 'porque sim' }, o)).toBe('Essa já é a data prometida da OP.');
    expect(erroDoForm({ ...f, data: '', motivo: 'porque sim' }, o)).toBe('Informe a data prometida.');
    expect(erroDoForm({ ...f, data: '2027-01-25', motivo: 'oi' }, o)).toBe('Escreva o motivo (pelo menos 5 letras).');
    expect(erroDoForm({ ...f, data: '2027-01-25', motivo: 'cliente pediu' }, o)).toBeNull();
    expect(erroDoForm({ ...f, modo: 'dias', dias: '4000', motivo: 'cliente pediu' }, o)).toContain('0 a 3650');
  });
  it('grava o que a tela viu, para o banco recusar se mudou', () => {
    const o = op({ prometida_dias: 30, data_prometida: '2027-02-01' });
    expect(formInicial(o).modo).toBe('dias');
    expect(pedidoParaGravar('1', { modo: 'dias', data: '', dias: '45', motivo: ' peça atrasou ' }, o))
      .toEqual({ p_id: '1', p_data: null, p_dias: 45, p_motivo: 'peça atrasou', p_data_vista: '2027-02-01', p_dias_vistos: 30 });
  });
});

describe('retomada da pausa (D27)', () => {
  it('os dias contam pelo dia de Brasília', () => {
    expect(diasParados('2027-01-08T02:00:00Z', HOJE)).toBe(3);   // 07/01 às 23h no horário de Brasília
    expect(diasParados('2027-01-10T12:00:00Z', HOJE)).toBe(0);
    expect(diasParados(null, HOJE)).toBe(0);
  });
  it('só pergunta quando há data prometida e dia parado', () => {
    const pausada = { pausa_comercial_em: '2027-01-06T12:00:00Z' };
    expect(perguntaDaRetomada([op(pausada)], HOJE)).toBe('');
    expect(perguntaDaRetomada([op({ ...pausada, data_prometida: '2027-01-20', pausa_comercial_em: '2027-01-10T12:00:00Z' })], HOJE)).toBe('');
    const p = perguntaDaRetomada([op({ ...pausada, data_prometida: '2027-01-20' })], HOJE);
    expect(p).toContain('OP ZZ1.2701 tem data prometida ao cliente (20/01/2027)');
    expect(p).toContain('(4)');
    expect(perguntaDaRetomada([op({ ...pausada, data_prometida: '2027-01-20' }), op({ ...pausada, prometida_dias: 5 })], HOJE)).toContain('2 unidades');
    expect(perguntaDaRetomada([op({ ...pausada, data_prometida: '2027-01-20' }), op({ pausa_comercial_em: '2027-01-08T12:00:00Z', prometida_dias: 5 })], HOJE)).toContain('até 4, conforme a unidade');
  });
});

describe('lista, card, carro e lote', () => {
  it('card em risco quando alguma OP dele está', () => {
    const s = cardsEmRisco([
      op({ crm_oportunidade_id: 'c1', data_prometida: '2027-01-02' }),
      op({ crm_oportunidade_id: 'c2', data_prometida: '2027-01-30' }),
      op({ data_prometida: '2027-01-02' }),
    ] as unknown as Parameters<typeof cardsEmRisco>[0], HOJE);
    expect([...s]).toEqual(['c1']);
  });
  it('texto do carro', () => {
    expect(textoDoCarroDaOp(op({ fluxo_entrega: 'adaptacao_matriz', veiculo_chegou_em: '2027-01-05T01:00:00Z' }))).toBe('carro chegou 04/01');
    expect(textoDoCarroDaOp(op({ fluxo_entrega: 'adaptacao_matriz', data_chegada_veiculo: '2027-01-15' }))).toBe('carro previsto 15/01');
    expect(textoDoCarroDaOp(op({ fluxo_entrega: 'envio_material', data_chegada_veiculo: '2027-01-15' }))).toBe('');
  });
  it('só as unidades que ainda esperam o carro', () => {
    const l = unidadesEsperandoCarro([
      op({ opl: 'A/01', fluxo_entrega: 'adaptacao_matriz' }),
      op({ opl: 'A/02', fluxo_entrega: 'adaptacao_matriz', veiculo_chegou_em: '2027-01-05T12:00:00Z' }),
      op({ opl: 'A/03', fluxo_entrega: 'envio_material' }),
      op({ opl: 'A/04', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Cancelado' }),
    ]);
    expect(l.map(u => u.opl)).toEqual(['A/01']);
  });
  it('o aviso de risco é vermelho no painel', () => {
    expect(situacaoDoAvisoDoCalendario('op_entrega:abc#risco:2027-02-01', HOJE)).toEqual({ texto: 'Entrega em risco', tom: 'erro' });
    expect(situacaoDoAvisoDoCalendario('op_entrega:abc:2027-02-01', HOJE).texto).toBe('Vence em 22 dias');
  });
});
