// Fluxo de caixa previsto (R4, 24/12/2026): as contas feitas à mão. Dados inventados. Hoje = quinta, 24/12/2026.
import { describe, it, expect } from 'vitest';
import {
  custoDasAntecipacoes, erroDoPrazoPadrao, erroDoSaldo, gruposFora, horizonte, lerFluxo, movimentosDaLicitacao, movimentosDasCompras, movimentosDasContasFixas, movimentosDasVendas,
  movimentosDoPagar, movimentosDoReceber, movimentosDosCartoes, movimentosDosEmpenhos, periodos, primeiroDiaNegativo, saldoDePartida, tabelaDoFluxo, valorDaUnidade, vistaDaEmpresa,
  type Movimento, type OpDoFluxo,
} from '../../FluxoDeCaixa';
import { TODAS_AS_EMPRESAS } from '../../Empresas';
import type { Titulo } from '../../ContasAPagar';
import type { ContaReceber } from '../../ContasAReceber';
import type { Previsao } from '../../PrevisaoDePagamento';
import type { Cartao, LancamentoDoCartao, TituloDaFatura } from '../../CartoesRegras';
import type { ContaFixa } from '../../ContasAPagarAvulso';

const HOJE = '2026-12-24';

const titulo = (x: Partial<Titulo>): Titulo => ({
  id: 't', numero: 'TP-00001', empresa: 'ACN', origem: 'nota_parcela', chave: 'k', parcela_n: 1, parcela_numero: '001', parcelas_total: 1, fornecedor_id: null, credor_nome: 'FORNECEDOR', credor_doc: null,
  entre_empresas: false, nota_numero: 10, nota_serie: 1, emissao_dia: '2026-12-01', vencimento: '2027-01-05', vencimento_original: null, vencimento_a_confirmar: false, valor: 100,
  situacao: 'aberto', antes_do_inicio: false, ajustado_em: null, cancelado_em: null, cancelado_motivo: null, cancelado_origem: null, criado_em: '', atualizado_em: '', tipo_nota: null, pedidos: [],
  historico: null, nota: null, programado_para: null, programado_conta_id: null, programado_conta: null, programado_por_id: null, programado_por: null, aprovado_em: null, aprovado_por: null,
  aprovado_limite: null, travado: false, trava: null, pago_em: null, pago_conta_id: null, pago_conta: null, valor_pago: null, juros: null, multa: null, desconto: null, comprovante: null,
  comprovante_nome: null, baixa_em: null, baixa_por: null, pago_fora: null, descricao: null, categoria_id: null, categoria: null, competencia: null, rateio: null, referente_tipo: null,
  referente_id: null, referente_descricao: null, conta_fixa_id: null, conta_fixa_numero: null, valor_a_confirmar: false, anexo: null, anexo_nome: null, criado_por: null,
  pedido_terceiro: null, cte: null, viagem: null, servico: null, ...x,
});
const receber = (x: Partial<ContaReceber>): ContaReceber => ({
  id: 'r', numero: 'TR-00001', empresa: 'ACN', origem: 'nota_parcela', chave: 'k', parcela_n: 1, parcela_numero: '001', parcelas_total: 1, cliente_id: null, cliente_nome: 'CLIENTE', cliente_doc: '99999999000191',
  entre_empresas: false, nota_numero: 20, nota_serie: 1, nota_de_servico: false, emissao_dia: '2026-12-02', descricao: null, vencimento: '2027-01-10', vencimento_a_confirmar: false, valor: 200,
  valor_a_confirmar: false, situacao: 'aberto', antes_do_inicio: false, onde: 'carteira', conta_id: null, antecipado_em: null, antecipacao_taxa: null, antecipacao_liquido: null,
  nota_cancelada_com_recebimento: false, cancelado_motivo: null, cancelado_origem: null, recebido: 0, retido: 0, desconto: 0, juros: 0, atualizado_em: '', orgao: false, aceite_dia: null,
  liquidacao_dia: null, xml_guardado: false, historico: null, baixas: null, bordero_id: null, bordero: null, bordero_situacao: null, ...x,
} as ContaReceber);
const op = (x: Partial<OpDoFluxo>): OpDoFluxo => ({
  id: 'o1', opl: 'A1.2612', status_geral: 'Em Produção', fluxo_entrega: null, tipo_projeto: null, data_prevista_entrega: '2027-01-10', data_emissao_nf: null, empresa: 'ACN', cliente_nome: 'CLIENTE',
  cliente_doc: '99999999000191', entre_empresas: false, valor_total: 1000, valor_mao_de_obra: null, frete_cobrado: null, notas: [], ...x,
});
const mov = (x: Partial<Movimento>): Movimento => ({ chave: 'm', fonte: 'pagar', certeza: 'lancado', dia: HOJE, centavos: -100, empresa: 'ACN', entreEmpresas: false, nome: 'X', detalhe: 'd', fora: null, abrir: null, ...x });

describe('contas a pagar e a receber', () => {
  it('a pagar: no dia programado, senão no vencimento; o pago, o cancelado e o de antes do início ficam fora', () => {
    const m = movimentosDoPagar([
      titulo({ id: 'a', vencimento: '2027-01-05' }),
      titulo({ id: 'b', vencimento: '2027-01-05', programado_para: '2026-12-29', valor: 50 }),
      titulo({ id: 'c', situacao: 'pago' }), titulo({ id: 'd', situacao: 'cancelado' }), titulo({ id: 'e', antes_do_inicio: true }),
    ], HOJE);
    expect(m.map(x => [x.dia, x.centavos, x.fora])).toEqual([['2027-01-05', -10000, null], ['2026-12-29', -5000, null]]);
  });
  it('o que vence hoje ainda conta no saldo', () => {
    expect(movimentosDoPagar([titulo({ vencimento: HOJE })], HOJE)[0].fora).toBeNull();
    expect(movimentosDoReceber([receber({ vencimento: HOJE })], HOJE)[0].fora).toBeNull();
  });
  it('a pagar vencida sai HOJE e guarda o vencimento; a fatura de cartão já fechada aparece como cartão', () => {
    const [v, f] = movimentosDoPagar([titulo({ id: 'a', vencimento: '2026-12-10' }), titulo({ id: 'b', origem: 'cartao_fatura' })], HOJE);
    expect([v.dia, v.centavos, v.fora, v.vencidaEm]).toEqual([HOJE, -10000, null, '2026-12-10']);
    expect(f.fonte).toBe('cartao');
    // vale o dia programado: programada para um dia que já passou também sai hoje; a que vence hoje ou depois não é "vencida"
    const [p, h] = movimentosDoPagar([titulo({ id: 'c', vencimento: '2027-01-05', programado_para: '2026-12-15' }), titulo({ id: 'd', vencimento: HOJE })], HOJE);
    expect([p.dia, p.vencidaEm, h.dia, h.vencidaEm]).toEqual([HOJE, '2026-12-15', HOJE, null]);
  });
  it('a receber: o que falta (parcial e imposto retido); antecipada e sem saldo saem; sem data fica fora', () => {
    const m = movimentosDoReceber([
      receber({ id: 'a', valor: 1000, recebido: 300, retido: 50 }),
      receber({ id: 'b', onde: 'antecipado' }), receber({ id: 'c', valor: 10, recebido: 10 }),
      receber({ id: 'd', vencimento: null }), receber({ id: 'e', vencimento: '2026-12-20' }),
    ], HOJE);
    expect(m.map(x => [x.centavos, x.fora])).toEqual([[65000, null], [20000, 'sem_data'], [20000, 'vencido']]);
  });
});

describe('cartões, compras sem nota e contas fixas', () => {
  const cartao: Cartao = { id: 'c1', empresa: 'DETECH', apelido: 'Visa', banco: '', final4: '1111', dia_fechamento: 25, dia_vencimento: 5, ativo: true };
  const lanc = (x: Partial<LancamentoDoCartao>): LancamentoDoCartao => ({
    id: 'l', pedido_id: '', numero_pedido: '', pedido_fora: false, estorno: false, descricao: 'x', fornecedor: 'f', cartao_id: 'c1', mercado_livre: false, parcelas: 1, dia_compra: '2026-12-10',
    empresa: 'DETECH', empresa_compra: 'DETECH', valor: 100, parcelas_valores: [100], faturas: [{ n: 1, fatura_mes: '2026-12-01', vencimento: '2027-01-05' }], conta_fixa_id: '', ...x,
  });
  it('fatura aberta soma as parcelas; a fechada (já é título) e a de antes do início não entram', () => {
    const fechadas = new Map<string, TituloDaFatura>([['cartao:c1:2027-01-01', { id: 't', numero: 'TP', situacao: 'aberto', valor: 10 }]]);
    const m = movimentosDosCartoes([
      lanc({ id: 'a', parcelas_valores: [100] }), lanc({ id: 'b', parcelas_valores: [20], estorno: false }),
      lanc({ id: 'c', faturas: [{ n: 1, fatura_mes: '2027-01-01', vencimento: '2027-02-05' }] }),
      lanc({ id: 'd', faturas: [{ n: 1, fatura_mes: '2026-10-01', vencimento: '2026-11-05' }] }),
    ], [cartao], fechadas, HOJE);
    expect(m).toHaveLength(1);
    expect([m[0].dia, m[0].centavos, m[0].empresa, m[0].fora]).toEqual(['2027-01-05', -12000, 'DETECH', null]);
  });
  it('fatura aberta que já venceu sai HOJE, com o vencimento de verdade', () => {
    const [m] = movimentosDosCartoes([lanc({ faturas: [{ n: 1, fatura_mes: '2026-11-01', vencimento: '2026-12-05' }] })], [cartao], new Map(), HOJE);
    expect([m.dia, m.centavos, m.fora, m.vencidaEm]).toEqual([HOJE, -10000, null, '2026-12-05']);
  });
  it('pedido sem nota: parcelas da condição, atrasado fica fora, dispensado sai', () => {
    const prev = (x: Partial<Previsao>): Previsao => ({ pedido_id: 'p', numero_pedido: 'PC-1', numero_oc: null, status_compra: 'Comprado', empresa: 'ACN', descricao: null, cotacao_id: 'q', fornecedor: 'F',
      fornecedor_cadastro_id: null, cnpj: null, valor: 100, condicao: '30/60', situacao_entrega: null, data_recebimento: null, data_prevista: '2027-01-02', centro_custo: null, dispensa: null, ...x });
    const m = movimentosDasCompras([prev({}), prev({ pedido_id: 'q', data_prevista: '2026-12-01', condicao: 'à vista', empresa: null }), prev({ pedido_id: 'd', dispensa: { id: 'x', motivo: 'm', em: '', por: null } })], HOJE);
    expect(m.map(x => [x.dia, x.centavos, x.fora, x.empresa])).toEqual([['2027-02-01', -5000, null, 'ACN'], ['2027-03-03', -5000, null, 'ACN'], ['2026-12-01', -10000, 'vencido', '']]);
  });
  const fixa = (x: Partial<ContaFixa>): ContaFixa => ({
    id: 'f1', numero: 'CF-001', descricao: 'Aluguel', empresa: 'ACN', credor_nome: 'IMOB', credor_doc: null, fornecedor_id: null, valor: 1000, valor_muda: false, dia_vencimento: 31, inicio: '2026-12-01', fim: '2027-03-01',
    categoria_id: null, categoria: null, ativo: true, referente_tipo: null, referente_id: null, referente_descricao: null, rateio: [], ultimo: null, titulos: 0, criado_em: '', criado_por: null, atualizado_em: '',
    assinatura: false, cartao_id: null, cartao: null, cartao_final4: null, cartao_ativo: true, ultimo_cartao: null, historico: [], ...x,
  });
  it('conta fixa: o mês atual já é título; os seguintes vão no dia (31 vira o último do mês), até o fim; a que já nasceu não repete', () => {
    const m = movimentosDasContasFixas([fixa({})], [titulo({ conta_fixa_id: 'f1', competencia: '2027-01-01', situacao: 'cancelado' })], [], [], new Map(), HOJE, horizonte(HOJE));
    expect(m.map(x => [x.dia, x.centavos])).toEqual([['2027-02-28', -100000], ['2027-03-31', -100000]]);
  });
  it('conta fixa de valor que muda usa o último valor confirmado', () => {
    const m = movimentosDasContasFixas([fixa({ valor_muda: true, fim: '2027-01-01' })], [titulo({ conta_fixa_id: 'f1', competencia: '2026-12-01', valor: 1234.5 })], [], [], new Map(), HOJE, horizonte(HOJE));
    expect(m.map(x => x.centavos)).toEqual([-123450]);
  });
  it('assinatura no cartão: vai para a fatura; a linha que já nasceu não repete', () => {
    const c = fixa({ cartao_id: 'c1', dia_vencimento: 28, fim: '2027-02-01' });
    const m = movimentosDasContasFixas([c], [], [lanc({ conta_fixa_id: 'f1', dia_compra: '2027-01-28' })], [cartao], new Map(), HOJE, horizonte(HOJE));
    // dezembro: cobrança 28/12 (depois de hoje) → fatura de janeiro, vence 05/02; janeiro já nasceu; fevereiro: 28/02 → fatura de março, vence 05/04
    expect(m.map(x => [x.dia, x.empresa])).toEqual([['2027-02-05', 'DETECH'], ['2027-04-05', 'DETECH']]);
  });
});

describe('vendas, licitação e empenhos', () => {
  it('OP sem nota: entrega + prazo do cliente, senão o padrão; entrega que passou fica fora, mesmo que o prazo não', () => {
    const m = movimentosDasVendas([
      op({ id: 'a' }),
      op({ id: 'b', cliente_doc: '', data_prevista_entrega: '2027-01-10' }),
      op({ id: 'c', data_prevista_entrega: '2026-12-20' }),
      op({ id: 'd', data_prevista_entrega: null }),
      op({ id: 'e', valor_total: null }),
      op({ id: 'f', tipo_projeto: 'Garantia', valor_total: 0 }),
      op({ id: 'g', status_geral: 'Cancelado' }),
    ], {}, [{ documento: '99999999000191', cliente_nome: 'C', prazo_dias: 10, sobrepoe_nota: false, orgao_publico: false }], 30, HOJE);
    expect(m.map(x => [x.chave, x.dia, x.centavos, x.fora])).toEqual([
      ['op:a', '2027-01-20', 100000, null], ['op:b', '2027-02-09', 100000, null], ['op:c', '2026-12-20', 100000, 'atrasado'],
      ['op:d', null, 100000, 'sem_data'], ['op:e', '2027-01-20', 0, 'sem_valor'],
    ]);
  });
  it('empenho com a entrega passada fica fora, mostrando a data limite', () => {
    const e = { id: 'e', empresa: 'ACN', numero_ne: 'N', orgao: 'O', instrumento_id: 'i', instrumento: 'A', data_limite: '2026-12-01', falta: 10, sem_preco: 0, licitacao_com_op: false };
    expect(movimentosDosEmpenhos([e], 30, HOJE).map(x => [x.dia, x.fora])).toEqual([['2026-12-01', 'atrasado']]);
  });
  it('lote: o valor repetido em cada unidade é dividido; o frete é de cada uma', () => {
    expect(valorDaUnidade(op({ opl: 'A2.2612/01', valor_total: 1030, frete_cobrado: 30 }), { 'A2.2612': 4 })).toBe(280);   // (1030-30)/4 + 30
  });
  it('nota emitida sem XML: entra pela nota + prazo; com XML sai; com metade das notas guardadas, metade do valor', () => {
    const m = movimentosDasVendas([
      op({ id: 'a', status_geral: 'Faturado', data_emissao_nf: '2026-12-10', notas: [{ num: 1, servico: false, coberta: false }] }),
      op({ id: 'b', status_geral: 'Faturado', data_emissao_nf: '2026-12-10', notas: [{ num: 2, servico: false, coberta: true }] }),
      op({ id: 'c', status_geral: 'Faturado', data_emissao_nf: '2026-12-10', notas: [{ num: 3, servico: false, coberta: true }, { num: 4, servico: false, coberta: false }] }),
      op({ id: 'd', status_geral: 'Faturado', data_emissao_nf: '2026-11-10', notas: [{ num: 5, servico: false, coberta: false }] }),   // antes do início
    ], {}, [], 30, HOJE);
    expect(m.map(x => [x.chave, x.fonte, x.dia, x.centavos, x.fora])).toEqual([['op:a', 'sem_xml', '2027-01-09', 100000, null], ['op:c', 'sem_xml', '2027-01-09', 50000, null]]);
  });
  it('nota de licitação: a data prevista ou a emissão + prazo', () => {
    const m = movimentosDaLicitacao([{ id: 'n', empresa: 'ACN', numero: '1', emissao: '2026-12-20', previsto: null, valor: 400, numero_ne: 'NE', instrumento_id: 'i', instrumento: 'ATA', orgao: 'ORG' }], 30, HOJE);
    expect([m[0].dia, m[0].centavos, m[0].certeza, m[0].fora]).toEqual(['2027-01-19', 40000, 'lancado', null]);
  });
  it('empenho: data limite + prazo; licitação com OP não soma; sem preço fica sem valor; o que já virou nota não aparece', () => {
    const e = { id: 'e', empresa: 'ACN', numero_ne: 'NE1', orgao: 'O', instrumento_id: 'i', instrumento: 'A', data_limite: '2027-01-08', falta: 600, sem_preco: 0, licitacao_com_op: false };
    const m = movimentosDosEmpenhos([e, { ...e, id: 'f', licitacao_com_op: true }, { ...e, id: 'g', falta: null }, { ...e, id: 'h', falta: 0 }], 30, HOJE);
    expect(m.map(x => [x.chave, x.dia, x.centavos, x.fora])).toEqual([['empenho:e', '2027-02-07', 60000, null], ['empenho:f', '2027-02-07', 60000, 'tem_op'], ['empenho:g', '2027-02-07', 0, 'sem_valor']]);
  });
});

describe('por empresa', () => {
  const movs = [mov({ chave: 'a' }), mov({ chave: 'b', empresa: 'DETECH' }), mov({ chave: 'c', entreEmpresas: true }), mov({ chave: 'd', empresa: '' }), mov({ chave: 'e', fora: 'vencido' })];
  it('em Todas, o que é entre as duas sai; o que não diz empresa soma no total', () => {
    const v = vistaDaEmpresa(movs, TODAS_AS_EMPRESAS);
    expect(v.noSaldo.map(m => m.chave)).toEqual(['a', 'b', 'd']);
    expect(v.fora.map(m => m.chave)).toEqual(['e']);
    expect(v.entreEmpresas.map(m => m.chave)).toEqual(['c']);
  });
  it('com uma empresa, o entre-empresas conta nela e o sem empresa vira pendência', () => {
    const v = vistaDaEmpresa(movs, 'ACN');
    expect(v.noSaldo.map(m => m.chave)).toEqual(['a', 'c']);
    expect(v.fora.map(m => [m.chave, m.fora])).toEqual([['d', 'sem_empresa'], ['e', 'vencido']]);
  });
});

describe('saldo de partida', () => {
  const contas = [{ id: '1', empresa: 'ACN', apelido: 'BB', ativo: true }, { id: '2', empresa: 'DETECH', apelido: 'Sicredi', ativo: true }, { id: '3', empresa: 'ACN', apelido: 'Velha', ativo: false }];
  const base = { contas, hoje: HOJE, saldos: [{ conta_id: '1', dia: '2026-12-20', saldo: 1000, observacao: null, por: 'Bruna' }], extratos: [{ conta_id: '2', dia: '2026-12-23', saldo: 500 }], movimentos: [] };
  it('o digitado ou o extrato mais novo, mais o que o sistema registrou depois; conta inativa fica de fora', () => {
    const p = saldoDePartida({ ...base, movimentos: [{ conta_id: '1', dia: '2026-12-20', valor: -999 }, { conta_id: '1', dia: '2026-12-22', valor: -100.5 }, { conta_id: '2', dia: '2026-12-25', valor: 7 }] }, TODAS_AS_EMPRESAS);
    expect(p.contas.map(c => [c.conta.apelido, c.origem, c.depois, c.centavos, c.velho])).toEqual([['BB', 'digitado', -10050, 89950, true], ['Sicredi', 'extrato', 0, 50000, false]]);
    expect(p.centavos).toBe(139950);
    expect(p.faltando).toEqual([]);
  });
  it('no mesmo dia vale o digitado; extrato mais novo que o digitado vale o extrato', () => {
    const p = saldoDePartida({ ...base, saldos: [{ conta_id: '1', dia: '2026-12-22', saldo: 10, observacao: null, por: null }], extratos: [{ conta_id: '1', dia: '2026-12-22', saldo: 99 }] }, 'ACN');
    expect(p.centavos).toBe(1000);
    const q = saldoDePartida({ ...base, saldos: [{ conta_id: '1', dia: '2026-12-21', saldo: 10, observacao: null, por: null }], extratos: [{ conta_id: '1', dia: '2026-12-22', saldo: 99 }] }, 'ACN');
    expect(q.centavos).toBe(9900);
  });
  it('sem saldo em nenhuma conta, não há número (nunca zero)', () => {
    const p = saldoDePartida({ ...base, saldos: [], extratos: [] }, TODAS_AS_EMPRESAS);
    expect(p.centavos).toBeNull();
    expect(p.faltando.map(c => c.apelido)).toEqual(['BB', 'Sicredi']);
  });
});

describe('períodos, saldo correndo e o dia negativo', () => {
  it('semana: a primeira vai de hoje ao domingo; 13 semanas; mês: de hoje ao fim do mês e mais 5', () => {
    const s = periodos('semana', HOJE);
    expect([s.length, s[0].de, s[0].ate, s[1].de, s[1].ate]).toEqual([13, '2026-12-24', '2026-12-27', '2026-12-28', '2027-01-03']);
    const m = periodos('mes', HOJE);
    expect([m.length, m[0].de, m[0].ate, m[1].de, m[5].ate]).toEqual([6, '2026-12-24', '2026-12-31', '2027-01-01', '2027-05-31']);
    expect(periodos('dia', HOJE)).toHaveLength(31);
    expect(horizonte(HOJE)).toBe('2027-05-31');
  });
  it('dois saldos: só o lançado e com o previsto; o que passa do fim vai em "depois"', () => {
    const t = tabelaDoFluxo([
      mov({ chave: 'a', dia: '2026-12-24', centavos: -300 }),
      mov({ chave: 'b', dia: '2026-12-26', centavos: 1000, certeza: 'previsto' }),
      mov({ chave: 'c', dia: '2026-12-30', centavos: -50, certeza: 'previsto' }),
      mov({ chave: 'd', dia: '2027-08-01', centavos: 5 }),
    ], 500, periodos('semana', HOJE));
    expect(t.linhas[0]).toMatchObject({ saidasLancadas: -300, entradasPrevistas: 1000, saldoLancado: 200, saldoComPrevistas: 1200 });
    expect(t.linhas[1]).toMatchObject({ saidasPrevistas: -50, saldoLancado: 200, saldoComPrevistas: 1150 });
    expect(t.depois).toEqual({ entradas: 5, saidas: 0, qtd: 1 });
  });
  it('sem partida não há saldo nem alerta', () => {
    const t = tabelaDoFluxo([mov({})], null, periodos('semana', HOJE));
    expect([t.linhas[0].saldoLancado, t.linhas[0].saldoComPrevistas]).toEqual([null, null]);
    expect(primeiroDiaNegativo([mov({})], null, HOJE, '2027-01-31', true)).toBeNull();
  });
  it('o primeiro dia negativo olha dia a dia e, sem previstas, só o lançado', () => {
    const ms = [mov({ dia: '2027-01-02', centavos: -150, certeza: 'previsto' }), mov({ chave: 'x', dia: '2027-01-05', centavos: -100 })];
    expect(primeiroDiaNegativo(ms, 100, HOJE, '2027-02-01', true)).toEqual({ dia: '2027-01-02', saldo: -50 });
    expect(primeiroDiaNegativo(ms, 100, HOJE, '2027-02-01', false)).toBeNull();
    expect(primeiroDiaNegativo(ms, 99, HOJE, '2027-02-01', false)).toEqual({ dia: '2027-01-05', saldo: -1 });
  });
  it('fora do saldo por motivo, na ordem, com o que há a receber e a pagar', () => {
    const g = gruposFora([mov({ chave: 'a', fora: 'atrasado', centavos: 500 }), mov({ chave: 'b', fora: 'vencido', centavos: -100 }), mov({ chave: 'c', fora: 'vencido', centavos: 30 })]);
    expect(g.map(x => [x.fora, x.entradas, x.saidas, x.movimentos.length])).toEqual([['vencido', 30, -100, 2], ['atrasado', 500, 0, 1]]);
  });
});

describe('antecipação, formulários e a resposta do banco', () => {
  it('custo da antecipação no mês e em 12 meses, por empresa', () => {
    const c = custoDasAntecipacoes([
      receber({ onde: 'antecipado', antecipado_em: '2026-12-03', antecipacao_taxa: 12.34 }),
      receber({ onde: 'antecipado', antecipado_em: '2026-03-10', antecipacao_taxa: 1 }),
      receber({ onde: 'antecipado', antecipado_em: '2025-10-10', antecipacao_taxa: 99 }),
      receber({ onde: 'antecipado', antecipado_em: '2026-12-05', antecipacao_taxa: 5, empresa: 'DETECH' }),
      receber({ onde: 'antecipado', antecipado_em: '2026-12-06', antecipacao_taxa: 7, situacao: 'cancelado' }),
    ], HOJE, 'ACN');
    expect(c).toEqual({ mes: 1234, ano: 1334 });
  });
  it('saldo e prazo digitados', () => {
    expect(erroDoSaldo('', HOJE, '1', HOJE)).toContain('conta');
    expect(erroDoSaldo('c', '2026-12-25', '1', HOJE)).toContain('dia');
    expect(erroDoSaldo('c', HOJE, '', HOJE)).toContain('saldo');
    expect(erroDoSaldo('c', HOJE, '0', HOJE)).toBe('');
    expect(erroDoPrazoPadrao('')).not.toBe('');
    expect(erroDoPrazoPadrao('366')).not.toBe('');
    expect(erroDoPrazoPadrao('0')).toBe('');
  });
  it('resposta fora do formato não vira "nada a pagar"', () => {
    const boa = { hoje: HOJE, config: { prazo_padrao_dias: 30 }, contas: [], saldos: [], extratos: [], movimentos: [], notas_licitacao: [], empenhos: [], ops: [] };
    expect(lerFluxo(boa)?.prazoPadrao).toBe(30);
    expect(lerFluxo({ ...boa, ops: undefined })).toBeNull();
    expect(lerFluxo({ ...boa, config: {} })).toBeNull();
    expect(lerFluxo({ ...boa, saldos: [{ conta_id: '1', dia: 'x', saldo: 1 }] })).toBeNull();
    expect(lerFluxo(null)).toBeNull();
  });
});
