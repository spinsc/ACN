// Locação de rádios (PLANO_LOCACAO_RADIOS.md, L1 e L2): regras puras. Dados inventados.
import { describe, expect, it } from 'vitest';
import {
  alertasDoContrato, erroDaLocacao, erroDoContrato, erroDoDia, formVazio, jaCadastradas, lerLeitura, lerSeries, mesSugerido, normalizarSerie,
  payloadDoContrato, radiosQuePodemSair, consertoCancelavel, consertoPronto, defeitosPreenchidos, erroDoDefeito, saldoDeAcessorios, situacaoDoContrato, situacaoDoRadio, type AcessorioLocacao,
  contaDoPreco, erroDoValeDesde, lerCobrancas, mesBR, diasParaOFim, textoDoFim,
} from '../../Locacao';
import { textoDaNota } from '../../ContasAReceber';
import { alvoDoAvisoDoCalendario, situacaoDoAvisoDoCalendario } from '../../CalendarioAviso';
import { podeAbrirLocacao } from '../../utils/permissoes';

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

describe('cobrança mensal (L3)', () => {
  it('o preço novo pede a data, dentro do contrato e até um ano à frente', () => {
    expect(erroDoValeDesde('', '2026-12-01', HOJE)).toBeTruthy();
    expect(erroDoValeDesde('2026-11-30', '2026-12-01', HOJE)).toContain('antes do início');
    expect(erroDoValeDesde('2026-12-01', '2026-12-01', HOJE)).toBe('');
    expect(erroDoValeDesde('2027-12-27', '2026-12-01', HOJE)).toBe('');   // 366 dias depois de hoje
    expect(erroDoValeDesde('2027-12-28', '2026-12-01', HOJE)).toContain('longe');
  });
  it('a leitura do Financeiro fora do formato é erro, nunca "nada a conferir"', () => {
    expect(lerCobrancas(null)).toBeNull();
    expect(lerCobrancas({ cobrancas: [] })).toBeNull();
    expect(lerCobrancas({ cobrancas: [{ receber_id: 'r' }], pendencias: [] })).toBeNull();
    expect(lerCobrancas({ cobrancas: [], pendencias: [] })).toEqual({ cobrancas: [], pendencias: [] });
  });
  it('a conta escrita como se faz à mão', () => {
    const porRadio = contaDoPreco({ valor: 100, modo: 'por_radio', de: '2026-12-16', ate: '2026-12-31', unidades: 48 }, 31);
    expect(porRadio.replace(/\u00a0/g, ' ')).toBe('R$ 100,00 por rádio × 48 dia(s) de rádio ÷ 31');
    const fechado = contaDoPreco({ valor: 900, modo: 'fixo', de: '2026-12-11', ate: '2026-12-31', unidades: 21 }, 31);
    expect(fechado.replace(/\u00a0/g, ' ')).toBe('R$ 900,00 fechado × 21 de 31 dias');
    expect(mesBR('2026-12-01')).toBe('12/2026');
  });
  it('a conta de locação diz o contrato e o mês no lugar da nota', () => {
    const base = { nota_numero: null, nota_de_servico: false, parcelas_total: null, parcela_n: 1 };
    expect(textoDaNota({ ...base, origem: 'locacao', descricao: 'Locação de rádios LC-0001 · 12/2026' })).toBe('Locação de rádios LC-0001 · 12/2026');
    expect(textoDaNota({ ...base, origem: 'locacao' })).toBe('Locação de rádios');
    expect(textoDaNota({ ...base, origem: 'manual' })).toBe('Sem nota · lançada à mão');
  });
  it('quem abre o contrato é quem tem o Telecom', () => {
    expect(podeAbrirLocacao({ perfil: 'Compras', abas_permitidas: ['financeiro'] })).toBe(false);
    expect(podeAbrirLocacao({ perfil: 'Compras', abas_permitidas: ['financeiro', 'telecom'] })).toBe(true);
  });
});

describe('reajuste e fim do prazo (L4)', () => {
  const c = (extra: Record<string, unknown> = {}) => ({ cancelado_em: null, encerrado_em: null, fim_previsto: null, tem_preco: true, ...extra });
  it('o fim previsto avisa nos 30 dias antes; depois quem avisa é o "Prazo vencido"', () => {
    expect(diasParaOFim({ fim_previsto: '2027-01-26' }, HOJE)).toBeNull();   // 31 dias
    expect(diasParaOFim({ fim_previsto: '2027-01-25' }, HOJE)).toBe(30);
    expect(diasParaOFim({ fim_previsto: HOJE }, HOJE)).toBe(0);
    expect(diasParaOFim({ fim_previsto: '2026-12-25' }, HOJE)).toBeNull();
    expect(diasParaOFim({ fim_previsto: null }, HOJE)).toBeNull();
    expect([textoDoFim(0), textoDoFim(1), textoDoFim(15)]).toEqual(['Vence hoje', 'Vence amanhã', 'Vence em 15 dias']);
  });
  it('os selos vermelhos juntam o fim perto, o reajuste e o preço que falta', () => {
    expect(alertasDoContrato(c({ fim_previsto: '2027-01-10', reajuste_em: '2027-01-05' }), HOJE)).toEqual(['Vence em 15 dias', 'Reajuste 05/01']);
    expect(alertasDoContrato(c({ reajuste_em: '2027-01-05', encerrado_em: HOJE }), HOJE)).toEqual([]);
  });
  it('o aviso do painel é vermelho e abre o contrato', () => {
    const id = '00000000-0000-4000-8000-000000000001';
    expect(situacaoDoAvisoDoCalendario(`locacao_reajuste:${id}:2027-01-05`, HOJE)).toEqual({ texto: 'Reajuste em 10 dias', tom: 'erro' });
    expect(situacaoDoAvisoDoCalendario(`locacao_fim:${id}#vencido:2026-12-20`, HOJE)).toEqual({ texto: 'Prazo vencido', tom: 'erro' });
    expect(situacaoDoAvisoDoCalendario(`locacao_fim:${id}#30:${HOJE}`, HOJE)).toEqual({ texto: 'Prazo hoje', tom: 'erro' });
    expect(alvoDoAvisoDoCalendario(`locacao_fim:${id}#30:2027-01-10`)).toBeNull();   // abre pelo endereço, não pelo recado antigo
  });
});
