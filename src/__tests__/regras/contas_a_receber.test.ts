// Regras das contas a receber (R1 e R2, 24/12/2026). Contas feitas à mão e dados inventados.
import { describe, expect, it } from 'vitest';
import {
  centavosDoCampo, combina, contaNosTotais, diasEntre, grupoDaConta, erroDaBaixa, erroDoManual, erroDoOnde, erroDoPrazo, faltaDepois, filtrarContas, formatarDoc, lerReceber, ordenarContas,
  passaNoMostrar, precisaConfirmar, resumoDoReceber, saldoEmCentavos, seloDaConta, temParcial, textoDaNota, textoDoOnde, traduzirErroDoReceber, vencida,
  DIAS_SEM_ACEITE, diasSemAceite, erroDaLiquidacao, erroDoAceite, erroDoArquivoOpcional, etapasNoOrgao, linhasDePrazos, passoNoOrgao, textoDaMedia, vencimentoPeloAceite,
  type ContaReceber, type ContaDoBanco, type BaixaDigitada, type Baixa, type MediaDoCliente, type PrazoDoCliente,
} from '../../ContasAReceber';
import { TODAS_AS_EMPRESAS } from '../../Empresas';

const HOJE = '2026-12-24';
const conta = (p: Partial<ContaReceber> = {}): ContaReceber => ({
  id: 'a', numero: 'TR-00001', empresa: 'ACN', origem: 'nota_parcela', chave: 'c', parcela_n: 1, parcela_numero: '001', parcelas_total: 2, cliente_id: null,
  cliente_nome: 'Prefeitura Inventada', cliente_doc: '11222333000181', entre_empresas: false, nota_numero: 1650, nota_serie: 1, nota_de_servico: false, emissao_dia: '2026-12-02',
  descricao: null, vencimento: '2027-01-15', vencimento_a_confirmar: false, valor: 1000, valor_a_confirmar: false, situacao: 'aberto', antes_do_inicio: false, onde: 'carteira',
  conta_id: null, antecipado_em: null, antecipacao_taxa: null, antecipacao_liquido: null, nota_cancelada_com_recebimento: false, cancelado_motivo: null, cancelado_origem: null,
  recebido: 0, retido: 0, desconto: 0, juros: 0, atualizado_em: '2026-12-24T10:00:00Z', historico: null, baixas: null, orgao: false, aceite_dia: null, liquidacao_dia: null, bordero_id: null, bordero: null, bordero_situacao: null, ...p,
});
const CONTAS: ContaDoBanco[] = [{ id: 'b1', empresa: 'ACN', apelido: 'Banco ACN', ativo: true }, { id: 'b2', empresa: 'DETECH', apelido: 'Banco Detech', ativo: true }, { id: 'b3', empresa: 'ACN', apelido: 'Velha', ativo: false }];
const baixa = (p: Partial<BaixaDigitada> = {}): BaixaDigitada => ({ dia: HOJE, conta_id: 'b1', recebido: '', retido: '', desconto: '', juros: '', observacao: '', ...p });

describe('saldo e selos', () => {
  it('falta = valor + juros − (recebido + retido + desconto), em centavos, nunca negativo', () => {
    expect(saldoEmCentavos(conta({ valor: 1000, recebido: 600, retido: 117.3, desconto: 10.01 }))).toBe(27269);   // 100000 − 60000 − 11730 − 1001
    expect(saldoEmCentavos(conta({ valor: 100, juros: 5, recebido: 105 }))).toBe(0);
    expect(saldoEmCentavos(conta({ valor: 100, juros: 5, recebido: 100 }))).toBe(500);
    expect(saldoEmCentavos(conta({ valor: 100, recebido: 200 }))).toBe(0);
    expect(temParcial(conta({ recebido: 10 }))).toBe(true);
    expect(temParcial(conta({ recebido: 10, situacao: 'recebido' }))).toBe(false);
  });
  it('vencida: só aberta, do período, com data passada e não antecipada', () => {
    expect(vencida(conta({ vencimento: '2026-12-23' }), HOJE)).toBe(true);
    expect(vencida(conta({ vencimento: HOJE }), HOJE)).toBe(false);
    expect(vencida(conta({ vencimento: '2026-12-23', antes_do_inicio: true }), HOJE)).toBe(false);
    expect(vencida(conta({ vencimento: '2026-12-23', onde: 'antecipado' }), HOJE)).toBe(false);
    expect(vencida(conta({ vencimento: '2026-12-23', situacao: 'recebido' }), HOJE)).toBe(false);
    expect(contaNosTotais(conta({ situacao: 'cancelado' }))).toBe(false);
  });
  it('o grupo da Lista (visual novo): a situação vale antes da data; 7 e 30 dias contam', () => {
    const g = (p: Partial<ContaReceber>) => grupoDaConta(conta(p), HOJE);
    expect(g({ situacao: 'cancelado', vencimento: '2026-12-01' })).toBe('cancelada');
    expect(g({ situacao: 'recebido', vencimento: '2026-12-01' })).toBe('recebida');
    expect(g({ antes_do_inicio: true, vencimento: '2026-11-20' })).toBe('antes');
    expect(g({ onde: 'antecipado', vencimento: '2026-12-01' })).toBe('antecipada');
    expect(g({ vencimento: null })).toBe('semdata');
    expect(g({ vencimento: '2026-12-23' })).toBe('vencida');
    expect(g({ vencimento: HOJE })).toBe('sete');
    expect(g({ vencimento: '2026-12-31' })).toBe('sete');
    expect(g({ vencimento: '2027-01-01' })).toBe('trinta');
    expect(g({ vencimento: '2027-01-23' })).toBe('trinta');
    expect(g({ vencimento: '2027-01-24' })).toBe('depois');
  });
  it('o selo diz o que pede alguém', () => {
    expect(seloDaConta(conta({ vencimento: '2026-12-20' }), HOJE)).toEqual({ familia: 'erro', texto: 'Vencida há 4 dia(s)' });
    expect(seloDaConta(conta({ vencimento: null }), HOJE)).toEqual({ familia: 'erro', texto: 'Sem data: defina o prazo' });
    expect(seloDaConta(conta({ vencimento: HOJE }), HOJE).texto).toBe('Vence hoje');
    expect(seloDaConta(conta({ vencimento: '2026-12-31' }), HOJE)).toEqual({ familia: 'atencao', texto: 'Vence em 7 dia(s)' });
    expect(seloDaConta(conta({ vencimento: '2027-02-01', vencimento_a_confirmar: true }), HOJE).texto).toBe('Data a confirmar');
    expect(seloDaConta(conta({ situacao: 'recebido' }), HOJE).texto).toBe('Recebida');
    expect(seloDaConta(conta({ nota_cancelada_com_recebimento: true, situacao: 'recebido' }), HOJE).familia).toBe('erro');
    expect(seloDaConta(conta({ antes_do_inicio: true, vencimento: '2026-11-30' }), HOJE).texto).toBe('Antes do início');
    expect(seloDaConta(conta({ onde: 'antecipado', vencimento: '2026-12-01' }), HOJE).texto).toBe('Antecipada');
    expect(diasEntre('2026-12-24', '2027-01-02')).toBe(9);
  });
  it('textos da nota e de onde está', () => {
    expect(textoDaNota(conta())).toBe('NF 1650 · 1 de 2');
    expect(textoDaNota(conta({ parcelas_total: 1, nota_de_servico: true }))).toBe('NFS-e 1650');
    expect(textoDaNota(conta({ origem: 'manual', nota_numero: null }))).toBe('Sem nota · lançada à mão');
    expect(textoDoOnde(conta({ onde: 'cobranca', conta_id: 'b1' }), { b1: 'Banco ACN' })).toBe('Cobrança · Banco ACN');
    expect(formatarDoc('11222333000181')).toBe('11.222.333/0001-81');
  });
});

describe('filtros e totais', () => {
  const lista = [
    conta({ id: '1', numero: 'TR-00001', vencimento: '2026-12-20', valor: 100 }),
    conta({ id: '2', numero: 'TR-00002', empresa: 'DETECH', vencimento: '2026-12-28', valor: 200 }),
    conta({ id: '3', numero: 'TR-00003', vencimento: '2027-03-01', valor: 400, onde: 'antecipado' }),
    conta({ id: '4', numero: 'TR-00004', vencimento: '2026-11-20', valor: 800, antes_do_inicio: true }),
    conta({ id: '5', numero: 'TR-00005', vencimento: null, valor: 1600 }),
    conta({ id: '6', numero: 'TR-00006', vencimento: '2027-01-30', valor: 3200, entre_empresas: true }),
    conta({ id: '7', numero: 'TR-00007', situacao: 'recebido', recebido: 50, valor: 50 }),
  ];
  it('cada visão traz só o que é dela', () => {
    const de = (m: Parameters<typeof passaNoMostrar>[1]) => lista.filter(t => passaNoMostrar(t, m, HOJE)).map(t => t.id);
    expect(de('abertas')).toEqual(['1', '2', '3', '5', '6']);
    expect(de('vencidas')).toEqual(['1']);
    expect(de('sete')).toEqual(['2']);
    expect(de('confirmar')).toEqual(['5']);
    expect(de('antecipadas')).toEqual(['3']);
    expect(de('antes')).toEqual(['4']);
    expect(de('recebidas')).toEqual(['7']);
    expect(precisaConfirmar(conta({ valor_a_confirmar: true }))).toBe(true);
    expect(precisaConfirmar(conta({ vencimento_a_confirmar: true }))).toBe(true);
    expect(passaNoMostrar(conta({ antes_do_inicio: true, situacao: 'cancelado' }), 'antes', HOJE)).toBe(false);
    expect(passaNoMostrar(conta({ antes_do_inicio: true, vencimento: null }), 'confirmar', HOJE)).toBe(false);
  });
  it('a soma não conta o que venceu antes do início nem as antecipadas; com "Todas", nem o que é entre as duas empresas', () => {
    const r = resumoDoReceber(lista, HOJE, TODAS_AS_EMPRESAS);
    expect(r.aReceber).toEqual({ qtd: 3, centavos: 190000 });   // 100 + 200 + 1600 (a de 3.200 é entre as duas)
    expect(r.antecipadas).toEqual({ qtd: 1, centavos: 40000 });
    expect(r.vencidas).toEqual({ qtd: 1, centavos: 10000 });
    expect(r.sete).toEqual({ qtd: 1, centavos: 20000 });
    expect(r.confirmar).toBe(1);
    expect(r.porEmpresa).toEqual([{ empresa: 'ACN', aReceber: { qtd: 3, centavos: 490000 } }, { empresa: 'DETECH', aReceber: { qtd: 1, centavos: 20000 } }]);   // por empresa conta o que é entre elas
  });
  it('com uma empresa escolhida o que é entre as duas entra no número dela', () => {
    expect(resumoDoReceber(lista, HOJE, 'ACN').aReceber).toEqual({ qtd: 3, centavos: 490000 });
    expect(resumoDoReceber(lista, HOJE, 'DETECH').aReceber).toEqual({ qtd: 1, centavos: 20000 });
  });
  it('busca por cliente, nota e documento, sem acento; a ordem começa pelo que não tem data', () => {
    expect(combina(conta(), 'prefeitura 1650')).toBe(true);
    expect(combina(conta(), '11222333')).toBe(true);
    expect(combina(conta(), 'outra')).toBe(false);
    expect(filtrarContas(lista, { mostrar: 'abertas', empresa: 'DETECH', busca: '', hoje: HOJE }).map(t => t.id)).toEqual(['2']);
    expect(ordenarContas(lista).map(t => t.id).slice(0, 3)).toEqual(['5', '4', '1']);
  });
});

describe('formulários: a mesma conta do banco', () => {
  it('campo de dinheiro: vazio vale zero, texto ruim não vale nada', () => {
    expect(centavosDoCampo('')).toBe(0);
    expect(centavosDoCampo('1234.56')).toBe(123456);
    expect(centavosDoCampo('-1')).toBe(null);
    expect(centavosDoCampo('abc')).toBe(null);
  });
  it('recebimento: falta calculada, limite, conta da mesma empresa e dia até hoje', () => {
    const t = conta({ valor: 1000 });
    expect(faltaDepois(t, baixa({ recebido: '850', retido: '100' }))).toBe(5000);
    expect(erroDaBaixa(t, baixa({ recebido: '850', retido: '150' }), CONTAS, HOJE)).toBe(null);
    expect(erroDaBaixa(t, baixa({ recebido: '1000.01' }), CONTAS, HOJE)).toContain('passa do que falta');
    expect(erroDaBaixa(t, baixa({ recebido: '1005', juros: '5' }), CONTAS, HOJE)).toBe(null);
    expect(erroDaBaixa(t, baixa({ recebido: '100', conta_id: 'b2' }), CONTAS, HOJE)).toContain('conta bancária');
    expect(erroDaBaixa(t, baixa({ recebido: '100', conta_id: 'b3' }), CONTAS, HOJE)).toContain('conta bancária');   // desativada
    expect(erroDaBaixa(t, baixa({ recebido: '100', dia: '2026-12-25' }), CONTAS, HOJE)).toContain('futuro');
    expect(erroDaBaixa(t, baixa({}), CONTAS, HOJE)).toContain('Informe o que entrou');
  });
  it('lançamento à mão e prazo do cliente', () => {
    const m = { empresa: 'ACN', cliente_nome: 'Cliente Inventado', cliente_doc: '', valor: '10', vencimento: '2027-01-01', nota_numero: '', servico: true, descricao: '' };
    expect(erroDoManual(m)).toBe(null);
    expect(erroDoManual({ ...m, empresa: '' })).toContain('empresa');
    expect(erroDoManual({ ...m, cliente_doc: '123' })).toContain('incompleto');
    expect(erroDoManual({ ...m, valor: '' })).toContain('valor');
    expect(erroDoManual({ ...m, vencimento: '' })).toContain('vencimento');
    expect(erroDoPrazo('11222333000181', '30')).toBe(null);
    expect(erroDoPrazo('11222333000181', '366')).toContain('0 a 365');
    expect(erroDoPrazo('123', '30')).toContain('documento');
  });
  it('onde está: conta da empresa, dados da antecipação e motivo para sair dela', () => {
    const t = conta({ valor: 1000 });
    const o = { onde: 'antecipado' as const, conta_id: 'b1', antecipado_em: HOJE, liquido: '950', taxa: '' };
    expect(erroDoOnde(t, o, '', CONTAS, HOJE)).toBe(null);
    expect(erroDoOnde(t, { ...o, liquido: '1000.01' }, '', CONTAS, HOJE)).toContain('caiu na conta');
    expect(erroDoOnde(t, { ...o, conta_id: 'b2' }, '', CONTAS, HOJE)).toContain('conta bancária');
    expect(erroDoOnde(conta({ onde: 'antecipado' }), { ...o, onde: 'carteira' }, 'a', CONTAS, HOJE)).toContain('motivo');
    expect(erroDoOnde(conta({ onde: 'antecipado' }), { ...o, onde: 'carteira' }, 'o banco cobrou', CONTAS, HOJE)).toBe(null);
  });
  it('erro do banco: mensagem dele, e reler quando a conta mudou', () => {
    expect(traduzirErroDoReceber('CR004', 'Alguém mexeu nesta conta.')).toEqual({ texto: 'Alguém mexeu nesta conta.', reler: true });
    expect(traduzirErroDoReceber('CR040', 'x').reler).toBe(true);
    expect(traduzirErroDoReceber('CR010', 'y').reler).toBe(false);
    expect(traduzirErroDoReceber('XX000', 'boom').texto).toBe('Não foi possível gravar: boom');
  });
});

describe('leitura do banco', () => {
  const bruto = { hoje: HOJE, inicio: '2026-12-01', prazos: [], medias: [], sem_xml: { total: 2, linhas: [] }, titulos: [{ id: 'a', numero: 'TR-1', empresa: 'ACN', valor: '100.50', recebido: 0, retido: 0, desconto: 0, juros: 0 }] };
  it('aceita número em texto e recusa o que não é o formato', () => {
    expect(lerReceber(bruto)?.titulos[0].valor).toBe(100.5);
    expect(lerReceber(bruto)?.sem_xml.total).toBe(2);
    expect(lerReceber(null)).toBe(null);
    expect(lerReceber({ ...bruto, titulos: 'x' })).toBe(null);
    expect(lerReceber({ ...bruto, titulos: '' })).toBe(null);
    expect(lerReceber({ ...bruto, sem_xml: undefined })).toBe(null);
    expect(lerReceber({ ...bruto, medias: undefined })).toBe(null);
    expect(lerReceber(bruto)?.titulos[0]).toMatchObject({ orgao: false, aceite_dia: null, liquidacao_dia: null });
    expect(lerReceber({ ...bruto, titulos: [{ ...bruto.titulos[0], orgao: true, aceite_dia: '2026-12-10' }] })?.titulos[0]).toMatchObject({ orgao: true, aceite_dia: '2026-12-10' });
    expect(lerReceber({ ...bruto, titulos: [{ id: 'a', numero: 'TR-1', empresa: 'ACN', valor: 'x', recebido: 0, retido: 0, desconto: 0, juros: 0 }] })).toBe(null);
  });
});

describe('órgão público (R2): sem aceite, etapas, aceite e liquidação', () => {
  const orgao = (p: Partial<ContaReceber> = {}) => conta({ orgao: true, vencimento_a_confirmar: true, ...p });
  it('sem aceite há mais de 15 dias da emissão pede alguém, em vermelho', () => {
    expect(DIAS_SEM_ACEITE).toBe(15);
    expect(diasSemAceite(orgao({ emissao_dia: '2026-12-08' }), HOJE)).toBe(16);   // 08/12 → 24/12
    expect(diasSemAceite(orgao({ emissao_dia: '2026-12-09' }), HOJE)).toBe(null);   // 15 dias: ainda não
    expect(diasSemAceite(orgao({ emissao_dia: '2026-12-02', aceite_dia: '2026-12-10' }), HOJE)).toBe(null);
    expect(diasSemAceite(conta({ emissao_dia: '2026-12-02' }), HOJE)).toBe(null);   // não é órgão
    expect(diasSemAceite(orgao({ emissao_dia: null }), HOJE)).toBe(null);   // lançada à mão
    expect(diasSemAceite(orgao({ emissao_dia: '2026-12-02', onde: 'antecipado' }), HOJE)).toBe(null);
    expect(diasSemAceite(orgao({ emissao_dia: '2026-12-02', antes_do_inicio: true }), HOJE)).toBe(null);
    expect(diasSemAceite(orgao({ emissao_dia: '2026-12-02', situacao: 'recebido' }), HOJE)).toBe(null);
    expect(seloDaConta(orgao({ emissao_dia: '2026-12-02', vencimento: '2027-01-15' }), HOJE)).toEqual({ familia: 'erro', texto: 'Sem aceite há 22 dias' });
    expect(seloDaConta(orgao({ emissao_dia: '2026-12-20', vencimento: '2027-01-15' }), HOJE).texto).toBe('Data a confirmar');
    expect(seloDaConta(orgao({ emissao_dia: '2026-12-02', aceite_dia: '2026-12-10', vencimento: '2027-01-09', vencimento_a_confirmar: false }), HOJE).texto).toBe('A receber');
  });
  it('os filtros de órgão e o número do alerta', () => {
    const lista = [
      orgao({ id: '1', emissao_dia: '2026-12-02' }), orgao({ id: '2', emissao_dia: '2026-12-20' }), orgao({ id: '3', aceite_dia: '2026-12-10' }),
      conta({ id: '4', emissao_dia: '2026-12-02' }), orgao({ id: '5', emissao_dia: '2026-12-02', entre_empresas: true }),
    ];
    const de = (m: Parameters<typeof passaNoMostrar>[1]) => lista.filter(t => passaNoMostrar(t, m, HOJE)).map(t => t.id);
    expect(de('semaceite')).toEqual(['1', '2', '5']);
    expect(de('orgaos')).toEqual(['1', '2', '3', '5']);
    expect(resumoDoReceber(lista, HOJE, TODAS_AS_EMPRESAS).semAceite).toBe(1);   // a entre as duas fica fora do somado
    expect(resumoDoReceber(lista, HOJE, 'ACN').semAceite).toBe(2);
    expect(passoNoOrgao(orgao())).toBe('Aguardando aceite');
    expect(passoNoOrgao(orgao({ aceite_dia: '2026-12-10' }))).toBe('Aceite 10/12');
    expect(passoNoOrgao(orgao({ aceite_dia: '2026-12-10', liquidacao_dia: '2026-12-18' }))).toBe('Aceite 10/12 · liquidada 18/12');
    expect(passoNoOrgao(orgao({ situacao: 'recebido' }))).toBe('');
    expect(passoNoOrgao(conta())).toBe('');
  });
  it('as etapas contam os dias desde o passo anterior que tem data', () => {
    const paga = (dia: string, estornada = false): Baixa => ({ id: dia, dia, conta_id: 'b1', recebido: 1, retido: 0, desconto: 0, juros: 0, observacao: null, por: null, estornada_em: estornada ? '2026-12-23T00:00:00Z' : null, estorno_motivo: null, comprovante: null, comprovante_nome: null });
    const t = orgao({ emissao_dia: '2026-12-02', aceite_dia: '2026-12-15', liquidacao_dia: '2026-12-18', situacao: 'recebido' });
    expect(etapasNoOrgao(t, [paga('2026-12-22'), paga('2026-12-20'), paga('2026-12-23', true)])).toEqual([
      { rotulo: 'Nota emitida', dia: '2026-12-02', dias: null }, { rotulo: 'Aceite', dia: '2026-12-15', dias: 13 },
      { rotulo: 'Liquidação', dia: '2026-12-18', dias: 3 }, { rotulo: 'Pagamento', dia: '2026-12-22', dias: 4 },
    ]);
    expect(etapasNoOrgao(orgao({ emissao_dia: '2026-12-02', aceite_dia: '2026-12-15', situacao: 'aberto' }), [paga('2026-12-22')]).map(e => e.dia)).toEqual(['2026-12-02', '2026-12-15', null, null]);
    // sem a liquidação anotada, o pagamento conta do aceite (o passo sem data não zera a conta)
    expect(etapasNoOrgao(orgao({ emissao_dia: '2026-12-02', aceite_dia: '2026-12-15', situacao: 'recebido' }), [paga('2026-12-22')])[3]).toEqual({ rotulo: 'Pagamento', dia: '2026-12-22', dias: 7 });
    // conta lançada à mão: sem emissão, o aceite não tem de quando contar
    expect(etapasNoOrgao(orgao({ emissao_dia: null, aceite_dia: '2026-12-15' }), [])[1]).toEqual({ rotulo: 'Aceite', dia: '2026-12-15', dias: null });
  });
  it('aceite: as mesmas recusas do banco', () => {
    const t = orgao({ emissao_dia: '2026-12-02' });
    expect(erroDoAceite(t, '', '', HOJE)).toContain('Informe');
    expect(erroDoAceite(t, '2026-12-01', '', HOJE)).toContain('antes da emissão');
    expect(erroDoAceite(t, '2026-12-25', '', HOJE)).toContain('hoje para trás');
    expect(erroDoAceite(t, '2026-12-02', '', HOJE)).toBe(null);
    expect(erroDoAceite(orgao({ origem: 'manual', emissao_dia: null }), '2026-11-01', '', HOJE)).toBe(null);
    const com = orgao({ emissao_dia: '2026-12-02', aceite_dia: '2026-12-10' });
    expect(erroDoAceite(com, '2026-12-10', '', HOJE)).toContain('já é deste dia');
    expect(erroDoAceite(com, '2026-12-11', '', HOJE)).toContain('motivo');
    expect(erroDoAceite(com, '2026-12-11', 'data errada', HOJE)).toBe(null);
    expect(erroDoAceite(orgao({ emissao_dia: '2026-12-02', aceite_dia: '2026-12-10', liquidacao_dia: '2026-12-12' }), '2026-12-13', 'data errada', HOJE)).toContain('depois da liquidação');
  });
  it('liquidação: depois do aceite, até hoje', () => {
    expect(erroDaLiquidacao(orgao(), '2026-12-20', '', HOJE)).toContain('aceite');
    const t = orgao({ aceite_dia: '2026-12-10' });
    expect(erroDaLiquidacao(t, '', '', HOJE)).toContain('Informe');
    expect(erroDaLiquidacao(t, '2026-12-09', '', HOJE)).toContain('entre o dia do aceite');
    expect(erroDaLiquidacao(t, '2026-12-25', '', HOJE)).toContain('entre o dia do aceite');
    expect(erroDaLiquidacao(t, '2026-12-10', '', HOJE)).toBe(null);
    const com = orgao({ aceite_dia: '2026-12-10', liquidacao_dia: '2026-12-18' });
    expect(erroDaLiquidacao(com, '2026-12-18', '', HOJE)).toContain('já é deste dia');
    expect(erroDaLiquidacao(com, '2026-12-19', '', HOJE)).toContain('motivo');
    expect(erroDaLiquidacao(com, '2026-12-19', 'data errada', HOJE)).toBe(null);
  });
  it('o vencimento que o aceite vai pôr: aceite + prazo do cliente, só conta aberta', () => {
    const p: PrazoDoCliente = { documento: '11222333000181', cliente_nome: 'x', prazo_dias: 30, sobrepoe_nota: true, orgao_publico: true };
    expect(vencimentoPeloAceite(orgao(), '2026-12-15', p)).toBe('2027-01-14');
    expect(vencimentoPeloAceite(orgao(), '2026-12-15', null)).toBe(null);
    expect(vencimentoPeloAceite(orgao({ situacao: 'recebido' }), '2026-12-15', p)).toBe(null);
  });
  it('o comprovante é opcional; o escolhido tem de ser PDF ou imagem', () => {
    expect(erroDoArquivoOpcional(null)).toBe('');
    expect(erroDoArquivoOpcional({ name: 'a.pdf', size: 1000, type: 'application/pdf' })).toBe('');
    expect(erroDoArquivoOpcional({ name: 'a.exe', size: 1000, type: 'application/x-msdownload' })).toContain('PDF ou imagem');
    expect(erroDoArquivoOpcional({ name: 'a.pdf', size: 21 * 1024 * 1024, type: 'application/pdf' })).toContain('20 MB');
  });
  it('prazos e médias juntos, por cliente, pelo nome', () => {
    const p: PrazoDoCliente = { documento: '1', cliente_nome: 'Zeta', prazo_dias: 30, sobrepoe_nota: false, orgao_publico: false };
    const m: MediaDoCliente = { documento: '2', cliente_nome: 'Álamo', contas: 3, dias_emissao: 41, dias_aceite: 28 };
    const m1: MediaDoCliente = { documento: '1', cliente_nome: 'Zeta', contas: 1, dias_emissao: 12, dias_aceite: null };
    const linhas = linhasDePrazos([p], [m, m1]);
    expect(linhas.map(l => [l.documento, l.cliente_nome, !!l.prazo, !!l.media])).toEqual([['2', 'Álamo', false, true], ['1', 'Zeta', true, true]]);
    expect(textoDaMedia(m)).toBe('41 dia(s) da emissão · 28 do aceite (3 conta(s))');
    expect(textoDaMedia(m1)).toBe('12 dia(s) da emissão (1 conta(s))');
    expect(textoDaMedia(null)).toBe('Ainda não pagou nenhuma conta');
    expect(textoDaMedia({ ...m1, dias_emissao: null })).toBe('sem data para contar (1 conta(s))');
  });
  it('comprovante que já existe pede ler de novo', () => {
    expect(traduzirErroDoReceber('CR047', 'x').reler).toBe(true);
  });
});
