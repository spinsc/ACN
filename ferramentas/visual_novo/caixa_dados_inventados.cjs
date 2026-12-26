// Dados INVENTADOS de Financeiro › Fluxo de caixa, Por empresa, Custo por OP e Conciliação (etapa 20 do visual novo, quarta fatia): um banco de mentira que guarda o que a tela grava.
// Nenhum cliente, fornecedor, conta ou valor é real. O fluxo vive em 24/12/2026; o extrato, no mês de hoje.
const HOJE = '2026-12-24';
const certo = body => ({ status: 200, body }), recusa = (message, code) => ({ status: 400, body: { message, code } });
const doisDigitos = n => String(n).padStart(2, '0'), agora = new Date(), ANO = agora.getFullYear(), MES = doisDigitos(agora.getMonth() + 1), NO_MES = d => `${ANO}-${MES}-${doisDigitos(d)}`;
const titulo = (n, o) => ({ id: 'tp' + n, numero: 'TP-9' + String(n).padStart(4, '0'), empresa: 'ACN', origem: 'nota_parcela', chave: 'k' + n, parcela_n: 1, parcela_numero: '001', parcelas_total: 1, credor_nome: 'FORNECEDOR INVENTADO', entre_empresas: false,
  nota_numero: 500 + n, emissao_dia: '2026-12-01', vencimento: '2027-01-05', valor: 100, situacao: 'aberto', antes_do_inicio: false, atualizado_em: '2026-12-24T10:00:00+00:00', pedidos: [], ...o });
const receber = (n, o) => ({ id: 'tr' + n, numero: 'TR-9' + String(n).padStart(4, '0'), empresa: 'ACN', origem: 'nota_parcela', chave: 'r' + n, parcela_n: 1, parcela_numero: '001', parcelas_total: 1, cliente_id: null, cliente_nome: 'PREFEITURA INVENTADA',
  cliente_doc: '11222333000181', entre_empresas: false, nota_numero: 1600 + n, nota_serie: 1, nota_de_servico: false, emissao_dia: '2026-12-02', descricao: null, vencimento: '2027-01-10', vencimento_a_confirmar: false, valor: 1000, valor_a_confirmar: false,
  situacao: 'aberto', antes_do_inicio: false, onde: 'carteira', conta_id: null, antecipado_em: null, antecipacao_taxa: null, antecipacao_liquido: null, nota_cancelada_com_recebimento: false, cancelado_motivo: null, cancelado_origem: null, recebido: 0, retido: 0,
  desconto: 0, juros: 0, atualizado_em: '2026-12-24T10:00:00+00:00', historico: null, baixas: null, orgao: false, aceite_dia: null, liquidacao_dia: null, bordero_id: null, bordero: null, bordero_situacao: null, ...o });
const TITULOS = [titulo(1, { vencimento: '2026-12-29', valor: 990, credor_nome: 'ALUMINIO INVENTADO' }), titulo(2, { vencimento: '2026-12-10', valor: 300, credor_nome: 'VENCIDA INVENTADA' }), titulo(3, { vencimento: '2027-01-05', valor: 200, empresa: 'DETECH' })];
const RECEBER = [receber(1, { vencimento: '2027-01-10', valor: 5000 }), receber(2, { vencimento: '2027-01-08', valor: 70, entre_empresas: true, cliente_nome: 'DETECH (outra empresa do grupo)' }), receber(3, { vencimento: '2026-12-15', valor: 150, cliente_nome: 'CLIENTE VENCIDO INVENTADO' })];
const PREVISAO = o => ({ pedido_id: 'p1', numero_pedido: 'PC-90001', numero_oc: null, status_compra: 'Comprado', empresa: 'ACN', descricao: null, cotacao_id: 'q1', fornecedor: 'COMPRA INVENTADA', fornecedor_cadastro_id: null, cnpj: null, valor: 400, condicao: 'à vista',
  situacao_entrega: null, data_recebimento: null, data_prevista: '2027-01-04', centro_custo: null, dispensa: null, ...o });
const OP = o => ({ id: 'op1', opl: 'A9001.2612', status_geral: 'Em Produção', fluxo_entrega: null, tipo_projeto: null, data_prevista_entrega: '2027-01-15', data_emissao_nf: null, empresa: 'ACN', cliente_nome: 'CLIENTE DA VENDA', cliente_doc: '', entre_empresas: false,
  valor_total: 2000, valor_mao_de_obra: null, frete_cobrado: null, notas: [], ...o });
const FLUXO = verSaldos => ({
  hoje: HOJE, inicio: '2026-12-01', config: { prazo_padrao_dias: 30, atualizado_por: 'Pessoa Um' }, ver_saldos: verSaldos,
  contas: [{ id: 'C1', empresa: 'ACN', apelido: 'Banco A ACN', ativo: true }, { id: 'C2', empresa: 'DETECH', apelido: 'Banco B DETECH', ativo: true }],
  saldos: verSaldos ? [{ conta_id: 'C1', dia: '2026-12-18', saldo: 10000, observacao: null, por: 'Pessoa Um' }] : [], extratos: [], movimentos: verSaldos ? [{ conta_id: 'C1', dia: '2026-12-24', valor: -500 }] : [],
  notas_licitacao: [], empenhos: [], ops: [OP({}), OP({ id: 'op2', opl: 'A9002.2612', data_prevista_entrega: '2026-12-01', valor_total: 700, cliente_nome: 'ENTREGA ATRASADA' })],
});
const FOLHA = { pode: true, dia_util: 5, encargos_pct: null, atualizado_por: null, sem_salario: 1, pessoas: 25, pagamentos: [{ dia: '2027-01-07', empresa: 'ACN', total: 50000, pessoas: 24, mes: '2026-12' }] };
const banco = (id, empresa, apelido, ativo = true) => ({ id, empresa, apelido, banco_codigo: '000', banco_nome: 'BANCO INVENTADO', agencia: '1', conta: id === 'C1' ? '11111-1' : '22222-2', tipo: 'corrente', chave_pix: null, observacao: null, ativo });
const lanc = (n, o) => ({ id: 'L' + n, conta: 'Banco A ACN', conta_id: 'C1', data: NO_MES(2 + n), descricao: 'LANCAMENTO INVENTADO ' + n, valor: -100, documento: null, status: 'pendente', chave: 'k' + n, extrato_id: 'x1', vinculo_tipo: null, vinculo_id: null, vinculo_descricao: null,
  centro_custo_id: null, observacao: null, conciliado_por: null, conciliado_em: null, gerou_baixa: false, ...o });
const lancamentos = () => [
  lanc(1, { descricao: 'PAGTO ALUMINIO INVENTADO', valor: -1000, documento: '77' }), lanc(2, { descricao: 'RECEBIMENTO PREFEITURA INVENTADA', valor: 4800 }), lanc(3, { descricao: 'TARIFA INVENTADA', valor: -12.5 }),
  lanc(4, { descricao: 'DETECH FORNECEDOR INVENTADO', valor: -200, conta: 'Banco B DETECH', conta_id: 'C2' }), lanc(5, { descricao: 'CONTA ANTIGA INVENTADA', conta: 'Conta digitada', conta_id: null, valor: -33 }),
  lanc(6, { descricao: 'JA CONCILIADO INVENTADO', valor: -300, status: 'conciliado', vinculo_tipo: 'titulo', vinculo_id: 'tp9', vinculo_descricao: 'TP-90009 — OUTRO FORNECEDOR', gerou_baixa: true, conciliado_por: 'Pessoa Um', observacao: 'conferido', centro_custo_id: 'cc1' }),
  lanc(7, { descricao: 'TRANSFERENCIA INVENTADA', valor: 90, status: 'ignorado', conciliado_por: 'Pessoa Um' }), lanc(8, { descricao: 'DESPESA IGUAL INVENTADA', valor: -45 }),
];
const CENTROS = [{ id: 'cc1', codigo: 'TESTE-001', nome: 'CENTRO INVENTADO', ativo: true, parent_id: null, empresa: 'ACN' }, { id: 'cc2', codigo: 'TESTE-002', nome: 'OUTRO CENTRO', ativo: true, parent_id: null, empresa: 'DETECH' }];
const compra = (n, op, valor, status, o) => ({ id: 'pc' + n, numero_pedido: 'PC-0090' + n, numero_oc: null, descricao_material: 'Material inventado ' + n, fornecedor: 'FORNECEDOR ' + n, status_compra: status, valor_compra: null, _valor: valor, centro_custo_id: 'cc1',
  data_criacao: NO_MES(2) + 'T12:00:00Z', data_prevista_recebimento: null, vencedoras: [], vencedora_id: null, tem_divergencia: false, vinculo_tipo: 'op', vinculo_id: op, vinculo_descricao: op === 'o1' ? 'A9001.2612 — CLIENTE INVENTADO UM' : 'A9002.2612 — CLIENTE INVENTADO DOIS', itens: [], ...o });
const COMPRAS = [compra(1, 'o1', 1000, 'Comprado'), compra(2, 'o1', 250, 'Pendente', { centro_custo_id: null }), compra(3, 'o2', 600, 'Recebido', { centro_custo_id: 'cc2' })];
const opf = (n, o) => ({ id: 'o' + n, opl: `A900${n}.2612`, cliente_nome: 'CLIENTE INVENTADO ' + ['ZERO', 'UM', 'DOIS', 'TRES'][n], status_geral: 'Faturado', tipo_projeto: 'Sinalização', fluxo_entrega: null, faturamento_empresa: 'ACN', data_emissao_nf: NO_MES(3) + 'T12:00:00Z', data_nf: null,
  numero_nf: '9' + n, numero_nf_servico: null, tempo_producao_horas: 12.5, cliente_documento: null, valor_total: null, ...o });
const OPS = [opf(1, {}), opf(2, { faturamento_empresa: 'DETECH' }), opf(3, { tempo_producao_horas: null })], VALOR_DA_OP = { o1: 5000, o2: 500, o3: null };

function criar({ verSaldos = true } = {}) {
  const b = { gravacoes: [], falha: {}, verSaldos, lancs: lancamentos(), contas: [banco('C1', 'ACN', 'Banco A ACN'), banco('C2', 'DETECH', 'Banco B DETECH'), banco('C3', 'ACN', 'Conta parada', false)], demora: 0 };
  const cai = nome => (b.falha[nome] ? { status: 500, body: { message: 'falha inventada', code: 'XX000' } } : null);
  const dos = (u, coluna) => (new RegExp(coluna + '=in\\.\\(([^)]*)\\)').exec(u)?.[1] || '').split(',').map(x => x.replace(/"/g, ''));
  b.ler = url => {
    let u = url; try { u = decodeURIComponent(url.replace(/\+/g, ' ')); } catch { /* segue como veio */ }
    if (/rpc\/financeiro_fluxo_ler/.test(u)) return cai('fluxo') || certo(FLUXO(b.verSaldos));
    if (/rpc\/financeiro_folha_prevista/.test(u)) return certo(FOLHA);
    if (/rpc\/financeiro_titulos_ler/.test(u)) return cai('pagar') || certo({ titulos: TITULOS, hoje: HOJE, inicio: '2026-12-01', eu: { admin: true, gerente: false, limite: 5000, perfis: [], eu_id: 'x', pagos_fora_ate: null } });
    if (/rpc\/financeiro_receber_ler/.test(u)) return certo({ hoje: HOJE, inicio: '2026-12-01', titulos: RECEBER, prazos: [], medias: [], sem_xml: { total: 0, linhas: [] } });
    if (/rpc\/financeiro_previsoes_ler/.test(u)) return certo({ pode: true, hoje: HOJE, inicio: '2026-12-01', previsoes: [PREVISAO({}), PREVISAO({ pedido_id: 'p2', numero_pedido: 'PC-90002', empresa: null, valor: 100, data_prevista: '2027-01-06', cotacao_id: 'q2' })] });
    if (/rpc\/financeiro_contas_fixas_ler/.test(u)) return certo({ hoje: HOJE, contas: [] });
    if (!/\/rest\/v1\//.test(u)) return null;
    const t = /\/rest\/v1\/([a-z_]+)/.exec(u)[1];
    if (t === 'contas_bancarias') return cai('contas') || certo(b.contas);
    if (t === 'conciliacao_extratos') return certo([{ conta: 'Banco A ACN' }]);
    if (t === 'conciliacao_lancamentos') { if (/status=eq\.conciliado/.test(u)) return certo(b.lancs.filter(l => l.status === 'conciliado')); const de = /data=gte\.([\d-]+)/.exec(u)?.[1], ate = /data=lte\.([\d-]+)/.exec(u)?.[1], c = /[?&]conta=eq\.([^&]+)/.exec(u)?.[1]; return cai('lancamentos') || certo(b.lancs.filter(l => l.data >= de && l.data <= ate && (!c || l.conta === c)).map(l => ({ ...l }))); }
    if (t === 'centros_custo') return certo(CENTROS);
    if (t === 'centro_custo_despesas') return cai('despesas') || certo([{ id: 'd1', descricao: 'Despesa inventada', valor: 45, data: NO_MES(9), competencia: null, empresa: null, titulo_id: null, parcelado: false }]);
    if (t === 'pcp_pedidos_compra') return cai('compras') || certo(/vinculo_tipo=in/.test(u) || /tem_divergencia/.test(u) ? COMPRAS : []);
    if (t === 'pcp_pedidos_compra_valores') return certo(COMPRAS.filter(c => dos(u, 'pedido_id').includes(c.id)).map(c => ({ pedido_id: c.id, valor_compra: c._valor, vencedoras: [] })));
    if (t === 'pcp_pedidos_faturamento') return certo([{ id: 'f1', pedido_id: 'pc3', numero_pedido: 'PC-00903', numero_oc: null, fornecedor: 'FORNECEDOR 3', valor: null, data_pagamento: NO_MES(4), recebimento_confirmado_em: null, criado_em: NO_MES(3), nf_fornecedor_numero: '88' }]);
    if (t === 'pcp_pedidos_faturamento_valores') return certo([{ faturamento_id: 'f1', valor: 600 }]);
    if (t === 'oples') return cai('ops') || certo(OPS);
    if (t === 'oples_valores') return certo(OPS.filter(o => dos(u, 'op_id').includes(o.id)).map(o => ({ op_id: o.id, valor_total: VALOR_DA_OP[o.id], valor_mao_de_obra: null, valor_mao_de_obra_serralheria: null, frete_cobrado: null })));
    if (t === 'estoque_movimentos') return certo([{ vinculo_id: 'o1', item_id: 'i1', tipo: 'saida', motivo: 'kiting', quantidade: 2 }, { vinculo_id: 'o1', item_id: 'i9', tipo: 'saida', motivo: 'kiting', quantidade: 1 }]);
    if (t === 'cadastro_itens') return certo([{ id: 'i1', ipi_pct: 0, st_pct: 0, moeda: null }, { id: 'i9', ipi_pct: 0, st_pct: 0, moeda: null }]);
    if (t === 'cadastro_itens_valores') return certo([{ item_id: 'i1', custo_unit: 100 }]);
    if (t === 'terceiros_servicos') return certo([{ id: 's1', ligacao_id: 'o1', valor_final: 300 }]);
    if (t === 'fiscal_emitentes') return certo([{ codigo: 'ACN', cnpj: '11111111000111' }, { codigo: 'DETECH', cnpj: '22222222000122' }]);
    if (['cartoes', 'compras_pagamentos', 'compras_pagamentos_parcelas', 'compras_pagamentos_valores', 'financeiro_titulos', 'sac_ordens_servico', 'compras_entregas', 'viagens', 'pcp_fretes', 'pcp_fretes_valores'].includes(t)) return certo([]);
    return null;
  };
  b.gravar = (url, metodo, corpo) => {
    const u = decodeURIComponent(url), p = (() => { try { return JSON.parse(corpo || '{}'); } catch { return {}; } })(), nome = /\/rpc\/([a-z_]+)/.exec(u)?.[1] || /\/rest\/v1\/([a-z_]+)/.exec(u)?.[1] || u;
    if (nome === 'audit_log') return { status: 201, body: [] };
    b.gravacoes.push({ nome, metodo, p: p.p ?? p, url: u });
    if (b.falha.gravar) return recusa(b.falha.gravar, 'P0001');
    if (nome === 'financeiro_conciliar') { const l = b.lancs.find(x => x.id === p.p.lancamento_id); Object.assign(l, { status: 'conciliado', vinculo_tipo: p.p.tipo, vinculo_id: p.p.alvo_id, vinculo_descricao: 'conta inventada', gerou_baixa: true, conciliado_por: 'ZZTESTE' }); return certo({ ok: true }); }
    if (nome === 'conciliacao_lancamentos' && metodo === 'PATCH') { const l = b.lancs.find(x => u.includes('id=eq.' + x.id)); if (l) Object.assign(l, p); return { status: 200, body: l ? [l] : [] }; }
    if (nome === 'conciliacao_lancamentos') return { status: 201, body: p.map((x, i) => ({ id: 'novo' + i })) };
    if (nome === 'conciliacao_extratos') return { status: 201, body: { id: 'x2' } };
    if (nome === 'contas_bancarias') { if (metodo === 'POST') { const n = { ...banco('C9', 'ACN', ''), ...(Array.isArray(p) ? p[0] : p), id: 'C9' }; b.contas.push(n); return { status: 201, body: [n] }; } const c = b.contas.find(x => u.includes('id=eq.' + x.id)); Object.assign(c, p); return certo([c]); }
    if (/^financeiro_(fluxo|folha)_gravar$/.test(nome)) return certo({ ok: true });
    return null;
  };
  return b;
}
module.exports = { criar, NO_MES, MES, ANO, HOJE };
