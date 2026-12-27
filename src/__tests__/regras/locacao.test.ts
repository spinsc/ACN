// Locação de rádios (PLANO_LOCACAO_RADIOS.md, L1 e L2): regras puras. Dados inventados.
import { describe, expect, it } from 'vitest';
import {
  alertasDoContrato, erroDaLocacao, erroDoContrato, erroDoDia, formVazio, jaCadastradas, lerLeitura, lerSeries, mesSugerido, normalizarSerie,
  payloadDoContrato, radiosQuePodemSair, consertoCancelavel, consertoPronto, defeitosPreenchidos, erroDoDefeito, saldoDeAcessorios, situacaoDoContrato, situacaoDoRadio, type AcessorioLocacao,
} from '../../Locacao';

const HOJE = '2026-12-26';

describe('número de série', () => {
  it('traço, espaço e maiúscula não mudam o rádio', () => {
    expect(normalizarSerie(' zz-001 ')).toBe('ZZ001');
    expect(normalizarSerie('ZZ 001')).toBe(normalizarSerie('zz001'));
  });
  it('lista colada: separa, tira repetida e a que não tem letra nem número', () => {
    const r = lerSeries('ZZ-001\nZZ-002, zz001;\n--\n\nZZ-003\t');
    expect(r.series).toEqual(['ZZ-001', 'ZZ-002', 'ZZ-003']);
    expect(r.repetidas).toEqual(['zz001']);
    expect(r.invalidas).toEqual(['--']);
  });
  it('avisa as que já existem, sem contar o próprio rádio na correção', () => {
    const radios = [{ id: 'a', serie: 'ZZ-001' }, { id: 'b', serie: 'ZZ-002' }];
    expect(jaCadastradas(['zz001', 'ZZ-009'], radios)).toEqual(['ZZ-001']);
    expect(jaCadastradas(['zz001'], radios, 'a')).toEqual([]);
  });
});

describe('situação do rádio e quem pode sair', () => {
  const r = (id: string, extra: Partial<{ ativo: boolean; contrato_id: string | null; ultima_volta: string | null }> = {}) => ({ id, ativo: true, contrato_id: null, ultima_volta: null, ...extra });
  it('fora de uso vence com cliente', () => {
    expect(situacaoDoRadio(r('1'))).toBe('disponivel');
    expect(situacaoDoRadio(r('1', { contrato_id: 'c' }))).toBe('com_cliente');
    expect(situacaoDoRadio(r('1', { ativo: false, contrato_id: 'c' }))).toBe('fora');
  });
  it('sai no dia em que voltou, mas não antes', () => {
    const lista = [r('1', { ultima_volta: '2026-12-10' }), r('2', { ultima_volta: '2026-12-11' }), r('3', { ativo: false }), r('4', { contrato_id: 'c' }), r('5')];
    expect(radiosQuePodemSair(lista, '2026-12-10').map(x => x.id)).toEqual(['1', '5']);
    expect(radiosQuePodemSair(lista, '2026-12-11').map(x => x.id)).toEqual(['1', '2', '5']);
  });
});

describe('situação do contrato', () => {
  const c = (extra: Record<string, unknown> = {}) => ({ cancelado_em: null, encerrado_em: null, fim_previsto: null, tem_preco: true, ...extra });
  it('vence só depois do dia do fim previsto', () => {
    expect(situacaoDoContrato(c({ fim_previsto: HOJE }), HOJE)).toBe('vigente');
    expect(situacaoDoContrato(c({ fim_previsto: '2026-12-25' }), HOJE)).toBe('vencido');
    expect(situacaoDoContrato(c({ fim_previsto: '2026-12-25', encerrado_em: HOJE }), HOJE)).toBe('encerrado');
    expect(situacaoDoContrato(c({ cancelado_em: '2026-12-01T10:00:00Z', encerrado_em: null }), HOJE)).toBe('cancelado');
  });
  it('vermelho: prazo vencido e sem preço, só no contrato vivo', () => {
    expect(alertasDoContrato(c({ fim_previsto: '2026-12-01', tem_preco: false }), HOJE)).toEqual(['Prazo vencido', 'Sem preço']);
    expect(alertasDoContrato(c({ tem_preco: false, encerrado_em: HOJE }), HOJE)).toEqual([]);
    expect(alertasDoContrato(c(), HOJE)).toEqual([]);
  });
});

describe('acessórios com o cliente', () => {
  const a = (tipo: 'saida' | 'volta', descricao: string, quantidade: number, cancelado = false): AcessorioLocacao =>
    ({ id: descricao + quantidade + tipo, descricao, tipo, quantidade, dia: HOJE, cancelado_em: cancelado ? HOJE : null, cancelado_motivo: null });
  it('soma saídas, tira voltas, ignora canceladas e zera some', () => {
    expect(saldoDeAcessorios([a('saida', 'Bateria', 10), a('volta', 'bateria ', 4), a('saida', 'Carregador', 2), a('volta', 'Carregador', 2), a('saida', 'Antena', 3, true)]))
      .toEqual([{ descricao: 'Bateria', quantidade: 6 }]);
  });
});

describe('formulário do contrato', () => {
  const ok = () => ({ ...formVazio(HOJE), empresa: 'ACN', cliente_id: 'c1', cliente_nome: 'ZZ', preco_modo: 'por_radio' as const, dia_vencimento: '10' });
  it('nada vem escolhido sozinho: empresa, cliente, jeito do preço e vencimento', () => {
    expect(erroDoContrato(formVazio(HOJE))).toMatch(/empresa/i);
    expect(erroDoContrato({ ...ok(), cliente_id: '' })).toMatch(/cliente/i);
    expect(erroDoContrato({ ...ok(), preco_modo: '' })).toMatch(/preço/i);
    expect(erroDoContrato({ ...ok(), dia_vencimento: '32' })).toMatch(/vencimento/i);
    expect(erroDoContrato(ok())).toBe('');
  });
  it('fim antes do início e mês antes do início são recusados', () => {
    expect(erroDoContrato({ ...ok(), inicio: '2026-12-10', fim_previsto: '2026-12-09' })).toMatch(/fim previsto/i);
    expect(erroDoContrato({ ...ok(), inicio: '2026-12-10', cobrar_desde: '2026-11' })).toMatch(/primeiro mês/i);
  });
  it('contrato antigo cobra a partir do mês atual; o que começa depois, do mês dele', () => {
    expect(mesSugerido('2026-03-15', HOJE)).toBe('2026-12');
    expect(mesSugerido('2027-02-01', HOJE)).toBe('2027-02');
  });
  it('o valor só vai ao banco na criação e para quem pode informá-lo', () => {
    const f = { ...ok(), valor: '100.00' };
    expect(payloadDoContrato(f, 'criar', { comValor: true })).toMatchObject({ valor: '100.00', cobrar_desde: '2026-12-01' });
    expect(payloadDoContrato(f, 'criar', { comValor: false })).not.toHaveProperty('valor');
    expect(payloadDoContrato(f, 'editar', { id: 'x', atualizado_em: 't', comValor: true })).not.toHaveProperty('valor');
    expect(payloadDoContrato(f, 'editar', { id: 'x', atualizado_em: 't' })).toMatchObject({ id: 'x', atualizado_em: 't' });
  });
});

describe('dias, leitura e erros', () => {
  it('dia do movimento: nem futuro nem antes do início', () => {
    expect(erroDoDia('2026-12-27', HOJE, '2026-12-01')).toMatch(/futuro/);
    expect(erroDoDia('2026-11-30', HOJE, '2026-12-01')).toMatch(/início/);
    expect(erroDoDia(HOJE, HOJE, '2026-12-01')).toBe('');
  });
  it('resposta fora do formato é erro, nunca "nenhum rádio"', () => {
    expect(lerLeitura(null).erro).toBeTruthy();
    expect(lerLeitura({ hoje: HOJE, radios: [] }).erro).toBeTruthy();
    expect(lerLeitura({ hoje: HOJE, radios: [], contratos: [], detalhe: { movimentos: [] } }).erro).toBeTruthy();
    expect(lerLeitura({ hoje: HOJE, radios: [], contratos: [], pode_gravar: 'sim' }).dados?.pode_gravar).toBe(false);
  });
  it('recusa do banco (código LR) vem como está; a que o dado mudou pede reler', () => {
    expect(erroDaLocacao({ code: 'LR004', message: 'Outra pessoa mudou este contrato. Leia de novo.' })).toEqual({ mensagem: 'Outra pessoa mudou este contrato. Leia de novo.', reler: true });
    expect(erroDaLocacao({ code: 'LR023', message: 'Informe o modelo do rádio.' }).reler).toBe(false);
    expect(erroDaLocacao({ code: '42501', message: 'permission denied' }).mensagem).toMatch(/permissão/);
  });
});

describe('troca, conserto e perda (L2)', () => {
  const r = (extra: Record<string, unknown> = {}) => ({ id: 'a', ativo: true, contrato_id: null, ultima_volta: null, perdido_em: null, conserto: null, ...extra });
  const conserto = (os_status: string | null) => ({ id: 'k', os_numero: 'OS-0001/2026', os_status, desde: '2026-12-20', defeito: 'não liga' });
  it('perdido vence conserto, que vence fora de uso e com cliente', () => {
    expect(situacaoDoRadio(r({ perdido_em: '2026-12-01', ativo: false }))).toBe('perdido');
    expect(situacaoDoRadio(r({ conserto: conserto('Aprovado'), ativo: false }))).toBe('no_conserto');
    expect(situacaoDoRadio(r({ contrato_id: 'c' }))).toBe('com_cliente');
    expect(situacaoDoRadio(r())).toBe('disponivel');
  });
  it('quem está no conserto ou perdido não sai', () => {
    const radios = [r({ id: '1' }), r({ id: '2', conserto: conserto('Concluído') }), r({ id: '3', perdido_em: '2026-12-01' })];
    expect(radiosQuePodemSair(radios, HOJE).map(x => x.id)).toEqual(['1']);
  });
  it('a volta do conserto só com a OS concluída, entregue ou cancelada; o envio só se desfaz antes de o Laboratório começar', () => {
    expect(['Concluído', 'Entregue', 'Cancelada', null].map(s => consertoPronto(conserto(s)))).toEqual([true, true, true, true]);
    expect(['Aprovado', 'Em Execução'].map(s => consertoPronto(conserto(s)))).toEqual([false, false]);
    expect(['Aprovado', 'Cancelada', null].map(s => consertoCancelavel(conserto(s)))).toEqual([true, true, true]);
    expect(['Em Execução', 'Concluído'].map(s => consertoCancelavel(conserto(s)))).toEqual([false, false]);
  });
  it('defeito curto não passa; na volta só vão ao conserto os escolhidos com texto', () => {
    expect(erroDoDefeito('  x ')).toBeTruthy();
    expect(erroDoDefeito('chia')).toBe('');
    expect(defeitosPreenchidos({ m1: ' antena ', m2: '   ', m3: 'quebrado' }, ['m1', 'm2'])).toEqual({ m1: 'antena' });
  });
  it('recusas que mudaram o dado pedem reler; as de preenchimento não', () => {
    for (const code of ['LR071', 'LR072', 'LR074', 'LR075', 'LR079']) expect(erroDaLocacao({ code, message: 'x' }).reler).toBe(true);
    for (const code of ['LR070', 'LR076', 'LR077']) expect(erroDaLocacao({ code, message: 'x' }).reler).toBe(false);
  });
});
