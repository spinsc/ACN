// Fotos das telas do Financeiro para o manual (14/12/2026). Dados INVENTADOS (fornecedores, valores, contas, pessoas e notas de exemplo), toda gravação bloqueada (nada chega ao banco).
// TODA leitura de tabela e de função do Financeiro é SIMULADA aqui: o que não está na lista vem VAZIO, para nenhum dado real aparecer numa foto. O crachá é o da conta de teste (precisa do
// arquivo %USERPROFILE%\.acn-teste\zzteste.json, ver o CLAUDE.md). As fotos são só do miolo da tela (ou da janela), sem o cabeçalho (que tem contadores do banco de verdade).
//   BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node MANUAIS/financeiro/fotos.cjs [parte]
//   (o servidor de desenvolvimento tem de ser o DESTA pasta) partes: contas, pendencias, terceiros, conciliacao, centros, notas, demandas, tarefas, receber, empresa, cartoes   (sem argumento: todas)
// Saída: public/manuais/financeiro/img (o manual cita as fotos por "img/NN-nome.jpg").
const fs = require('fs');
const os = require('os');
const path = require('path');
const REPO = path.resolve(__dirname, '../..');
const { abrir, espera, esperarSistema, BASE, ID_ZZTESTE } = require(REPO + '/ferramentas/teste_enderecos/lib_enderecos.cjs');

const SAIDA = process.env.SAIDA || path.join(REPO, 'public/manuais/financeiro/img');
fs.mkdirSync(SAIDA, { recursive: true });
const PARTE = process.argv[2] || 'tudo';
const quer = (p) => PARTE === 'tudo' || PARTE === p;
const HOJE = '2026-12-14';

// ───────────────────────────── a pessoa e os dados inventados ─────────────────────────────
// a fila das notas de serviço que esperam (tudo inventado)
const notaS = (o) => ({ chave: 'S' + o.numero, situacao: 'segurada', motivo_segurada: '', motivo: null, decidido_por: null, decidido_em: null, emissao_dia: '2026-12-10', empresa: 'ACN', cancelada: false, total_retencoes: 0, descricao: null, conta: null, contas: [], pedidos: [], valor_servico: o.valor_liquido, ...o });
const NOTAS_SERVICO = [
  notaS({ numero: 214, prestador_nome: 'PINTURAS DE EXEMPLO LTDA', prestador_doc: '55666777000145', valor_liquido: 1850, descricao: 'Pintura de peças (exemplo)', motivo_segurada: 'O prestador está nos Serviços de terceiros: o pagamento dele nasce do pedido de pagamento.',
    contas: [{ id: 'c1', numero: 'TP-00061', origem: 'terceiro', valor: 1850, vencimento: '2026-12-18', situacao: 'aberto', pago_em: null, descricao: 'Pintura (exemplo)', nota_numero: null }] }),
  notaS({ numero: 37, prestador_nome: 'CONTABILIDADE MODELO', prestador_doc: '66777888000136', valor_liquido: 1960, valor_servico: 2000, total_retencoes: 40, descricao: 'Honorários de 12/2026 (exemplo)', motivo_segurada: 'Há uma conta fixa deste prestador.',
    contas: [{ id: 'c2', numero: 'TP-00052', origem: 'conta_fixa', valor: 2000, vencimento: '2026-12-15', situacao: 'aberto', pago_em: null, descricao: 'Contabilidade (exemplo)', nota_numero: null }] }),
  notaS({ numero: 905, empresa: 'DETECH', prestador_nome: 'LAVAÇÃO EXEMPLO ME', prestador_doc: '77888999000127', valor_liquido: 320, motivo_segurada: 'O prestador está nos Serviços de terceiros: o pagamento dele nasce do pedido de pagamento.', pedidos: [{ numero: 'PT-00012', status: 'em_analise', valor: 320 }] }),
];
const EU = { id: ID_ZZTESTE, nome: 'Marina Exemplo', email: 'zzteste@teste.local', perfil: 'Admin', abas_permitidas: [], ver_valores: true, ve_todas_tarefas_financeiro: true };
let seq = 0;
const tit = (o = {}) => {
  const n = ++seq;
  return {
    id: 'tit-' + n, numero: 'TP-' + String(40 + n).padStart(5, '0'), empresa: 'ACN', origem: 'nota_parcela', chave: 'K' + n, parcela_n: 1, parcela_numero: '001', parcelas_total: 1, fornecedor_id: null,
    credor_nome: 'FORNECEDOR EXEMPLO LTDA', credor_doc: '11222333000181', entre_empresas: false, nota_numero: 5100 + n, nota_serie: 1, emissao_dia: '2026-12-01', vencimento: '2026-12-20',
    vencimento_original: '2026-12-20', vencimento_a_confirmar: false, valor: 100, situacao: 'aberto', antes_do_inicio: false, ajustado_em: null, cancelado_em: null, cancelado_motivo: null,
    cancelado_origem: null, criado_em: '2026-12-01T10:00:00Z', atualizado_em: '2026-12-10T10:00:00.1234' + n + '+00:00', tipo_nota: 'revenda', pedidos: [], historico: null, nota: null, ...o,
  };
};
const progr = (o) => ({ programado_conta_id: 'C-ACN1', programado_conta: 'Banco do Exemplo ACN', programado_por_id: 'U-FIN', programado_por: 'Carlos do Financeiro (exemplo)', ...o });
const semNota = { parcela_n: 0, parcela_numero: null, parcelas_total: null, nota_numero: null, nota_serie: null, emissao_dia: null, tipo_nota: null };
const TITULOS = [
  tit({ credor_nome: 'PARAFUSOS EXEMPLO LTDA', vencimento: '2026-12-09', vencimento_original: '2026-12-09', valor: 1240, pedidos: [{ id: 'p1', numero: 'PC-00311' }] }),
  tit({ credor_nome: 'ELÉTRICA MODELO LTDA', credor_doc: '22333444000172', vencimento: HOJE, vencimento_original: HOJE, valor: 487.5 }),
  tit({ credor_nome: 'TINTAS DE EXEMPLO ME', credor_doc: '33444555000163', empresa: 'DETECH', vencimento: '2026-12-18', valor: 932.1 }),
  tit({ credor_nome: 'ABRASIVOS EXEMPLO LTDA', origem: 'nota_sem_parcela', parcela_n: 0, parcela_numero: null, vencimento: '2026-12-10', vencimento_original: '2026-12-10', vencimento_a_confirmar: true, valor: 312 }),
  tit(progr({ credor_nome: 'AÇOS MODELO S.A.', vencimento: '2026-12-17', vencimento_original: '2026-12-17', valor: 3850, programado_para: '2026-12-17' })),
  tit(progr({ credor_nome: 'BORRACHAS EXEMPLO LTDA', vencimento: '2026-12-18', vencimento_original: '2026-12-18', valor: 690, programado_para: '2026-12-18' })),
  tit(progr({ credor_nome: 'LUVAS E EPI MODELO', empresa: 'DETECH', programado_conta_id: 'C-DET', programado_conta: 'Banco do Exemplo DETECH', vencimento: '2026-12-21', vencimento_original: '2026-12-21', valor: 265, programado_para: '2026-12-21' })),
  tit(progr({ credor_nome: 'CABOS EXEMPLO LTDA', vencimento: '2026-12-15', vencimento_original: '2026-12-15', valor: 1100, programado_para: '2026-12-15', aprovado_em: '2026-12-11T09:00:00Z', aprovado_por: 'Marina Exemplo' })),
  tit(progr({ credor_nome: 'CHICOTES MODELO LTDA', vencimento: '2026-12-22', vencimento_original: '2026-12-22', valor: 2420, programado_para: '2026-12-22', travado: true, pedidos: [{ id: 'p9', numero: 'PC-00318' }],
    trava: { linhas: [{ pedido_id: 'p9', numero_pedido: 'PC-00318', fornecedor: 'CHICOTES MODELO LTDA', diferenca_pct: 8, tolerancia_pct: 2 }], liberada: false } })),
  tit({ ...semNota, origem: 'avulso', chave: 'avulso:1', credor_nome: 'IMOBILIÁRIA EXEMPLO', credor_doc: '44555666000154', vencimento: '2026-12-28', vencimento_original: '2026-12-28', valor: 4500,
    descricao: 'Aluguel do galpão (exemplo)', categoria_id: 'cat-1', categoria: 'Aluguel', competencia: '2026-12-01',
    rateio: [{ centro_custo_id: 'cc-adm', percentual: 40, codigo: '1.01', nome: 'ADMINISTRATIVO' }, { centro_custo_id: 'cc-prod', percentual: 60, codigo: '1.02', nome: 'PRODUÇÃO' }],
    referente_tipo: null, referente_id: null, referente_descricao: null, conta_fixa_id: null, conta_fixa_numero: null, valor_a_confirmar: false, anexo: null, anexo_nome: null, criado_por: 'Marina Exemplo' }),
  tit({ ...semNota, origem: 'conta_fixa', chave: 'fixa:1', credor_nome: 'ENERGIA DE EXEMPLO S.A.', credor_doc: null, vencimento: '2026-12-20', vencimento_original: '2026-12-20', valor: 612.4,
    descricao: 'Energia elétrica (exemplo) — 12/2026', categoria_id: null, categoria: null, competencia: '2026-12-01', rateio: [{ centro_custo_id: 'cc-prod', percentual: 100, codigo: '1.02', nome: 'PRODUÇÃO' }],
    referente_tipo: null, referente_id: null, referente_descricao: null, conta_fixa_id: 'f1', conta_fixa_numero: 'CF-001', valor_a_confirmar: true, anexo: null, anexo_nome: null, criado_por: null }),
  tit({ origem: 'terceiro', chave: 'terceiro:1', credor_nome: 'PLOTAGEM EXEMPLO', nota_numero: null, nota_serie: null, vencimento: '2026-12-22', vencimento_original: '2026-12-22', valor: 640,
    descricao: 'Pagamento de terceiro PT-00012 · NF 77', tipo_nota: null,
    pedido_terceiro: { id: 'pg-1', numero: 'PT-00012', status: 'aceito', nota_fiscal: '77', forma: 'pix', tipo: 'servico', dados_pagamento: 'chave pix de exemplo', solicitante: 'Paula Exemplo', documento: '55666777000145',
      servicos: [{ numero: 'TS-00901', tipo: 'Plotagem', ligacao_tipo: 'op', ligacao_rotulo: 'A0000.2612/01', valor: 640 }], observacao: null } }),
  tit({ origem: 'cte_sem_parcela', chave: '4'.repeat(44), parcela_n: 0, parcela_numero: null, credor_nome: 'TRANSPORTADORA EXEMPLO', nota_numero: 3321, nota_serie: 1, vencimento: '2026-12-24',
    vencimento_original: '2026-12-24', vencimento_a_confirmar: true, valor: 235.61, tipo_nota: null,
    cte: { chave: '4'.repeat(44), numero: 3321, origem: 'CIDADE EXEMPLO/SC', destino: 'PALHOÇA/SC', remetente: 'REMETENTE EXEMPLO', destinatario: 'ACN', tomador: 'ACN', notas: ['5'.repeat(44)], so_pdf: false, valor_prestacao: 235.61, valor_receber: 235.61 } }),
  tit({ origem: 'viagem_verba', chave: 'viagem:1', credor_nome: 'EQUIPE DE INSTALAÇÃO (EXEMPLO)', credor_doc: null, nota_numero: null, nota_serie: null, vencimento: '2026-12-23', vencimento_original: '2026-12-23', valor: 800,
    descricao: 'Verba da viagem «Instalação de exemplo»', tipo_nota: null,
    viagem: { id: 'vg-1', titulo: 'Instalação de exemplo', data_saida: '2026-12-23', status: 'provisionamento', verba_total: 800, verba_liberada_valor: 800, verba_liberada_por: 'Marina Exemplo' } }),
  tit(progr({ credor_nome: 'FERRAGENS EXEMPLO LTDA', vencimento: '2026-12-15', vencimento_original: '2026-12-15', valor: 420, programado_para: '2026-12-15', aprovado_em: '2026-12-11T09:00:00Z', aprovado_por: 'Marina Exemplo' })),
];
const HISTORICO = [{ em: '2026-12-01T10:00:00Z', por: 'Sistema', acao: 'criado', texto: 'Nasceu da parcela 001 da nota guardada em Notas de entrada.' }];
const PODER = { admin: true, gerente: false, limite: 5000, perfis: ['Gerente administrativo'], eu_id: 'U-ADM', pagos_fora_ate: '2027-01-31' };
const conta = (id, empresa, apelido, banco, ativo = true) => ({ id, empresa, apelido, banco_codigo: '000', banco_nome: banco, agencia: '0001', conta: '12345-6', tipo: 'corrente', chave_pix: null, observacao: null, ativo });
const CONTAS = [conta('C-ACN1', 'ACN', 'Banco do Exemplo ACN', 'BANCO DO EXEMPLO'), conta('C-ACN2', 'ACN', 'Cooperativa Exemplo ACN', 'COOPERATIVA EXEMPLO'), conta('C-DET', 'DETECH', 'Banco do Exemplo DETECH', 'BANCO DO EXEMPLO')];

const LINHA_CONF = (o) => ({ pedido_id: 'p1', numero_pedido: 'PC-00311', numero_oc: 'OC-2026-0311', status_compra: 'Recebido', empresa: 'ACN', descricao: 'PEÇAS DE EXEMPLO', cotacao_id: 'c1', fornecedor: 'PARAFUSOS EXEMPLO LTDA',
  fornecedor_cadastro_id: 'f1', tem_cadastro: true, nf_digitada: '5101', nf_numero: 5101, data_recebimento: '2026-12-02', situacao_entrega: 'recebida', situacao: 'dentro', diferenca_pct: 0, tolerancia_pct: 2,
  valor_pedido: 1240, valor_nota: 1240, qtd_itens: 1, qtd_esperada: 1, qtd_nota: 1, qtd_situacao: 'igual', empresa_diferente: false,
  notas: [{ chave: 'K1', numero: 5101, serie: 1, emissao_dia: '2026-12-01', emitente_nome: 'PARAFUSOS EXEMPLO LTDA', empresa: 'ACN', origem: 'automatica', ligada_em: '2026-12-02T10:00:00Z', ligada_por: null, cancelada: false, compartilhada: false, valor_nf: 1240 }], ...o });
const LINHA_TRAVADA = LINHA_CONF({ pedido_id: 'p9', numero_pedido: 'PC-00318', numero_oc: 'OC-2026-0318', fornecedor: 'CHICOTES MODELO LTDA', nf_digitada: '5109', nf_numero: 5109, situacao: 'fora', diferenca_pct: 8, valor_pedido: 2240.74, valor_nota: 2420,
  notas: [{ chave: 'K9', numero: 5109, serie: 1, emissao_dia: '2026-12-01', emitente_nome: 'CHICOTES MODELO LTDA', empresa: 'ACN', origem: 'automatica', ligada_em: '2026-12-02T10:00:00Z', ligada_por: null, cancelada: false, compartilhada: false, valor_nf: 2420 }] });

const prev = (o) => ({ pedido_id: 'pp', numero_pedido: 'PC-0', numero_oc: 'OC-0', status_compra: 'Recebido', empresa: 'ACN', descricao: 'PEÇAS DE EXEMPLO', cotacao_id: 'cc', fornecedor: 'F',
  fornecedor_cadastro_id: null, cnpj: '66777888000136', valor: 100, condicao: null, situacao_entrega: 'recebida', data_recebimento: null, data_prevista: null, centro_custo: null, dispensa: null, ...o });
const PREV = [
  prev({ pedido_id: 'pp1', numero_pedido: 'PC-00321', numero_oc: 'OC-2026-0321', cotacao_id: 'cc1', fornecedor: 'ROLAMENTOS EXEMPLO LTDA', valor: 1800, condicao: '28/56 dd', data_recebimento: '2026-12-05', centro_custo: 'PRODUÇÃO' }),
  prev({ pedido_id: 'pp2', numero_pedido: 'PC-00322', numero_oc: 'OC-2026-0322', cotacao_id: 'cc2', status_compra: 'Comprado', situacao_entrega: 'aguardando', fornecedor: 'PERFIS DE EXEMPLO ME', valor: 2400, condicao: '30/60/90', data_prevista: '2026-12-18' }),
  prev({ pedido_id: 'pp3', numero_pedido: 'PC-00323', numero_oc: 'OC-2026-0323', cotacao_id: 'cc3', empresa: 'DETECH', fornecedor: 'TINTAS DE EXEMPLO ME', valor: 320, condicao: 'a vista', data_recebimento: '2026-12-11' }),
  prev({ pedido_id: 'pp4', numero_pedido: 'PC-00324', numero_oc: 'OC-2026-0324', cotacao_id: 'cc4', fornecedor: 'FERRAMENTAS MODELO LTDA', valor: 540, condicao: 'cartão cred', data_recebimento: '2026-12-08' }),
  prev({ pedido_id: 'pp5', numero_pedido: 'PC-00325', numero_oc: 'OC-2026-0325', cotacao_id: 'cc5', empresa: null, fornecedor: 'ADESIVOS EXEMPLO', valor: 90, condicao: 'combinar', data_recebimento: '2026-12-10' }),
];

const centro = (id, codigo, nome, o = {}) => ({ id, codigo, nome, parent_id: null, ativo: true, recebe_lancamento: true, vigencia_inicio: null, vigencia_fim: null, empresa: 'ACN', tipo_id: null, responsavel_nome: null, responsavel_email: null,
  descricao: null, sigla: null, orcamento_rollup: false, ...o });
const CENTROS = [centro('cc-adm', '1.01', 'ADMINISTRATIVO', { responsavel_nome: 'Paula Exemplo' }), centro('cc-prod', '1.02', 'PRODUÇÃO', { responsavel_nome: 'João Exemplo' }), centro('cc-com', '1.03', 'COMERCIAL'), centro('cc-eng', '1.04', 'ENGENHARIA')];
const CATEGORIAS = [{ id: 'cat-1', nome: 'Aluguel', ativo: true, ordem: 1 }, { id: 'cat-2', nome: 'Energia e água', ativo: true, ordem: 2 }, { id: 'cat-3', nome: 'Material de consumo', ativo: true, ordem: 3 }];
const FORNECEDORES = [{ id: 'fo1', nome: 'IMOBILIÁRIA EXEMPLO', nome_norm: 'imobiliaria exemplo', razao_social: null, cnpj_cpf: '44555666000154', contato_nome: null, telefone: null, email: null,
  cep: null, logradouro: null, numero: null, complemento: null, bairro: null, cidade: null, uf: null, condicao_pagamento: null, categorias: [], observacao: null, ativo: true }];
const compra = (id, numero, forn, cc, valor, status, dia, o = {}) => ({ id, numero_pedido: numero, numero_oc: 'OC-2026-' + numero.slice(-4), descricao_material: 'Material de exemplo', fornecedor: forn, centro_custo_id: cc,
  centro_custo: null, status_compra: status, data_criacao: dia + 'T12:00:00Z', valor_compra: null, vencedoras: [], itens: [], vinculo_tipo: null, vinculo_id: null, vinculo_descricao: null, departamento: 'Produção', ...o, _valor: valor });
const COMPRAS = [
  compra('pc1', 'PC-00311', 'PARAFUSOS EXEMPLO LTDA', 'cc-prod', 1240, 'Recebido', '2026-12-02'),
  compra('pc2', 'PC-00318', 'CHICOTES MODELO LTDA', 'cc-prod', 2240.74, 'Comprado', '2026-12-03'),
  compra('pc3', 'PC-00321', 'ROLAMENTOS EXEMPLO LTDA', 'cc-eng', 1800, 'Recebido', '2026-12-04'),
  compra('pc4', 'PC-00326', 'PAPELARIA MODELO', 'cc-adm', 210, 'Comprado', '2026-12-09'),
  compra('pc5', 'PC-00327', 'BRINDES DE EXEMPLO', 'cc-com', 380, 'Aguardando Aprovação', '2026-12-10'),
  compra('pc6', 'PC-00328', 'FERRAGENS EXEMPLO', null, 150, 'Comprado', '2026-12-11'),
];
const DESPESAS = [
  { id: 'd1', centro_custo_id: 'cc-adm', valor: 180, data: '2026-12-05', competencia: '2026-12-01', descricao: 'Material de escritório (caixa)', categoria_id: 'cat-3', titulo_id: null, despesa_pai_id: null, rateio_grupo_id: null },
  { id: 'd2', centro_custo_id: 'cc-prod', valor: 960, data: '2026-12-07', competencia: '2026-12-01', descricao: 'Manutenção da máquina (cartão)', categoria_id: 'cat-3', titulo_id: null, despesa_pai_id: null, rateio_grupo_id: null },
];
const ORCAMENTOS = ['cc-adm', 'cc-prod', 'cc-com', 'cc-eng'].map((c, i) => ({ id: 'o' + i, centro_id: c, ano: 2026, mes: 12, valor: [8000, 12000, 3000, 4000][i] }));

const viagem = (id, titulo, status, o = {}) => ({ id, titulo, status, data_saida: '2026-12-16', saida: 'ACN', paradas: [{ texto: 'Cidade Exemplo - SC' }], equipe: [{ nome: 'João Exemplo' }, { nome: 'Pedro Exemplo' }], veiculo_nome: 'Van de exemplo', veiculo_placa: 'ABC1D23',
  vinculos: [{ tipo: 'op', id: 'x', descricao: 'A0000.2612' }], total_orcamento: 1400, verba_total: null, verba_liberada_em: null, verba_liberada_valor: null, verba_empresa: null, custo_real: null, comprovantes: [], custos: { hora_saida: '07:00' }, historico: [], status_desde: '2026-12-01T10:00:00Z', atualizado_em: '2026-12-10T10:00:00Z', ...o });
const VIAGENS = [
  viagem('vg-1', 'Instalação de exemplo', 'provisionamento', { verba_total: 800 }),
  viagem('vg-2', 'Entrega técnica de exemplo', 'finalizada', { status_desde: '2026-12-01T10:00:00Z', data_saida: '2026-11-28', verba_total: 500, verba_liberada_em: '2026-11-27T10:00:00Z', verba_liberada_valor: 500 }),
  viagem('vg-3', 'Visita técnica de exemplo', 'finalizada', { status_desde: '2026-12-09T10:00:00Z', data_saida: '2026-12-08', verba_total: 300, verba_liberada_em: '2026-12-07T10:00:00Z', verba_liberada_valor: 300, custo_real: { combustivel: 180, pedagios: 40 } }),
];

const cartao = (id, numero, status, favorecido, valor, o = {}) => ({
  id, numero, status, favorecido, documento: '55666777000145', valor, vencimento: '2026-12-23', forma: 'pix', tipo: 'servico', dados_pagamento: 'chave pix de exemplo', nota_fiscal: '77', empresa: null, programado_para: null,
  pago_em: null, pago_por: null, motivo_retorno: null, observacao: null, solicitante_nome: 'Paula Exemplo', criado_em: '2026-12-10T10:00:00Z', status_desde: '2026-12-11T10:00:00Z', atualizado_em: '2026-12-11T10:00:00Z', historico: [], titulo_id: null, titulo_numero: null,
  resumo: [{ id: 'S-' + id, numero: 'TS-00' + id.slice(-3), tipo: 'Plotagem', ligacao_tipo: 'op', ligacao_rotulo: 'A0000.2612/01', valor }], ...o,
});
const CARTOES = [
  cartao('pg-901', 'PT-00012', 'solicitado', 'PLOTAGEM EXEMPLO', 640),
  cartao('pg-902', 'PT-00013', 'solicitado', 'PELÍCULAS MODELO', 420),
  cartao('pg-903', 'PT-00014', 'em_analise', 'LAVAGEM DE EXEMPLO', 180),
  cartao('pg-904', 'PT-00015', 'aceito', 'FUNILARIA EXEMPLO', 1350, { empresa: 'ACN', titulo_id: 'tit-x', titulo_numero: 'TP-00090' }),
  cartao('pg-905', 'PT-00016', 'programado', 'PINTURA MODELO', 2100, { empresa: 'DETECH', titulo_id: 'tit-y', titulo_numero: 'TP-00091', programado_para: '2026-12-17' }),
  cartao('pg-906', 'PT-00017', 'pago', 'MECÂNICA DE EXEMPLO', 760, { empresa: 'ACN', titulo_id: 'tit-z', titulo_numero: 'TP-00092', pago_em: '2026-12-11' }),
  cartao('pg-907', 'PT-00018', 'devolvido', 'CORTE E DOBRA EXEMPLO', 310, { motivo_retorno: 'Falta a nota fiscal do serviço.' }),
];
const ANEXOS = CARTOES.filter(c => c.id !== 'pg-902').map((c, i) => ({ id: 'an-' + i, pagamento_id: c.id, nome: 'nota.pdf', url: 'privado:terceiros/pagamentos/x/nota.pdf', tipo: 'nota_fiscal', criado_em: '2026-12-10T10:00:00Z', criado_por: 'Paula Exemplo' }));

const lanc = (id, data, valor, descricao, o = {}) => ({ id, data, valor, descricao, documento: null, conta: 'Banco do Exemplo ACN', conta_id: 'C-ACN1', status: 'pendente', vinculo_tipo: null, vinculo_id: null, vinculo_descricao: null, centro_custo_id: null, observacao: null, conciliado_por: null, conciliado_em: null, ...o });
const LANCAMENTOS = [
  lanc('l1', '2026-12-11', 18500, 'PIX RECEBIDO CLIENTE EXEMPLO'),
  lanc('l2', '2026-12-11', -1240, 'PAGTO BOLETO PARAFUSOS EXEMPLO'),
  lanc('l3', '2026-12-10', -38.9, 'TARIFA PACOTE DE SERVICOS'),
  lanc('l4', '2026-12-09', -960, 'PAGTO CARTAO MANUTENCAO', { status: 'conciliado', vinculo_tipo: 'despesa', vinculo_id: 'd2', vinculo_descricao: 'Despesa — Manutenção da máquina (cartão)', conciliado_por: 'Marina Exemplo' }),
  lanc('l5', '2026-12-08', -612.4, 'DEBITO ENERGIA', { status: 'conciliado', vinculo_tipo: 'centro_custo', centro_custo_id: 'cc-prod', conciliado_por: 'Marina Exemplo' }),
];
const OPS_FATURADAS = [{ id: 'op-1', opl: 'A0000.2612', cliente_nome: 'CLIENTE EXEMPLO', numero_nf: '900', numero_nf_servico: null, data_emissao_nf: '2026-12-10T12:00:00Z', data_nf: null, status_geral: 'Faturado' }];

// o que a aba "Por empresa" soma de faturamento (tudo inventado)
const opE = (id, empresa, dia, valor) => ({ id, opl: 'A' + id, status_geral: 'Faturado', tipo_projeto: 'Sinalização', fluxo_entrega: null, faturamento_empresa: empresa, data_emissao_nf: dia + 'T12:00:00Z', cliente_documento: null, _valor: valor });
const OPS_POR_EMPRESA = [opE('e1', 'ACN', '2026-12-04', 48500), opE('e2', 'ACN', '2026-12-11', 27300), opE('e3', 'DETECH', '2026-12-09', 12800), opE('e4', 'ACN', '2026-11-12', 39900), opE('e5', 'DETECH', '2026-11-20', 8700)];
const OS_POR_EMPRESA = [{ status: 'Entregue', empresa: 'DETECH', valor_total: 950, data_faturamento: '2026-12-08', cpf_cnpj: null, cnpj_faturamento: null }];
// a locação de rádios entra no mês alugado (27/12/2026)
const ALUGUEIS_POR_EMPRESA = [{ id: 'al-1', empresa: 'ACN', valor: 1200, situacao: 'aberto', entre_empresas: false, emissao_dia: '2026-12-01' }];
const COBRANCAS_POR_EMPRESA = [{ id: 'kal1', receber_id: 'al-1', contrato_id: 'c', contrato: 'LC-0001', competencia: '2026-11-01', valor: 1200, valor_de_hoje: 1200, conferir: false, detalhe: { dias_no_mes: 30, radios: [], precos: [] } }];

// vencimentos contados de hoje: tarefa vencida abre a janela obrigatória por cima da foto
const emDias = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); };
const TAREFAS = [
  { id: 't1', titulo: 'Conferir os boletos da semana', descricao: null, etapa: 'A Fazer', data_vencimento: emDias(1), responsavel_nome: 'Marina Exemplo', responsavel_email: 'zzteste@teste.local', tipo_id: 'tp1', recorrencia: 'semanal', participantes: [], criado_em: '2026-12-07T10:00:00Z' },
  { id: 't2', titulo: 'Guia de imposto do mês', descricao: null, etapa: 'A Fazer', data_vencimento: emDias(4), responsavel_nome: 'Carlos Exemplo', responsavel_email: 'carlos@exemplo.invalid', tipo_id: 'tp2', recorrencia: 'mensal', participantes: [], criado_em: '2026-12-01T10:00:00Z' },
  { id: 't3', titulo: 'Conciliação bancária de novembro', descricao: null, etapa: 'Em Andamento', data_vencimento: emDias(2), responsavel_nome: 'Marina Exemplo', responsavel_email: 'zzteste@teste.local', tipo_id: 'tp1', recorrencia: '', participantes: [], criado_em: '2026-12-02T10:00:00Z' },
  { id: 't4', titulo: 'Enviar documentos à contabilidade', descricao: null, etapa: 'Concluído', data_vencimento: emDias(-6), responsavel_nome: 'Carlos Exemplo', responsavel_email: 'carlos@exemplo.invalid', tipo_id: 'tp2', recorrencia: 'mensal', participantes: [], criado_em: '2026-12-01T10:00:00Z' },
];
const TIPOS = [{ id: 'tp1', nome: 'Rotina', ativo: true }, { id: 'tp2', nome: 'Fiscal e impostos', ativo: true }];
const demanda = (id, titulo, status, o = {}) => ({ id, titulo, descricao: 'Demanda de exemplo.', setor: 'Financeiro', status, prioridade: 'Normal', criado_por: 'paula@exemplo.invalid', criado_por_nome: 'Paula Exemplo', criado_em: '2026-12-10T13:00:00Z', atualizado_em: '2026-12-10T13:00:00Z',
  prazo: '2026-12-18', data_inicio: null, data_fim: null, trechos: [], etapas: [], informacoes: [], itens: [], vinculos: [], responsavel_nome: null, membros: [], codigo: null, grupo_id: null, pagamento_terceiro: null, ...o });
const DEMANDAS = [
  demanda('dm1', 'Emitir segunda via de um boleto', 'Pendente'),
  demanda('dm2', 'Reembolso de despesa de viagem', 'Em Andamento', { data_inicio: '2026-12-11T12:00:00Z', responsavel_nome: 'Marina Exemplo', trechos: [] }),
];

// ───────────────────────────── as notas de entrada inventadas ─────────────────────────────
const dv = (b) => { let s = 0, p = 2; for (let i = 42; i >= 0; i--) { s += Number(b[i]) * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return String(r < 2 ? 0 : 11 - r); };
const chaveDe = (cnpj, n) => { const b = '42' + '2612' + cnpj + '55' + '001' + String(n).padStart(9, '0') + '1' + '12345678'; return b + dv(b); };
const ACN = '73628307000105', DETECH = '33785289000150';
const notaDeEntrada = (n, cnpj, nome, o = {}) => ({ chave: chaveDe(cnpj, n), numero: n, serie: 1, modelo: 55, emissao_dia: '2026-12-' + String(2 + (n % 8)).padStart(2, '0'), emissao: '2026-12-05T10:00:00Z', emitente_cnpj: cnpj, emitente_nome: nome, destinatario_doc: ACN, empresa: 'ACN',
  natureza: 'VENDA DE MERCADORIA', autorizada: true, cstat: '100', alertas: 0, regras: [], so_pdf: false, fornecedor_id: null, guardada_em: '2026-12-11T10:00:00Z', guardada_por: 'Marina Exemplo', ...o });
const NOTAS = [notaDeEntrada(5101, '11222333000181', 'PARAFUSOS EXEMPLO LTDA'), notaDeEntrada(5102, '22333444000172', 'ELÉTRICA MODELO LTDA'), notaDeEntrada(5103, '33444555000163', 'TINTAS DE EXEMPLO ME', { empresa: 'DETECH', destinatario_doc: DETECH }), notaDeEntrada(5104, '66777888000136', 'ROLAMENTOS EXEMPLO LTDA')];
const VALORES_NOTAS = NOTAS.map((n, i) => ({ chave: n.chave, valor_nf: ['1240.00', '487.50', '932.10', '1800.00'][i] }));

// ───────────────────────────── o servidor de mentira ─────────────────────────────
const corpo = (req) => { try { return JSON.parse(req.postData() || '{}'); } catch (e) { return {}; } };
const simular = (url, req) => {
  const certo = (body) => ({ status: 200, body });
  const obj = /vnd\.pgrst\.object/.test(req.headers().accept || '');
  const lista = (l) => certo(obj ? (l[0] || null) : l);
  if (req.method() === 'POST') {
    if (/rpc\/financeiro_titulos_ler/.test(url)) {
      const c = corpo(req);
      if (c.p_ids && c.p_ids.length) return certo({ hoje: HOJE, inicio: '2026-12-01', eu: PODER, titulos: TITULOS.filter(t => c.p_ids.includes(t.id)).map(t => ({ ...t, historico: HISTORICO, nota: /^(avulso|conta_fixa|terceiro|viagem_verba)$/.test(t.origem) ? null : { emitente_nome: t.credor_nome, natureza: 'VENDA DE MERCADORIA', emissao_dia: t.emissao_dia, so_pdf: false, valor_nf: t.valor } })) });
      return certo({ hoje: HOJE, inicio: '2026-12-01', eu: PODER, titulos: TITULOS });
    }
    if (/rpc\/financeiro_receber_ler/.test(url)) {
      const c = corpo(req);
      if (c.p_ids && c.p_ids.length) return certo({ hoje: HOJE, inicio: '2026-12-01', prazos: REC_PRAZOS, medias: [], sem_xml: { total: 0, linhas: [] }, titulos: [CONTA_LOC, ...RECEBER].filter(t => c.p_ids.includes(t.id)).map(t => ({ ...t, historico: REC_HIST, baixas: t.recebido ? REC_BAIXAS : [] })) });
      return certo({ hoje: HOJE, inicio: '2026-12-01', titulos: COM_LOCACAO ? [CONTA_LOC, ...RECEBER.slice(0, 3)] : RECEBER, prazos: REC_PRAZOS, medias: REC_MEDIAS, sem_xml: COM_LOCACAO ? { total: 0, linhas: [] } : REC_SEM_XML });
    }
    if (/rpc\/locacao_financeiro_ler/.test(url)) return certo(COM_LOCACAO ? { cobrancas: [COBRANCA_LOC], pendencias: SEM_PRECO_LOC } : { cobrancas: COBRANCAS_POR_EMPRESA, pendencias: [] });
    if (/rpc\/financeiro_fluxo_ler/.test(url)) return certo(FLUXO);
    if (/rpc\/financeiro_folha_prevista/.test(url)) return certo({ pode: false });
    if (/rpc\/financeiro_bordero_ler/.test(url)) {
      const c = corpo(req);
      if (c.p_id) return certo({ borderos: REC_BORDEROS.filter(b => b.id === c.p_id).map(b => ({ ...b, historico: REC_BO_HIST[b.id] })), itens: REC_BO_ITENS[c.p_id] || [] });
      return certo({ borderos: REC_BORDEROS, itens: null });
    }
    if (/rpc\/financeiro_alcada_ler/.test(url)) return certo({ pode_mudar: true, historico: [{ id: 1, valor_limite: 5000, perfis: ['Gerente administrativo'], motivo: 'Valor de partida (exemplo)', definida_em: '2026-12-10T12:00:00Z', definida_por: 'Marina Exemplo' }] });
    if (/rpc\/financeiro_previsoes_ler/.test(url)) return certo({ pode: true, hoje: HOJE, inicio: '2026-12-01', previsoes: PREV });
    if (/rpc\/financeiro_notas_servico_ler/.test(url)) return certo({ hoje: HOJE, notas: NOTAS_SERVICO });
    if (/rpc\/financeiro_contas_fixas_ler/.test(url)) return certo({ hoje: HOJE, contas: [
      { id: 'f1', numero: 'CF-001', descricao: 'Energia elétrica', empresa: 'ACN', credor_nome: 'ENERGIA DE EXEMPLO S.A.', credor_doc: null, fornecedor_id: null, valor: 600, valor_muda: true, dia_vencimento: 20, inicio: '2026-12-01', fim: null, categoria_id: 'cat-2', categoria: 'Energia e água', ativo: true, referente_tipo: null, referente_id: null, referente_descricao: null, rateio: [{ centro_custo_id: 'cc-prod', percentual: 100, codigo: '1.02', nome: 'PRODUÇÃO' }], ultimo: { numero: 'TP-00051', competencia: '2026-12-01', situacao: 'aberto', valor: 612.4, valor_a_confirmar: true }, titulos: 1, criado_em: '2026-12-11T09:00:00Z', criado_por: 'Marina Exemplo', atualizado_em: '2026-12-11T09:00:00.5+00:00', historico: [] },
      { id: 'f2', numero: 'CF-002', descricao: 'Aluguel do galpão', empresa: 'ACN', credor_nome: 'IMOBILIÁRIA EXEMPLO', credor_doc: '44555666000154', fornecedor_id: 'fo1', valor: 4500, valor_muda: false, dia_vencimento: 28, inicio: '2026-12-01', fim: null, categoria_id: 'cat-1', categoria: 'Aluguel', ativo: true, referente_tipo: null, referente_id: null, referente_descricao: null, rateio: [{ centro_custo_id: 'cc-adm', percentual: 40, codigo: '1.01', nome: 'ADMINISTRATIVO' }, { centro_custo_id: 'cc-prod', percentual: 60, codigo: '1.02', nome: 'PRODUÇÃO' }], ultimo: { numero: 'TP-00050', competencia: '2026-12-01', situacao: 'aberto', valor: 4500, valor_a_confirmar: false }, titulos: 1, criado_em: '2026-12-11T09:00:00Z', criado_por: 'Marina Exemplo', atualizado_em: '2026-12-11T09:00:00.5+00:00', historico: [] },
    ] });
    if (/rpc\/centro_custo_contas_a_pagar/.test(url)) return certo([{ centro_custo_id: 'cc-adm', titulo_id: 'tit-10', numero: 'TP-00050', valor: 1800, competencia: '2026-12-01', vencimento: '2026-12-28', descricao: 'Aluguel do galpão (exemplo)', credor_nome: 'IMOBILIÁRIA EXEMPLO', categoria: 'Aluguel' }]);
    if (/rpc\/compras_conferencia(\?|$)/.test(url)) {
      const ids = corpo(req).p_pedido_ids || [];
      return certo({ tolerancia_pct: 2, ver_valores: true, linhas: ids.includes('p9') ? [LINHA_TRAVADA] : ids.includes('p1') ? [LINHA_CONF({})] : [] });
    }
    if (/rpc\/compras_tolerancia_ler/.test(url)) return certo({ tolerancia_pct: 2, pode_mudar: false, historico: [] });
    if (/rpc\/fiscal_entradas_cfops/.test(url)) return certo({ [NOTAS[0].chave]: ['5102'] });
    return null;
  }
  const tabela = (/\/rest\/v1\/([\w]+)/.exec(url) || [])[1];
  if (!tabela) return null;
  switch (tabela) {
    case 'auth_usuarios': return lista([EU]);
    case 'contas_bancarias': return lista(CONTAS);
    case 'centros_custo': return lista(CENTROS);
    case 'centro_custo_categorias': return lista(CATEGORIAS);
    case 'centro_custo_despesas': return lista(DESPESAS);
    case 'centros_custo_orcamento': return lista(ORCAMENTOS);
    case 'centro_custo_fechamentos': return lista([]);
    case 'compras_fornecedores': return lista(FORNECEDORES);
    case 'pcp_pedidos_compra': return lista(COMPRAS);
    case 'pcp_pedidos_compra_valores': return lista(COMPRAS.map(p => ({ pedido_id: p.id, valor_compra: p._valor, vencedoras_valores: {}, itens_valores: [] })));
    case 'pcp_pedidos_faturamento': return lista([{ id: 'ft1', numero_pedido: 'PC-00311', numero_oc: 'OC-2026-0311', fornecedor: 'PARAFUSOS EXEMPLO LTDA', valor: null, status: 'Liberado p/ pagamento', criado_em: '2026-12-02T12:00:00Z', data_pagamento: null, recebimento_confirmado_em: '2026-12-02T12:00:00Z', nf_fornecedor_numero: '5101', pedido_id: 'pc1' }]);
    case 'pcp_pedidos_faturamento_valores': return lista([{ faturamento_id: 'ft1', valor: 1240 }]);
    case 'viagens': return lista(VIAGENS);
    case 'terceiros_pagamentos': return lista(CARTOES);
    case 'terceiros_pagamento_anexos': { const m = /pagamento_id=eq\.([\w-]+)/.exec(url); return lista(m ? ANEXOS.filter(a => a.pagamento_id === m[1]) : ANEXOS); }
    case 'conciliacao_lancamentos': return lista(/status=eq\.conciliado/.test(url) ? LANCAMENTOS.filter(l => l.status === 'conciliado') : LANCAMENTOS);
    case 'conciliacao_extratos': return lista([{ conta: 'Banco do Exemplo ACN' }]);
    case 'oples': return lista(/faturamento_empresa/.test(url) ? OPS_POR_EMPRESA : OPS_FATURADAS);
    case 'oples_valores': return lista([{ opl_id: 'op-1', valor_total: 18500 }, ...OPS_POR_EMPRESA.map(o => ({ op_id: o.id, valor_total: o._valor }))]);
    case 'financeiro_receber': return lista(/origem=eq\.locacao/.test(url) ? ALUGUEIS_POR_EMPRESA : []);
    case 'sac_ordens_servico': return lista(/data_faturamento/.test(url) ? OS_POR_EMPRESA : []);
    case 'financeiro_tarefas': return lista(TAREFAS);
    case 'financeiro_tipos_tarefa': return lista(TIPOS);
    case 'demandas_avulsas': return lista(DEMANDAS);
    case 'fiscal_entradas': return lista(NOTAS);
    case 'fiscal_entradas_valores': return lista(VALORES_NOTAS);
    case 'fiscal_emitentes': return lista([{ id: 'e1', codigo: 'ACN', razao_social: 'ACN (exemplo)', cnpj: ACN, crt: 3, ativo: true, uf: 'SC' }, { id: 'e2', codigo: 'DETECH', razao_social: 'DETECH (exemplo)', cnpj: DETECH, crt: 1, ativo: true, uf: 'SC' }]);
    case 'fiscal_entradas_tipos': return lista([{ chave: NOTAS[0].chave, tipo: 'uso_consumo', detalhe: 'material', itens: {}, cfop_planilha: null, origem: 'confirmado', confirmado_em: '2026-12-11T10:00:00Z', confirmado_por_id: null }]);
    default: return lista([]);
  }
};
// ── Contas a receber (24/12/2026), dados de exemplo ──
const contaR = (o = {}) => { const n = ++seq; return {
  id: 'rec-' + n, numero: 'TR-' + String(n).padStart(5, '0'), empresa: 'ACN', origem: 'nota_parcela', chave: 'R' + n, parcela_n: 1, parcela_numero: '001', parcelas_total: 1, cliente_id: null,
  cliente_nome: 'PREFEITURA DE EXEMPLO', cliente_doc: '11222333000181', entre_empresas: false, nota_numero: 1600 + n, nota_serie: 1, nota_de_servico: false, emissao_dia: '2026-12-02', descricao: null,
  vencimento: '2027-01-15', vencimento_a_confirmar: false, valor: 100, valor_a_confirmar: false, situacao: 'aberto', antes_do_inicio: false, onde: 'carteira', conta_id: null, antecipado_em: null,
  antecipacao_taxa: null, antecipacao_liquido: null, nota_cancelada_com_recebimento: false, cancelado_motivo: null, cancelado_origem: null, recebido: 0, retido: 0, desconto: 0, juros: 0,
  atualizado_em: '2026-12-14T10:00:00.1234' + n + '+00:00', historico: null, baixas: null, orgao: false, aceite_dia: null, liquidacao_dia: null, bordero_id: null, bordero: null, bordero_situacao: null, ...o }; };
const RECEBER = [
  contaR({ cliente_nome: 'SECRETARIA DE SAÚDE DE EXEMPLO', cliente_doc: '55666777000188', orgao: true, emissao_dia: '2026-11-25', vencimento: '2026-12-25', vencimento_a_confirmar: true, valor: 18500 }),
  contaR({ cliente_nome: 'ÓRGÃO ESTADUAL MODELO', cliente_doc: '22333444000172', vencimento: null, vencimento_a_confirmar: true, origem: 'nota_sem_parcela', parcela_n: 0, parcela_numero: null, valor: 42000 }),
  contaR({ cliente_nome: 'CONSÓRCIO INTERMUNICIPAL EXEMPLO', cliente_doc: '33444555000163', empresa: 'DETECH', vencimento: '2026-12-18', valor: 7350 }),
  contaR({ cliente_nome: 'PREFEITURA DE EXEMPLO', orgao: true, aceite_dia: '2026-12-04', liquidacao_dia: '2026-12-08', parcelas_total: 2, vencimento: '2027-01-03', valor: 24000, recebido: 12000, retido: 1404 }),
  contaR({ cliente_nome: 'TRANSPORTES EXEMPLO LTDA', cliente_doc: '44555666000154', vencimento: '2027-02-02', valor: 9800, onde: 'antecipado', conta_id: 'C-ACN1', antecipado_em: '2026-12-10', antecipacao_taxa: 245, antecipacao_liquido: 9555, bordero_id: 'bo1', bordero: 'BA-00001', bordero_situacao: 'creditado' }),
  contaR({ cliente_nome: 'LOGÍSTICA MODELO LTDA', cliente_doc: '66777888000199', vencimento: '2027-01-25', valor: 12600, bordero_id: 'bo2', bordero: 'BA-00002', bordero_situacao: 'montado' }),
  contaR({ cliente_nome: 'CONSTRUTORA EXEMPLO S.A.', cliente_doc: '77888999000100', vencimento: '2027-01-20', valor: 15000 }),
];
// ── Borderôs de antecipação (R3), dados de exemplo ──
const BO = (id, numero, o) => ({ id, numero, empresa: 'ACN', conta_id: 'C-ACN1', situacao: 'montado', observacao: null, creditado_dia: null, bruto: null, liquido: null, cancelado_motivo: null, criado_em: '2026-12-14T12:00:00Z', por: 'Marina Exemplo', atualizado_em: '2026-12-14T12:00:00.5+00:00', qtd: 1, a_creditar: null, historico: null, ...o });
const REC_BORDEROS = [BO('bo2', 'BA-00002', { a_creditar: 12600 }), BO('bo1', 'BA-00001', { situacao: 'creditado', creditado_dia: '2026-12-10', bruto: 9800, liquido: 9555, criado_em: '2026-12-09T12:00:00Z' })];
const itemDe = (t, o = {}) => ({ titulo_id: t.id, numero: t.numero, cliente_nome: t.cliente_nome, cliente_doc: t.cliente_doc, nota_numero: t.nota_numero, nota_de_servico: false, parcela_n: t.parcela_n, parcelas_total: t.parcelas_total, chave: '4'.repeat(44), vencimento: t.vencimento, situacao: 'aberto', onde: t.onde, neste: true, saldo: t.valor, bruto: null, liquido: null, ...o });
const contaDe = (nome) => RECEBER.find(t => t.cliente_nome === nome);
const REC_BO_ITENS = { bo1: [itemDe(contaDe('TRANSPORTES EXEMPLO LTDA'), { bruto: 9800, liquido: 9555 })], bo2: [itemDe(contaDe('LOGÍSTICA MODELO LTDA'))] };
const REC_BO_HIST = { bo1: [{ em: '2026-12-09T12:00:00Z', por: 'Marina Exemplo', texto: 'Borderô montado.' }, { em: '2026-12-10T15:00:00Z', por: 'Marina Exemplo', texto: 'Creditado em 10/12/2026: caiu R$ 9555,00, custo R$ 245,00.' }], bo2: [{ em: '2026-12-14T12:00:00Z', por: 'Marina Exemplo', texto: 'Borderô montado.' }] };
const REC_HIST = [{ em: '2026-12-02T12:00:00Z', por: 'Sistema', acao: 'criado', texto: 'Nasceu da parcela 001 da nota 1604.' }, { em: '2026-12-09T14:00:00Z', por: 'Marina Exemplo', acao: 'recebido', texto: 'Recebido R$ 12.000,00 (retido R$ 1.404,00).' }];
const REC_BAIXAS = [{ id: 'bx1', dia: '2026-12-09', conta_id: 'C-ACN1', recebido: 12000, retido: 1404, desconto: 0, juros: 0, observacao: 'imposto retido na fonte', por: 'Marina Exemplo', estornada_em: null, estorno_motivo: null, comprovante: 'privado:contas-a-receber/rec-4/comprovante.pdf', comprovante_nome: 'comprovante-banco.pdf' }];
const REC_PRAZOS = [{ documento: '11222333000181', cliente_nome: 'PREFEITURA DE EXEMPLO', prazo_dias: 30, sobrepoe_nota: true, orgao_publico: true }, { documento: '22333444000172', cliente_nome: 'ÓRGÃO ESTADUAL MODELO', prazo_dias: 45, sobrepoe_nota: true, orgao_publico: true }, { documento: '55666777000188', cliente_nome: 'SECRETARIA DE SAÚDE DE EXEMPLO', prazo_dias: 30, sobrepoe_nota: true, orgao_publico: true }];
const REC_MEDIAS = [{ documento: '11222333000181', cliente_nome: 'PREFEITURA DE EXEMPLO', contas: 6, dias_emissao: 52, dias_aceite: 38 }, { documento: '44555666000154', cliente_nome: 'TRANSPORTES EXEMPLO LTDA', contas: 3, dias_emissao: 29, dias_aceite: null }];
const REC_SEM_XML = { total: 3, linhas: [{ empresa: 'ACN', numero: 1612, servico: false, dia: '2026-12-10', ops: 'A0000.2612/01' }] };

// ── Locação de rádios nas contas a receber (L3, 27/12/2026), dados de exemplo ──
let COM_LOCACAO = false;
const CONTA_LOC = { id: 'rec-loc', numero: 'TR-00090', empresa: 'ACN', origem: 'locacao', chave: null, parcela_n: 1, parcela_numero: null, parcelas_total: null, cliente_id: null,
  cliente_nome: 'SHOPPING DE DEMONSTRAÇÃO', cliente_doc: '88999000000111', entre_empresas: false, nota_numero: null, nota_serie: null, nota_de_servico: false, emissao_dia: '2026-12-01', descricao: 'Locação de rádios LC-0001 · 11/2026',
  vencimento: '2026-12-20', vencimento_a_confirmar: false, valor: 300, valor_a_confirmar: false, situacao: 'aberto', antes_do_inicio: false, onde: 'carteira', conta_id: null, antecipado_em: null,
  antecipacao_taxa: null, antecipacao_liquido: null, nota_cancelada_com_recebimento: false, cancelado_motivo: null, cancelado_origem: null, recebido: 0, retido: 0, desconto: 0, juros: 0,
  atualizado_em: '2026-12-01T09:00:00+00:00', historico: null, baixas: null, orgao: false, aceite_dia: null, liquidacao_dia: null, bordero_id: null, bordero: null, bordero_situacao: null };
const COBRANCA_LOC = { id: 'k1', receber_id: 'rec-loc', contrato_id: '00000000-0000-4000-8000-000000000001', contrato: 'LC-0001', competencia: '2026-11-01', valor: 300, valor_de_hoje: 263.33, conferir: true,
  detalhe: { dias_no_mes: 30, precos: [{ valor: 100, modo: 'por_radio', de: '2026-11-01', ate: '2026-11-30', unidades: 90 }],
    radios: [1, 2, 3].map(n => ({ serie: 'RD-' + (1000 + n), modelo: 'Rádio portátil de exemplo', dias: 30, de: '2026-11-01', ate: '2026-11-30' })) } };
const SEM_PRECO_LOC = [{ contrato_id: '00000000-0000-4000-8000-000000000003', contrato: 'LC-0003', cliente_nome: 'EVENTOS DE DEMONSTRAÇÃO', empresa: 'DETECH', preco_modo: 'por_radio', inicio: '2026-11-01', sem_preco: ['11/2026'], a_gerar: [] }];

// ── Fluxo de caixa (R4, 24/12/2026), dados de exemplo ──
const opF = (o) => ({ id: o.opl, status_geral: 'Em Produção', fluxo_entrega: null, tipo_projeto: null, data_prevista_entrega: null, data_emissao_nf: null, empresa: 'ACN', cliente_doc: '', entre_empresas: false, valor_total: 0, valor_mao_de_obra: null, frete_cobrado: null, notas: [], ...o });
const FLUXO = {
  hoje: HOJE, inicio: '2026-12-01', config: { prazo_padrao_dias: 30, atualizado_por: null },
  contas: CONTAS.map(c => ({ id: c.id, empresa: c.empresa, apelido: c.apelido, ativo: c.ativo })),
  saldos: [{ conta_id: 'C-ACN1', dia: '2026-12-13', saldo: 38500, observacao: null, por: 'Marina Exemplo' }, { conta_id: 'C-ACN2', dia: '2026-12-13', saldo: 12200, observacao: null, por: 'Marina Exemplo' }, { conta_id: 'C-DET', dia: '2026-12-14', saldo: 8400, observacao: null, por: 'Marina Exemplo' }],
  extratos: [], movimentos: [{ conta_id: 'C-ACN1', dia: '2026-12-14', valor: -1240 }],
  notas_licitacao: [], empenhos: [{ id: 'e1', empresa: 'ACN', numero_ne: '2026NE000123', orgao: 'SECRETARIA DE SAÚDE DE EXEMPLO', instrumento_id: 'i1', instrumento: 'ATA 12/2026', data_limite: '2027-01-12', falta: 6300, sem_preco: 0, licitacao_com_op: false }],
  ops: [opF({ opl: 'A0001.2612', data_prevista_entrega: '2027-01-08', valor_total: 14800, cliente_nome: 'CONSTRUTORA EXEMPLO S.A.' }),
    opF({ opl: 'D0002.2612', empresa: 'DETECH', data_prevista_entrega: '2027-02-05', valor_total: 9100, cliente_nome: 'CONSÓRCIO INTERMUNICIPAL EXEMPLO' }),
    opF({ opl: 'A0003.2612', data_prevista_entrega: '2026-12-04', valor_total: 3200, cliente_nome: 'TRANSPORTES EXEMPLO LTDA' }),
    opF({ opl: 'A0004.2612', status_geral: 'Faturado', data_emissao_nf: '2026-12-09', valor_total: 5600, cliente_nome: 'LOGÍSTICA MODELO LTDA', notas: [{ num: 1612, servico: false, coberta: false }] })],
};

// o contador das abas é um HEAD (contagem): a resposta vem no cabeçalho content-range
const contagem = (url) => (/\/rest\/v1\/financeiro_titulos\?/.test(url) ? 2 : /\/rest\/v1\/financeiro_receber\?/.test(url) ? 1 : /\/rest\/v1\/terceiros_pagamentos\?/.test(url) ? 2 : 0);
const simularComContagem = (url, req) => (req.method() === 'HEAD' ? { status: 200, body: null, headers: { 'content-range': '*/' + contagem(url), 'Access-Control-Expose-Headers': 'content-range' } } : simular(url, req));

// ───────────────────────────── ajudantes de tela ─────────────────────────────
const clicarTexto = (page, sel, texto, exato = false) => page.evaluate((s, t, ex) => {
  const els = [...document.querySelectorAll(s)].filter(e => { const x = e.textContent.replace(/\s+/g, ' ').trim(); return ex ? x === t : x.startsWith(t); });
  if (!els.length) return false; els[0].click(); return true;
}, sel, texto, exato);
const escrever = async (page, seletor, valor) => { await page.focus(seletor); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); if (valor) await page.type(seletor, valor); };
const limparTela = (page) => page.evaluate(() => {
  document.querySelectorAll('body *').forEach(e => { const c = getComputedStyle(e); if (c.position === 'fixed' && e.offsetWidth > 0 && e.offsetWidth < 120 && e.offsetHeight < 120 && !e.closest('.modal-overlay')) e.style.visibility = 'hidden'; });
  document.querySelectorAll('.acn-toast').forEach(e => { e.style.display = 'none'; });
});
const salvar = async (page, nome, { el = '.acn-main', altura = 0 } = {}) => {
  await limparTela(page);
  await espera(250);
  const h = await page.$(el);
  if (!h) throw new Error('não achei ' + el + ' para ' + nome);
  const arq = path.join(SAIDA, nome + '.jpg');
  if (el === '.acn-main') {
    const c = await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }, el);
    await page.screenshot({ path: arq, type: 'jpeg', quality: 84, clip: { ...c, height: altura ? Math.min(altura, c.height) : c.height } });
  } else await h.screenshot({ path: arq, type: 'jpeg', quality: 84 });
  console.log('foto', nome);
};
// a janela (modal) aberta por cima: a última da lista
const ultimaJanela = async (page) => page.evaluate(() => {
  const l = [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p, .modal-box')];
  l.forEach(e => e.removeAttribute('data-foto'));
  const j = l[l.length - 1]; if (!j) return false;
  j.setAttribute('data-foto', '1'); return true;
});
const salvarJanela = async (page, nome) => { if (!(await ultimaJanela(page))) throw new Error('janela não aberta para ' + nome); await salvar(page, nome, { el: '[data-foto="1"]' }); };
const ir = async (page, hash) => { await page.goto(BASE + hash, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(2500); };
const fecharJanelas = async (page) => { for (let i = 0; i < 4; i++) { const f = await page.evaluate(() => { const l = [...document.querySelectorAll('.acn-fcad-box, .acn-fcad-box-p, .modal-box')]; const c = l[l.length - 1]; const b = c && (c.querySelector('button[aria-label="Fechar"]') || [...c.querySelectorAll('button')].find(x => /^(fechar|cancelar|voltar)$/i.test(x.innerText.trim()))); if (b) { b.click(); return true; } return false; }); if (!f) break; await espera(350); } };
// 26/12/2026: as contas a pagar abrem em Lista; o título aparece ao lado
const abrirTitulo = async (page, nome) => { const ok = await page.evaluate((n) => { const b = [...document.querySelectorAll('.acn-vn-item-abrir')].find(x => x.innerText.includes(n)); if (b) b.click(); return !!b; }, nome); if (!ok) throw new Error('título não achado: ' + nome); await espera(1200); };
const marcarTitulos = (page, nomes) => page.evaluate((l) => l.forEach(n => { const li = [...document.querySelectorAll('.acn-vn-item')].find(x => x.innerText.includes(n)); const c = li && li.querySelector('input[type=checkbox]'); if (!c) throw new Error('sem caixa: ' + n); if (!c.checked) c.click(); }), nomes);
const LISTA_DOS_TITULOS = '.acn-cap-aba .acn-vn-item';

(async () => {
  const ctx = await abrir({ largura: 1366, altura: 900, usuario: EU, simular: simularComContagem, visaoDosCadastros: 'lista' });
  const { page, gravacoes, falhasDePagina } = ctx;
  try {
    if (quer('contas')) {
      await ir(page, '#/financeiro/contas-a-pagar');
      await page.waitForSelector(LISTA_DOS_TITULOS, { timeout: 30000 }); await espera(800);
      await salvar(page, '03-contas-a-pagar');

      // título com o quadro Pagamento
      await abrirTitulo(page, 'PARAFUSOS EXEMPLO'); await salvar(page, '04-titulo');
      await clicarTexto(page, '.acn-vn-detalhe button', 'Programar o pagamento'); await espera(800);
      await page.evaluate(() => { const i = document.querySelector('.acn-fcad-box input[type=date], .acn-fcad-box-p input[type=date]'); if (i) { const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(i, '2026-12-15'); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); } });
      await page.evaluate(() => { const s = [...document.querySelectorAll('select')].pop(); if (s && s.options.length > 1) { s.value = s.options[1].value; s.dispatchEvent(new Event('change', { bubbles: true })); } });
      await espera(400); await salvarJanela(page, '05-programar');
      await fecharJanelas(page);

      // aprovar em lote
      await marcarTitulos(page, ['AÇOS MODELO', 'BORRACHAS EXEMPLO', 'LUVAS E EPI']);
      await espera(500); await salvar(page, '06-aprovar-lote');

      // travado
      await ir(page, '#/financeiro/contas-a-pagar');
      await page.waitForSelector(LISTA_DOS_TITULOS, { timeout: 30000 }); await espera(600);
      await abrirTitulo(page, 'CHICOTES MODELO'); await salvar(page, '07-travado');

      // dar baixa, com o comprovante escolhido (nada é enviado: a escolha do arquivo não grava)
      await abrirTitulo(page, 'CABOS EXEMPLO');
      await clicarTexto(page, '.acn-vn-detalhe button', 'Dar baixa'); await espera(800);
      const pdf = path.join(os.tmpdir(), 'comprovante-exemplo.pdf');
      fs.writeFileSync(pdf, '%PDF-1.4\n%%EOF\n');
      const arquivo = await page.$('.acn-fcad-box input[type=file], .acn-fcad-box-p input[type=file]');
      if (arquivo) await arquivo.uploadFile(pdf);
      await espera(600); await salvarJanela(page, '08-baixa'); await fecharJanelas(page);

      // dar baixa em vários de uma vez (só abre a janela: nada é gravado)
      await ir(page, '#/financeiro/contas-a-pagar');
      await page.waitForSelector(LISTA_DOS_TITULOS, { timeout: 30000 }); await espera(600);
      await marcarTitulos(page, ['CABOS EXEMPLO', 'FERRAGENS EXEMPLO']);
      await espera(500); await clicarTexto(page, '.acn-main button', 'Dar baixa em 2'); await espera(1000);
      await page.evaluate(() => { const s = document.querySelector('#cap-lote-conta-ACN'); if (s && !s.value && s.options.length > 1) { s.value = s.options[1].value; s.dispatchEvent(new Event('change', { bubbles: true })); } });
      await espera(600); await salvarJanela(page, '22-baixa-varios'); await fecharJanelas(page);

      // registrar o que já foi pago fora do sistema (só abre a janela: nada é gravado)
      await ir(page, '#/financeiro/contas-a-pagar');
      await page.waitForSelector(LISTA_DOS_TITULOS, { timeout: 30000 }); await espera(600);
      await marcarTitulos(page, ['PARAFUSOS EXEMPLO', 'ELÉTRICA MODELO']);
      await espera(500); await clicarTexto(page, '[data-barra-de-aprovacao] button', 'Registrar 2'); await espera(900);
      await page.evaluate(() => { const s = document.querySelector('#cap-ja-conta-ACN'); if (s && !s.value && s.options.length > 1) { s.value = s.options[1].value; s.dispatchEvent(new Event('change', { bubbles: true })); } });
      await escrever(page, '#cap-ja-motivo', 'Pagos pelo banco antes de o sistema entrar em uso'); await espera(500);
      await salvarJanela(page, '21-ja-pago'); await fecharJanelas(page);

      // conta sem nota com rateio
      await clicarTexto(page, '.acn-main button', 'Lançar conta a pagar'); await espera(900);
      await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-fcad-box button, .acn-fcad-box-p button')].find(x => x.innerText.trim() === 'ACN'); if (b) b.click(); });
      const campos = await page.evaluate(() => [...document.querySelectorAll('.acn-fcad-box input, .acn-fcad-box-p input')].map(i => i.id));
      console.log('campos da conta:', campos.join(', '));
      const poe = async (id, valor) => { if (id && campos.includes(id)) await escrever(page, '#' + id, valor); };
      await poe('cav-credor', 'IMOBILIÁRIA EXEMPLO'); await poe('cav-desc', 'Aluguel do galpão (exemplo)'); await poe('cav-valor', '4500');
      await page.evaluate(() => { const d = [...document.querySelectorAll('.acn-fcad-box input[type=date], .acn-fcad-box-p input[type=date]')][0]; if (d) { const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(d, '2026-12-28'); d.dispatchEvent(new Event('input', { bubbles: true })); d.dispatchEvent(new Event('change', { bubbles: true })); } });
      await clicarTexto(page, '.acn-fcad-box button, .acn-fcad-box-p button', 'Dividir entre centros'); await espera(400);
      await page.evaluate(() => { const sels = [...document.querySelectorAll('.acn-fcad-box select, .acn-fcad-box-p select')].filter(s => [...s.options].some(o => /ADMINISTRATIVO/.test(o.textContent))); const alvos = ['ADMINISTRATIVO', 'PRODUÇÃO']; sels.slice(0, 2).forEach((s, i) => { const o = [...s.options].find(x => x.textContent.includes(alvos[i])); if (o) { s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); } }); });
      await espera(300);
      await clicarTexto(page, '.acn-fcad-box button, .acn-fcad-box-p button', 'Dividir igual'); await espera(500);
      await page.keyboard.press('Tab'); await page.evaluate(() => document.activeElement?.blur()); await espera(300);
      await salvarJanela(page, '09-conta-sem-nota'); await fecharJanelas(page);
      await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-dialogo-btn')].pop(); if (b) b.click(); }); await espera(400);

      // contas fixas
      await ir(page, '#/financeiro/contas-a-pagar');
      await page.waitForSelector(LISTA_DOS_TITULOS, { timeout: 30000 }); await espera(600);
      await clicarTexto(page, '.acn-main button', 'Contas fixas'); await espera(1200);
      await salvarJanela(page, '10-contas-fixas'); await fecharJanelas(page);

      // previsão
      await ir(page, '#/financeiro/contas-a-pagar?visao=previsao');
      await espera(1000); await salvar(page, '11-previsao', { altura: 880 });

      // notas de serviço esperando
      await ir(page, '#/financeiro/contas-a-pagar?visao=servicos');
      await page.waitForSelector('.acn-cap-aba .acn-vn-item', { timeout: 30000 }); await espera(800); await page.evaluate(() => document.querySelector('.acn-vn-item-abrir').click()); await espera(700); await salvar(page, '35-notas-de-servico');
    }

    if (quer('locacao')) {
      COM_LOCACAO = true;
      await ir(page, '#/financeiro/contas-a-receber');
      await page.waitForSelector(LISTA_DOS_TITULOS, { timeout: 30000 }); await espera(800);
      await page.setViewport({ width: 1366, height: 1100 }); await espera(400);
      await abrirTitulo(page, 'Locação de rádios'); await salvar(page, '39-conta-de-locacao'); await page.setViewport({ width: 1366, height: 900 });
      COM_LOCACAO = false;
    }

    if (quer('receber')) {
      const abrirConta = nome => abrirTitulo(page, nome);   // 26/12/2026: a conta abre ao lado da lista
      await ir(page, '#/financeiro/contas-a-receber');
      await page.waitForSelector(LISTA_DOS_TITULOS, { timeout: 30000 }); await espera(800);
      await salvar(page, '23-contas-a-receber');
      await page.setViewport({ width: 1366, height: 1050 }); await espera(400);
      await abrirConta('24.000,00'); await salvar(page, '24-conta-a-receber'); await page.setViewport({ width: 1366, height: 900 }); await espera(400);
      await clicarTexto(page, '.acn-vn-detalhe button', 'Registrar recebimento'); await espera(700);
      await page.evaluate(() => { const sel = document.querySelector('#crc-conta'); if (sel && !sel.value) { sel.value = sel.options[1].value; sel.dispatchEvent(new Event('change', { bubbles: true })); } });
      await escrever(page, '#crc-recebido', '9428'); await escrever(page, '#crc-retido', '1168'); await espera(500);
      await salvarJanela(page, '25-registrar-recebimento'); await fecharJanelas(page);
      await ir(page, '#/financeiro/contas-a-receber');
      await page.waitForSelector(LISTA_DOS_TITULOS, { timeout: 30000 }); await espera(600);
      await clicarTexto(page, '.acn-main button', 'Prazos dos clientes'); await espera(800);
      await salvarJanela(page, '26-prazos-dos-clientes'); await fecharJanelas(page);
      await abrirConta('18.500,00'); await clicarTexto(page, '.acn-vn-detalhe button', 'Anotar o aceite'); await espera(700);
      await salvarJanela(page, '27-anotar-aceite'); await fecharJanelas(page);

      // borderô: montar (só abre e marca; nada é gravado)
      await clicarTexto(page, '.acn-main button', 'Borderôs'); await espera(900);
      await clicarTexto(page, '.acn-fcad-box button', 'Novo borderô'); await espera(600);
      await clicarTexto(page, '.acn-fcad-box button', 'ACN', true); await espera(600);
      await page.evaluate(() => { const s = document.querySelector('#crb-conta'); if (s && !s.value && s.options.length > 1) { s.value = s.options[1].value; s.dispatchEvent(new Event('change', { bubbles: true })); } });
      await espera(300); await page.click('input[aria-label="Marcar todas"]'); await espera(500);
      await salvarJanela(page, '28-montar-bordero'); await fecharJanelas(page);
      // confirmar o crédito
      await clicarTexto(page, '.acn-main button', 'Borderôs'); await espera(900);
      await page.evaluate(() => document.querySelector('tr[data-bordero="BA-00002"] button').click()); await espera(900);
      await clicarTexto(page, '.acn-fcad-box button', 'Confirmar o crédito'); await espera(600);
      await escrever(page, '#crb-liquido', '12285'); await espera(400);
      await salvarJanela(page, '29-confirmar-credito'); await fecharJanelas(page);
      // o creditado, com o custo
      await clicarTexto(page, '.acn-main button', 'Borderôs'); await espera(900);
      await page.evaluate(() => document.querySelector('tr[data-bordero="BA-00001"] button').click()); await espera(900);
      await salvarJanela(page, '30-bordero-creditado'); await fecharJanelas(page);
    }

    if (quer('fluxo')) {
      await ir(page, '#/financeiro/fluxo-de-caixa');
      await page.waitForSelector('.acn-flx .acn-vn-item-abrir', { timeout: 30000 }); await espera(900);
      // em Lista, com o primeiro período que tem lançamentos aberto ao lado
      await page.evaluate(() => [...document.querySelectorAll('.acn-vn-item-abrir[data-id^="p:"]')].find(b => !/nada entra/.test(b.innerText)).click()); await espera(600);
      await page.setViewport({ width: 1366, height: 1050 }); await espera(500);
      await salvar(page, '31-fluxo-de-caixa', { altura: 980 });
      await clicarTexto(page, '.acn-main button', 'Saldo das contas e prazo'); await espera(800);
      await salvarJanela(page, '32-saldo-das-contas'); await fecharJanelas(page);
      await page.evaluate(() => document.querySelector('.acn-vn-item-abrir[data-id^="f:"]').click()); await espera(700);
      await salvar(page, '33-fora-do-saldo', { el: '.acn-vn-detalhe' });
      await page.setViewport({ width: 1366, height: 900 }); await espera(400);
    }

    if (quer('empresa')) {
      await ir(page, '#/financeiro/por-empresa');
      await page.waitForSelector('[data-visao-por-empresa] tr[data-mes-vpe]', { timeout: 30000 }); await espera(900);
      await page.setViewport({ width: 1366, height: 1200 }); await espera(400);
      await page.evaluate(() => [...document.querySelectorAll('[data-visao-por-empresa] button.acn-vpe-abrir')].slice(0, 2).forEach(b => b.click())); await espera(600);
      await salvar(page, '36-por-empresa', { el: '[data-visao-por-empresa]' });
      await page.setViewport({ width: 1366, height: 900 }); await espera(300);
    }

    if (quer('pendencias')) {
      await ir(page, '#/financeiro/pendencias'); await espera(1200);
      await page.setViewport({ width: 1366, height: 1300 }); await espera(500);
      await salvar(page, '12-pendencias', { altura: 1180 });
      await page.setViewport({ width: 1366, height: 900 }); await espera(300);
      await ir(page, '#/financeiro'); await espera(1500);
      await salvar(page, '01-abas', { altura: 330 });
    }

    if (quer('terceiros')) {
      await ir(page, '#/financeiro/pagamentos'); await page.waitForSelector('.acn-terc-quadro', { timeout: 30000 }); await espera(1000);
      await salvar(page, '13-terceiros', { altura: 760 });
      await page.evaluate(() => document.querySelector('.acn-terc-card[data-pagamento="pg-903"]')?.click()); await page.waitForSelector('.acn-pgt-jan', { timeout: 10000 }); await espera(600);
      await clicarTexto(page, '.acn-pgt-jan button', 'Aceitar'); await espera(700);
      await page.evaluate(() => { const b = [...document.querySelectorAll('button')].filter(x => x.innerText.trim() === 'ACN').pop(); if (b) b.click(); }); await espera(300);
      await salvarJanela(page, '14-aceitar'); await fecharJanelas(page);
    }

    if (quer('conciliacao')) {
      await ir(page, '#/financeiro/conciliacao'); await espera(2000);
      await salvar(page, '15-conciliacao', { altura: 760 });
      await abrirTitulo(page, 'PARAFUSOS EXEMPLO');
      await espera(900); await salvar(page, '16-conciliar', { altura: 820 });
      await ir(page, '#/financeiro/conciliacao'); await espera(1500);
      await clicarTexto(page, '.acn-main button', 'Contas bancárias'); await espera(900);
      await clicarTexto(page, '.modal-box button', 'Cadastrar conta'); await espera(600);
      await page.evaluate(() => { const b = [...document.querySelectorAll('button')].filter(x => x.innerText.trim() === 'ACN').pop(); if (b) b.click(); });
      const ids = await page.evaluate(() => [...document.querySelectorAll('.modal-box input')].map(i => i.id || i.getAttribute('aria-label')));
      console.log('campos da conta bancária:', ids.join(', '));
      const janelaInputs = '.modal-box input:not([type=checkbox]):not([type=date])';
      const textos = ['Banco do Exemplo ACN', 'BANCO DO EXEMPLO', '000', '0001', '12345-6'];
      await page.evaluate((s, t) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; [...document.querySelectorAll(s)].slice(0, t.length).forEach((e, i) => { set.call(e, t[i]); e.dispatchEvent(new Event('input', { bubbles: true })); }); }, janelaInputs, textos);
      await espera(500); await salvarJanela(page, '02-conta-bancaria'); await fecharJanelas(page);
    }

    if (quer('centros')) {
      await ir(page, '#/financeiro?mes=12&ano=2026'); await espera(2500);
      await salvar(page, '17-centros', { altura: 900 });
    }

    if (quer('notas')) {
      await ir(page, '#/financeiro/entrada'); await page.waitForSelector('.acn-fis-entrada .acn-vn-item', { timeout: 30000 }); await espera(1500);
      await salvar(page, '18-notas', { altura: 820 });
    }

    if (quer('demandas')) {
      await ir(page, '#/financeiro/demandas'); await espera(2000);
      await salvar(page, '19-demandas', { altura: 700 });
    }

    if (quer('tarefas')) {
      await ir(page, '#/financeiro/kanban'); await espera(2000);
      await salvar(page, '20-tarefas', { altura: 700 });
    }

    if (quer('cartoes')) {   // 26/12/2026: Cartões e Mercado Livre, com os mesmos dados inventados do teste do visual novo
      const banco = require(REPO + '/ferramentas/visual_novo/cartoes_dados_inventados.cjs').criar();
      const outro = await abrir({ largura: 1366, altura: 900, usuario: EU, simular: (u, r) => banco.ler(u, r) || simularComContagem(u, r), visaoDosCadastros: 'lista' });
      try {
        await ir(outro.page, '#/financeiro/cartoes'); await outro.page.waitForSelector('.acn-cart .acn-vn-item', { timeout: 30000 }); await abrirTitulo(outro.page, 'Compras Inventado'); await salvar(outro.page, '37-cartoes');
        await ir(outro.page, '#/financeiro/mercado-livre'); await outro.page.waitForSelector('.acn-ml .acn-vn-item', { timeout: 30000 }); await abrirTitulo(outro.page, 'PC-90007'); await salvar(outro.page, '38-mercado-livre');
      } finally { await outro.browser.close(); }
    }
  } finally {
    const escritas = gravacoes.filter(g => !/ver_como_encerrar|audit_log/.test(g.url));
    if (escritas.length) console.log('GRAVAÇÕES QUE SERIAM FEITAS (bloqueadas):', escritas.map(g => g.url).join('\n'));
    if (falhasDePagina.length) console.log('erros de página:', falhasDePagina.slice(0, 5).join(' | '));
    await ctx.browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
