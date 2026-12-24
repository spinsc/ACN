// Regras do borderô de antecipação (R3, 24/12/2026). Contas feitas à mão e dados inventados.
import { describe, expect, it } from 'vitest';
import {
  MAXIMO_DE_CONTAS, avisosDaConta, contasElegiveis, custoDoCredito, deForaDoBordero, erroDaMontagem, erroDoCredito, familiaDaSituacao, lerBorderos, motivoQueNaoEntra, notaDoItem,
  percentualEmTexto, planilhaDoBordero, somaDosSaldos, valorDoBordero, type Bordero, type ItemDoBordero,
} from '../../Borderos';
import { passaNoMostrar, reservadaNoBordero, traduzirErroDoReceber, type ContaReceber, type ContaDoBanco } from '../../ContasAReceber';

const HOJE = '2026-12-24';
const conta = (p: Partial<ContaReceber> = {}): ContaReceber => ({
  id: 'a', numero: 'TR-00001', empresa: 'ACN', origem: 'nota_parcela', chave: 'c', parcela_n: 1, parcela_numero: '001', parcelas_total: 1, cliente_id: null,
  cliente_nome: 'Cliente Inventado', cliente_doc: '11222333000181', entre_empresas: false, nota_numero: 1650, nota_serie: 1, nota_de_servico: false, emissao_dia: '2026-12-02',
  descricao: null, vencimento: '2027-01-15', vencimento_a_confirmar: false, valor: 1000, valor_a_confirmar: false, situacao: 'aberto', antes_do_inicio: false, onde: 'carteira',
  conta_id: null, antecipado_em: null, antecipacao_taxa: null, antecipacao_liquido: null, nota_cancelada_com_recebimento: false, cancelado_motivo: null, cancelado_origem: null,
  recebido: 0, retido: 0, desconto: 0, juros: 0, atualizado_em: '2026-12-24T10:00:00Z', historico: null, baixas: null, orgao: false, aceite_dia: null, liquidacao_dia: null,
  bordero_id: null, bordero: null, bordero_situacao: null, ...p,
});

describe('quem entra num borderô (as recusas do banco)', () => {
  const motivo = (p: Partial<ContaReceber>) => motivoQueNaoEntra(conta(p), 'ACN', HOJE);
  it('a conta aberta, a vencer, da empresa, entra', () => {
    expect(motivo({})).toBe(null);
    expect(motivo({ vencimento: HOJE })).toBe(null);
    expect(motivo({ onde: 'cobranca' })).toBe(null);
    expect(motivo({ orgao: true })).toBe(null);   // órgão sem aceite entra, com aviso
    expect(motivo({ bordero_id: 'x', bordero: 'BA-00001', bordero_situacao: 'cancelado' })).toBe(null);
  });
  it('cada recusa diz o porquê', () => {
    expect(motivo({ empresa: 'DETECH' })).toBe('É da outra empresa');
    expect(motivo({ situacao: 'recebido' })).toBe('Não está aberta');
    expect(motivo({ antes_do_inicio: true })).toBe('É de antes do início');
    expect(motivo({ entre_empresas: true })).toBe('É entre as empresas do grupo');
    expect(motivo({ onde: 'antecipado' })).toBe('Já está antecipada');
    expect(motivo({ bordero_id: 'x', bordero: 'BA-00002', bordero_situacao: 'montado' })).toBe('Já está no borderô BA-00002');
    expect(motivo({ vencimento: null })).toBe('Sem vencimento');
    expect(motivo({ vencimento: '2026-12-23' })).toBe('Vencida');
    expect(motivo({ nota_cancelada_com_recebimento: true })).toBe('Nota cancelada');
    expect(motivo({ valor_a_confirmar: true })).toBe('Valor a confirmar');
    expect(motivo({ valor: 100, recebido: 100 })).toBe('Nada a receber');
  });
  it('a lista das que entram vem pelo vencimento; as de fora são contadas por motivo', () => {
    const lista = [
      conta({ id: '1', numero: 'TR-2', vencimento: '2027-02-01' }), conta({ id: '2', numero: 'TR-3', vencimento: '2027-01-01' }), conta({ id: '3', empresa: 'DETECH' }),
      conta({ id: '4', vencimento: '2026-12-01' }), conta({ id: '5', vencimento: '2026-12-02' }), conta({ id: '6', bordero_id: 'b', bordero: 'BA-1', bordero_situacao: 'montado' }),
      conta({ id: '7', antes_do_inicio: true }), conta({ id: '8', situacao: 'cancelado' }),
    ];
    expect(contasElegiveis(lista, 'ACN', HOJE).map(t => t.id)).toEqual(['2', '1']);
    expect(deForaDoBordero(lista, 'ACN', HOJE)).toEqual([{ motivo: 'Vencida', qtd: 2 }, { motivo: 'Já está em um borderô', qtd: 1 }]);
    expect(somaDosSaldos([conta({ valor: 100, recebido: 30 }), conta({ valor: 50.5 })])).toBe(12050);
  });
  it('avisa sobre órgão sem aceite e data a confirmar', () => {
    expect(avisosDaConta(conta({ orgao: true, vencimento_a_confirmar: true }))).toEqual(['Órgão sem aceite', 'Data a confirmar']);
    expect(avisosDaConta(conta({ orgao: true, aceite_dia: '2026-12-10' }))).toEqual([]);
  });
});

describe('montar e creditar (a mesma conta do banco)', () => {
  const CONTAS: ContaDoBanco[] = [{ id: 'b1', empresa: 'ACN', apelido: 'Banco ACN', ativo: true }, { id: 'b2', empresa: 'DETECH', apelido: 'Banco Detech', ativo: true }];
  it('montar pede empresa, conta da empresa e de 1 a 200 contas; incluir só as contas', () => {
    expect(erroDaMontagem('', 'b1', CONTAS, 1)).toContain('empresa');
    expect(erroDaMontagem('ACN', 'b2', CONTAS, 1)).toContain('conta bancária');
    expect(erroDaMontagem('ACN', 'b1', CONTAS, 0)).toContain('ao menos uma');
    expect(erroDaMontagem('ACN', 'b1', CONTAS, MAXIMO_DE_CONTAS + 1)).toContain('200');
    expect(erroDaMontagem('ACN', 'b1', CONTAS, MAXIMO_DE_CONTAS)).toBe(null);
    expect(erroDaMontagem('', '', CONTAS, 2, true)).toBe(null);
  });
  it('custo = total − o que caiu, e o percentual sobre o total', () => {
    expect(custoDoCredito(183333, '1800')).toEqual({ custo: 3333, percentual: 1.82 });
    expect(custoDoCredito(100000, '1000')).toEqual({ custo: 0, percentual: 0 });
    expect(custoDoCredito(100000, '1000.01')).toBe(null);
    expect(custoDoCredito(100000, '0')).toBe(null);
    expect(custoDoCredito(100000, '')).toBe(null);
    expect(percentualEmTexto(1.82)).toBe('1,82%');
  });
  it('o crédito é de hoje para trás e até o total', () => {
    expect(erroDoCredito('', '10', 1000, HOJE)).toContain('dia');
    expect(erroDoCredito('2026-12-25', '10', 1000, HOJE)).toContain('futuro');
    expect(erroDoCredito(HOJE, '10.01', 1000, HOJE)).toContain('até o total');
    expect(erroDoCredito(HOJE, '10', 1000, HOJE)).toBe(null);
  });
});

describe('leitura, planilha e a conta reservada', () => {
  const bordero: Bordero = { id: 'b', numero: 'BA-00001', empresa: 'ACN', conta_id: 'c', situacao: 'montado', observacao: null, creditado_dia: null, bruto: null, liquido: null, cancelado_motivo: null, criado_em: '2026-12-24T10:00:00Z', por: 'x', atualizado_em: '2026-12-24T10:00:00.5+00:00', qtd: 1, a_creditar: 1833.33, historico: null };
  const item: ItemDoBordero = { titulo_id: 't', numero: 'TR-1', cliente_nome: 'A', cliente_doc: '11222333000181', nota_numero: 7, nota_de_servico: false, parcela_n: 2, parcelas_total: 3, chave: 'K', vencimento: '2027-01-15', situacao: 'aberto', onde: 'carteira', neste: true, saldo: 500, bruto: null, liquido: null };
  it('número em texto vale; formato ruim não vira lista vazia', () => {
    expect(lerBorderos({ borderos: [{ ...bordero, a_creditar: '12.50' }], itens: null })?.borderos[0].a_creditar).toBe(12.5);
    expect(lerBorderos({ borderos: [bordero], itens: [{ ...item, saldo: '2' }] })?.itens?.[0].saldo).toBe(2);
    expect(lerBorderos(null)).toBe(null);
    expect(lerBorderos({ borderos: 'x' })).toBe(null);
    expect(lerBorderos({ borderos: '' })).toBe(null);
    expect(lerBorderos({ borderos: [], itens: 'x' })).toBe(null);
    expect(lerBorderos({ borderos: [{ ...bordero, situacao: 'outra' }] })).toBe(null);
    expect(lerBorderos({ borderos: [{ ...bordero, qtd: null }] })).toBe(null);
    expect(lerBorderos({ borderos: [{ ...bordero, liquido: 'x' }] })).toBe(null);
    expect(lerBorderos({ borderos: [], itens: [{ ...item, saldo: null }] })).toBe(null);
  });
  it('o valor da lista: a creditar no montado, o que caiu no creditado, nada no cancelado', () => {
    expect(valorDoBordero(bordero)).toBe(183333);
    expect(valorDoBordero({ situacao: 'creditado', a_creditar: null, liquido: 1800 })).toBe(180000);
    expect(valorDoBordero({ situacao: 'cancelado', a_creditar: null, liquido: null })).toBe(null);
    expect(familiaDaSituacao('montado')).toBe('atencao');
    expect(familiaDaSituacao('creditado')).toBe('ok');
  });
  it('a relação para o banco leva a chave da nota; depois do crédito, o que caiu e o custo de cada uma', () => {
    expect(notaDoItem(item)).toBe('NF 7 · 2 de 3');
    const antes = planilhaDoBordero(bordero, [item])[0];
    expect(antes.colunas.map(c => c.rotulo)).toEqual(['Conta', 'Cliente', 'CNPJ/CPF', 'Nota', 'Chave da NF-e', 'Vencimento', 'Valor']);
    expect(antes.linhas[0]).toEqual(['TR-1', 'A', '11.222.333/0001-81', 'NF 7 · 2 de 3', 'K', '15/01/2027', 500]);
    const depois = planilhaDoBordero({ ...bordero, situacao: 'creditado' }, [{ ...item, bruto: 1000, liquido: 981.82, saldo: 0 }])[0];
    expect(depois.colunas.map(c => c.rotulo).slice(6)).toEqual(['Valor', 'Líquido', 'Custo']);
    expect(depois.linhas[0].slice(6)).toEqual([1000, 981.82, 18.18]);
  });
  it('reservada é a aberta num borderô montado; o filtro "No borderô" mostra só elas', () => {
    const r = conta({ bordero_id: 'b', bordero: 'BA-1', bordero_situacao: 'montado' });
    expect(reservadaNoBordero(r)).toBe(true);
    expect(reservadaNoBordero(conta({ bordero_situacao: 'creditado' }))).toBe(false);
    expect(reservadaNoBordero(conta({ bordero_situacao: 'montado', situacao: 'cancelado' }))).toBe(false);
    expect(passaNoMostrar(r, 'bordero', HOJE)).toBe(true);
    expect(passaNoMostrar(conta(), 'bordero', HOJE)).toBe(false);
  });
  it('a recusa do borderô aparece com o texto do banco; quando mudou, pede ler de novo', () => {
    expect(traduzirErroDoReceber('BO017', 'A conta está vencida.')).toEqual({ texto: 'A conta está vencida.', reler: false });
    expect(traduzirErroDoReceber('BO004', 'x').reler).toBe(true);
    expect(traduzirErroDoReceber('CR090', 'x').reler).toBe(true);
  });
});
