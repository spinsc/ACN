// Dados INVENTADOS das Contas a pagar (etapa 20 do visual novo): títulos de cada origem e etapa, a previsão dos pedidos e a fila das notas de serviço.
// `criar()` devolve um banco de mentira que guarda o que a tela grava: { ler, gravar, gravacoes, lidas, titulos, falha }. Os dias são contados de HOJE, um dia fixo.
const HOJE = '2026-12-10';
const outro = (n) => new Date(Date.parse(HOJE + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const certo = (body) => ({ status: 200, body });
const recusa = (message, code) => ({ status: 400, body: { message, code } });
const conta = (id, empresa, apelido) => ({ id, empresa, apelido, banco_codigo: '000', banco_nome: 'BANCO INVENTADO', agencia: '1', conta: '1', tipo: 'corrente', chave_pix: null, observacao: null, ativo: true });
const CONTAS = [conta('C-ACN1', 'ACN', 'Banco A inventado'), conta('C-ACN2', 'ACN', 'Banco B inventado'), conta('C-DET', 'DETECH', 'Banco C inventado')];
const CENTROS = [['cc-adm', 'ADM-001', 'ADMINISTRATIVO INVENTADO'], ['cc-prod', 'PROD-001', 'PRODUCAO INVENTADA']].map(([id, codigo, nome]) => ({ id, codigo, nome, parent_id: null, ativo: true, recebe_lancamento: true, vigencia_inicio: null, vigencia_fim: null, empresa: null }));

const HISTORICO = [{ em: '2026-12-09T10:00:00Z', por: 'Sistema', acao: 'criado', texto: 'Nasceu da parcela 001 da nota 5001.' }];
let seq = 0;
const tit = (o) => { const n = ++seq; return {
  id: 'id-' + n, numero: 'TP-9' + String(n).padStart(4, '0'), empresa: 'ACN', origem: 'nota_parcela', chave: 'K' + n, parcela_n: 1, parcela_numero: '001', parcelas_total: 1, fornecedor_id: null, credor_nome: 'FORNECEDOR INVENTADO', credor_doc: '99999999000188',
  entre_empresas: false, nota_numero: 5000 + n, nota_serie: 1, emissao_dia: '2026-12-01', vencimento: outro(10), vencimento_a_confirmar: false, valor: 100, situacao: 'aberto', antes_do_inicio: false, criado_em: '2026-12-09T10:00:00Z',
  atualizado_em: `2026-12-09T10:00:00.${String(n).padStart(4, '0')}+00:00`, tipo_nota: 'revenda', pedidos: [], historico: null, nota: null, vencimento_original: o.vencimento ?? outro(10), ...o }; };
const programado = { programado_para: outro(8), programado_conta_id: 'C-ACN1', programado_conta: 'Banco A inventado', programado_por_id: 'U-FIN', programado_por: 'Pessoa Um' };
const aprovado = { ...programado, aprovado_em: '2026-12-10T09:00:00Z', aprovado_por: 'Gerente Inventado' };
const semNota = { parcela_n: 0, parcela_numero: null, parcelas_total: null, nota_numero: null, nota_serie: null, emissao_dia: null, tipo_nota: null };
const titulos = () => { seq = 0; return [
  tit({ credor_nome: 'ALFA PECAS INVENTADA', vencimento: outro(-5), valor: 1000, pedidos: [{ id: 'p1', numero: 'PC-90101' }] }),   // 1 vencido, com pedido
  tit({ credor_nome: 'BETA ELETRICA INVENTADA', credor_doc: '88888888000177', vencimento: HOJE, valor: 250.5 }),   // 2 hoje
  tit({ credor_nome: 'GAMA TINTAS INVENTADA', vencimento: outro(5), valor: 300, empresa: 'DETECH' }),   // 3 semana
  tit({ credor_nome: 'DELTA ACO INVENTADA', origem: 'nota_sem_parcela', parcela_n: 0, parcela_numero: null, vencimento: outro(20), vencimento_a_confirmar: true, valor: 500 }),   // 4 a confirmar
  tit({ credor_nome: 'EPSILON BORRACHAS INVENTADA', chave: 'KDUAS', parcelas_total: 2, vencimento: outro(40), valor: 400, nota_numero: 7777 }),   // 5
  tit({ credor_nome: 'EPSILON BORRACHAS INVENTADA', chave: 'KDUAS', parcela_n: 2, parcela_numero: '002', parcelas_total: 2, vencimento: outro(70), valor: 400, nota_numero: 7777 }),   // 6
  tit({ credor_nome: 'ZETA PARAFUSOS INVENTADA', ...programado, vencimento: outro(8), valor: 1200 }),   // 7 a aprovar
  tit({ credor_nome: 'ETA CABOS INVENTADA', ...aprovado, vencimento: outro(6), valor: 700 }),   // 8 aprovado
  tit({ credor_nome: 'TETA FERRAGENS INVENTADA', ...aprovado, vencimento: outro(7), valor: 150 }),   // 9 aprovado
  tit({ credor_nome: 'IOTA CHICOTES INVENTADA', ...programado, vencimento: outro(12), valor: 520, travado: true, trava: { linhas: [{ pedido_id: 'p9', numero_pedido: 'PC-90199', fornecedor: 'IOTA CHICOTES INVENTADA', diferenca_pct: 10, tolerancia_pct: 2 }], liberada: false } }),   // 10 travado
  tit({ credor_nome: 'KAPA GRAFICA INVENTADA', ...aprovado, situacao: 'pago', vencimento: outro(-2), valor: 450, pago_em: outro(-2), pago_conta_id: 'C-ACN1', pago_conta: 'Banco A inventado', valor_pago: 455.5, juros: 5.5, comprovante: 'privado:contas-a-pagar/id-11/comprovante.pdf', comprovante_nome: 'comprovante.pdf', baixa_em: '2026-12-08T15:00:00Z', baixa_por: 'Pessoa Um' }),   // 11 pago
  tit({ credor_nome: 'LAMBDA LIMPEZA INVENTADA', situacao: 'cancelado', vencimento: outro(3), valor: 90, cancelado_em: '2026-12-09T12:00:00Z', cancelado_origem: 'pessoa', cancelado_motivo: 'Cobrado em dobro.' }),   // 12 cancelado
  tit({ ...semNota, credor_nome: 'IMOBILIARIA INVENTADA', origem: 'avulso', chave: 'avulso:x1', vencimento: outro(18), valor: 3500, descricao: 'Aluguel do galpão inventado', categoria_id: 'cat-1', categoria: 'Aluguel inventado', competencia: '2026-12-01', criado_por: 'Pessoa Um',
    rateio: [{ centro_custo_id: 'cc-adm', percentual: 60, codigo: 'ADM-001', nome: 'ADMINISTRATIVO INVENTADO' }, { centro_custo_id: 'cc-prod', percentual: 40, codigo: 'PROD-001', nome: 'PRODUCAO INVENTADA' }], anexo: 'privado:contas-a-pagar/avulsos/x/boleto.pdf', anexo_nome: 'boleto.pdf' }),   // 13 conta sem nota
  tit({ ...semNota, credor_nome: 'PLOTAGEM INVENTADA', origem: 'terceiro', chave: 'terceiro:pg-1', vencimento: outro(12), valor: 640, descricao: 'Pagamento de terceiro PT-90012 · NF 77',
    pedido_terceiro: { id: 'pg-1', numero: 'PT-90012', status: 'aceito', nota_fiscal: '77', forma: 'pix', tipo: 'servico', dados_pagamento: 'chave inventada', solicitante: 'Pessoa Dois', documento: '12345678000190', servicos: [{ numero: 'TS-90901', tipo: 'Plotagem', ligacao_tipo: 'op', ligacao_rotulo: 'A9999.2612/01', valor: 640 }], observacao: null } }),   // 14 terceiro
  tit({ credor_nome: 'TRANSPORTADORA INVENTADA', origem: 'cte_sem_parcela', chave: '4'.repeat(44), parcela_n: 0, parcela_numero: null, nota_numero: 3321, vencimento: outro(14), vencimento_a_confirmar: true, valor: 235.61, tipo_nota: null,
    cte: { chave: '4'.repeat(44), numero: 3321, origem: 'CIDADE A/SC', destino: 'CIDADE B/SC', remetente: 'REMETENTE INVENTADO', destinatario: 'ACN', tomador: 'ACN', notas: ['5'.repeat(44)], so_pdf: false, valor_prestacao: 235.61, valor_receber: 235.61 } }),   // 15 frete
  tit({ ...semNota, credor_nome: 'EQUIPE INVENTADA', credor_doc: null, origem: 'viagem_verba', chave: 'viagem:vg-1', vencimento: outro(13), valor: 800, descricao: 'Verba da viagem inventada', viagem: { id: 'vg-1', titulo: 'Instalação inventada', data_saida: outro(13), status: 'provisionamento', verba_total: 800, verba_liberada_valor: 800, verba_liberada_por: 'Pessoa Um' } }),   // 16 viagem
]; };

const prev = (o) => ({ pedido_id: 'pp', numero_pedido: 'PC-0', numero_oc: 'OC-9999-0001', status_compra: 'Recebido', empresa: 'ACN', descricao: 'PECAS INVENTADAS', cotacao_id: 'cc', fornecedor: 'F', fornecedor_cadastro_id: null, cnpj: '77777777000166', valor: 100, condicao: '30 dd', situacao_entrega: 'recebida', data_recebimento: null, data_prevista: null, centro_custo: 'PRODUCAO', dispensa: null, ...o });
const previsoes = () => [
  prev({ pedido_id: 'pp1', numero_pedido: 'PC-90301', cotacao_id: 'cc1', fornecedor: 'GAMA PARAFUSOS INVENTADA', valor: 900, condicao: '28/56 dd', data_recebimento: '2026-12-05' }),
  prev({ pedido_id: 'pp2', numero_pedido: 'PC-90302', cotacao_id: 'cc2', status_compra: 'Comprado', situacao_entrega: 'aguardando', empresa: null, fornecedor: 'DELTA CHAPAS INVENTADA', valor: 300, condicao: 'a combinar', data_prevista: outro(5) }),
  prev({ pedido_id: 'pp3', numero_pedido: 'PC-90303', cotacao_id: 'cc3', empresa: 'DETECH', fornecedor: 'SIGMA LEDS INVENTADA', valor: 700, condicao: 'à vista', data_recebimento: '2026-12-03' }),
  prev({ pedido_id: 'pp4', numero_pedido: 'PC-90304', cotacao_id: 'cc4', fornecedor: 'OMEGA CARTAO INVENTADA', valor: 60, data_recebimento: '2026-12-04', dispensa: { id: 'dd-4', por: 'Pessoa Um', em: '2026-12-09T10:00:00Z', motivo: 'pago no cartão da empresa' } }),
];
const nota = (o) => ({ chave: 'S' + o.numero, situacao: 'segurada', motivo_segurada: 'O prestador já é pago por Serviços de terceiros.', motivo: null, decidido_por: null, decidido_em: null, emissao_dia: '2026-12-08', empresa: 'ACN', prestador_nome: 'PRESTADOR INVENTADO', prestador_doc: '66666666000155',
  cancelada: false, valor_servico: 640, total_retencoes: 0, valor_liquido: 640, descricao: 'Serviço inventado', conta: null, contas: [], pedidos: [], ...o });
const notas = () => [
  nota({ numero: 901, contas: [{ id: 'id-14', numero: 'TP-90014', origem: 'terceiro', valor: 640, vencimento: outro(12), situacao: 'aberto', pago_em: null, descricao: 'Plotagem', nota_numero: null }, { id: 'id-13', numero: 'TP-90013', origem: 'avulso', valor: 3500, vencimento: outro(18), situacao: 'aberto', pago_em: null, descricao: 'Aluguel', nota_numero: null }] }),
  nota({ numero: 902, prestador_nome: 'CONTADOR INVENTADO', empresa: 'DETECH', valor_servico: 1000, total_retencoes: 60, valor_liquido: 940, pedidos: [{ numero: 'PT-90020', status: 'solicitado', valor: 940 }] }),
  nota({ numero: 903, situacao: 'ligada', prestador_nome: 'LAVAGEM INVENTADA', decidido_por: 'Pessoa Um', conta: { id: 'id-14', numero: 'TP-90014', valor: 640, situacao: 'aberto' } }),
  nota({ numero: 904, situacao: 'dispensada', prestador_nome: 'CHAVEIRO INVENTADO', decidido_por: 'Pessoa Um', motivo: 'paga em dinheiro na hora', valor_liquido: 80, valor_servico: 80 }),
];
const fornecedores = () => [
  { documento: '99999999000188', nome: 'ALFA PECAS INVENTADA', contas: 3, total: 2300, com_pedido: 1, passa_pelo_compras: false, centro_custo_id: null, atualizado_em: null },
];
const PODER = { ADMIN: { admin: true, gerente: false, limite: 5000, perfis: ['Gerente administrativo'], eu_id: 'U-ADM', pagos_fora_ate: '2027-01-31' }, FINANCEIRO: { admin: false, gerente: false, limite: 5000, perfis: ['Gerente administrativo'], eu_id: 'U-FIN', pagos_fora_ate: '2027-01-31' } };

function criar({ poder = 'ADMIN' } = {}) {
  const b = { gravacoes: [], lidas: [], falha: {}, recusar: {}, titulos: titulos(), previsoes: previsoes(), notas: notas(), fornecedores: fornecedores() };
  const corpoDe = (r) => { try { return JSON.parse(r.postData() || '{}'); } catch { return {}; } };
  const ruim = { status: 500, body: { message: 'leitura recusada no teste', code: 'XX000' } };
  b.ler = (url, r) => {
    b.lidas.push(url);
    if (/rpc\/financeiro_titulos_ler/.test(url)) {
      if (b.falha.titulos) return ruim;
      const ids = corpoDe(r).p_ids, eu = PODER[poder];
      if (ids && ids.length) return b.falha.historico ? ruim : certo({ hoje: HOJE, inicio: '2026-12-01', eu, titulos: b.titulos.filter(t => ids.includes(t.id)).map(t => ({ ...t, historico: [...HISTORICO, ...(t.feitos || [])], nota: /^nota/.test(t.origem) ? { emitente_nome: t.credor_nome, natureza: 'VENDA INVENTADA', emissao_dia: '2026-12-01', so_pdf: false, valor_nf: t.valor } : null })) });
      return certo({ hoje: HOJE, inicio: '2026-12-01', eu, titulos: b.titulos });
    }
    if (/\/rest\/v1\/contas_bancarias/.test(url)) return b.falha.contas ? ruim : certo(CONTAS);
    if (/rpc\/financeiro_previsoes_ler/.test(url)) return b.falha.previsoes ? ruim : certo({ pode: true, hoje: HOJE, inicio: '2026-12-01', previsoes: b.previsoes });
    if (/rpc\/financeiro_notas_servico_ler/.test(url)) return b.falha.notas ? ruim : certo({ pode: true, hoje: HOJE, notas: b.notas });
    if (/centro_custo_fechamentos/.test(url)) return b.falha.fechamentos ? ruim : certo([]);
    if (/\/rest\/v1\/centros_custo(\?|$)/.test(url)) return certo(CENTROS);
    if (/centro_custo_categorias/.test(url)) return certo([{ id: 'cat-1', nome: 'Aluguel inventado', ativo: true }]);
    if (/rpc\/financeiro_alcada_ler/.test(url)) return certo({ pode_mudar: poder === 'ADMIN', historico: [{ id: 1, valor_limite: 5000, perfis: ['Gerente administrativo'], motivo: 'Decisão inventada', definida_em: '2026-12-10T12:00:00Z', definida_por: 'Pessoa Um' }] });
    if (/rpc\/financeiro_fornecedores_das_notas/.test(url)) return b.falha.centros ? ruim : certo({ fornecedores: b.fornecedores, centros: CENTROS.map(({ id, codigo, nome }) => ({ id, codigo, nome })) });
    if (/rpc\/financeiro_contas_fixas_ler/.test(url)) return certo({ hoje: HOJE, contas: [{ id: 'f1', numero: 'CF-901', descricao: 'Energia inventada', empresa: 'DETECH', credor_nome: 'ENERGIA INVENTADA', credor_doc: null, fornecedor_id: null, valor: 500, valor_muda: true, dia_vencimento: 20, inicio: '2026-12-01', fim: null, categoria_id: null, categoria: null, ativo: true, referente_tipo: null, referente_id: null, referente_descricao: null, rateio: [{ centro_custo_id: 'cc-prod', percentual: 100, codigo: 'PROD-001', nome: 'PRODUCAO INVENTADA' }], ultimo: null, titulos: 0, criado_em: '2026-12-01T09:00:00Z', criado_por: 'Pessoa Um', atualizado_em: '2026-12-01T09:00:00Z', historico: [] }] });
    if (/rpc\/compras_conferencia(\?|$)/.test(url)) return b.falha.conferencia ? ruim : certo({ tolerancia_pct: 2, ver_valores: true, linhas: [{ pedido_id: 'p1', numero_pedido: 'PC-90101', numero_oc: 'OC-9999-0101', status_compra: 'Recebido', empresa: 'ACN', descricao: 'PECA', cotacao_id: 'c1', fornecedor: 'ALFA PECAS INVENTADA', fornecedor_cadastro_id: 'f1', tem_cadastro: true, nf_digitada: '5001', nf_numero: 5001, data_recebimento: '2026-12-02', situacao_entrega: 'recebida', situacao: 'dentro', diferenca_pct: 0, tolerancia_pct: 2, valor_pedido: 1000, valor_nota: 1000, qtd_itens: 1, qtd_esperada: 1, qtd_nota: 1, qtd_situacao: 'igual', empresa_diferente: false, notas: [{ chave: 'K1', numero: 5001, serie: 1, emissao_dia: '2026-12-01', emitente_nome: 'ALFA PECAS INVENTADA', empresa: 'ACN', origem: 'automatica', ligada_em: '2026-12-05T10:00:00Z', ligada_por: null, cancelada: false, compartilhada: false, valor_nf: 1000 }] }] });
    if (/terceiros_pagamento_anexos/.test(url)) return certo([{ id: 'an-1', pagamento_id: 'pg-1', tipo: 'nota_fiscal', nome: 'nota-inventada.pdf', url: 'privado:terceiros/pagamentos/pg-1/nota-inventada.pdf', criado_por: 'Pessoa Dois', criado_em: '2026-12-09T10:00:00Z' }]);
    return null;
  };
  const mexe = (id, m, texto) => { const t = b.titulos.find(x => x.id === id); if (t) Object.assign(t, m, { atualizado_em: `2026-12-10T12:00:00.${String(1000 + b.gravacoes.length)}+00:00`, feitos: [...(t.feitos || []), { em: '2026-12-10T12:00:00Z', por: 'Pessoa Um', acao: 'x', texto }] }); return t; };
  b.gravar = (url, metodo, corpo) => {
    const nome = (/rpc\/(\w+)/.exec(url) || /rest\/v1\/(\w+)/.exec(url) || [])[1]; let p = {}; try { p = JSON.parse(corpo || '{}'); } catch { /* arquivo */ } p = p.p ?? p;
    if (nome) b.gravacoes.push({ nome, p }); if (/audit_log/.test(url)) return { status: 201, body: [] };
    if (b.recusar[nome]) { const x = b.recusar[nome]; delete b.recusar[nome]; return recusa(...x); }
    if (nome === 'financeiro_titulo_gravar') {
      const nova = p.acao === 'programar' ? { programado_para: p.programado_para, programado_conta_id: p.conta_id, programado_conta: CONTAS.find(c => c.id === p.conta_id)?.apelido, programado_por_id: 'U-FIN', programado_por: 'Pessoa Um' } : p.acao === 'vencimento' ? { vencimento: p.vencimento, vencimento_a_confirmar: false, ajustado_em: HOJE }
        : p.acao === 'cancelar' ? { situacao: 'cancelado', cancelado_em: '2026-12-10T12:00:00Z', cancelado_origem: 'pessoa', cancelado_motivo: p.motivo } : p.acao === 'desprogramar' ? { programado_para: null, programado_conta_id: null, programado_conta: null, aprovado_em: null, aprovado_por: null }
          : p.acao === 'liberar' ? { travado: false } : p.acao === 'reabrir' ? { situacao: 'aberto', cancelado_em: null, cancelado_origem: null } : {};
      const t = mexe(p.id, nova, `Ação ${p.acao} inventada.`); return certo({ ok: true, id: p.id, numero: t?.numero, numeros: [], compras_pagas: [], atualizado_em: t?.atualizado_em });
    }
    if (nome === 'financeiro_titulos_aprovar') { p.itens.forEach(i => mexe(i.id, { aprovado_em: '2026-12-10T12:00:00Z', aprovado_por: 'Pessoa Um' }, 'Aprovado.')); return certo({ ok: true, aprovados: p.itens.length, total: 0, itens: p.itens }); }
    if (nome === 'financeiro_previsao_dispensar') { const x = b.previsoes.find(v => (p.acao === 'voltar' ? v.dispensa?.id === p.id : v.pedido_id === p.pedido_id)); if (x) x.dispensa = p.acao === 'voltar' ? null : { id: 'dd-novo', por: 'Pessoa Um', em: '2026-12-10T12:00:00Z', motivo: p.motivo }; return certo({ ok: true, id: 'dd' }); }
    if (nome === 'financeiro_nota_servico_gravar') { const n = b.notas.find(x => x.chave === p.chave); if (n) Object.assign(n, p.acao === 'ligar' ? { situacao: 'ligada', decidido_por: 'Pessoa Um', conta: { id: p.titulo_id, numero: b.titulos.find(t => t.id === p.titulo_id)?.numero, valor: 640, situacao: 'aberto' } } : p.acao === 'dispensar' ? { situacao: 'dispensada', decidido_por: 'Pessoa Um', motivo: p.motivo } : { situacao: 'segurada', conta: null }); return certo({ ok: true, numero: n?.conta?.numero || null }); }
    if (nome === 'financeiro_centro_do_fornecedor_gravar') { const f = b.fornecedores[0]; Object.assign(f, { centro_custo_id: p.centro_custo_id ?? p.p_centro_custo_id ?? 'cc-adm', atualizado_em: '2026-12-10T12:00:00Z' }); return certo({ ok: true, contas_mudadas: 3, contas_de_mes_fechado: 0 }); }
    if (/\/storage\/v1\/object\/sign\//.test(url)) return certo({ signedURL: '/object/sign/x?token=zz' });
    return null;
  };
  return b;
}
module.exports = { criar, HOJE, simular: (() => { const b = criar(); return b.ler; })() };
