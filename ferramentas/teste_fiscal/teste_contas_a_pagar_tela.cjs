// Teste de NAVEGADOR da aba "Contas a pagar" do Financeiro (P1, P2 e P3a, 10/12/2026; P3b e P4, 11/12/2026; baixa em vários e comprovante do cartão, 15/12/2026). TODA gravação é abortada ou respondida pelo próprio teste (padrão do projeto): só se confere o que SERIA gravado.
// Os títulos, as notas e os fornecedores são INVENTADOS (a leitura vem de um servidor de mentira). Como rodar: ver LEIA-ME.md ao lado (servidor de desenvolvimento DESTA pasta de pé, BASE,
// NODE_PATH com puppeteer-core). FOTOS=<pasta> guarda as fotos.
const path = require('path');
const fs = require('fs');
const os = require('os');
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };
const FOTOS = process.env.FOTOS || '';

const HOJE = '2026-12-10';
let seq = 0;
const tit = (o = {}) => ({
  id: 'id-' + (++seq), numero: 'TP-9000' + seq, empresa: 'ACN', origem: 'nota_parcela', chave: 'K' + seq, parcela_n: 1, parcela_numero: '001', parcelas_total: 1, fornecedor_id: null,
  credor_nome: 'ALFA PECAS INVENTADA', credor_doc: '99999999000188', entre_empresas: false, nota_numero: 5000 + seq, nota_serie: 1, emissao_dia: '2026-12-01', vencimento: '2026-12-20',
  vencimento_original: '2026-12-20', vencimento_a_confirmar: false, valor: 100, situacao: 'aberto', antes_do_inicio: false, ajustado_em: null, cancelado_em: null, cancelado_motivo: null,
  cancelado_origem: null, criado_em: '2026-12-10T10:00:00Z', atualizado_em: '2026-12-10T10:00:00.12345' + seq + '+00:00', tipo_nota: 'revenda', pedidos: [], historico: null, nota: null, ...o,
});
const TITULOS = [
  tit({ vencimento: '2026-12-05', vencimento_original: '2026-12-05', valor: 1000, pedidos: [{ id: 'p1', numero: 'PC-00101' }] }),   // TP-90001 vencido
  tit({ vencimento: HOJE, valor: 250.5, credor_nome: 'BETA ELÉTRICA INVENTADA', credor_doc: '88888888000177' }),                    // TP-90002 hoje
  tit({ vencimento: '2026-12-15', valor: 300, empresa: 'DETECH' }),                                                                   // TP-90003 semana, DETECH
  tit({ origem: 'nota_sem_parcela', parcela_n: 0, parcela_numero: null, vencimento: '2026-12-30', vencimento_original: '2026-12-30', vencimento_a_confirmar: true, valor: 500 }),   // TP-90004 a confirmar
  tit({ chave: 'KDUAS', parcela_n: 1, parcelas_total: 2, vencimento: '2027-02-10', vencimento_original: '2027-02-10', valor: 400, nota_numero: 7777 }),                      // TP-90005
  tit({ chave: 'KDUAS', parcela_n: 2, parcela_numero: '002', parcelas_total: 2, vencimento: '2027-03-10', vencimento_original: '2027-03-10', valor: 400, nota_numero: 7777 }), // TP-90006
  tit({ origem: 'nota_sem_parcela', parcela_n: 0, vencimento: '2026-11-20', vencimento_a_confirmar: true, antes_do_inicio: true, valor: 80 }),   // TP-90007 antes do início
  tit({ situacao: 'cancelado', vencimento: '2026-12-01', cancelado_em: '2026-12-09T12:00:00Z', cancelado_origem: 'nota', cancelado_motivo: 'A nota foi cancelada na Fazenda.', valor: 999 }),          // TP-90008
  tit({ vencimento: '2026-12-20', valor: 70, entre_empresas: true, credor_nome: 'DETECH (outra empresa do grupo)' }),                // TP-90009 entre as empresas
];
const HISTORICO = [{ em: '2026-12-10T10:00:00Z', por: 'Sistema', acao: 'criado', texto: 'Nasceu da parcela 001 da nota 5001.' }];
const LINHA_CONF = { pedido_id: 'p1', numero_pedido: 'PC-00101', numero_oc: 'OC-2026-0101', status_compra: 'Recebido', empresa: 'ACN', descricao: 'PECA', cotacao_id: 'c1', fornecedor: 'ALFA PECAS INVENTADA',
  fornecedor_cadastro_id: 'f1', tem_cadastro: true, nf_digitada: '5001', nf_numero: 5001, data_recebimento: '2026-12-02', situacao_entrega: 'recebida', situacao: 'fora', diferenca_pct: -3, tolerancia_pct: 2,
  valor_pedido: 1030.93, valor_nota: 1000, qtd_itens: 1, qtd_esperada: 1, qtd_nota: 1, qtd_situacao: 'igual', empresa_diferente: false,
  notas: [{ chave: 'K1', numero: 5001, serie: 1, emissao_dia: '2026-12-01', emitente_nome: 'ALFA PECAS INVENTADA', empresa: 'ACN', origem: 'automatica', ligada_em: '2026-12-05T10:00:00Z', ligada_por: null, cancelada: false, compartilhada: false, valor_nf: 1000 }] };

// ── P2: o poder de quem lê, títulos em cada etapa e as contas bancárias (tudo inventado) ──
const GER = { admin: false, gerente: true, limite: 5000, perfis: ['Gerente administrativo'], eu_id: 'U-GER' };
const ADM = { admin: true, gerente: false, limite: 5000, perfis: ['Gerente administrativo'], eu_id: 'U-ADM' };
const progr = (o) => ({ programado_conta_id: 'C-ACN1', programado_conta: 'BB ACN', programado_por_id: 'U-FIN', programado_por: 'Pessoa do Financeiro', ...o });
const P2 = [
  tit(progr({ id: 'id-10', numero: 'TP-90010', chave: 'K10', vencimento: '2026-12-18', valor: 1200, programado_para: '2026-12-18' })),
  tit(progr({ id: 'id-11', numero: 'TP-90011', chave: 'K11', vencimento: '2026-12-19', valor: 300, programado_para: '2026-12-19', programado_por_id: 'U-GER', programado_por: 'Gerente Inventado' })),
  tit(progr({ id: 'id-12', numero: 'TP-90012', chave: 'K12', vencimento: '2026-12-21', valor: 8000, programado_para: '2026-12-21' })),
  tit(progr({ id: 'id-13', numero: 'TP-90013', chave: 'K13', vencimento: '2026-12-16', valor: 700, programado_para: '2026-12-16', aprovado_em: '2026-12-10T09:00:00Z', aprovado_por: 'Gerente Inventado', pedidos: [{ id: 'p9', numero: 'PC-00199' }] })),
  tit(progr({ id: 'id-14', numero: 'TP-90014', chave: 'K14', vencimento: '2026-12-22', valor: 500, programado_para: '2026-12-22', travado: true,
    trava: { linhas: [{ pedido_id: 'p9', numero_pedido: 'PC-00199', fornecedor: 'ALFA PECAS INVENTADA', diferenca_pct: 10, tolerancia_pct: 2 }], liberada: false } })),
  tit(progr({ id: 'id-15', numero: 'TP-90015', chave: 'K15', vencimento: '2026-12-08', valor: 450, situacao: 'pago', programado_para: '2026-12-08', aprovado_em: '2026-12-08T10:00:00Z',
    pago_em: '2026-12-08', pago_conta_id: 'C-ACN1', pago_conta: 'BB ACN', valor_pago: 455.5, juros: 5.5, comprovante: 'privado:contas-a-pagar/id-15/comprovante.pdf',
    comprovante_nome: 'comprovante-banco.pdf', baixa_em: '2026-12-08T15:00:00Z', baixa_por: 'Pessoa do Financeiro' })),
];
// ── P4 (11/12/2026): o que é pago fora das notas: pedido de terceiro, conhecimento de frete e verba de viagem (tudo inventado) ──
const P4 = [
  tit({ id: 'id-40', numero: 'TP-90040', chave: 'terceiro:pg-1', origem: 'terceiro', credor_nome: 'PLOTAGEM INVENTADA', nota_numero: null, nota_serie: null, vencimento: '2026-12-22', valor: 640,
    descricao: 'Pagamento de terceiro PT-00012 · NF 77', tipo_nota: null,
    pedido_terceiro: { id: 'pg-1', numero: 'PT-00012', status: 'aceito', nota_fiscal: '77', forma: 'pix', tipo: 'servico', dados_pagamento: 'chave pix inventada', solicitante: 'PESSOA INVENTADA', documento: '12345678000190',
      servicos: [{ numero: 'TS-00901', tipo: 'Plotagem', ligacao_tipo: 'op', ligacao_rotulo: 'A9999.2612/01', valor: 640 }], observacao: null } }),
  tit({ id: 'id-41', numero: 'TP-90041', chave: '4'.repeat(44), origem: 'cte_sem_parcela', parcela_n: 0, parcela_numero: null, credor_nome: 'TRANSPORTADORA INVENTADA', nota_numero: 3321, nota_serie: 1,
    vencimento: '2026-12-24', vencimento_a_confirmar: true, valor: 235.61, tipo_nota: null,
    cte: { chave: '4'.repeat(44), numero: 3321, origem: 'BIGUACU/SC', destino: 'PALHOCA/SC', remetente: 'REMETENTE INVENTADO', destinatario: 'ACN', tomador: 'ACN', notas: ['5'.repeat(44)], so_pdf: false, valor_prestacao: 235.61, valor_receber: 235.61 } }),
  tit({ id: 'id-42', numero: 'TP-90042', chave: 'viagem:vg-1', origem: 'viagem_verba', credor_nome: 'EQUIPE INVENTADA', credor_doc: null, nota_numero: null, nota_serie: null, vencimento: '2026-12-23', valor: 800,
    descricao: 'Verba da viagem «Instalação inventada»', tipo_nota: null,
    viagem: { id: 'vg-1', titulo: 'Instalação inventada', data_saida: '2026-12-23', status: 'provisionamento', verba_total: 800, verba_liberada_valor: 800, verba_liberada_por: 'PESSOA INVENTADA' } }),
];
// 15/12/2026: títulos aprovados (dois de terceiro, com arquivos no cartão, e um de nota) e os do "já pago"
const aprovado = { programado_para: '2026-12-10', programado_conta_id: 'C-ACN1', programado_conta: 'BB ACN', programado_por_id: 'U-FIN', programado_por: 'Pessoa do Financeiro', aprovado_em: '2026-12-10T09:00:00Z', aprovado_por: 'Gerente Inventado' };
const terceiro = (pg, num) => ({ origem: 'terceiro', chave: 'terceiro:' + pg, credor_nome: 'PLOTAGEM INVENTADA', nota_numero: null, nota_serie: null, tipo_nota: null, vencimento: '2026-12-10', vencimento_original: '2026-12-10',
  pedido_terceiro: { id: pg, numero: num, status: 'aceito', nota_fiscal: '90', forma: 'pix', tipo: 'servico', dados_pagamento: 'chave inventada', solicitante: 'PESSOA INVENTADA', documento: '12345678000190', servicos: [], observacao: null } });
const LOTE = [
  tit({ ...terceiro('pg-6', 'PT-00016'), ...aprovado, id: 'id-60', numero: 'TP-90060', valor: 1200 }),
  tit({ ...terceiro('pg-7', 'PT-00017'), ...aprovado, id: 'id-61', numero: 'TP-90061', valor: 500 }),
  tit({ ...aprovado, id: 'id-62', numero: 'TP-90062', chave: 'K62', vencimento: '2026-12-10', vencimento_original: '2026-12-10', valor: 300 }),
];
const LOTE_JA = [
  tit({ ...terceiro('pg-6', 'PT-00016'), id: 'id-63', numero: 'TP-90063', valor: 640 }),
  tit({ id: 'id-64', numero: 'TP-90064', chave: 'K64', vencimento: '2026-12-09', vencimento_original: '2026-12-09', valor: 90 }),
];
const anexo = (id, pagamento_id, tipo, nome) => ({ id, pagamento_id, tipo, nome, url: `privado:terceiros/pagamentos/${pagamento_id}/${nome}`, criado_por: 'Pessoa Inventada', criado_em: '2026-12-09T10:00:00Z' });
const ANEXOS = [anexo('an-n6', 'pg-6', 'nota_fiscal', 'nota-inventada.pdf'), anexo('an-c6', 'pg-6', 'comprovante', 'Comprovantes A.pdf'), anexo('an-c7', 'pg-7', 'comprovante', 'Comprovantes B.pdf')];
let modoLote = 'ok';     // 'ok' | 'recusa1' (a primeira baixa em vários é recusada)

const conta = (id, empresa, apelido, ativo = true) => ({ id, empresa, apelido, banco_codigo: '000', banco_nome: 'BANCO INVENTADO', agencia: '1', conta: '1', tipo: 'corrente', chave_pix: null, observacao: null, ativo });
const CONTAS = [conta('C-ACN1', 'ACN', 'BB ACN'), conta('C-ACN2', 'ACN', 'Sicredi ACN'), conta('C-DET', 'DETECH', 'Sicredi DETECH'), conta('C-OFF', 'ACN', 'Conta antiga', false)];
let poder = null;       // o "eu" da leitura: nulo nas cenas da P1
let extras = [];        // os títulos da P2, só nas cenas dela
let modoAprovar = 'ok'; // 'ok' | 'erro'
let modoPagar = 'ok';   // 'ok' | 'recusa1' (a primeira baixa é recusada)
const uploads = [];
let modoRegistro = 'ok'; // 'ok' | 'recusa1' (o primeiro registro do já pago é recusado)

// ── P3a: a previsão pelos pedidos sem nota (inventada) ──
const prev = (o) => ({ pedido_id: 'pp', numero_pedido: 'PC-0', numero_oc: 'OC-0', status_compra: 'Recebido', empresa: 'ACN', descricao: 'PECAS INVENTADAS', cotacao_id: 'cc', fornecedor: 'F',
  fornecedor_cadastro_id: null, cnpj: '77777777000166', valor: 100, condicao: null, situacao_entrega: 'recebida', data_recebimento: null, data_prevista: null, centro_custo: null, dispensa: null, ...o });
const PREV = [
  prev({ pedido_id: 'pp1', numero_pedido: 'PC-00301', numero_oc: 'OC-2026-0301', cotacao_id: 'cc1', fornecedor: 'GAMA PARAFUSOS INVENTADA', valor: 900, condicao: '28/56 dd', data_recebimento: '2026-12-05', centro_custo: 'PRODUCAO' }),
  prev({ pedido_id: 'pp2', numero_pedido: 'PC-00302', cotacao_id: 'cc2', status_compra: 'Comprado', situacao_entrega: 'aguardando', empresa: null, fornecedor: 'DELTA ACO INVENTADA', valor: 300, data_prevista: '2026-12-15' }),
  prev({ pedido_id: 'pp3', numero_pedido: 'PC-00303', cotacao_id: 'cc3', empresa: 'DETECH', fornecedor: 'EPSILON TINTAS INVENTADA', valor: 120, condicao: 'a vista', data_recebimento: '2026-12-03' }),
  prev({ pedido_id: 'pp4', numero_pedido: 'PC-00304', cotacao_id: 'cc4', fornecedor: 'ZETA CABOS INVENTADA', valor: 50, condicao: 'cartão cred', data_recebimento: '2026-12-08',
    dispensa: { id: 'dd1', motivo: 'pago no cartão da empresa', em: '2026-12-09T10:00:00Z', por: 'Pessoa do Financeiro' } }),
];
let modoPrev = 'ok';        // 'ok' | 'erro'
let modoDispensa = 'ok';    // 'ok' | 'ja' (outra pessoa já dispensou)

// ── P3b: a conta sem nota, a conta fixa e o que o formulário lê (tudo inventado) ──
const CENTROS = [
  { id: 'cc-adm', codigo: '1.01', nome: 'ADMINISTRATIVO INVENTADO', parent_id: null, ativo: true, recebe_lancamento: true, vigencia_inicio: null, vigencia_fim: null, empresa: null },
  { id: 'cc-prod', codigo: '1.02', nome: 'PRODUCAO INVENTADA', parent_id: null, ativo: true, recebe_lancamento: true, vigencia_inicio: null, vigencia_fim: null, empresa: null },
  { id: 'cc-grupo', codigo: '2', nome: 'GRUPO INVENTADO', parent_id: null, ativo: true, recebe_lancamento: false, vigencia_inicio: null, vigencia_fim: null, empresa: null },
];
const CATEGORIAS = [{ id: 'cat-alug', nome: 'Aluguel inventado', ativo: true }];
const FORNECEDORES = [{ id: 'fo1', nome: 'IMOBILIARIA INVENTADA', nome_norm: 'imobiliaria inventada', razao_social: null, cnpj_cpf: '11222333000181', contato_nome: null, telefone: null, email: null,
  cep: null, logradouro: null, numero: null, complemento: null, bairro: null, cidade: null, uf: null, condicao_pagamento: null, categorias: [], observacao: null, ativo: true }];
const semNota = { parcela_n: 0, parcela_numero: null, parcelas_total: null, nota_numero: null, nota_serie: null, emissao_dia: null, tipo_nota: null };
const AVULSOS = [
  tit({ ...semNota, numero: 'TP-90501', origem: 'avulso', chave: 'avulso:x1', credor_nome: 'IMOBILIARIA INVENTADA', credor_doc: '11222333000181', vencimento: '2026-12-28', vencimento_original: '2026-12-28',
    valor: 3500, descricao: 'Aluguel do galpão inventado', categoria_id: 'cat-alug', categoria: 'Aluguel inventado', competencia: '2026-12-01',
    rateio: [{ centro_custo_id: 'cc-adm', percentual: 60, codigo: '1.01', nome: 'ADMINISTRATIVO INVENTADO' }, { centro_custo_id: 'cc-prod', percentual: 40, codigo: '1.02', nome: 'PRODUCAO INVENTADA' }],
    referente_tipo: 'op', referente_id: 'A9999.2612', referente_descricao: 'OP A9999.2612', conta_fixa_id: null, conta_fixa_numero: null, valor_a_confirmar: false,
    anexo: 'privado:contas-a-pagar/avulsos/x/boleto.pdf', anexo_nome: 'boleto.pdf', criado_por: 'Pessoa do Financeiro' }),
  tit({ ...semNota, numero: 'TP-90502', origem: 'conta_fixa', chave: 'fixa:f1:2026-12', empresa: 'DETECH', credor_nome: 'ENERGIA INVENTADA', credor_doc: null, vencimento: '2026-12-20', vencimento_original: '2026-12-20',
    valor: 612.4, descricao: 'Energia inventada — 12/2026', categoria_id: null, categoria: null, competencia: '2026-12-01',
    rateio: [{ centro_custo_id: 'cc-prod', percentual: 100, codigo: '1.02', nome: 'PRODUCAO INVENTADA' }], referente_tipo: null, referente_id: null, referente_descricao: null,
    conta_fixa_id: 'f1', conta_fixa_numero: 'CF-001', valor_a_confirmar: true, anexo: null, anexo_nome: null, criado_por: null }),
];
const FIXAS = { hoje: HOJE, contas: [{ id: 'f1', numero: 'CF-001', descricao: 'Energia inventada', empresa: 'DETECH', credor_nome: 'ENERGIA INVENTADA', credor_doc: null, fornecedor_id: null, valor: 500,
  valor_muda: true, dia_vencimento: 20, inicio: '2026-12-01', fim: null, categoria_id: null, categoria: null, ativo: true, referente_tipo: null, referente_id: null, referente_descricao: null,
  rateio: [{ centro_custo_id: 'cc-prod', percentual: 100, codigo: '1.02', nome: 'PRODUCAO INVENTADA' }],
  ultimo: { numero: 'TP-90502', competencia: '2026-12-01', situacao: 'aberto', valor: 612.4, valor_a_confirmar: true }, titulos: 1, criado_em: '2026-12-11T09:00:00Z',
  criado_por: 'Pessoa do Financeiro', atualizado_em: '2026-12-11T09:00:00.5+00:00', historico: [] }] };
let modoConta = 'ok';       // 'ok' | 'mudou'

let modoLeitura = 'ok';     // 'ok' | 'erro'
let modoGravacao = 'ok';    // 'ok' | 'mudou'
const simular = (url, r) => {
  const certo = (body) => ({ status: 200, body });
  if (/rpc\/financeiro_titulos_ler/.test(url)) {
    if (modoLeitura === 'erro') return { status: 500, body: { message: 'boom', code: 'XX000' } };
    const corpo = JSON.parse(r.postData() || '{}');
    const lista = [...TITULOS, ...extras];
    const eu = poder ? { eu: poder } : {};
    if (corpo.p_ids && corpo.p_ids.length) return certo({ hoje: HOJE, inicio: '2026-12-01', ...eu, titulos: lista.filter(t => corpo.p_ids.includes(t.id)).map(t => ({ ...t, historico: HISTORICO, nota: /^(avulso|conta_fixa)$/.test(t.origem) ? null : { emitente_nome: t.credor_nome, natureza: 'VENDA DE MERCADORIA', emissao_dia: t.emissao_dia, so_pdf: false, valor_nf: t.valor } })) });
    return certo({ hoje: HOJE, inicio: '2026-12-01', ...eu, titulos: lista });
  }
  if (/\/rest\/v1\/contas_bancarias/.test(url)) return certo(CONTAS);
  if (/\/rest\/v1\/terceiros_pagamento_anexos/.test(url)) { const q = decodeURIComponent(url); return certo(ANEXOS.filter(a => q.includes(a.pagamento_id))); }
  if (/\/storage\/v1\/object\/sign\//.test(url)) return { status: 200, tipo: 'application/pdf', bruto: '%PDF-1.4 arquivo inventado do cartao' };
  if (/\/rest\/v1\/centros_custo(\?|$)/.test(url)) return certo(CENTROS);
  if (/\/rest\/v1\/centro_custo_categorias/.test(url)) return certo(CATEGORIAS);
  if (/\/rest\/v1\/compras_fornecedores/.test(url)) return certo(FORNECEDORES);
  if (/rpc\/financeiro_contas_fixas_ler/.test(url)) return certo(FIXAS);
  if (/rpc\/financeiro_alcada_ler/.test(url)) return certo({ pode_mudar: !!(poder && poder.admin), historico: [{ id: 1, valor_limite: 5000, perfis: ['Gerente administrativo'], motivo: 'Decisão inventada para o teste', definida_em: '2026-12-10T12:00:00Z', definida_por: 'Pessoa Inventada' }] });
  if (/rpc\/financeiro_previsoes_ler/.test(url)) return modoPrev === 'erro' ? { status: 500, body: { message: 'boom', code: 'XX000' } } : certo({ pode: true, hoje: HOJE, inicio: '2026-12-01', previsoes: PREV });
  if (/rpc\/compras_notas_candidatas/.test(url)) return certo({ entrega: { numero_pedido: 'PC-00301', fornecedor: 'GAMA PARAFUSOS INVENTADA', nf_digitada: null, nf_numero: null, valor_pedido: 900 }, tolerancia_pct: 2,
    candidatas: [{ chave: '4'.repeat(44), numero: 7001, serie: 1, emissao_dia: '2026-12-04', emitente_nome: 'GAMA PARAFUSOS INVENTADA', empresa: 'ACN', valor_nf: 900, pelo_numero: false, prova_do_fornecedor: true, diferenca_pct: 0, situacao_se_ligar: 'dentro', ja_ligada_em: [] }] });
  if (/rpc\/compras_conferencia(\?|$)/.test(url)) {
    const corpo = JSON.parse(r.postData() || '{}');
    if ((corpo.p_pedido_ids || []).includes('pp1')) return certo({ tolerancia_pct: 2, ver_valores: true, linhas: [{ ...LINHA_CONF, pedido_id: 'pp1', numero_pedido: 'PC-00301', numero_oc: 'OC-2026-0301', cotacao_id: 'cc1', fornecedor: 'GAMA PARAFUSOS INVENTADA', situacao: 'sem_nota', notas: [], valor_nota: null, diferenca_pct: null }] });
    return certo({ tolerancia_pct: 2, ver_valores: true, linhas: [LINHA_CONF] });
  }
  return null;
};
const gravar = (url, metodo, corpo) => {
  if (/\/rest\/v1\/audit_log/.test(url)) return { status: 201, body: [] };
  if (/rpc\/financeiro_titulo_gravar/.test(url)) {
    if (modoGravacao === 'mudou') return { status: 400, body: { message: 'Este título mudou depois que você o abriu (outra pessoa, ou o sistema por causa da nota). Leia de novo e confira.', code: 'CP004' } };
    const p = JSON.parse(corpo).p;
    if (p.acao === 'pagar' && modoPagar === 'recusa1') { modoPagar = 'ok'; return { status: 400, body: { message: 'O valor pago (710.00) tem de ser o valor do título mais juros e multa, menos o desconto (700.00). Pagamento em parte: divida o título antes.', code: 'CP085' } }; }
    return { status: 200, body: { ok: true, id: p.id, numero: 'TP-9000x', numeros: p.acao === 'dividir' ? p.parcelas.map((_, i) => 'TP-9010' + i) : [], compras_pagas: p.acao === 'pagar' ? ['PC-00199'] : [], atualizado_em: '2026-12-10T11:00:00Z' } };
  }
  if (/rpc\/financeiro_titulos_registrar_pagos/.test(url)) {
    if (modoRegistro === 'recusa1') { modoRegistro = 'ok'; return { status: 400, body: { message: 'O título TP-90001 mudou depois que você leu a lista. Leia de novo e confira. Nenhum foi registrado.', code: 'CP004' } }; }
    const p = JSON.parse(corpo).p;
    return { status: 200, body: { ok: true, registrados: p.itens.length, total: 0, compras_pagas: [] } };
  }
  if (/rpc\/financeiro_titulos_aprovar/.test(url)) {
    if (modoAprovar === 'erro') return { status: 400, body: { message: 'O título TP-90010 passa da sua alçada (até R$ 5.000,00): só o Admin aprova. Nenhum foi aprovado.', code: 'CP067' } };
    const p = JSON.parse(corpo).p;
    return { status: 200, body: { ok: true, aprovados: p.itens.length, total: 1200, itens: p.itens } };
  }
  if (/\/storage\/v1\/object\/sign\//.test(url)) return { status: 200, body: { signedURL: '/object/sign/' + decodeURIComponent(url.split('/storage/v1/object/sign/')[1]) + '?token=zz' } };
  if (/\/storage\/v1\/object\//.test(url)) { uploads.push(url); return { status: 200, body: { Key: 'acn-privado/x', Id: 'arq-1' } }; }
  if (/rpc\/financeiro_titulos_pagar_lote/.test(url)) {
    if (modoLote === 'recusa1') { modoLote = 'ok'; return { status: 400, body: { message: 'TP-90061: Este título mudou depois que você o abriu. Nenhum título recebeu baixa.', code: 'CP004' } }; }
    const p = JSON.parse(corpo).p;
    return { status: 200, body: { ok: true, pagos: p.itens.length, total: 0, compras_pagas: [] } };
  }
  if (/rpc\/financeiro_alcada_gravar/.test(url)) return { status: 200, body: { ok: true, id: 2 } };
  if (/rpc\/financeiro_previsao_dispensar/.test(url)) {
    if (modoDispensa === 'ja') return { status: 400, body: { message: 'Esta previsão do pedido PC-00301 já foi dispensada (por outra pessoa, talvez). Leia a lista de novo.', code: 'PV004' } };
    return { status: 200, body: { ok: true, id: 'dd-novo' } };
  }
  if (/rpc\/compras_nota_ligar/.test(url)) return { status: 200, body: { ok: true, avisos: [], situacao: 'dentro', diferenca_pct: 0, tolerancia_pct: 2 } };
  if (/rpc\/financeiro_titulo_avulso_gravar/.test(url)) {
    const p = JSON.parse(corpo).p;
    if (p.acao === 'editar' && modoConta === 'mudou') return { status: 400, body: { message: 'Este título mudou depois que você o abriu (outra pessoa, ou o sistema). Leia de novo e confira.', code: 'CP004' } };
    return { status: 200, body: { ok: true, ids: ['n1'], numeros: p.acao === 'lancar' ? Array.from({ length: p.parcelas || 1 }, (_, i) => 'TP-9060' + (i + 1)) : ['TP-90501'] } };
  }
  if (/rpc\/financeiro_conta_fixa_gravar/.test(url)) { const p = JSON.parse(corpo).p; return { status: 200, body: { ok: true, id: p.id || 'f2', numero: p.id ? 'CF-001' : 'CF-002', gerados: p.acao === 'criar' ? 1 : 0 } }; }
  if (/rpc\/financeiro_titulos_refazer/.test(url)) return { status: 200, body: { notas: 208, criados: 0, cancelados: 0, reabertos: 0 } };
  return null;
};

const texto = (page) => page.evaluate(() => (document.querySelector('.acn-main') || document.body).innerText.replace(/\s+/g, ' ').trim());
const janela = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p')].map(x => x.innerText).join(' || ').replace(/\s+/g, ' '));
const titulosNaTela = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-cap-tabela tbody tr[data-titulo]')].map(x => x.getAttribute('data-titulo')));
const kpi = (page, nome) => page.evaluate((n) => (document.querySelector(`[data-kpi="${n}"]`)?.innerText || '').replace(/\s+/g, ' '), nome);
// 24/12/2026: botão da barra ou, nos filtros que viraram lista, a opção com esse começo
const chip = (page, rotulo) => page.evaluate((r) => { const b = [...document.querySelectorAll('.acn-main :is(.acn-pcp-topo, .acn-fcad-barra) button')].find(x => (x.innerText || '').trim().startsWith(r)); if (b) { b.click(); return true; } for (const s of document.querySelectorAll('.acn-main .acn-pcp-topo select')) { const o = [...s.options].find(x => x.text.trim().startsWith(r)); if (o) { Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, o.value); s.dispatchEvent(new Event('change', { bubbles: true })); return true; } } return false; }, rotulo);
const abrirTitulo = (page, numero) => page.evaluate((n) => { const tr = document.querySelector(`tr[data-titulo="${n}"]`); const b = tr && tr.querySelector('button'); if (b) b.click(); return !!b; }, numero);
const botaoNaJanela = (page, rotulo) => page.evaluate((r) => { const caixas = [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p')]; const c = caixas[caixas.length - 1]; const b = c && [...c.querySelectorAll('button')].find(x => (x.innerText || '').trim().startsWith(r)); if (b && !b.disabled) { b.click(); return true; } return false; }, rotulo);
const existeBotao = (page, rotulo) => page.evaluate((r) => [...document.querySelectorAll('.acn-fcad-box button, .acn-fcad-box-p button')].some(x => (x.innerText || '').trim().startsWith(r)), rotulo);
const fecharJanelas = async (page) => { for (let i = 0; i < 3; i++) { const f = await page.evaluate(() => { const caixas = [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p')]; const c = caixas[caixas.length - 1]; const b = c && c.querySelector('button[aria-label="Fechar"]'); if (b) { b.click(); return true; } return false; }); if (!f) break; await espera(200); } };
const escrever = async (page, seletor, valor) => { await page.focus(seletor); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); if (valor) await page.type(seletor, valor); };
const porData = (page, seletor, valor) => page.evaluate((s, v) => { const el = document.querySelector(s); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, seletor, valor);
const responderPergunta = async (page, valor) => { await page.waitForSelector('.acn-dialogo', { timeout: 10000 }); await espera(300); if (valor != null) { await page.focus('.acn-dialogo-campo'); await page.type('.acn-dialogo-campo', valor); } await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-dialogo-btn')].find(x => !x.classList.contains('secundario')); b && b.click(); }); await espera(600); };
const gravadas = (gravacoes, desde, nome) => gravacoes.slice(desde).filter(g => new RegExp('rpc/' + nome).test(g.url)).map(g => JSON.parse(g.corpo || '{}'));
const semRolagemLateral = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const foto = async (page, nome) => { if (FOTOS) await page.screenshot({ path: path.join(FOTOS, nome + '.png') }); };

const abrirAba = async (page, consulta = '') => {
  await page.goto(BASE + '#/financeiro/contas-a-pagar' + consulta, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForFunction(() => !!document.querySelector('[data-contas-a-pagar]') && !/Lendo as contas a pagar/.test(document.body.innerText) && !!document.querySelector('.acn-cap-tabela'), { timeout: 30000 });
  await espera(500);
};

(async () => {
  const ctx = await abrir({ simular: (url, r) => simular(url, r), escritaSimulada: (url, m, corpo) => gravar(url, m, corpo) });
  const { page, gravacoes, consoleErros, falhasDePagina } = ctx;
  const doSistema = (g) => /ver_como_encerrar|audit_log/.test(g.url);
  try {
    // ═══ S1: a aba abre no que está em aberto ═══
    await abrirAba(page);
    let t = await texto(page);
    confere('S1: a aba "Contas a pagar" existe e abre pelo endereço', /Contas a pagar/.test(t) && await page.evaluate(() => location.hash) === '#/financeiro/contas-a-pagar');
    confere('S1: "Em aberto" mostra os 7 títulos do período, do vencimento mais antigo', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90001', 'TP-90002', 'TP-90003', 'TP-90009', 'TP-90004', 'TP-90005', 'TP-90006']), JSON.stringify(await titulosNaTela(page)));
    confere('S1: vencidos R$ 1.000,00 (1)', /R\$\s*1\.000,00/.test(await kpi(page, 'vencidos')) && /1 título/.test(await kpi(page, 'vencidos')), await kpi(page, 'vencidos'));
    confere('S1: vencem hoje R$ 250,50', /R\$\s*250,50/.test(await kpi(page, 'hoje')), await kpi(page, 'hoje'));
    confere('S1: próximos 7 dias R$ 300,00', /R\$\s*300,00/.test(await kpi(page, 'semana')), await kpi(page, 'semana'));
    confere('S1: próximos 30 dias conta a semana e o a confirmar, SEM o que é entre as empresas (R$ 800,00)', /R\$\s*800,00/.test(await kpi(page, 'mes')) && /2 título/.test(await kpi(page, 'mes')), await kpi(page, 'mes'));
    confere('S1: a confirmar conta só o do período (1)', /A confirmar\s*1/.test(await kpi(page, 'confirmar')), await kpi(page, 'confirmar'));
    const linhaEmp = await page.evaluate(() => document.querySelector('[data-total-por-empresa]')?.innerText.replace(/\s+/g, ' ') || '');
    confere('S1: total por empresa, o somado sem o que é entre as empresas, e o aviso do antes do início', /ACN\s*6 · R\$\s*2\.620,50/.test(linhaEmp) && /DETECH\s*1 · R\$\s*300,00/.test(linhaEmp) && /Somado\s*6 · R\$\s*2\.850,50/.test(linhaEmp) && /1 título\(s\) entre as empresas/.test(linhaEmp) && /1 antes do início/.test(linhaEmp), linhaEmp);
    const l4 = await page.evaluate(() => document.querySelector('tr[data-titulo="TP-90004"]')?.innerText.replace(/\s+/g, ' ') || '');
    confere('S1: o título a confirmar diz isso na linha e tem o botão "Confirmar…"', /Vencimento a confirmar/.test(l4) && /nota sem parcela no XML/.test(l4) && /Confirmar…/.test(l4), l4);
    const l1 = await page.evaluate(() => document.querySelector('tr[data-titulo="TP-90001"]')?.innerText.replace(/\s+/g, ' ') || '');
    confere('S1: o vencido diz há quantos dias e mostra o pedido ligado', /Vencido há 5 dias/.test(l1) && /PC-00101/.test(l1), l1);
    confere('S1: só olhar não grava nada', gravacoes.filter(g => !doSistema(g)).length === 0, JSON.stringify(gravacoes.filter(g => !doSistema(g)).map(g => g.url)));
    await foto(page, 's1-em-aberto');

    // ═══ S2: filtros ═══
    await chip(page, 'Vencidos'); await espera(300);
    confere('S2: "Vencidos" mostra o vencido', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90001']), JSON.stringify(await titulosNaTela(page)));
    confere('S2: o filtro vai ao endereço', /mostrar=vencidos/.test(await page.evaluate(() => location.hash)));
    await chip(page, 'A confirmar'); await espera(300);
    confere('S2: "A confirmar" mostra só o do período', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90004']), JSON.stringify(await titulosNaTela(page)));
    await chip(page, 'Antes do início'); await espera(300);
    confere('S2: "Antes do início" mostra o de novembro, com o selo neutro', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90007']) && /Antes do início · a confirmar/.test(await texto(page)), JSON.stringify(await titulosNaTela(page)));
    await chip(page, 'Cancelados'); await espera(300);
    confere('S2: "Cancelados" mostra o cancelado', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90008']));
    await chip(page, 'Todos'); await espera(300);
    confere('S2: "Todos" mostra os 9, o cancelado por último', (await titulosNaTela(page)).length === 9 && (await titulosNaTela(page))[8] === 'TP-90008', JSON.stringify(await titulosNaTela(page)));
    await chip(page, 'DETECH'); await espera(300);
    confere('S2: a empresa DETECH deixa o da DETECH, e vai ao endereço', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90003']) && /empresa=DETECH/.test(await page.evaluate(() => location.hash)));
    await chip(page, 'Todas'); await espera(200);
    await escrever(page, 'input[aria-label="Buscar título"]', 'beta eletrica'); await espera(300);
    confere('S2: a busca sem acento acha o fornecedor', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90002']), JSON.stringify(await titulosNaTela(page)));
    await escrever(page, 'input[aria-label="Buscar título"]', 'PC-00101'); await espera(300);
    confere('S2: a busca pelo pedido acha o título', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90001']));
    await escrever(page, 'input[aria-label="Buscar título"]', ''); await espera(200);
    await chip(page, 'Mais filtros'); await espera(200);
    await porData(page, 'input[aria-label="Vencimento a partir de"]', '2026-12-10'); await porData(page, 'input[aria-label="Vencimento até"]', '2026-12-20'); await espera(300);
    confere('S2: o período de vencimento inclui as duas pontas', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90002', 'TP-90003', 'TP-90009']), JSON.stringify(await titulosNaTela(page)));
    const rodape = await page.evaluate(() => document.querySelector('.acn-cap-tabela tfoot')?.innerText.replace(/\s+/g, ' ') || '');
    confere('S2: o rodapé soma o que está na tela', /3 título\(s\)/.test(rodape) && /R\$\s*620,50/.test(rodape), rodape);

    // ═══ S3: confirmar o vencimento do título a confirmar ═══
    await abrirAba(page);
    await abrirTitulo(page, 'TP-90004'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    let j = await janela(page);
    confere('S3: a janela mostra o fornecedor, a nota, o vencimento a confirmar e o histórico', /ALFA PECAS INVENTADA/.test(j) && /Vencimento a confirmar/.test(j) && /Nasceu da parcela 001/.test(j) && /Nenhum pedido ligado/.test(j), j.slice(0, 600));
    confere('S3: o título da nota sem parcela oferece confirmar, dividir e cancelar; não oferece reabrir', await existeBotao(page, 'Confirmar o vencimento') && await existeBotao(page, 'Dividir em parcelas') && await existeBotao(page, 'Cancelar o título') && !(await existeBotao(page, 'Reabrir')));
    await botaoNaJanela(page, 'Confirmar o vencimento'); await page.waitForSelector('#cap-venc'); await espera(300);
    j = await janela(page);
    confere('S3: confirmar o provisório não pede motivo', /Observação \(opcional\)/i.test(j), j.slice(-500));
    await porData(page, '#cap-venc', '2026-12-28');
    let antes = gravacoes.length;
    await botaoNaJanela(page, 'Confirmar o vencimento'); await espera(1200);
    let g = gravadas(gravacoes, antes, 'financeiro_titulo_gravar');
    confere('S3: grava pela função, com o carimbo que a tela leu e o dia novo', g.length === 1 && g[0].p.acao === 'vencimento' && g[0].p.vencimento === '2026-12-28' && g[0].p.atualizado_em === TITULOS[3].atualizado_em && g[0].p.id === TITULOS[3].id, JSON.stringify(g));
    t = await texto(page);
    confere('S3: diz o que fez e fecha as janelas', /TP-90004: vencimento confirmado para 28\/12\/2026/.test(t) && !(await page.$('.acn-fcad-box')), t.slice(0, 300));

    // ═══ S4: mudar um vencimento que veio da nota pede motivo ═══
    await abrirTitulo(page, 'TP-90001'); await page.waitForSelector('.acn-fcad-box'); await espera(800);
    j = await janela(page);
    confere('S4: o título ligado a um pedido mostra a conferência da nota com o pedido', /PC-00101/.test(j) && /Fora −3%/.test(j), j.slice(0, 900));
    confere('S4: o título da parcela não oferece dividir', !(await existeBotao(page, 'Dividir em parcelas')));
    await botaoNaJanela(page, 'Mudar o vencimento'); await page.waitForSelector('#cap-venc'); await espera(300);
    await porData(page, '#cap-venc', '2026-12-12');
    antes = gravacoes.length;
    await botaoNaJanela(page, 'Mudar o vencimento'); await espera(500);
    j = await janela(page);
    confere('S4: sem motivo, diz o que falta e não grava', /Diga o motivo de mudar um vencimento/.test(j) && gravadas(gravacoes, antes, 'financeiro_titulo_gravar').length === 0, j.slice(-400));
    await page.type('#cap-motivo', 'boleto veio com outro dia');
    await botaoNaJanela(page, 'Mudar o vencimento'); await espera(1200);
    g = gravadas(gravacoes, antes, 'financeiro_titulo_gravar');
    confere('S4: com motivo, grava o dia e o motivo', g.length === 1 && g[0].p.vencimento === '2026-12-12' && g[0].p.motivo === 'boleto veio com outro dia', JSON.stringify(g));

    // ═══ S5: dividir em parcelas ═══
    await abrirTitulo(page, 'TP-90004'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    await botaoNaJanela(page, 'Dividir em parcelas'); await page.waitForSelector('#cap-qtd'); await espera(300);
    await escrever(page, '#cap-qtd', '3'); await porData(page, '#cap-prim', '2026-12-20'); await escrever(page, '#cap-int', '15');
    await botaoNaJanela(page, 'Montar parcelas iguais'); await espera(400);
    const valores = await page.evaluate(() => [...document.querySelectorAll('.acn-cap-parcelas tbody tr')].map(tr => [tr.querySelector('input[type=date]').value, tr.querySelector('.acn-cap-valor').value]));
    confere('S5: monta 3 parcelas iguais a cada 15 dias, a última com o resto dos centavos', JSON.stringify(valores) === JSON.stringify([['2026-12-20', '166,66'], ['2027-01-04', '166,66'], ['2027-01-19', '166,68']]), JSON.stringify(valores));
    confere('S5: a soma confere com o título', /R\$\s*500,00/.test(await page.evaluate(() => document.querySelector('[data-soma-das-parcelas]')?.innerText || '')));
    await escrever(page, '.acn-cap-parcelas tbody tr:nth-child(3) .acn-cap-valor', '100'); await espera(300);
    confere('S5: a soma errada aparece em vermelho, com quanto falta', /faltam R\$\s*66,68/.test(await page.evaluate(() => document.querySelector('[data-soma-das-parcelas]')?.innerText || '')) && await page.evaluate(() => document.querySelector('[data-soma-das-parcelas]').classList.contains('acn-txt-erro')));
    antes = gravacoes.length;
    await botaoNaJanela(page, 'Dividir em 3 parcelas'); await espera(500);
    confere('S5: com a soma errada não grava', gravadas(gravacoes, antes, 'financeiro_titulo_gravar').length === 0 && /não é o valor do título/.test(await janela(page)));
    await escrever(page, '.acn-cap-parcelas tbody tr:nth-child(3) .acn-cap-valor', '166,68'); await espera(300);
    await botaoNaJanela(page, 'Dividir em 3 parcelas'); await espera(1200);
    g = gravadas(gravacoes, antes, 'financeiro_titulo_gravar');
    confere('S5: grava as 3 parcelas com o dia e o valor de cada uma', g.length === 1 && g[0].p.acao === 'dividir' && JSON.stringify(g[0].p.parcelas) === JSON.stringify([{ vencimento: '2026-12-20', valor: '166.66' }, { vencimento: '2027-01-04', valor: '166.66' }, { vencimento: '2027-01-19', valor: '166.68' }]), JSON.stringify(g));
    confere('S5: diz os números novos', /dividido em 3 parcelas: TP-90100, TP-90101, TP-90102/.test(await texto(page)), (await texto(page)).slice(0, 300));

    // ═══ S6: cancelar pede motivo ═══
    await abrirTitulo(page, 'TP-90002'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    antes = gravacoes.length;
    await botaoNaJanela(page, 'Cancelar o título'); await responderPergunta(page, 'abc');
    confere('S6: motivo curto não grava e diz o porquê', gravadas(gravacoes, antes, 'financeiro_titulo_gravar').length === 0 && /5 letras ou mais\). Nada foi gravado/.test(await janela(page)), (await janela(page)).slice(0, 300));
    await botaoNaJanela(page, 'Cancelar o título'); await responderPergunta(page, 'pago no cartão da empresa');
    g = gravadas(gravacoes, antes, 'financeiro_titulo_gravar');
    confere('S6: com motivo, grava o cancelamento', g.length === 1 && g[0].p.acao === 'cancelar' && g[0].p.motivo === 'pago no cartão da empresa', JSON.stringify(g));

    // ═══ S7: o cancelado pelo sistema não se reabre à mão; os títulos da mesma nota aparecem juntos ═══
    await abrirAba(page, '?mostrar=todos');
    await abrirTitulo(page, 'TP-90008'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    j = await janela(page);
    confere('S7: o cancelado pela nota diz quem cancelou e não tem Reabrir nem ações', /Cancelado pelo sistema, por causa da nota: A nota foi cancelada na Fazenda/.test(j) && !(await existeBotao(page, 'Reabrir')) && !(await existeBotao(page, 'Cancelar o título')), j.slice(0, 400));
    await fecharJanelas(page);
    await abrirTitulo(page, 'TP-90005'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    j = await janela(page);
    confere('S7: a janela mostra os outros títulos da mesma nota', /Os títulos desta nota/i.test(j) && /TP-90006/.test(j) && /parcela 2 de 2/.test(j), j.slice(0, 800));
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-cap-link')].find(x => x.innerText === 'TP-90006'); b && b.click(); }); await espera(700);
    confere('S7: clicar no outro título abre a janela dele', /Título TP-90006/.test(await janela(page)));
    await fecharJanelas(page);

    // ═══ S8: o banco recusa porque o título mudou ═══
    modoGravacao = 'mudou';
    await abrirTitulo(page, 'TP-90003'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    await botaoNaJanela(page, 'Cancelar o título'); await responderPergunta(page, 'duplicado no Focco');
    j = await janela(page);
    confere('S8: a recusa do banco aparece em vermelho, com "Fechar e ler de novo"', /Este título mudou depois que você o abriu/.test(j) && await existeBotao(page, 'Fechar e ler de novo'), j.slice(0, 400));
    antes = gravacoes.length;
    await botaoNaJanela(page, 'Fechar e ler de novo'); await espera(1200);
    confere('S8: "Fechar e ler de novo" fecha a janela e lê a lista de novo, sem gravar', !(await page.$('.acn-fcad-box')) && gravadas(gravacoes, antes, 'financeiro_titulo_gravar').length === 0);
    modoGravacao = 'ok';

    // ═══ S9: conferir com as notas ═══
    antes = gravacoes.length;
    await chip(page, 'Conferir com as notas'); await responderPergunta(page, null); await espera(800);
    confere('S9: "Conferir com as notas" pergunta antes e diz o resultado', gravadas(gravacoes, antes, 'financeiro_titulos_refazer').length === 1 && /208 nota\(s\), 0 conhecimento\(s\) de frete e 0 verba\(s\) de viagem conferidos: os títulos já estavam de acordo/.test(await texto(page)), (await texto(page)).slice(0, 300));

    // ═══ S10: leitura que falha não vira "nenhum título" ═══
    modoLeitura = 'erro';
    await page.goto(BASE + '#/financeiro/contas-a-pagar', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => /Não foi possível ler as contas a pagar/.test(document.body.innerText), { timeout: 30000 }); await espera(300);
    t = await texto(page);
    confere('S10: a leitura que falha avisa em vermelho, os números ficam "—" e nada diz "nenhum título"', /Não foi possível ler as contas a pagar/.test(t) && /sem leitura/.test(t) && /As contas a pagar não foram lidas/.test(t) && !/Nenhum título/.test(t), t.slice(0, 400));
    modoLeitura = 'ok';

    // ═══ P2: programar, aprovar, travar e pagar ═══
    poder = GER; extras = P2;
    const linha = (n) => page.evaluate((x) => document.querySelector(`tr[data-titulo="${x}"]`)?.innerText.replace(/\s+/g, ' ') || '', n);
    const marcaveis = () => page.evaluate(() => [...document.querySelectorAll('.acn-cap-tabela tbody tr[data-titulo]')].filter(tr => tr.querySelector('td.acn-cap-marca input')).map(tr => tr.getAttribute('data-titulo')).sort());
    const barraAprovar = () => page.evaluate(() => document.querySelector('[data-barra-de-aprovacao]')?.innerText.replace(/\s+/g, ' ') || '');
    const clicarNaBarra = (rotulo) => page.evaluate((r) => { const b = [...document.querySelectorAll('[data-barra-de-aprovacao] button')].find(x => (x.innerText || '').trim().startsWith(r)); if (b) b.click(); return !!b; }, rotulo);
    const marcar = (n) => page.evaluate((x) => { const c = document.querySelector(`tr[data-titulo="${x}"] td.acn-cap-marca input`); if (c) c.click(); return !!c; }, n);

    // ═══ S13: os números da P2 e quem pode ser marcado ═══
    await abrirAba(page);
    confere('S13: "A aprovar" soma os programados sem aprovação (R$ 10.000,00, 4)', /R\$\s*10\.000,00/.test(await kpi(page, 'a_aprovar')) && /4 programado/.test(await kpi(page, 'a_aprovar')), await kpi(page, 'a_aprovar'));
    confere('S13: "Aprovados" R$ 700,00 e "Travados" 1', /R\$\s*700,00/.test(await kpi(page, 'aprovados')) && /Travados\s*1/.test(await kpi(page, 'travados')), (await kpi(page, 'aprovados')) + ' | ' + (await kpi(page, 'travados')));
    confere('S13: tem caixa o que o gerente pode aprovar ou dar baixa (nem o que ele programou, nem acima da alçada, nem o travado)', JSON.stringify(await marcaveis()) === JSON.stringify(['TP-90010', 'TP-90013']), JSON.stringify(await marcaveis()));
    const alc = await page.evaluate(() => document.querySelector('[data-alcada]')?.innerText.replace(/\s+/g, ' ') || '');
    confere('S13: a alçada aparece em uma frase', /Até R\$\s*5\.000,00 por título aprova Gerente administrativo; acima, só o Admin/.test(alc), alc);
    confere('S13: o pago não entra em "Em aberto"; o travado e o aprovado dizem a etapa na linha', !(await titulosNaTela(page)).includes('TP-90015') && /Travado: nota × pedido/.test(await linha('TP-90014')) && /Aprovado · pagar em 16\/12\/2026/.test(await linha('TP-90013')) && /A aprovar · programado 18\/12\/2026/.test(await linha('TP-90010')), await linha('TP-90014'));

    // ═══ S14: aprovar em lote ═══
    await marcar('TP-90010'); await espera(300);
    confere('S14: a barra diz quantos e quanto', /1 título\(s\) marcado\(s\)/.test(await barraAprovar()) && /R\$\s*1\.200,00/.test(await barraAprovar()), await barraAprovar());
    antes = gravacoes.length;
    await clicarNaBarra('Aprovar 1'); await responderPergunta(page, null); await espera(600);
    g = gravadas(gravacoes, antes, 'financeiro_titulos_aprovar');
    confere('S14: aprova pela função de lote, com o carimbo que a tela leu', g.length === 1 && g[0].p.itens.length === 1 && g[0].p.itens[0].id === 'id-10' && g[0].p.itens[0].atualizado_em === P2[0].atualizado_em, JSON.stringify(g));
    confere('S14: diz o que aprovou e desmarca', /1 título\(s\) aprovado\(s\) \(R\$\s*1\.200,00\)/.test(await texto(page)) && !(await barraAprovar()), (await texto(page)).slice(0, 300));
    modoAprovar = 'erro';
    await marcar('TP-90010'); await espera(200);
    await clicarNaBarra('Aprovar 1'); await responderPergunta(page, null); await espera(600);
    confere('S14: a recusa do banco diz que nenhum foi aprovado e mantém a marca', /Nenhum título foi aprovado: O título TP-90010 passa da sua alçada/.test(await texto(page)) && /1 título\(s\) marcado/.test(await barraAprovar()), (await texto(page)).slice(0, 300));
    modoAprovar = 'ok';
    await clicarNaBarra('Desmarcar'); await espera(200);
    confere('S14: "Desmarcar" tira a barra', !(await barraAprovar()));
    await page.evaluate(() => document.querySelector('.acn-cap-tabela thead .acn-cap-marca input')?.click()); await espera(200);
    confere('S14: a caixa do cabeçalho marca o que posso aprovar e o que posso dar baixa, cada um com o seu botão', /2 título\(s\) marcado/.test(await barraAprovar()) && /Aprovar 1 título/.test(await barraAprovar()) && /Dar baixa em 1 título/.test(await barraAprovar()), await barraAprovar());
    await clicarNaBarra('Desmarcar'); await espera(200);

    // ═══ S15: por que não aprova, e aprovar um só pela janela ═══
    await abrirTitulo(page, 'TP-90011'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    j = await janela(page);
    confere('S15: o título que eu programei diz por que não aprovo e não tem o botão', /Você programou este título: quem programou não aprova o próprio/.test(j) && !(await existeBotao(page, 'Aprovar o pagamento')) && /Programado\s*19\/12\/2026 · BB ACN/.test(j), j.slice(0, 700));
    await fecharJanelas(page);
    await abrirTitulo(page, 'TP-90012'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    confere('S15: acima da alçada diz que só o Admin aprova', /Passa da sua alçada \(até R\$\s*5\.000,00\): só o Admin aprova/.test(await janela(page)) && !(await existeBotao(page, 'Aprovar o pagamento')));
    await fecharJanelas(page);
    await abrirTitulo(page, 'TP-90010'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    confere('S15: programado e programado por outra pessoa: dividir e cancelar somem até tirar da programação', !(await existeBotao(page, 'Cancelar o título')) && await existeBotao(page, 'Tirar da programação') && /tire da programação antes/.test(await janela(page)));
    antes = gravacoes.length;
    await botaoNaJanela(page, 'Aprovar o pagamento'); await responderPergunta(page, null); await espera(600);
    g = gravadas(gravacoes, antes, 'financeiro_titulos_aprovar');
    confere('S15: "Aprovar o pagamento" na janela aprova só ele', g.length === 1 && g[0].p.itens.length === 1 && g[0].p.itens[0].id === 'id-10' && /TP-90010 aprovado/.test(await texto(page)), JSON.stringify(g));

    // ═══ S16: programar o dia e a conta ═══
    await abrirTitulo(page, 'TP-90002'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    await botaoNaJanela(page, 'Programar o pagamento'); await page.waitForSelector('#cap-prog-dia'); await espera(400);
    const opcoes = await page.evaluate(() => [...document.querySelectorAll('#cap-prog-conta option')].map(o => o.textContent));
    confere('S16: a conta oferece só as ativas da empresa do título', JSON.stringify(opcoes) === JSON.stringify(['Escolha a conta', 'BB ACN', 'Sicredi ACN']), JSON.stringify(opcoes));
    confere('S16: o dia vem com o vencimento (hoje)', (await page.$eval('#cap-prog-dia', e => e.value)) === HOJE);
    antes = gravacoes.length;
    await botaoNaJanela(page, 'Programar'); await espera(400);
    confere('S16: sem conta, diz o que falta e não grava', /Escolha uma conta bancária ativa/.test(await janela(page)) && gravadas(gravacoes, antes, 'financeiro_titulo_gravar').length === 0);
    await page.select('#cap-prog-conta', 'C-ACN2'); await porData(page, '#cap-prog-dia', '2026-12-12'); await espera(200);
    await botaoNaJanela(page, 'Programar'); await espera(1000);
    g = gravadas(gravacoes, antes, 'financeiro_titulo_gravar');
    confere('S16: programa pela função, com o dia, a conta e o carimbo', g.length === 1 && g[0].p.acao === 'programar' && g[0].p.programado_para === '2026-12-12' && g[0].p.conta_id === 'C-ACN2' && g[0].p.atualizado_em === TITULOS[1].atualizado_em, JSON.stringify(g));
    confere('S16: diz o que fez', /TP-90002: pagamento programado para 12\/12\/2026 \(Sicredi ACN\)\. Falta a aprovação/.test(await texto(page)), (await texto(page)).slice(0, 300));
    await abrirTitulo(page, 'TP-90003'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    await botaoNaJanela(page, 'Programar o pagamento'); await page.waitForSelector('#cap-prog-conta'); await espera(500);
    confere('S16: com UMA conta da empresa (DETECH), ela já vem escolhida', (await page.$eval('#cap-prog-conta', e => e.value)) === 'C-DET');
    await fecharJanelas(page);
    await abrirTitulo(page, 'TP-90004'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    confere('S16: o vencimento a confirmar não se programa e diz por quê', !(await existeBotao(page, 'Programar o pagamento')) && /Confirme o vencimento antes de programar/.test(await janela(page)));
    await fecharJanelas(page);

    // ═══ S17: o travado ═══
    await abrirTitulo(page, 'TP-90014'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    j = await janela(page);
    confere('S17: o travado diz o pedido, quanto e a tolerância, em vermelho, e não oferece aprovar', /Pagamento travado: a nota está 10% acima do pedido PC-00199 \(ALFA PECAS INVENTADA\), tolerância de 2%/.test(j) && !(await existeBotao(page, 'Aprovar o pagamento')) && await existeBotao(page, 'Liberar a trava'), j.slice(0, 700));
    antes = gravacoes.length;
    await botaoNaJanela(page, 'Liberar a trava'); await responderPergunta(page, 'fornecedor mandou carta de correção');
    g = gravadas(gravacoes, antes, 'financeiro_titulo_gravar');
    confere('S17: liberar grava com o motivo', g.length === 1 && g[0].p.acao === 'liberar' && g[0].p.motivo === 'fornecedor mandou carta de correção' && /TP-90014 liberado da trava/.test(await texto(page)), JSON.stringify(g));

    // ═══ S18: dar baixa com o comprovante ═══
    const arq = path.join(os.tmpdir(), 'comprovante-teste.pdf');
    fs.writeFileSync(arq, '%PDF-1.4\n%inventado para o teste\n%%EOF\n');
    await abrirTitulo(page, 'TP-90013'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    await botaoNaJanela(page, 'Dar baixa (pago)'); await page.waitForSelector('#cap-pago-em'); await espera(500);
    confere('S18: a baixa vem com hoje e a conta da programação', (await page.$eval('#cap-pago-em', e => e.value)) === HOJE && (await page.$eval('#cap-pago-conta', e => e.value)) === 'C-ACN1');
    await escrever(page, '#cap-juros', '10'); await espera(300);
    const vp = await page.evaluate(() => document.querySelector('[data-valor-pago]')?.innerText.replace(/\s+/g, ' ') || '');
    confere('S18: o valor pago soma os juros', /Valor pago: R\$\s*710,00/.test(vp) && /juros R\$\s*10,00/.test(vp), vp);
    antes = gravacoes.length; const upAntes = uploads.length;
    await botaoNaJanela(page, 'Dar baixa'); await espera(500);
    confere('S18: sem comprovante, diz o que falta e não envia nem grava', /Anexe o comprovante do pagamento/.test(await janela(page)) && uploads.length === upAntes && gravadas(gravacoes, antes, 'financeiro_titulo_gravar').length === 0);
    const campo = await page.$('#cap-comp'); await campo.uploadFile(arq); await espera(300);
    modoPagar = 'recusa1';
    await botaoNaJanela(page, 'Dar baixa'); await espera(1200);
    confere('S18: a recusa do banco aparece na janela, que fica aberta', /O valor pago \(710\.00\) tem de ser/.test(await janela(page)) && uploads.length === upAntes + 1, (await janela(page)).slice(-400));
    await botaoNaJanela(page, 'Dar baixa'); await espera(1200);
    g = gravadas(gravacoes, antes, 'financeiro_titulo_gravar');
    const ult = g[g.length - 1];
    confere('S18: na segunda tentativa o comprovante não sobe de novo', uploads.length === upAntes + 1, String(uploads.length - upAntes));
    confere('S18: o comprovante sobe para a pasta privada do título', /\/storage\/v1\/object\/acn-privado\/contas-a-pagar\/id-13\//.test(uploads[uploads.length - 1] || ''), uploads[uploads.length - 1]);
    confere('S18: a baixa grava dia, conta, juros, valor pago e o comprovante', g.length === 2 && ult.p.acao === 'pagar' && ult.p.pago_em === HOJE && ult.p.conta_id === 'C-ACN1' && ult.p.juros === '10' && ult.p.valor_pago === '710.00'
      && /^privado:contas-a-pagar\/id-13\//.test(ult.p.comprovante) && ult.p.comprovante_nome === 'comprovante-teste.pdf', JSON.stringify(ult));
    confere('S18: diz o que fez e que a compra passou a paga', /TP-90013 pago em 10\/12\/2026 \(R\$\s*710,00\)\. O pagamento da compra PC-00199 passou a pago/.test(await texto(page)), (await texto(page)).slice(0, 300));

    // ═══ S19: o pago e o estorno ═══
    await abrirAba(page, '?mostrar=pagos');
    confere('S19: "Pagos" mostra o pago', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90015']), JSON.stringify(await titulosNaTela(page)));
    await abrirTitulo(page, 'TP-90015'); await page.waitForSelector('.acn-fcad-box'); await espera(600);
    j = await janela(page);
    confere('S19: a janela do pago mostra o dia, a conta, o valor pago, os juros e o comprovante', /Pago em\s*08\/12\/2026 · BB ACN/.test(j) && /R\$\s*455,50/.test(j) && /juros R\$\s*5,50/.test(j) && /comprovante-banco\.pdf/.test(j) && !(await existeBotao(page, 'Cancelar o título')), j.slice(0, 900));
    antes = gravacoes.length;
    await botaoNaJanela(page, 'Estornar a baixa'); await responderPergunta(page, 'pago em duplicidade no banco');
    g = gravadas(gravacoes, antes, 'financeiro_titulo_gravar');
    confere('S19: estornar grava com o motivo', g.length === 1 && g[0].p.acao === 'estornar' && g[0].p.motivo === 'pago em duplicidade no banco', JSON.stringify(g));

    // ═══ S20: a alçada ═══
    await abrirAba(page);
    await page.evaluate(() => document.querySelector('[data-alcada] button')?.click()); await page.waitForSelector('[data-alcada-atual]', { timeout: 10000 }); await espera(400);
    j = await janela(page);
    confere('S20: o gerente vê a alçada e o histórico, sem poder mudar', /Hoje: até R\$\s*5\.000,00 aprova Gerente administrativo/.test(j) && /Decisão inventada para o teste/.test(j) && !(await existeBotao(page, 'Mudar a alçada')), j.slice(0, 600));
    await fecharJanelas(page);
    poder = ADM;
    await abrirAba(page);
    confere('S20: o Admin pode marcar o que o gerente programou e o que passa da alçada (o travado não)', JSON.stringify(await marcaveis()) === JSON.stringify(['TP-90010', 'TP-90011', 'TP-90012', 'TP-90013']), JSON.stringify(await marcaveis()));
    await page.evaluate(() => document.querySelector('[data-alcada] button')?.click()); await page.waitForSelector('#cap-alc-valor', { timeout: 10000 }); await espera(400);
    await escrever(page, '#cap-alc-valor', '8000'); await page.type('#cap-alc-motivo', 'abc');
    antes = gravacoes.length;
    await botaoNaJanela(page, 'Mudar a alçada'); await espera(400);
    confere('S20: motivo curto não grava', /5 letras ou mais/.test(await janela(page)) && gravadas(gravacoes, antes, 'financeiro_alcada_gravar').length === 0);
    await escrever(page, '#cap-alc-motivo', 'decisão da diretoria');
    await botaoNaJanela(page, 'Mudar a alçada'); await espera(1000);
    g = gravadas(gravacoes, antes, 'financeiro_alcada_gravar');
    confere('S20: o Admin muda a alçada com o valor, os perfis, o motivo e a linha que leu', g.length === 1 && g[0].p.valor_limite === '8000' && JSON.stringify(g[0].p.perfis) === JSON.stringify(['Gerente administrativo']) && g[0].p.motivo === 'decisão da diretoria' && g[0].p.ultimo_id === 1
      && /Alçada mudada: até R\$\s*8\.000,00 aprova Gerente administrativo/.test(await texto(page)), JSON.stringify(g));

    // ═══ S21: as janelas novas em telas estreitas ═══
    poder = GER;
    for (const [largura, altura] of [[1280, 900], [820, 1100], [390, 800]]) {
      await page.setViewport({ width: largura, height: altura, isMobile: largura < 500, hasTouch: largura < 900 });
      await abrirAba(page);
      confere(`S21: ${largura} px: a lista com as caixas de aprovar não ganha rolagem lateral`, await semRolagemLateral(page));
      await foto(page, 's21-lista-' + largura);
      for (const [num, botao, campo] of [['TP-90013', 'Dar baixa (pago)', '#cap-pago-em'], ['TP-90002', 'Programar o pagamento', '#cap-prog-dia']]) {
        await abrirTitulo(page, num); await page.waitForSelector('.acn-fcad-box'); await espera(500);
        await foto(page, 's21-titulo-' + num + '-' + largura);
        await botaoNaJanela(page, botao); await page.waitForSelector(campo); await espera(400);
        const fora = await page.evaluate(() => { const caixas = [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p')]; return caixas.flatMap(cx => { const c = cx.getBoundingClientRect(); return [...cx.querySelectorAll('button, input, select')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > c.right + 1 || r.left < c.left - 1); }).map(e => e.innerText || e.getAttribute('aria-label') || e.id); }).slice(0, 4); });
        confere(`S21: ${largura} px: nada da janela de ${botao.toLowerCase()} passa da borda`, fora.length === 0 && await semRolagemLateral(page), JSON.stringify(fora));
        await foto(page, 's21-' + campo.slice(5) + '-' + largura);
        await fecharJanelas(page);
      }
    }
    await page.setViewport({ width: 1500, height: 900 });
    poder = null; extras = [];

    // ═══ P3a: a previsão pelos pedidos sem nota ═══
    const gravacoesAntesP3 = gravacoes.filter(g => !doSistema(g)).length;
    const linhasPrev = () => page.evaluate(() => [...document.querySelectorAll('.acn-prev-tabela tbody tr[data-previsao]')].map(x => x.getAttribute('data-previsao').split('|')[0]));
    const linhaPrev = (n) => page.evaluate((x) => [...document.querySelectorAll('.acn-prev-tabela tbody tr[data-previsao]')].find(tr => tr.getAttribute('data-previsao').startsWith(x + '|'))?.innerText.replace(/\s+/g, ' ') || '', n);
    const kpiPrev = (nome) => page.evaluate((n) => (document.querySelector(`[data-kpi-prev="${n}"]`)?.innerText || '').replace(/\s+/g, ' '), nome);
    const botaoNaLinha = (n, rotulo) => page.evaluate((x, r) => { const tr = [...document.querySelectorAll('.acn-prev-tabela tbody tr[data-previsao]')].find(t => t.getAttribute('data-previsao').startsWith(x + '|')); const b = tr && [...tr.querySelectorAll('button')].find(y => (y.innerText || '').trim().startsWith(r)); if (b) b.click(); return !!b; }, n, rotulo);

    // ═══ S22: o número no alto dos títulos e a visão da previsão ═══
    await abrirAba(page);
    confere('S22: os títulos mostram o previsto dos próximos 30 dias, à parte', /R\$\s*750,00/.test(await kpi(page, 'previsto')) && /3 pedido\(s\) · fora dos totais/.test(await kpi(page, 'previsto')), await kpi(page, 'previsto'));
    await chip(page, 'Previsão dos pedidos'); await page.waitForSelector('[data-previsao-dos-pedidos]'); await espera(400);
    confere('S22: a visão vai ao endereço', /visao=previsao/.test(await page.evaluate(() => location.hash)));
    confere('S22: "Todas" mostra as três (sem a dispensada), da primeira parcela para a última', JSON.stringify(await linhasPrev()) === JSON.stringify(['PC-00303', 'PC-00302', 'PC-00301']), JSON.stringify(await linhasPrev()));
    confere('S22: previsto R$ 1.320,00 em 3 pedidos e 4 parcelas', /R\$\s*1\.320,00/.test(await kpiPrev('total')) && /3 pedido\(s\), 4 parcela/.test(await kpiPrev('total')), await kpiPrev('total'));
    confere('S22: data passou R$ 120,00; 7 dias R$ 300,00; 30 dias R$ 750,00; 2 para conferir', /R\$\s*120,00/.test(await kpiPrev('atrasadas')) && /R\$\s*300,00/.test(await kpiPrev('semana')) && /R\$\s*750,00/.test(await kpiPrev('mes'))
      && /Para conferir\s*2/.test(await kpiPrev('pendencias')) && /1 sem empresa · 1 sem condição lida/.test(await kpiPrev('pendencias')), [await kpiPrev('atrasadas'), await kpiPrev('semana'), await kpiPrev('mes'), await kpiPrev('pendencias')].join(' | '));
    const l301 = await linhaPrev('PC-00301');
    confere('S22: "28/56 dd" vira duas parcelas contadas do recebimento', /1\/2 · 02\/01\/2027 · R\$\s*450,00/.test(l301) && /2\/2 · 30\/01\/2027 · R\$\s*450,00/.test(l301) && /recebido/.test(l301) && /PRODUCAO/.test(l301), l301);
    const l302 = await linhaPrev('PC-00302');
    confere('S22: o comprado sem empresa e sem condição diz tudo isso e usa o dia previsto', /Sem empresa/.test(l302) && /Sem condição de pagamento/.test(l302) && /Ainda não recebido/.test(l302) && /previsto/.test(l302) && /15\/12\/2026/.test(l302), l302);
    confere('S22: a data que passou sem a nota é avisada', /A data passou e a nota não chegou/.test(await linhaPrev('PC-00303')), await linhaPrev('PC-00303'));
    const porEmp = await page.evaluate(() => document.querySelector('[data-previsto-por-empresa]')?.innerText.replace(/\s+/g, ' ') || '');
    confere('S22: por empresa: ACN e DETECH; o sem empresa fica à parte', /ACN\s*R\$\s*900,00/.test(porEmp) && /DETECH\s*R\$\s*120,00/.test(porEmp) && /1 linha\(s\) sem empresa/.test(porEmp) && /1 dispensada/.test(porEmp), porEmp);
    confere('S22: só olhar não grava nada', gravacoes.filter(g => !doSistema(g)).length === gravacoesAntesP3, JSON.stringify(gravacoes.slice(gravacoesAntesP3).map(g => g.url)));
    await foto(page, 's22-previsao');

    // ═══ S23: filtros e busca ═══
    await chip(page, 'Dispensadas'); await espera(300);
    confere('S23: "Dispensadas" mostra a dispensada, com quem e o motivo', JSON.stringify(await linhasPrev()) === JSON.stringify(['PC-00304']) && /Dispensada por Pessoa do Financeiro: pago no cartão da empresa/.test(await linhaPrev('PC-00304')), await linhaPrev('PC-00304'));
    await chip(page, 'Sem empresa'); await espera(300);
    confere('S23: "Sem empresa" mostra o pedido que não diz quem compra', JSON.stringify(await linhasPrev()) === JSON.stringify(['PC-00302']));
    await chip(page, 'Todas'); await espera(200);
    await chip(page, 'DETECH'); await espera(300);
    confere('S23: DETECH mostra só o dela (o sem empresa não entra) e vai ao endereço', JSON.stringify(await linhasPrev()) === JSON.stringify(['PC-00303']) && /empresa=DETECH/.test(await page.evaluate(() => location.hash)), JSON.stringify(await linhasPrev()));
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-main :is(.acn-pcp-topo, .acn-fcad-barra) button')].find(x => (x.innerText || '').trim() === 'Todas' && x.closest('[aria-label="Quem compra"]')); b && b.click(); }); await espera(300);
    await escrever(page, 'input[aria-label="Buscar previsão"]', 'gama'); await espera(300);
    confere('S23: a busca acha o fornecedor', JSON.stringify(await linhasPrev()) === JSON.stringify(['PC-00301']), JSON.stringify(await linhasPrev()));
    await escrever(page, 'input[aria-label="Buscar previsão"]', ''); await espera(200);

    // ═══ S24: dispensar e voltar a prever ═══
    antes = gravacoes.length;
    await botaoNaLinha('PC-00301', 'Dispensar'); await responderPergunta(page, 'abc');
    confere('S24: motivo curto não grava e diz o porquê', gravadas(gravacoes, antes, 'financeiro_previsao_dispensar').length === 0 && /5 letras ou mais\): fica no histórico\. Nada foi gravado/.test(await texto(page)));
    await botaoNaLinha('PC-00301', 'Dispensar'); await responderPergunta(page, 'nota veio em outro pedido'); await espera(600);
    g = gravadas(gravacoes, antes, 'financeiro_previsao_dispensar');
    confere('S24: dispensar grava o pedido, o fornecedor e o motivo', g.length === 1 && g[0].p.acao === 'dispensar' && g[0].p.pedido_id === 'pp1' && g[0].p.cotacao_id === 'cc1' && g[0].p.motivo === 'nota veio em outro pedido', JSON.stringify(g));
    confere('S24: diz o que fez', /PC-00301 · GAMA PARAFUSOS INVENTADA: previsão dispensada/.test(await texto(page)), (await texto(page)).slice(0, 300));
    await chip(page, 'Dispensadas'); await espera(300);
    antes = gravacoes.length;
    await botaoNaLinha('PC-00304', 'Voltar a prever'); await responderPergunta(page, 'dispensado por engano'); await espera(600);
    g = gravadas(gravacoes, antes, 'financeiro_previsao_dispensar');
    confere('S24: "Voltar a prever" grava a dispensa que desfaz e o motivo', g.length === 1 && g[0].p.acao === 'voltar' && g[0].p.id === 'dd1' && g[0].p.motivo === 'dispensado por engano', JSON.stringify(g));
    await chip(page, 'Todas'); await espera(200);
    modoDispensa = 'ja';
    await botaoNaLinha('PC-00301', 'Dispensar'); await responderPergunta(page, 'outra pessoa ao mesmo tempo'); await espera(600);
    confere('S24: a recusa do banco aparece em vermelho com "Ler de novo"', /já foi dispensada/.test(await texto(page)) && await page.evaluate(() => [...document.querySelectorAll('.acn-main .acn-pcp-faixas button')].some(b => (b.innerText || '').trim() === 'Ler de novo')));
    modoDispensa = 'ok';

    // ═══ S25: ligar a nota ao pedido ═══
    await abrirAba(page, '?visao=previsao');
    await botaoNaLinha('PC-00301', 'Ligar a nota'); await page.waitForFunction(() => /Ligar esta nota/.test(document.body.innerText), { timeout: 15000 }); await espera(300);
    j = await janela(page);
    confere('S25: "Ligar a nota" abre a janela das notas do pedido daquele fornecedor, com a nota candidata', /Notas do pedido PC-00301 — GAMA PARAFUSOS INVENTADA/.test(j) && /7001/.test(j), j.slice(0, 500));
    antes = gravacoes.length;
    await botaoNaJanela(page, 'Ligar esta nota'); await espera(1000);
    g = gravadas(gravacoes, antes, 'compras_nota_ligar');
    confere('S25: liga a nota pelo caminho da conferência (pedido, fornecedor e nota)', g.length === 1 && g[0].p.pedido_id === 'pp1' && g[0].p.cotacao_id === 'cc1' && g[0].p.chave === '4'.repeat(44), JSON.stringify(g));
    confere('S25: diz o que fez e volta à previsão', /Nota 7001\/1 ligada ao pedido PC-00301/.test(await texto(page)) && !!(await page.$('[data-previsao-dos-pedidos]')), (await texto(page)).slice(0, 300));

    // ═══ S26: a leitura que falha ═══
    modoPrev = 'erro';
    await abrirAba(page, '?visao=previsao');
    t = await texto(page);
    confere('S26: a leitura que falha avisa em vermelho e não diz "nenhum pedido"', /Não foi possível ler a previsão dos pedidos/.test(t) && /sem leitura/.test(t) && /A previsão dos pedidos não foi lida/.test(t) && !/Nenhum pedido esperando nota/.test(t), t.slice(0, 400));
    await chip(page, 'Títulos a pagar'); await espera(300);
    confere('S26: nos títulos, o número da previsão diz que não foi lida (nunca zero)', /previsão não lida/.test(await kpi(page, 'previsto')) && !/R\$\s*0,00/.test(await kpi(page, 'previsto')), await kpi(page, 'previsto'));
    modoPrev = 'ok';

    // ═══ S27: telas estreitas ═══
    for (const [largura, altura] of [[1280, 900], [820, 1100], [390, 800]]) {
      await page.setViewport({ width: largura, height: altura, isMobile: largura < 500, hasTouch: largura < 900 });
      await abrirAba(page, '?visao=previsao');
      confere(`S27: ${largura} px: a previsão não ganha rolagem lateral`, await semRolagemLateral(page));
      await foto(page, 's27-previsao-' + largura);
    }
    await page.setViewport({ width: 1500, height: 900 });

    { // P3b: um bloco, para os nomes das cenas não chocarem com os de cima
    // ═══ S28: a conta sem nota e a conta fixa na lista e na janela do título ═══
    poder = GER; extras = AVULSOS;
    await abrirAba(page);
    const linhaT = (n) => page.evaluate((x) => (document.querySelector(`tr[data-titulo="${x}"]`)?.innerText || '').replace(/\s+/g, ' '), n);
    let l = await linhaT('TP-90501');
    confere('S28: a conta lançada à mão aparece com a descrição, o selo "Sem nota", a parcela e a categoria', /Aluguel do galpão inventado/.test(l) && /Sem nota/.test(l) && /conta lançada à mão/.test(l) && /Aluguel inventado/.test(l), l);
    l = await linhaT('TP-90502');
    confere('S28: a conta fixa aparece com o selo "Conta fixa" e o vermelho "Valor a confirmar"', /Conta fixa/.test(l) && /Valor a confirmar/.test(l) && /conta fixa CF-001/.test(l), l);
    confere('S28: o "a confirmar" conta também o valor a confirmar (2)', /A confirmar\s*2/.test(await kpi(page, 'confirmar')), await kpi(page, 'confirmar'));
    await abrirTitulo(page, 'TP-90501'); await page.waitForSelector('[data-quadro-da-conta]'); await espera(600);
    let j = await janela(page);
    confere('S28: a janela mostra a conta, a competência, o rateio, o referente, o boleto e quem lançou', /Aluguel do galpão inventado/.test(j) && /12\/2026/.test(j) && /1\.01 — ADMINISTRATIVO INVENTADO · 60%/.test(j)
      && /1\.02 — PRODUCAO INVENTADA · 40%/.test(j) && /OP A9999\.2612/.test(j) && /boleto\.pdf/.test(j) && /Lançada à mão por Pessoa do Financeiro/.test(j), j.slice(0, 700));
    confere('S28: a conta sem nota não mostra nota, natureza nem pedido de compra', !(await page.$('[data-pedido-do-titulo]')) && !/Natureza da operação/.test(j) && !/NF —/.test(j));
    confere('S28: a conta tem "Editar a conta" e não "Mudar o vencimento" nem "Dividir"', await existeBotao(page, 'Editar a conta') && !(await existeBotao(page, 'Mudar o vencimento')) && !(await existeBotao(page, 'Dividir em parcelas')));
    await fecharJanelas(page);
    await abrirTitulo(page, 'TP-90502'); await page.waitForSelector('[data-quadro-da-conta]'); await espera(600);
    j = await janela(page);
    confere('S28: a conta fixa que muda diz de onde veio e pede para confirmar o valor', /Conta fixa CF-001/.test(j) && /Valor a confirmar/.test(j) && await existeBotao(page, 'Confirmar o valor'), j.slice(0, 600));
    confere('S28: sem confirmar o valor não se programa, e a tela diz por quê', !(await existeBotao(page, 'Programar o pagamento')) && /Confirme o valor da conta antes de programar/.test(j));
    await foto(page, 's28-conta-fixa');
    // confirmar o valor: não pede motivo
    let antes = gravacoes.length;
    await botaoNaJanela(page, 'Confirmar o valor'); await page.waitForSelector('#cav-valor'); await espera(500);
    await escrever(page, '#cav-valor', '648,90');   // o campo é em reais: a vírgula separa os centavos
    confere('S28: confirmar o valor não pede motivo', !(await page.$('#cav-motivo')));
    await botaoNaJanela(page, 'Confirmar o valor'); await espera(1500);
    let g = gravadas(gravacoes, antes, 'financeiro_titulo_avulso_gravar');
    confere('S28: o valor confirmado vai pela porta da conta (editar, com o carimbo, sem motivo)', g.length === 1 && g[0].p.acao === 'editar' && g[0].p.id === AVULSOS[1].id && /^648\.90?$/.test(g[0].p.valor)
      && g[0].p.atualizado_em === AVULSOS[1].atualizado_em && g[0].p.motivo === '' && g[0].p.empresa === 'DETECH' && g[0].p.rateio[0].centro_custo_id === 'cc-prod', JSON.stringify(g));
    confere('S28: diz o que fez', /Valor de TP-90502 confirmado: R\$\s*648,90/.test(await texto(page)), (await texto(page)).slice(0, 300));

    // ═══ S29: lançar uma conta em três parcelas, dividida entre dois centros ═══
    await abrirAba(page);
    antes = gravacoes.length;
    await chip(page, 'Lançar conta a pagar'); await page.waitForSelector('#cav-desc'); await espera(800);
    await botaoNaJanela(page, 'Lançar a conta'); await espera(400);
    confere('S29: sem a empresa não grava e diz o porquê', gravadas(gravacoes, antes, 'financeiro_titulo_avulso_gravar').length === 0 && /Escolha a empresa que paga a conta/.test(await janela(page)));
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-emp-escolha button')].find(x => x.innerText.trim() === 'ACN'); b && b.click(); });
    await escrever(page, '#cav-credor', 'IMOBILIARIA INVENTADA'); await espera(200);
    confere('S29: escolher o fornecedor do cadastro traz o CNPJ', (await page.$eval('#cav-doc', e => e.value)) === '11222333000181', await page.$eval('#cav-doc', e => e.value));
    await escrever(page, '#cav-desc', 'IPTU inventado'); await escrever(page, '#cav-valor', '100');
    await porData(page, '#cav-venc', '2027-01-31'); await espera(200);
    confere('S29: a competência acompanha o mês do vencimento', (await page.$eval('#cav-comp', e => e.value)) === '2027-01', await page.$eval('#cav-comp', e => e.value));
    await escrever(page, '#cav-parc', '3'); await espera(300);
    const prevParc = await page.evaluate(() => document.querySelector('[data-parcelas-da-conta]')?.innerText.replace(/\s+/g, ' ') || '');
    confere('S29: a prévia das parcelas: 31/01, 28/02 e 31/03, com o centavo na última', /1\/3 · vence 31\/01\/2027 · competência 01\/2027 · R\$\s*33,33/.test(prevParc) && /2\/3 · vence 28\/02\/2027/.test(prevParc) && /3\/3 · vence 31\/03\/2027 · competência 03\/2027 · R\$\s*33,34/.test(prevParc), prevParc);
    confere('S29: o centro que só agrupa não se escolhe (nem aparece, sem filhos)', await page.evaluate(() => { const o = [...document.querySelectorAll('#cav-centro-0 option')]; return o.some(x => /ADMINISTRATIVO INVENTADO/.test(x.textContent)) && !o.some(x => /GRUPO INVENTADO/.test(x.textContent) && !x.disabled); }));
    await page.select('#cav-centro-0', 'cc-adm');
    await chip(page, 'Dividir entre centros'); await espera(300);
    await page.select('#cav-centro-1', 'cc-prod');
    await escrever(page, '[aria-label="Percentual 1"]', '60'); await escrever(page, '[aria-label="Percentual 2"]', '30'); await espera(200);
    await botaoNaJanela(page, 'Lançar 3 parcelas'); await espera(400);
    confere('S29: percentuais que não somam 100 não gravam', gravadas(gravacoes, antes, 'financeiro_titulo_avulso_gravar').length === 0 && /somam 90%/.test(await janela(page)));
    await escrever(page, '[aria-label="Percentual 2"]', '40'); await espera(200);
    await foto(page, 's29-lancar');
    await botaoNaJanela(page, 'Lançar 3 parcelas'); await espera(1500);
    g = gravadas(gravacoes, antes, 'financeiro_titulo_avulso_gravar');
    confere('S29: lança pela porta da conta: empresa, credor, CNPJ só dígitos, valor, 1º vencimento, competência no dia 1, 3 parcelas e o rateio 60/40', g.length === 1 && g[0].p.acao === 'lancar' && g[0].p.empresa === 'ACN'
      && g[0].p.credor_doc === '11222333000181' && g[0].p.fornecedor_id === 'fo1' && g[0].p.valor === '100' && g[0].p.vencimento === '2027-01-31' && g[0].p.competencia === '2027-01-01' && g[0].p.parcelas === 3
      && JSON.stringify(g[0].p.rateio) === JSON.stringify([{ centro_custo_id: 'cc-adm', percentual: 60 }, { centro_custo_id: 'cc-prod', percentual: 40 }]), JSON.stringify(g));
    confere('S29: diz os números das parcelas', /Conta lançada em 3 parcelas: TP-90601, TP-90602, TP-90603/.test(await texto(page)), (await texto(page)).slice(0, 300));

    // ═══ S30: editar a conta: mudar o valor pede motivo; a tela velha pede ler de novo ═══
    await abrirAba(page);
    await abrirTitulo(page, 'TP-90501'); await page.waitForSelector('[data-quadro-da-conta]'); await espera(500);
    await botaoNaJanela(page, 'Editar a conta'); await page.waitForSelector('#cav-valor'); await espera(800);
    confere('S30: a edição vem preenchida com a conta (dois centros, 60 e 40)', (await page.$eval('#cav-desc', e => e.value)) === 'Aluguel do galpão inventado' && (await page.$eval('[aria-label="Percentual 1"]', e => e.value)) === '60');
    antes = gravacoes.length;
    await escrever(page, '#cav-valor', '3700'); await espera(300);
    confere('S30: mudar um valor já certo abre o campo do motivo', !!(await page.$('#cav-motivo')));
    await botaoNaJanela(page, 'Gravar'); await espera(400);
    confere('S30: sem o motivo não grava', gravadas(gravacoes, antes, 'financeiro_titulo_avulso_gravar').length === 0 && /motivo de mudar um valor/.test(await janela(page)));
    await escrever(page, '#cav-motivo', 'reajuste do contrato inventado');
    modoConta = 'mudou';
    await botaoNaJanela(page, 'Gravar'); await espera(1200);
    g = gravadas(gravacoes, antes, 'financeiro_titulo_avulso_gravar');
    confere('S30: grava o id, o carimbo, o valor novo e o motivo, e mantém o boleto', g.length === 1 && g[0].p.acao === 'editar' && g[0].p.valor === '3700' && g[0].p.motivo === 'reajuste do contrato inventado'
      && g[0].p.anexo === 'privado:contas-a-pagar/avulsos/x/boleto.pdf' && g[0].p.parcelas === undefined, JSON.stringify(g));
    confere('S30: a recusa por tela velha aparece em vermelho com "Fechar e ler de novo"', /mudou depois que você o abriu/.test(await janela(page)) && await existeBotao(page, 'Fechar e ler de novo'));
    modoConta = 'ok';
    await fecharJanelas(page);

    // ═══ S31: as contas fixas ═══
    await abrirAba(page);
    await chip(page, 'Contas fixas'); await page.waitForSelector('[data-conta-fixa="CF-001"]'); await espera(500);
    j = await janela(page);
    confere('S31: a lista mostra a conta fixa, o dia, que muda todo mês, o centro e o último título', /CF-001/.test(j) && /todo dia 20/.test(j) && /muda todo mês/.test(j) && /1\.02 — PRODUCAO INVENTADA/.test(j) && /TP-90502/.test(j) && /valor a confirmar/.test(j), j.slice(0, 600));
    await foto(page, 's31-contas-fixas');
    antes = gravacoes.length;
    await botaoNaJanela(page, 'Nova conta fixa'); await page.waitForSelector('#cfx-desc'); await espera(800);
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-emp-escolha button')].find(x => x.innerText.trim() === 'ACN'); b && b.click(); });
    await escrever(page, '#cfx-desc', 'Internet inventada'); await escrever(page, '#cfx-credor', 'PROVEDOR INVENTADO'); await escrever(page, '#cfx-valor', '199,90');
    await escrever(page, '#cfx-dia', '31'); await espera(200);
    confere('S31: o primeiro mês é sugerido pelo dia (31 ainda vem em dezembro)', (await page.$eval('#cfx-ini', e => e.value)) === '2026-12', await page.$eval('#cfx-ini', e => e.value));
    await page.select('#cfx-centro-0', 'cc-adm');
    await botaoNaJanela(page, 'Criar a conta fixa'); await espera(1500);
    g = gravadas(gravacoes, antes, 'financeiro_conta_fixa_gravar');
    confere('S31: cria pela porta da conta fixa: dia, primeiro mês no dia 1, valor e o centro', g.length === 1 && g[0].p.acao === 'criar' && g[0].p.dia_vencimento === 31 && g[0].p.inicio === '2026-12-01'
      && g[0].p.valor === '199.9' && g[0].p.valor_muda === false && JSON.stringify(g[0].p.rateio) === JSON.stringify([{ centro_custo_id: 'cc-adm', percentual: 100 }]), JSON.stringify(g));
    confere('S31: diz que criou e que o título deste mês nasceu', /Conta fixa CF-002 criada\. O título deste mês nasceu/.test(await janela(page)), (await janela(page)).slice(0, 300));
    antes = gravacoes.length;
    await page.evaluate(() => { const tr = document.querySelector('[data-conta-fixa="CF-001"]'); const b = tr && [...tr.querySelectorAll('button')].find(x => /Desativar/.test(x.innerText)); b && b.click(); });
    await responderPergunta(page, 'abc');
    await espera(400);
    confere('S31: desativar com motivo curto não grava', gravadas(gravacoes, antes, 'financeiro_conta_fixa_gravar').length === 0 && /motivo de desativar/.test(await janela(page)));
    await page.evaluate(() => { const tr = document.querySelector('[data-conta-fixa="CF-001"]'); const b = tr && [...tr.querySelectorAll('button')].find(x => /Desativar/.test(x.innerText)); b && b.click(); });
    await responderPergunta(page, 'trocamos de fornecedor inventado');
    await espera(1200);
    g = gravadas(gravacoes, antes, 'financeiro_conta_fixa_gravar');
    confere('S31: desativar grava o id, o carimbo e o motivo', g.length === 1 && g[0].p.acao === 'desativar' && g[0].p.id === 'f1' && g[0].p.atualizado_em === FIXAS.contas[0].atualizado_em && g[0].p.motivo === 'trocamos de fornecedor inventado', JSON.stringify(g));
    await fecharJanelas(page);

    // ═══ S32: telas estreitas com a janela de lançar ═══
    for (const [largura, altura] of [[1280, 900], [820, 1100], [390, 800]]) {
      await page.setViewport({ width: largura, height: altura, isMobile: largura < 500, hasTouch: largura < 900 });
      await abrirAba(page);
      await chip(page, 'Lançar conta a pagar'); await page.waitForSelector('#cav-desc'); await espera(600);
      await chip(page, 'Dividir entre centros').catch(() => {}); await espera(300);
      const fora = await page.evaluate(() => { const caixas = [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p')]; return caixas.flatMap(cx => { const c = cx.getBoundingClientRect(); return [...cx.querySelectorAll('button, input, select')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > c.right + 1 || r.left < c.left - 1); }).map(e => (e.id || e.getAttribute('aria-label') || e.innerText || '').slice(0, 30)); }); });
      confere(`S32: ${largura} px: nada da janela de lançar passa da borda`, fora.length === 0 && await semRolagemLateral(page), JSON.stringify(fora));
      await foto(page, 's32-lancar-' + largura);
      await fecharJanelas(page);
    }
    await page.setViewport({ width: 1500, height: 900 });
    extras = []; poder = null;
    }

    // ═══ S33: P4: a origem de cada título e o filtro "Origem" ═══
    extras = P4; poder = ADM;
    await abrirAba(page, '?origem=terceiro');
    confere('S33: ?origem=terceiro mostra só o pedido de terceiro', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90040']), JSON.stringify(await titulosNaTela(page)));
    const l40 = await page.evaluate(() => document.querySelector('tr[data-titulo="TP-90040"]')?.innerText.replace(/\s+/g, ' ') || '');
    confere('S33: a linha diz de onde veio (selo Terceiro) e o documento é o pedido', /Terceiro/.test(l40) && /PT-00012/.test(l40), l40);
    await abrirAba(page, '?origem=cte');
    confere('S33: ?origem=cte mostra só o frete', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90041']), JSON.stringify(await titulosNaTela(page)));
    const l41 = await page.evaluate(() => document.querySelector('tr[data-titulo="TP-90041"]')?.innerText.replace(/\s+/g, ' ') || '');
    confere('S33: o frete diz "CT-e 3321/1" e que veio sem parcela no XML', /CT-e 3321\/1/.test(l41) && /CT-e sem parcela no XML/.test(l41) && /Frete/.test(l41), l41);
    await abrirAba(page, '?origem=viagem');
    confere('S33: ?origem=viagem mostra só a verba', JSON.stringify(await titulosNaTela(page)) === JSON.stringify(['TP-90042']), JSON.stringify(await titulosNaTela(page)));
    await abrirAba(page, '?origem=xyz');
    confere('S33: origem que não existe volta a "Todas" e sai do endereço', !/origem=/.test(await page.evaluate(() => location.hash)) && (await titulosNaTela(page)).includes('TP-90040'), await page.evaluate(() => location.hash));
    await abrirAba(page, '?origem=nota');
    confere('S33: "Notas de entrada" esconde os da P4', !(await titulosNaTela(page)).some(n => /TP-9004[012]/.test(n)) && (await titulosNaTela(page)).includes('TP-90001'), JSON.stringify(await titulosNaTela(page)));

    // ═══ S34: P4: a janela do título de terceiro ═══
    await abrirAba(page);
    await abrirTitulo(page, 'TP-90040'); await page.waitForSelector('.acn-fcad-box [data-origem-do-titulo="terceiro"]', { timeout: 10000 }); await espera(500);
    let jp = await janela(page);
    confere('S34: a janela mostra o pedido de terceiro, a nota, os serviços e quem pediu', /PT-00012/.test(jp) && /NF 77|77/.test(jp) && /TS-00901/.test(jp) && /PESSOA INVENTADA/.test(jp), jp.slice(0, 500));
    confere('S34: não mostra as linhas da nota de entrada (o título não veio de nota)', !(await page.evaluate(() => !!document.querySelector('.acn-fcad-box [data-origem-do-titulo="nota"]'))));
    const antesCanc = gravacoes.length;
    await botaoNaJanela(page, 'Cancelar o título');
    await page.waitForSelector('.acn-dialogo', { timeout: 10000 }); await espera(300);
    const perguntaCanc = await page.evaluate(() => document.querySelector('.acn-dialogo').innerText.replace(/\s+/g, ' '));
    confere('S34: cancelar o título de terceiro avisa que DEVOLVE o pedido a quem pediu', /DEVOLVE o pedido PT-00012 a quem pediu/.test(perguntaCanc), perguntaCanc.slice(0, 300));
    await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-dialogo-btn')].find(x => x.classList.contains('secundario')); b && b.click(); }); await espera(400);
    confere('S34: desistir da pergunta não grava', gravadas(gravacoes, antesCanc, 'financeiro_titulo_gravar').length === 0);
    await botaoNaJanela(page, 'Abrir o quadro de pagamentos de terceiros'); await espera(1500);
    confere('S34: "Abrir o quadro de pagamentos de terceiros" troca de aba pelo endereço', await page.evaluate(() => location.hash) === '#/financeiro/pagamentos' && !!(await page.$('.acn-terc-quadro, .acn-pgt')), await page.evaluate(() => location.hash));

    // ═══ S35: P4: a janela do frete ═══
    await abrirAba(page);
    await abrirTitulo(page, 'TP-90041'); await page.waitForSelector('.acn-fcad-box [data-origem-do-titulo="cte"]', { timeout: 10000 }); await espera(500);
    jp = await janela(page);
    confere('S35: a janela do frete mostra o trajeto, o remetente e a nota transportada', /BIGUACU\/SC/.test(jp) && /PALHOCA\/SC/.test(jp) && /REMETENTE INVENTADO/.test(jp), jp.slice(0, 500));
    confere('S35: o frete sem parcela no XML se divide como a nota', await existeBotao(page, 'Dividir em parcelas'));
    await fecharJanelas(page);

    // ═══ S36: P4: a janela da verba de viagem ═══
    await abrirTitulo(page, 'TP-90042'); await page.waitForSelector('.acn-fcad-box [data-origem-do-titulo="viagem"]', { timeout: 10000 }); await espera(500);
    jp = await janela(page);
    confere('S36: a janela da verba mostra a viagem e leva a ela', /Instalação inventada/.test(jp) && await existeBotao(page, 'Abrir a viagem'), jp.slice(0, 400));
    confere('S36: a verba não se cancela à mão, e a janela diz por quê', !(await existeBotao(page, 'Cancelar o título')) && /acompanha a viagem/.test(jp), jp.slice(0, 600));
    await fecharJanelas(page);

    // ═══ S37: P4: o endereço abre um título ═══
    await abrirAba(page, '?titulo=TP-90040');
    await page.waitForSelector('.acn-fcad-box [data-origem-do-titulo="terceiro"]', { timeout: 10000 }).catch(() => {});
    confere('S37: ?titulo=TP-90040 abre a janela do título ao ler a lista', !!(await page.$('.acn-fcad-box [data-origem-do-titulo="terceiro"]')));
    await fecharJanelas(page); await espera(400);
    confere('S37: fechar a janela tira o título do endereço', !/titulo=/.test(await page.evaluate(() => location.hash)), await page.evaluate(() => location.hash));
    await abrirAba(page, '?titulo=TP-99999');
    confere('S37: título que não está na lista é avisado, sem abrir janela', /Não encontrei o título TP-99999/.test(await texto(page)) && !(await page.$('.acn-fcad-box')));
    await foto(page, 's37-titulo-pelo-endereco');
    extras = []; poder = null;

    // ═══ S38: registrar como já pago, vários de uma vez (14/12/2026) ═══
    const GER_JA = { ...GER, pagos_fora_ate: '2026-12-31' };
    const barraSel = () => page.evaluate(() => document.querySelector('[data-barra-de-aprovacao]')?.innerText.replace(/\s+/g, ' ') || '');
    const naBarra = (rotulo) => page.evaluate((r) => { const b = [...document.querySelectorAll('[data-barra-de-aprovacao] button')].find(x => (x.innerText || '').trim().startsWith(r)); if (b) b.click(); return !!b; }, rotulo);
    const marcarCaixa = (numero) => page.evaluate((n) => { const c = document.querySelector(`tr[data-titulo="${n}"] .acn-cap-marca input`); if (c) c.click(); return !!c; }, numero);
    const comCaixa = () => page.evaluate(() => [...document.querySelectorAll('.acn-cap-tabela tbody tr[data-titulo]')].filter(tr => tr.querySelector('.acn-cap-marca input')).map(tr => tr.getAttribute('data-titulo')));
    const responderNao = async () => { await page.waitForSelector('.acn-dialogo', { timeout: 10000 }); await espera(300); await page.evaluate(() => document.querySelector('.acn-dialogo-btn.secundario')?.click()); await espera(500); };
    const valorDe = (sel) => page.$eval(sel, e => e.value);
    const [t1, t2, t3] = [TITULOS[0], TITULOS[1], TITULOS[2]];
    poder = GER_JA; extras = [];
    await abrirAba(page);
    await page.evaluate(() => { const d = document.querySelector('.acn-cap-como'); if (d) d.open = true; });
    confere('S38: o texto do alto diz do atalho e até quando vale', /Registrar como já pago, sem programar nem aprovar \(vale até 31\/12\/2026\)/.test(await texto(page)), (await texto(page)).slice(0, 900));
    confere('S38: os abertos fora de programação têm a caixa de marcar', JSON.stringify(await comCaixa()) === JSON.stringify(['TP-90001', 'TP-90002', 'TP-90003', 'TP-90009', 'TP-90004', 'TP-90005', 'TP-90006']), JSON.stringify(await comCaixa()));
    await marcarCaixa('TP-90001'); await marcarCaixa('TP-90003'); await espera(300);
    confere('S38: a barra diz quantos e quanto, oferece registrar e não oferece aprovar', /2 título\(s\) marcado\(s\) · R\$\s*1\.300,00/.test(await barraSel()) && /Registrar 2 como já pago\(s\)/.test(await barraSel()) && !/Aprovar/.test(await barraSel()), await barraSel());
    await naBarra('Registrar 2'); await page.waitForSelector('#cap-ja-motivo'); await espera(700);
    let jr = await janela(page);
    confere('S38: a janela explica o que acontece e lista os dois', /já foi pago fora do sistema/.test(jr) && /sem programar nem aprovar/.test(jr) && /TP-90001/.test(jr) && /TP-90003/.test(jr), jr.slice(0, 600));
    confere('S38: o dia vem com o vencimento que passou; o que ainda não venceu vem vazio', await valorDe(`#cap-ja-dia-${t1.id}`) === '2026-12-05' && await valorDe(`#cap-ja-dia-${t3.id}`) === '', JSON.stringify([await valorDe(`#cap-ja-dia-${t1.id}`), await valorDe(`#cap-ja-dia-${t3.id}`)]));
    confere('S38: uma conta por empresa; a da DETECH, que é uma só, já vem escolhida; a da ACN pede a escolha', await valorDe('#cap-ja-conta-DETECH') === 'C-DET' && await valorDe('#cap-ja-conta-ACN') === '', JSON.stringify([await valorDe('#cap-ja-conta-DETECH'), await valorDe('#cap-ja-conta-ACN')]));
    let an = gravacoes.length; let up = uploads.length;
    await botaoNaJanela(page, 'Registrar 2'); await espera(600);
    confere('S38: sem a conta, diz o que falta e não grava', /TP-90001: Escolha uma conta bancária ativa/.test(await janela(page)) && gravadas(gravacoes, an, 'financeiro_titulos_registrar_pagos').length === 0, (await janela(page)).slice(0, 500));
    await page.select('#cap-ja-conta-ACN', 'C-ACN1');
    await botaoNaJanela(page, 'Registrar 2'); await espera(600);
    confere('S38: sem o dia do que não venceu, diz qual título', /TP-90003: informe o dia/.test(await janela(page)) && gravadas(gravacoes, an, 'financeiro_titulos_registrar_pagos').length === 0, (await janela(page)).slice(0, 500));
    await porData(page, `#cap-ja-dia-${t3.id}`, '2026-12-09');
    confere('S38: a observação é opcional', /Observação \(opcional, vale para todos\)/i.test(await janela(page)), (await janela(page)).slice(-500));
    await escrever(page, '#cap-ja-motivo', 'pago pelo banco inventado');
    await escrever(page, `#cap-ja-juros-${t1.id}`, '10'); await espera(300);
    confere('S38: o total soma os juros (R$ 1.310,00)', /total pago R\$\s*1\.310,00/.test(await janela(page)), (await janela(page)).slice(-500));
    await botaoNaJanela(page, 'Registrar 2'); await responderNao();
    confere('S38: responder que não à pergunta não grava', gravadas(gravacoes, an, 'financeiro_titulos_registrar_pagos').length === 0 && !!(await page.$('#cap-ja-motivo')));
    await botaoNaJanela(page, 'Registrar 2'); await responderPergunta(page); await espera(900);
    let gr = gravadas(gravacoes, an, 'financeiro_titulos_registrar_pagos');
    const i1 = gr[0]?.p.itens.find(i => i.id === t1.id), i3 = gr[0]?.p.itens.find(i => i.id === t3.id);
    confere('S38: grava uma vez, com o carimbo, a conta de cada empresa, o dia, os juros e o valor pago', gr.length === 1 && gr[0].p.itens.length === 2 && i1.atualizado_em === t1.atualizado_em && i1.conta_id === 'C-ACN1' && i1.pago_em === '2026-12-05' && i1.juros === '10' && i1.desconto === '' && i1.valor_pago === '1010.00'
      && i3.conta_id === 'C-DET' && i3.pago_em === '2026-12-09' && i3.valor_pago === '300.00' && gr[0].p.motivo === 'pago pelo banco inventado' && gr[0].p.comprovante === '', JSON.stringify(gr));
    confere('S38: sem arquivo, nada sobe', uploads.length === up);
    t = await texto(page);
    confere('S38: diz o que registrou, fecha a janela e desmarca', /2 título\(s\) registrado\(s\) como já pago\(s\) \(R\$\s*1\.310,00\)/.test(t) && !(await page.$('.acn-fcad-box')) && !(await barraSel()), t.slice(0, 400));

    // ═══ S39: com comprovante, recusa do banco, tirar da lista e pela janela do título ═══
    await abrirAba(page);
    await marcarCaixa('TP-90001'); await marcarCaixa('TP-90002'); await espera(200);
    await naBarra('Registrar 2'); await page.waitForSelector('#cap-ja-motivo'); await espera(700);
    await page.click(`[aria-label="Tirar TP-90002 da lista"]`); await espera(300);
    confere('S39: tirar um da lista deixa só o outro', !(await page.$(`#cap-ja-dia-${t2.id}`)) && await existeBotao(page, 'Registrar 1 como pago'));
    await page.select('#cap-ja-conta-ACN', 'C-ACN2');
    await escrever(page, '#cap-ja-motivo', 'pago pelo banco inventado');
    const extrato = path.join(os.tmpdir(), 'zz-extrato-inventado.pdf'); fs.writeFileSync(extrato, '%PDF-1.4 inventado');
    await (await page.$('#cap-ja-comp')).uploadFile(extrato); await espera(300);
    modoRegistro = 'recusa1'; an = gravacoes.length; up = uploads.length;
    await botaoNaJanela(page, 'Registrar 1'); await responderPergunta(page); await espera(900);
    confere('S39: a recusa do banco aparece em vermelho, com "Fechar e ler de novo", e a janela fica', /Nenhum título foi registrado: O título TP-90001 mudou/.test(await janela(page)) && await existeBotao(page, 'Fechar e ler de novo'), (await janela(page)).slice(0, 500));
    confere('S39: o comprovante subiu para a pasta privada do lote', uploads.length === up + 1 && /\/storage\/v1\/object\/acn-privado\/contas-a-pagar\/pagos-fora\//.test(uploads[uploads.length - 1] || ''), uploads[uploads.length - 1]);
    await botaoNaJanela(page, 'Registrar 1'); await responderPergunta(page); await espera(900);
    gr = gravadas(gravacoes, an, 'financeiro_titulos_registrar_pagos');
    confere('S39: na segunda tentativa o arquivo não sobe de novo e vai ligado ao lote', uploads.length === up + 1 && gr.length === 2 && /^privado:contas-a-pagar\/pagos-fora\//.test(gr[1].p.comprovante) && gr[1].p.comprovante_nome === 'zz-extrato-inventado.pdf' && gr[1].p.itens.length === 1 && gr[1].p.itens[0].conta_id === 'C-ACN2', JSON.stringify(gr[1]));
    await abrirAba(page);
    await abrirTitulo(page, 'TP-90002'); await page.waitForSelector('.acn-fcad-box'); await espera(800);
    await botaoNaJanela(page, 'Registrar como já pago'); await page.waitForSelector('#cap-ja-motivo'); await espera(600);
    confere('S39: pela janela do título abre a mesma janela com um só, sem o "tirar da lista"', !!(await page.$(`#cap-ja-dia-${t2.id}`)) && await existeBotao(page, 'Registrar 1 como pago') && !(await page.$('[aria-label^="Tirar TP-"]')));
    await fecharJanelas(page);

    // ═══ S40: o que foi registrado como pago fora aparece assim ═══
    extras = [tit({ id: 'id-50', numero: 'TP-90050', chave: 'K50', vencimento: '2026-12-08', vencimento_original: '2026-12-08', valor: 210, situacao: 'pago', pago_em: '2026-12-08', pago_conta_id: 'C-ACN1', pago_conta: 'BB ACN', valor_pago: 210,
      baixa_em: '2026-12-10T12:00:00Z', baixa_por: 'Gerente Inventado', comprovante: null, comprovante_nome: null, pago_fora: 'pago pelo banco inventado' })];
    await abrirAba(page, '?mostrar=pagos');
    const l50 = await page.evaluate(() => document.querySelector('tr[data-titulo="TP-90050"]')?.innerText.replace(/\s+/g, ' ') || '');
    confere('S40: a linha do pago fora diz "Pago fora do sistema"', /Pago fora do sistema/.test(l50) && /Pago em 08\/12\/2026/.test(l50), l50);
    await abrirTitulo(page, 'TP-90050'); await page.waitForSelector('.acn-fcad-box'); await espera(800);
    jr = await janela(page);
    confere('S40: a janela diz que foi sem aprovação, o motivo, e que não há comprovante; o gerente pode estornar', /Registrado como já pago fora do sistema, sem programação nem aprovação\. Observação: pago pelo banco inventado/.test(jr) && /Comprovante\s*—/i.test(jr) && await existeBotao(page, 'Estornar a baixa') && !(await existeBotao(page, 'Registrar como já pago')), jr.slice(0, 800));
    await fecharJanelas(page);

    // ═══ S41: sem o atalho (quem não aprova, data passada, acima da alçada) ═══
    extras = [];
    for (const [nome, quem] of [['o banco não manda a data', GER], ['a data já passou', { ...GER, pagos_fora_ate: '2026-12-09' }], ['quem não aprova', { ...GER_JA, gerente: false }]]) {
      poder = quem;
      await abrirAba(page);
      await abrirTitulo(page, 'TP-90002'); await page.waitForSelector('.acn-fcad-box'); await espera(700);
      const semNada = (await comCaixa()).length === 0 && !(await existeBotao(page, 'Registrar como já pago')) && !/vale até/.test(await texto(page));
      confere(`S41: ${nome}: não há caixa, botão nem texto do atalho`, semNada, JSON.stringify(await comCaixa()));
      await fecharJanelas(page);
    }
    poder = { ...GER_JA, limite: 500 };
    await abrirAba(page);
    confere('S41: acima da alçada não tem a caixa (o de R$ 1.000,00); os outros têm', !(await comCaixa()).includes('TP-90001') && (await comCaixa()).includes('TP-90002'), JSON.stringify(await comCaixa()));

    // ═══ S42: a janela em telas estreitas ═══
    poder = GER_JA;
    for (const [largura, altura] of [[1280, 900], [820, 1100], [390, 800]]) {
      await page.setViewport({ width: largura, height: altura, isMobile: largura < 500, hasTouch: largura < 900 });
      await abrirAba(page);
      await marcarCaixa('TP-90001'); await marcarCaixa('TP-90003'); await espera(200);
      await naBarra('Registrar 2'); await page.waitForSelector('#cap-ja-motivo'); await espera(700);
      const fora = await page.evaluate(() => { const caixas = [...document.querySelectorAll('.acn-fcad-box')]; return caixas.flatMap(cx => { const c = cx.getBoundingClientRect(); return [...cx.querySelectorAll('button, input, select')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > c.right + 1 || r.left < c.left - 1); }).map(e => (e.id || e.getAttribute('aria-label') || e.innerText || '').slice(0, 30)); }); });
      confere(`S42: ${largura} px: nada da janela passa da borda nem a página rola para o lado`, fora.length === 0 && await semRolagemLateral(page), JSON.stringify(fora));
      await foto(page, 's42-ja-pago-' + largura);
      await fecharJanelas(page);
    }
    await page.setViewport({ width: 1500, height: 900 });
    extras = []; poder = null;

    // ═══ S43: o comprovante do cartão do pagamento de terceiro na baixa de um (15/12/2026) ═══
    const escolhido = (sel) => page.$eval(sel, e => e.value).catch(() => null);
    const clicarNaBarraSel = (rotulo) => page.evaluate((r) => { const b = [...document.querySelectorAll('[data-barra-de-aprovacao] button')].find(x => (x.innerText || '').trim().startsWith(r)); if (b) b.click(); return !!b; }, rotulo);
    const marcarLinha = (numero) => page.evaluate((n) => { const c = document.querySelector(`tr[data-titulo="${n}"] .acn-cap-marca input`); if (c) c.click(); return !!c; }, numero);
    const pdfDeTeste = path.join(os.tmpdir(), 'zz-comprovante-lote.pdf'); fs.writeFileSync(pdfDeTeste, '%PDF-1.4 inventado');
    const subidos = (desde) => uploads.slice(desde).map(u => decodeURIComponent(u.split('/storage/v1/object/acn-privado/')[1] || u));
    poder = GER; extras = LOTE;
    await abrirAba(page);
    await abrirTitulo(page, 'TP-90060'); await page.waitForSelector('.acn-fcad-box [data-arquivos-do-pedido] li', { timeout: 10000 }).catch(() => {});
    let arqs = await page.evaluate(() => document.querySelector('[data-arquivos-do-pedido]')?.innerText.replace(/\s+/g, ' ') || '');
    confere('S43: o título mostra a nota e o comprovante anexados no pagamento de terceiro', /\(2\)/.test(arqs) && /nota-inventada\.pdf/.test(arqs) && /Comprovantes A\.pdf/.test(arqs) && /Nota fiscal/i.test(arqs) && /Comprovante/i.test(arqs), arqs);
    await foto(page, 's43-arquivos');
    await botaoNaJanela(page, 'Dar baixa (pago)'); await page.waitForSelector('#cap-comp-cartao', { timeout: 10000 }).catch(() => {}); await espera(500);
    confere('S43: a baixa já vem com o comprovante do cartão escolhido, sem pedir arquivo', await escolhido('#cap-comp-cartao') === 'an-c6' && !(await page.$('#cap-comp')), String(await escolhido('#cap-comp-cartao')));
    await page.select('#cap-comp-cartao', ''); await espera(300);
    confere('S43: escolher "Outro arquivo" mostra o campo de anexar', !!(await page.$('#cap-comp')));
    await page.select('#cap-comp-cartao', 'an-c6'); await espera(300);
    an = gravacoes.length; up = uploads.length;
    await botaoNaJanela(page, 'Dar baixa'); await espera(1800);
    let g1 = gravadas(gravacoes, an, 'financeiro_titulo_gravar');
    confere('S43: copia o arquivo do cartão para a pasta do título e dá baixa com ele', g1.length === 1 && g1[0].p.acao === 'pagar' && g1[0].p.id === 'id-60' && /^privado:contas-a-pagar\/id-60\/\d+-Comprovantes_A\.pdf$/.test(g1[0].p.comprovante) && g1[0].p.comprovante_nome === 'Comprovantes A.pdf' && g1[0].p.valor_pago === '1200.00' && subidos(up).length === 1 && /^contas-a-pagar\/id-60\//.test(subidos(up)[0]), JSON.stringify([g1, subidos(up)]));

    // ═══ S44: dar baixa em vários títulos de uma vez ═══
    await abrirAba(page);
    await marcarLinha('TP-90060'); await marcarLinha('TP-90061'); await marcarLinha('TP-90062'); await espera(300);
    confere('S44: a barra oferece dar baixa nos três', /3 título\(s\) marcado\(s\) · R\$\s*2\.000,00/.test(await barraSel()) && /Dar baixa em 3 título\(s\)/.test(await barraSel()), await barraSel());
    await clicarNaBarraSel('Dar baixa em 3'); await page.waitForSelector('#cap-lote-comp-id-60', { timeout: 10000 }).catch(() => {}); await espera(600);
    confere('S44: a conta programada vem escolhida e o dia é hoje', await escolhido('#cap-lote-conta-ACN') === 'C-ACN1' && await escolhido('#cap-lote-dia') === HOJE, JSON.stringify([await escolhido('#cap-lote-conta-ACN'), await escolhido('#cap-lote-dia')]));
    confere('S44: cada um dos dois de terceiro vem com o comprovante do seu cartão; o da nota usa o arquivo de baixo', await escolhido('#cap-lote-comp-id-60') === 'an-c6' && await escolhido('#cap-lote-comp-id-61') === 'an-c7' && !(await page.$('#cap-lote-comp-id-62')) && !!(await page.$('#cap-lote-arquivo')));
    await foto(page, 's44-baixa-em-lote');
    an = gravacoes.length; up = uploads.length;
    await botaoNaJanela(page, 'Dar baixa em 3'); await espera(700);
    confere('S44: sem o arquivo do que não tem cartão, diz qual e não grava', /TP-90062: Anexe o comprovante do pagamento/.test(await janela(page)) && gravadas(gravacoes, an, 'financeiro_titulos_pagar_lote').length === 0 && uploads.length === up, (await janela(page)).slice(0, 600));
    await (await page.$('#cap-lote-arquivo')).uploadFile(pdfDeTeste); await espera(300);
    await escrever(page, '#cap-lote-juros-id-61', '10'); await espera(300);
    confere('S44: o total soma os juros (R$ 2.010,00)', /total pago R\$\s*2\.010,00/.test(await janela(page)), (await janela(page)).slice(-400));
    await botaoNaJanela(page, 'Dar baixa em 3'); await responderNao();
    confere('S44: responder que não à pergunta não grava nem sobe nada', gravadas(gravacoes, an, 'financeiro_titulos_pagar_lote').length === 0 && uploads.length === up);
    modoLote = 'recusa1';
    await botaoNaJanela(page, 'Dar baixa em 3'); await responderPergunta(page); await espera(1800);
    confere('S44: a recusa do banco aparece em vermelho, diz o título, e a janela fica', /TP-90061: .*Nenhum título recebeu baixa/.test(await janela(page)) && !!(await page.$('#cap-lote-dia')), (await janela(page)).slice(0, 600));
    confere('S44: subiram três arquivos, um para a pasta de cada título', subidos(up).length === 3 && ['id-60', 'id-61', 'id-62'].every(id => subidos(up).some(u => u.startsWith(`contas-a-pagar/${id}/`))), JSON.stringify(subidos(up)));
    await botaoNaJanela(page, 'Dar baixa em 3'); await responderPergunta(page); await espera(1500);
    let gl = gravadas(gravacoes, an, 'financeiro_titulos_pagar_lote');
    const it = (id) => gl[1]?.p.itens.find(i => i.id === id);
    confere('S44: grava os três numa chamada só, com o comprovante de cada um, sem subir de novo', gl.length === 2 && uploads.length === up + 3 && gl[1].p.itens.length === 3 && it('id-60').comprovante_nome === 'Comprovantes A.pdf' && it('id-61').comprovante_nome === 'Comprovantes B.pdf' && it('id-62').comprovante_nome === 'zz-comprovante-lote.pdf' && it('id-61').juros === '10' && it('id-61').valor_pago === '510.00' && it('id-62').valor_pago === '300.00' && gl[1].p.itens.every(i => i.pago_em === HOJE && i.conta_id === 'C-ACN1' && i.comprovante.startsWith(`privado:contas-a-pagar/${i.id}/`)), JSON.stringify(gl[1]));
    let tx = await texto(page);
    confere('S44: diz quantos pagou, fecha a janela e desmarca', /3 título\(s\) pago\(s\) em 10\/12\/2026 \(R\$\s*2\.010,00\)/.test(tx) && !(await page.$('.acn-fcad-box')) && !(await barraSel()), tx.slice(0, 500));

    // ═══ S45: com dois marcados, o botão de dentro do título leva os dois ═══
    await abrirAba(page);
    await marcarLinha('TP-90060'); await marcarLinha('TP-90061'); await espera(300);
    await abrirTitulo(page, 'TP-90060'); await page.waitForSelector('.acn-fcad-box'); await espera(800);
    confere('S45: a janela do título oferece os marcados e "só neste"', await existeBotao(page, 'Dar baixa nos 2 marcados') && await existeBotao(page, 'Dar baixa só neste'));
    await botaoNaJanela(page, 'Dar baixa nos 2 marcados'); await page.waitForSelector('#cap-lote-dia', { timeout: 10000 }).catch(() => {}); await espera(600);
    confere('S45: abre a baixa em vários com os dois', !!(await page.$('[data-baixa="TP-90060"]')) && !!(await page.$('[data-baixa="TP-90061"]')) && !(await page.$('[data-baixa="TP-90062"]')) && !(await page.$('#cap-lote-arquivo')));
    await page.click('[aria-label="Tirar TP-90061 da lista"]'); await espera(300);
    confere('S45: dá para tirar um da lista', !(await page.$('[data-baixa="TP-90061"]')) && await existeBotao(page, 'Dar baixa em 1'));
    await fecharJanelas(page);
    await abrirAba(page);
    await abrirTitulo(page, 'TP-90060'); await page.waitForSelector('.acn-fcad-box'); await espera(800);
    confere('S45: sem nada marcado, o botão é o de sempre', await existeBotao(page, 'Dar baixa (pago)') && !(await existeBotao(page, 'Dar baixa nos')));
    await fecharJanelas(page);

    // ═══ S46: "já pago" com o comprovante do cartão e sem observação ═══
    poder = GER_JA; extras = LOTE_JA;
    await abrirAba(page);
    await marcarLinha('TP-90063'); await marcarLinha('TP-90064'); await espera(300);
    await clicarNaBarraSel('Registrar 2'); await page.waitForSelector('#cap-ja-comp-id-63', { timeout: 10000 }).catch(() => {}); await espera(600);
    confere('S46: o de terceiro vem com o comprovante do cartão', await escolhido('#cap-ja-comp-id-63') === 'an-c6' && !(await page.$('#cap-ja-comp-id-64')) && !!(await page.$('#cap-ja-comp')), String(await escolhido('#cap-ja-comp-id-63')));
    await page.select('#cap-ja-conta-ACN', 'C-ACN1');
    await porData(page, '#cap-ja-dia-id-63', '2026-12-09'); await porData(page, '#cap-ja-dia-id-64', '2026-12-09');
    an = gravacoes.length; up = uploads.length;
    await botaoNaJanela(page, 'Registrar 2'); await responderPergunta(page); await espera(1800);
    const gj = gravadas(gravacoes, an, 'financeiro_titulos_registrar_pagos');
    const j63 = gj[0]?.p.itens.find(i => i.id === 'id-63'), j64 = gj[0]?.p.itens.find(i => i.id === 'id-64');
    confere('S46: registra sem observação, com o comprovante do cartão só no título dele', gj.length === 1 && gj[0].p.motivo === '' && gj[0].p.comprovante === '' && /^privado:contas-a-pagar\/pagos-fora\//.test(j63.comprovante || '') && j63.comprovante_nome === 'Comprovantes A.pdf' && !j64.comprovante && subidos(up).length === 1, JSON.stringify(gj[0]));

    // ═══ S47: a baixa em vários em telas estreitas ═══
    poder = GER; extras = LOTE;
    for (const [largura, altura] of [[1280, 900], [820, 1100], [390, 800]]) {
      await page.setViewport({ width: largura, height: altura, isMobile: largura < 500, hasTouch: largura < 900 });
      await abrirAba(page);
      await marcarLinha('TP-90060'); await marcarLinha('TP-90062'); await espera(200);
      await clicarNaBarraSel('Dar baixa em 2'); await page.waitForSelector('#cap-lote-comp-id-60', { timeout: 10000 }).catch(() => {}); await espera(700);
      const fora = await page.evaluate(() => [...document.querySelectorAll('.acn-fcad-box')].flatMap(cx => { const c = cx.getBoundingClientRect(); return [...cx.querySelectorAll('button, input, select')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > c.right + 1 || r.left < c.left - 1); }).map(e => (e.id || e.getAttribute('aria-label') || e.innerText || '').slice(0, 30)); }));
      confere(`S47: ${largura} px: nada da janela passa da borda nem a página rola para o lado`, !!(await page.$('#cap-lote-dia')) && fora.length === 0 && await semRolagemLateral(page), JSON.stringify(fora));
      await foto(page, 's47-lote-' + largura);
      await fecharJanelas(page);
    }
    await page.setViewport({ width: 1500, height: 900 });
    extras = []; poder = null;

    // ═══ S11: telas estreitas ═══
    for (const [largura, altura] of [[1280, 900], [820, 1100], [390, 800]]) {
      await page.setViewport({ width: largura, height: altura, isMobile: largura < 500, hasTouch: largura < 900 });
      await abrirAba(page);
      confere(`S11: ${largura} px: a página não ganha rolagem lateral`, await semRolagemLateral(page));
      await foto(page, 's11-lista-' + largura);
      await abrirTitulo(page, 'TP-90004'); await page.waitForSelector('.acn-fcad-box'); await espera(500);
      await botaoNaJanela(page, 'Dividir em parcelas'); await page.waitForSelector('#cap-qtd'); await espera(400);
      const fora = await page.evaluate(() => { const caixas = [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p')]; return caixas.flatMap(cx => { const c = cx.getBoundingClientRect(); return [...cx.querySelectorAll('button, input')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > c.right + 1 || r.left < c.left - 1); }).map(e => e.innerText || e.getAttribute('aria-label') || e.id); }).slice(0, 4); });
      confere(`S11: ${largura} px: nada das janelas passa da borda`, fora.length === 0 && await semRolagemLateral(page), JSON.stringify(fora));
      await foto(page, 's11-divisao-' + largura);
      await fecharJanelas(page);
    }
    await page.setViewport({ width: 1500, height: 900 });

    const graves = consoleErros.filter(e => !/Failed to load resource|net::ERR|status of [45]\d\d|Histórico de alterações NÃO gravado/.test(e));
    confere('sem erro de console nem exceção de página', graves.length === 0 && falhasDePagina.length === 0, JSON.stringify([graves.slice(0, 3), falhasDePagina.slice(0, 3)]));
  } catch (e) {
    falhas++; console.log('FALHOU (exceção do teste): ' + (e && e.stack || e));
    await foto(page, 'excecao').catch(() => {});
  } finally {
    await ctx.browser.close();
  }

  // ═══ S12: quem tem o Financeiro mas não vê valores não tem a aba ═══
  const semValores = await abrir({ usuario: { id: '00000000-0000-0000-0000-000000000000', nome: 'ZZTESTE', email: 'zzteste@teste.local', perfil: 'Financeiro', abas_permitidas: ['financeiro'], ver_valores: false },
    simular: (url, r) => simular(url, r), escritaSimulada: (url, m, corpo) => gravar(url, m, corpo) });
  try {
    const p = semValores.page;
    await p.goto(BASE + '#/financeiro/contas-a-pagar', { waitUntil: 'domcontentloaded' }); await p.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(p);
    await p.waitForFunction(() => /Centros de custo/.test(document.querySelector('.acn-main')?.innerText || ''), { timeout: 30000 }); await espera(1500);
    const abas = await p.evaluate(() => [...document.querySelectorAll('.acn-main [role="tab"], .acn-main .acn-abas button')].map(x => x.innerText.trim()));
    const leu = semValores.gravacoes.filter(g => !/ver_como_encerrar|audit_log/.test(g.url)).length === 0 && !(await p.$('[data-contas-a-pagar]'));
    confere('S12: sem "Ver valores" a aba não aparece e o endereço não abre a lista', !abas.some(a => /Contas a pagar/.test(a)) && leu, JSON.stringify(abas));
  } catch (e) {
    falhas++; console.log('FALHOU (exceção do teste S12): ' + (e && e.stack || e));
  } finally {
    await semValores.browser.close();
  }

  console.log(`\n${ok} conferências passaram, ${falhas} falharam.`);
  process.exitCode = falhas ? 1 : 0;
})();
