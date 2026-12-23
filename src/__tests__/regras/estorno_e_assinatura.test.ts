// Estorno esperado e assinaturas no cartão (23/12/2026, item 6 dos pedidos do Financeiro). Contas feitas à mão; dados inventados.
// O banco repete as regras em supabase/sql/cartoes_estorno_assinatura.sql (teste: _teste.sql); a tela e o banco têm de dar o mesmo resultado.
import { describe, it, expect } from 'vitest';
import {
  faturasQueFecharamDepois, situacaoDoEstorno, creditosParaLigar, erroDoEstorno, formDoEstornoDaCompra, formDoEstornoGravado, payloadDoEstorno, passaNoFiltroDoEstorno,
  filtroDosEstornosValido, ehErroDeEstornoOuAssinatura, ehErroDaLinhaDaAssinatura, CODIGOS_DO_ESTORNO_QUE_PEDEM_RELER, FORM_DO_ESTORNO_VAZIO, FATURAS_PARA_FICAR_VERMELHO,
  type LancamentoDoCartao, type EstornoEsperado,
} from '../../CartoesRegras';
import {
  vigenciaDaConta, valorMensalDaConta, resumoDasAssinaturas, passaNoFiltroDaConta, erroDaContaFixa, payloadDaContaFixa, formDaContaFixa, lerContasFixas, textoDaCobranca,
  FORM_FIXA_VAZIO, diaDaCobrancaNoMes, linhaDoMesFaltando, type ContaFixa, type FormDaContaFixa,
} from '../../ContasAPagarAvulso';

describe('quantas faturas já fecharam depois da fatura da compra', () => {
  it('conta a partir da fatura SEGUINTE, no dia do fechamento (o dia vale)', () => {
    // compra na fatura de dezembro; o cartão fecha dia 10: janeiro fecha em 10/01, fevereiro em 10/02
    expect(faturasQueFecharamDepois('2026-12-01', 10, '2027-01-09')).toBe(0);
    expect(faturasQueFecharamDepois('2026-12-01', 10, '2027-01-10')).toBe(1);
    expect(faturasQueFecharamDepois('2026-12-01', 10, '2027-02-09')).toBe(1);
    expect(faturasQueFecharamDepois('2026-12-01', 10, '2027-02-10')).toBe(2);
  });
  it('fechamento no dia 31 vale o último dia do mês curto', () => {
    // fevereiro de 2027 tem 28 dias: a fatura de fevereiro fecha em 28/02
    expect(faturasQueFecharamDepois('2027-01-01', 31, '2027-02-27')).toBe(0);
    expect(faturasQueFecharamDepois('2027-01-01', 31, '2027-02-28')).toBe(1);
    expect(faturasQueFecharamDepois('2027-01-01', 31, '2027-03-31')).toBe(2);
  });
  it('referência ilegível não conta nada', () => {
    expect(faturasQueFecharamDepois('', 10, '2027-12-31')).toBe(0);
    expect(faturasQueFecharamDepois('2026-12-15', 10, '2027-12-31')).toBe(0);
  });
});

const estorno = (x: Partial<EstornoEsperado> = {}): EstornoEsperado => ({
  id: 'e1', numero: 'ES-0001', cartao_id: 'c1', empresa: 'ACN', pagamento_id: '', descricao: 'Devolução do pedido', fornecedor: 'Mercado Livre', dia_compra: '2026-12-05', fatura_ref: '2026-12-01',
  valor: 100, data_esperada: '', situacao: 'esperado', credito_id: '', valor_recebido: null, recebido_em: '', cancelado_motivo: '', atualizado_em: '2026-12-23T10:00:00Z', historico: [], ...x,
});

describe('como o estorno aparece', () => {
  it('a regra é de 2 faturas', () => { expect(FATURAS_PARA_FICAR_VERMELHO).toBe(2); });
  it('esperando até a segunda fatura fechar; aí fica vermelho com a conta dita', () => {
    expect(situacaoDoEstorno(estorno(), 10, '2027-01-20')).toMatchObject({ chave: 'esperando', tom: 'neutro', pedeAcao: false });
    expect(situacaoDoEstorno(estorno(), 10, '2027-02-10')).toMatchObject({ chave: 'nao_veio', tom: 'erro', pedeAcao: true, rotulo: 'Não veio em 2 faturas' });
    expect(situacaoDoEstorno(estorno(), 10, '2027-03-10').rotulo).toBe('Não veio em 3 faturas');
  });
  it('passou a data que o Financeiro esperava, mas ainda sem as 2 faturas: âmbar, sem pedir ação', () => {
    expect(situacaoDoEstorno(estorno({ data_esperada: '2026-12-20' }), 10, '2026-12-23')).toMatchObject({ chave: 'passou_da_data', tom: 'atencao', pedeAcao: false });
    expect(situacaoDoEstorno(estorno({ data_esperada: '2026-12-23' }), 10, '2026-12-23').chave).toBe('esperando');   // o dia da data ainda não passou
    expect(situacaoDoEstorno(estorno({ data_esperada: '2026-12-20' }), 10, '2027-02-10').chave).toBe('nao_veio');    // o vermelho manda sobre o âmbar
  });
  it('o que veio: igual é verde, com outro valor é âmbar; cancelado é neutro e nunca vermelho', () => {
    expect(situacaoDoEstorno(estorno({ situacao: 'recebido', valor_recebido: 100 }), 10, '2027-06-01')).toMatchObject({ chave: 'veio', tom: 'ok' });
    expect(situacaoDoEstorno(estorno({ situacao: 'recebido', valor_recebido: 90 }), 10, '2026-12-23')).toMatchObject({ chave: 'veio_diferente', tom: 'atencao' });
    expect(situacaoDoEstorno(estorno({ situacao: 'cancelado' }), 10, '2027-06-01')).toMatchObject({ chave: 'cancelado', tom: 'neutro', pedeAcao: false });
  });
  it('compara em centavos: 100,00 e 100 são o mesmo valor', () => {
    expect(situacaoDoEstorno(estorno({ situacao: 'recebido', valor: 100, valor_recebido: 100.0 }), 10, '2026-12-23').chave).toBe('veio');
    expect(situacaoDoEstorno(estorno({ situacao: 'recebido', valor: 33.33, valor_recebido: 33.34 }), 10, '2026-12-23').chave).toBe('veio_diferente');
  });
  it('os filtros', () => {
    const v = situacaoDoEstorno(estorno(), 10, '2027-02-10');
    expect(passaNoFiltroDoEstorno('abertos', estorno(), v)).toBe(true);
    expect(passaNoFiltroDoEstorno('vermelhos', estorno(), v)).toBe(true);
    expect(passaNoFiltroDoEstorno('vermelhos', estorno(), situacaoDoEstorno(estorno(), 10, '2027-01-20'))).toBe(false);
    expect(passaNoFiltroDoEstorno('recebidos', estorno({ situacao: 'recebido' }), v)).toBe(true);
    expect(passaNoFiltroDoEstorno('abertos', estorno({ situacao: 'recebido' }), v)).toBe(false);
    expect(passaNoFiltroDoEstorno('recebidos', estorno({ situacao: 'cancelado' }), v)).toBe(false);   // o cancelado não é "veio"
    expect(passaNoFiltroDoEstorno('cancelados', estorno({ situacao: 'recebido' }), v)).toBe(false);
    expect(passaNoFiltroDoEstorno('cancelados', estorno({ situacao: 'cancelado' }), v)).toBe(true);
    expect(passaNoFiltroDoEstorno('todos', estorno({ situacao: 'cancelado' }), v)).toBe(true);
    expect(filtroDosEstornosValido('abertos')).toBe(true);
    expect(filtroDosEstornosValido('qualquer')).toBe(false);
  });
});

const linha = (x: Partial<LancamentoDoCartao>): LancamentoDoCartao => ({
  id: 'l', pedido_id: '', numero_pedido: '', pedido_fora: false, estorno: false, descricao: '', fornecedor: '', cartao_id: 'c1', mercado_livre: false, parcelas: 1, dia_compra: '2026-12-15', empresa: 'ACN', empresa_compra: 'ACN',
  conta_fixa_id: '', valor: 100, parcelas_valores: [100], faturas: [{ n: 1, fatura_mes: '2026-12-01', vencimento: '2026-12-17' }], ...x,
});

describe('quais linhas de crédito se podem ligar ao estorno', () => {
  const credito = (id: string, valor: number, dia: string, cartao = 'c1') => linha({ id, estorno: true, valor, parcelas_valores: [valor], dia_compra: dia, cartao_id: cartao });
  it('só estorno do mesmo cartão e que ainda não está ligado; o de valor igual vem primeiro', () => {
    const lista = [
      credito('a', -90, '2026-12-20'), credito('b', -100, '2026-12-10'), credito('c', -100, '2026-12-18'), credito('d', -100, '2026-12-15', 'c2'),
      linha({ id: 'cobranca', valor: 100 }), credito('ligada', -100, '2026-12-19'), linha({ id: 'sem-valor', estorno: true, valor: null, parcelas_valores: [] }),
    ];
    const r = creditosParaLigar({ cartao_id: 'c1', valor: 100 }, lista, new Set(['ligada']));
    expect(r.map(x => [x.lancamento.id, x.igual])).toEqual([['c', true], ['b', true], ['a', false]]);
  });
  it('sem linha sobrando, a lista vem vazia (a tela explica como lançar o crédito)', () => {
    expect(creditosParaLigar({ cartao_id: 'c1', valor: 50 }, [linha({ id: 'x' })], new Set())).toEqual([]);
  });
});

describe('anotar o estorno', () => {
  const hoje = '2026-12-23';
  const bom = { ...FORM_DO_ESTORNO_VAZIO, cartao_id: 'c1', descricao: 'Devolução do pedido', dia_compra: '2026-12-05', valor: '100' };
  it('as mesmas recusas do banco, ditas antes', () => {
    expect(erroDoEstorno(bom, hoje)).toBe('');
    expect(erroDoEstorno({ ...bom, cartao_id: '' }, hoje)).toMatch(/Escolha o cartão/);
    expect(erroDoEstorno({ ...bom, descricao: 'ab' }, hoje)).toMatch(/3 letras/);
    expect(erroDoEstorno({ ...bom, descricao: '  ab  ' }, hoje)).toMatch(/3 letras/);
    expect(erroDoEstorno({ ...bom, dia_compra: '2026-12-24' }, hoje)).toMatch(/futuro/);
    expect(erroDoEstorno({ ...bom, dia_compra: '2024-12-31' }, hoje)).toMatch(/futuro/);
    expect(erroDoEstorno({ ...bom, dia_compra: '' }, hoje)).toMatch(/dia da compra/);
    expect(erroDoEstorno({ ...bom, valor: '0' }, hoje)).toMatch(/maior que zero/);
    expect(erroDoEstorno({ ...bom, valor: '' }, hoje)).toMatch(/maior que zero/);
    expect(erroDoEstorno({ ...bom, valor: '10.005' }, hoje)).toMatch(/dois centavos/);
    expect(erroDoEstorno({ ...bom, valor: '99999999.01' }, hoje)).toMatch(/maior que zero/);
    expect(erroDoEstorno({ ...bom, data_esperada: '2026-12-04' }, hoje)).toMatch(/antes da compra/);
    expect(erroDoEstorno({ ...bom, data_esperada: '2026-12-05' }, hoje)).toBe('');
  });
  it('a partir da compra da fatura: cartão, dia, descrição e valor vêm dela', () => {
    expect(formDoEstornoDaCompra(linha({ id: 'p1', numero_pedido: 'PC-00001', fornecedor: 'ML', valor: 123.45, dia_compra: '2026-12-05' })))
      .toEqual({ cartao_id: 'c1', pagamento_id: 'p1', descricao: 'Pedido PC-00001', fornecedor: 'ML', dia_compra: '2026-12-05', valor: '123.45', data_esperada: '' });
    expect(formDoEstornoDaCompra(linha({ id: 'g1', descricao: 'Seguro do galpão', valor: null })).valor).toBe('');
    expect(formDoEstornoDaCompra(linha({ id: 'g2', fornecedor: 'Fornecedor X' })).descricao).toBe('Fornecedor X');
    expect(formDoEstornoDaCompra(linha({ id: 'e', estorno: true, valor: -5, parcelas_valores: [-5] })).valor).toBe('');   // crédito não vira valor esperado
  });
  it('corrigir abre com o que foi anotado; o que vai ao banco sai sem espaços sobrando', () => {
    expect(formDoEstornoGravado(estorno({ valor: 90.5, data_esperada: '2026-12-22' }))).toMatchObject({ valor: '90.50', data_esperada: '2026-12-22', cartao_id: 'c1', dia_compra: '2026-12-05' });
    expect(payloadDoEstorno({ ...bom, descricao: '  Devolução  ', fornecedor: ' ML ' })).toMatchObject({ descricao: 'Devolução', fornecedor: 'ML', valor: '100', cartao_id: 'c1' });
  });
  it('só os códigos do estorno e da assinatura mostram a frase do banco', () => {
    expect(ehErroDeEstornoOuAssinatura('CE004')).toBe(true);
    expect(ehErroDeEstornoOuAssinatura('CA010')).toBe(true);
    expect(ehErroDeEstornoOuAssinatura('CC020')).toBe(false);
    expect(ehErroDeEstornoOuAssinatura('CE0045')).toBe(false);
    expect(ehErroDeEstornoOuAssinatura(undefined)).toBe(false);
  });
  it('corrigir o valor da assinatura mostra também as frases CC006, CC010, CC020 e CC030, e o valor que mudou manda ler de novo', () => {
    for (const c of ['CE004', 'CA010', 'CC006', 'CC010', 'CC020', 'CC030']) expect(ehErroDaLinhaDaAssinatura(c)).toBe(true);
    for (const c of ['CC021', 'CC003', '42501', '', undefined, null]) expect(ehErroDaLinhaDaAssinatura(c)).toBe(false);
    expect(CODIGOS_DO_ESTORNO_QUE_PEDEM_RELER).toContain('CC030');
  });
});

// ── Assinaturas dentro das contas fixas ──
const conta = (x: Partial<ContaFixa> = {}): ContaFixa => ({
  id: 'f1', numero: 'CF-001', descricao: 'Assinatura de teste', empresa: 'ACN', credor_nome: 'Adobe', credor_doc: null, fornecedor_id: null, valor: 49.9, valor_muda: false, dia_vencimento: 5,
  inicio: '2026-12-01', fim: null, categoria_id: null, categoria: null, ativo: true, referente_tipo: null, referente_id: null, referente_descricao: null,
  rateio: [{ centro_custo_id: 'cc1', percentual: 100, codigo: 'ADM', nome: 'Administração' }], ultimo: null, titulos: 0, criado_em: '', criado_por: null, atualizado_em: '2026-12-23T10:00:00Z',
  assinatura: true, cartao_id: null, cartao: null, cartao_final4: null, cartao_ativo: true, ultimo_cartao: null, historico: [], ...x,
});

describe('a assinatura está vigente?', () => {
  it('os dois meses das pontas contam; antes do primeiro ainda não começou; depois do último, encerrada', () => {
    expect(vigenciaDaConta(conta(), '2026-12-23')).toBe('vigente');
    expect(vigenciaDaConta(conta({ inicio: '2026-12-01' }), '2026-12-01')).toBe('vigente');
    expect(vigenciaDaConta(conta({ inicio: '2027-01-01' }), '2026-12-31')).toBe('comeca');
    expect(vigenciaDaConta(conta({ fim: '2026-12-01' }), '2026-12-31')).toBe('vigente');       // o último mês ainda vale
    expect(vigenciaDaConta(conta({ fim: '2026-11-01' }), '2026-12-01')).toBe('encerrada');
    expect(vigenciaDaConta(conta({ ativo: false }), '2026-12-23')).toBe('desativada');         // desativada vence qualquer data
  });
  it('o texto do dia: no cartão é a cobrança', () => {
    expect(textoDaCobranca(5)).toBe('cobra todo dia 5');
    expect(textoDaCobranca(31)).toBe('cobra todo dia 31 (no mês curto, o último dia)');
  });
});

describe('a linha do mês que a assinatura no cartão devia ter', () => {
  const noCartao = (x: Partial<ContaFixa> = {}) => conta({ cartao_id: 'k1', dia_vencimento: 5, ...x });
  it('o dia da cobrança no mês: o dia 31 vale o último dia do mês curto', () => {
    expect(diaDaCobrancaNoMes(5, '2026-12-23')).toBe('2026-12-05');
    expect(diaDaCobrancaNoMes(31, '2027-02-10')).toBe('2027-02-28');
    expect(diaDaCobrancaNoMes(31, '2028-02-10')).toBe('2028-02-29');
    expect(diaDaCobrancaNoMes(30, '2026-12-23')).toBe('2026-12-30');
  });
  it('avisa só depois do dia da cobrança (a rotina roda de manhã), sem linha do mês, e só da assinatura no cartão vigente e ativa', () => {
    expect(linhaDoMesFaltando(noCartao(), '2026-12-05')).toBe(false);       // no próprio dia ainda dá tempo de a rotina rodar
    expect(linhaDoMesFaltando(noCartao(), '2026-12-06')).toBe(true);
    expect(linhaDoMesFaltando(noCartao(), '2026-12-23')).toBe(true);
    expect(linhaDoMesFaltando(noCartao({ ultimo_cartao: { mes: '2026-12-01', dia: '2026-12-05', valor: 10, fatura_mes: '2026-12-01', tirada: false } }), '2026-12-23')).toBe(false);
    expect(linhaDoMesFaltando(noCartao({ ultimo_cartao: { mes: '2026-12-01', dia: '2026-12-05', valor: 10, fatura_mes: '2026-12-01', tirada: true } }), '2026-12-23')).toBe(false);   // a pessoa a tirou: foi decisão dela
    expect(linhaDoMesFaltando(noCartao({ ultimo_cartao: { mes: '2026-11-01', dia: '2026-11-05', valor: 10, fatura_mes: '2026-11-01', tirada: false } }), '2026-12-23')).toBe(true);   // a última é do mês passado
    expect(linhaDoMesFaltando(noCartao({ assinatura: false }), '2026-12-23')).toBe(false);
    expect(linhaDoMesFaltando(conta({ cartao_id: null }), '2026-12-23')).toBe(false);                    // no boleto vale o título, não a linha
    expect(linhaDoMesFaltando(noCartao({ ativo: false }), '2026-12-23')).toBe(false);
    expect(linhaDoMesFaltando(noCartao({ fim: '2026-11-01' }), '2026-12-23')).toBe(false);               // encerrada
    expect(linhaDoMesFaltando(noCartao({ inicio: '2027-01-01' }), '2026-12-23')).toBe(false);            // ainda não começou
  });
  it('o que é de antes do início das contas a pagar (01/12/2026) nunca nasce, então não se cobra', () => {
    expect(linhaDoMesFaltando(noCartao({ inicio: '2026-01-01' }), '2026-11-23')).toBe(false);
    expect(linhaDoMesFaltando(noCartao({ dia_vencimento: 1 }), '2026-12-02')).toBe(true);
  });
});

describe('o valor de cada mês e o resumo das assinaturas', () => {
  it('no cartão vale a última linha da fatura (a corrigida); tirada ou sem linha, vale o combinado', () => {
    const c = { cartao_id: 'k1' };
    expect(valorMensalDaConta(conta({ ...c, ultimo_cartao: { mes: '2026-12-01', dia: '2026-12-05', valor: 12.34, fatura_mes: '2026-12-01', tirada: false } }))).toBe(12.34);
    expect(valorMensalDaConta(conta({ ...c, ultimo_cartao: { mes: '2026-12-01', dia: '2026-12-05', valor: 12.34, fatura_mes: '2026-12-01', tirada: true } }))).toBe(49.9);
    expect(valorMensalDaConta(conta({ ...c, ultimo_cartao: null }))).toBe(49.9);
  });
  it('no título, só a conta que muda segue o último título que não foi cancelado', () => {
    const t = (situacao: string, valor: number) => ({ numero: 'TP-1', competencia: '2026-11-01', situacao, valor, valor_a_confirmar: false });
    expect(valorMensalDaConta(conta({ valor_muda: true, ultimo: t('pago', 80) }))).toBe(80);
    expect(valorMensalDaConta(conta({ valor_muda: true, ultimo: t('cancelado', 80) }))).toBe(49.9);
    expect(valorMensalDaConta(conta({ valor_muda: false, ultimo: t('pago', 80) }))).toBe(49.9);
  });
  it('soma por empresa só as vigentes, em centavos, e o total é a soma das empresas', () => {
    const lista = [
      conta({ id: 'a', valor: 49.9 }),
      conta({ id: 'b', cartao_id: 'k1', ultimo_cartao: { mes: '2026-12-01', dia: '2026-12-05', valor: 12.34, fatura_mes: '2026-12-01', tirada: false } }),
      conta({ id: 'c', empresa: 'DETECH', valor: 100 }),
      conta({ id: 'd', valor: 19.99 }),   // 19,99 x 100 dá 1998,9999999999998 em ponto flutuante: a soma tem de ser em centavos inteiros
      conta({ id: 'encerrada', fim: '2026-10-01', valor: 1000 }),
      conta({ id: 'desativada', ativo: false, valor: 1000 }),
      conta({ id: 'futura', inicio: '2027-02-01', valor: 1000 }),
      conta({ id: 'aluguel', assinatura: false, valor: 1000 }),
    ];
    expect(resumoDasAssinaturas(lista, '2026-12-23')).toEqual({ vigentes: 4, total: 182.23, porEmpresa: [{ empresa: 'ACN', quantas: 3, total: 82.23 }, { empresa: 'DETECH', quantas: 1, total: 100 }] });
    expect(resumoDasAssinaturas([], '2026-12-23')).toEqual({ vigentes: 0, total: 0, porEmpresa: [] });
  });
  it('a soma é em centavos inteiros: três de 1,15 dão 3,45 (em reais dariam 3,4499999999999993)', () => {
    const tres = ['x1', 'x2', 'x3'].map(id => conta({ id, valor: 1.15 }));
    expect(resumoDasAssinaturas(tres, '2026-12-23')).toEqual({ vigentes: 3, total: 3.45, porEmpresa: [{ empresa: 'ACN', quantas: 3, total: 3.45 }] });
  });
  it('o filtro separa assinaturas das contas fixas', () => {
    expect(passaNoFiltroDaConta('assinaturas', conta())).toBe(true);
    expect(passaNoFiltroDaConta('assinaturas', conta({ assinatura: false }))).toBe(false);
    expect(passaNoFiltroDaConta('contas', conta({ assinatura: false }))).toBe(true);
    expect(passaNoFiltroDaConta('contas', conta())).toBe(false);
    expect(passaNoFiltroDaConta('todas', conta())).toBe(true);
  });
});

describe('cadastrar a assinatura no cartão', () => {
  const hoje = '2026-12-23';
  const bom: FormDaContaFixa = { ...FORM_FIXA_VAZIO, descricao: 'Assinatura de teste', empresa: 'ACN', credor_nome: 'Adobe', valor: '49.90', dia: '5', inicio: '2027-01', partes: [{ centro_custo_id: 'cc1', pct: '100' }], assinatura: true };
  const cartoes = [{ id: 'k1', empresa: 'ACN', ativo: true }, { id: 'k2', empresa: 'DETECH', ativo: true }, { id: 'k3', empresa: 'ACN', ativo: false }];
  it('as mesmas recusas do banco (CP180 a CP182)', () => {
    expect(erroDaContaFixa(bom, hoje, cartoes)).toBe('');
    expect(erroDaContaFixa({ ...bom, cartao_id: 'k1' }, hoje, cartoes)).toBe('');
    expect(erroDaContaFixa({ ...bom, assinatura: false, cartao_id: 'k1' }, hoje, cartoes)).toMatch(/Só a assinatura ou contrato se paga no cartão/);
    expect(erroDaContaFixa({ ...bom, cartao_id: 'k2' }, hoje, cartoes)).toBe('A empresa que paga é a do cartão (DETECH).');
    expect(erroDaContaFixa({ ...bom, cartao_id: 'nao-existe' }, hoje, cartoes)).toBe('Escolha um cartão ativo.');
    expect(erroDaContaFixa({ ...bom, cartao_id: 'k1' }, hoje)).toBe('');   // sem a lista de cartões, quem confere é o banco
  });
  it('o envio leva a assinatura e o cartão; sem a marca de assinatura o cartão não vai', () => {
    expect(payloadDaContaFixa({ ...bom, cartao_id: 'k1' }, null)).toMatchObject({ acao: 'criar', assinatura: true, cartao_id: 'k1' });
    expect(payloadDaContaFixa({ ...bom, assinatura: false, cartao_id: 'k1' }, null)).toMatchObject({ assinatura: false, cartao_id: '' });
    expect(payloadDaContaFixa({ ...bom, cartao_id: '' }, null)).toMatchObject({ assinatura: true, cartao_id: '' });
  });
  it('editar abre com a assinatura e o cartão que já estavam', () => {
    expect(formDaContaFixa(conta({ cartao_id: 'k1', cartao: 'Compras ACN' }))).toMatchObject({ assinatura: true, cartao_id: 'k1' });
    expect(formDaContaFixa(conta({ assinatura: false }))).toMatchObject({ assinatura: false, cartao_id: '' });
  });
});

describe('ler a resposta das contas fixas', () => {
  const bruta = { id: 'f1', numero: 'CF-001', descricao: 'X', empresa: 'ACN', credor_nome: 'Adobe', valor: 10, dia_vencimento: 5, inicio: '2026-12-01', rateio: [] };
  it('os campos novos entram; sem eles a conta é uma conta fixa comum', () => {
    const r = lerContasFixas({ hoje: '2026-12-23', contas: [{ ...bruta, assinatura: true, cartao_id: 'k1', cartao: 'Compras ACN', cartao_final4: '1234', cartao_ativo: false,
      ultimo_cartao: { mes: '2026-12-01', dia: '2026-12-05', valor: 12.34, fatura_mes: '2026-12-01', tirada: false } }, bruta] });
    expect(r?.contas[0]).toMatchObject({ assinatura: true, cartao_id: 'k1', cartao: 'Compras ACN', cartao_final4: '1234', cartao_ativo: false, ultimo_cartao: { valor: 12.34, tirada: false, fatura_mes: '2026-12-01' } });
    expect(r?.contas[1]).toMatchObject({ assinatura: false, cartao_id: null, cartao_ativo: true, ultimo_cartao: null });
    const tirada = lerContasFixas({ hoje: '2026-12-23', contas: [{ ...bruta, assinatura: true, cartao_id: 'k1', ultimo_cartao: { mes: '2026-12-01', dia: '2026-12-05', valor: 12.34, fatura_mes: '2026-12-01', tirada: true } }] });
    expect(tirada?.contas[0].ultimo_cartao?.tirada).toBe(true);   // a linha que uma pessoa tirou da fatura chega como tirada
  });
});
