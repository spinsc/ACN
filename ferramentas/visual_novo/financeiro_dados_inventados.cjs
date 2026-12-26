// Dados INVENTADOS do Financeiro (etapa 20 do visual novo): centros de custo, compras, despesas, pagamentos e orçamento. Nada aqui é real.
// O banco de mentira (ler, gravar, filtros) é o do Faturamento; aqui entram as tabelas do Financeiro e o apagar.
const base = require('./fiscal_dados_inventados.cjs');
const C = n => `cccccccc-0000-4000-8000-00000000${String(n).padStart(4, '0')}`;
const hoje = new Date(), ANO = hoje.getFullYear(), MES = hoje.getMonth() + 1, dois = n => String(n).padStart(2, '0');
const doMes = (dia, hora = 15) => `${ANO}-${dois(MES)}-${dois(dia)}T${dois(hora)}:00:00Z`, dia = d => `${ANO}-${dois(MES)}-${dois(d)}`;
const centro = (n, codigo, nome, x = {}) => ({ id: C(n), codigo, nome, descricao: null, parent_id: null, tipo_id: null, empresa: null, responsavel_email: null, responsavel_nome: null, vigencia_inicio: null, vigencia_fim: null, recebe_lancamento: true, orcamento_modo: 'proprio', codigo_anterior: null, ativo: true, ...x });
const compra = (n, x = {}) => ({ id: C(100 + n), numero_pedido: 'PC-9010' + n, descricao_material: 'Material inventado ' + n, fornecedor: 'FORNECEDOR INVENTADO ' + n, status_compra: 'Comprado', valor_compra: null, centro_custo: null, centro_custo_id: null, numero_oc: null, data_criacao: doMes(2), data_solicitacao: doMes(2), itens: [], vencedoras: [], vinculo_tipo: null, vinculo_id: null, vinculo_descricao: null, criado_por_nome: 'Pessoa do Compras', ...x });
const despesa = (n, x = {}) => ({ id: C(200 + n), centro_custo_id: C(1), valor: 0, descricao: 'Despesa inventada ' + n, data: dia(3), competencia: dia(1), parcelado: false, valor_total_negociado: null, despesa_pai_id: null, num_parcelas: null, categoria_id: null, fornecedor: null, numero_nf: null, titulo_id: null, rateio_grupo_id: null, rateio_percentual: null, empresa: 'ACN', criado_por_nome: 'Pessoa do Financeiro', criado_em: doMes(3), ...x });
const VALOR = { 1: 1000, 2: 500, 3: 300, 4: 250 };

function criar({ muitos = 0, fechado = false, vazio = false } = {}) {
  const b = base.criar(), T = b.T;
  Object.assign(T, {
    centros_custo: [
      centro(1, 'PROD-001', 'PRODUCAO INVENTADA', { responsavel_nome: 'Pessoa Responsavel', responsavel_email: 'responsavel@teste.invalid', empresa: 'ACN', tipo_id: C(51) }),
      centro(2, 'PROD-001.01', 'PINTURA INVENTADA', { parent_id: C(1) }), centro(3, 'ADM-001', 'ADMINISTRATIVO INVENTADO', { empresa: 'DETECH' }), centro(4, 'ADM-002', 'SO AGRUPA INVENTADO', { recebe_lancamento: false }), centro(5, 'ADM-009', 'DESATIVADO INVENTADO', { ativo: false }),
      ...Array.from({ length: muitos }, (_, i) => centro(1000 + i, 'ZZ-' + String(i).padStart(3, '0'), 'CENTRO DE NOME COMPRIDO INVENTADO NUMERO ' + i)),
    ],
    centros_custo_tipos: [{ id: C(51), nome: 'Produção', ativo: true, ordem: 1 }, { id: C(52), nome: 'Administrativo', ativo: true, ordem: 2 }],
    centro_custo_categorias: [{ id: C(61), nome: 'Material', ativo: true, ordem: 1 }, { id: C(62), nome: 'Serviço', ativo: true, ordem: 2 }],
    centros_custo_orcamento: [{ id: C(71), centro_id: C(1), ano: ANO, mes: MES, valor: 1700 }, { id: C(72), centro_id: C(3), ano: ANO, mes: MES, valor: 100 }],
    centros_custo_alertas: [], centro_custo_despesas_anexos: [], configuracoes_sistema: [{ chave: 'smtp_configurado', valor: 'true' }],
    pcp_pedidos_compra: vazio ? [] : [
      compra(1, { centro_custo_id: C(2), status_compra: 'Recebido', numero_oc: 'OC-9999-0001', vinculo_tipo: 'op', vinculo_id: C(900), vinculo_descricao: 'A9901.2612 — CLIENTE INVENTADO' }), compra(2, { centro_custo_id: C(1), status_compra: 'Pendente' }),
      compra(3, { centro_custo: 'ADM-001 texto antigo' }), compra(4),
      ...Array.from({ length: muitos }, (_, i) => ({ ...compra(1000 + i, { centro_custo_id: C(1000 + i) }), id: C(2000 + i) })),
    ],
    pcp_pedidos_compra_valores: [...[1, 2, 3, 4].map(n => ({ pedido_id: C(100 + n), valor_compra: VALOR[n] })), ...Array.from({ length: muitos }, (_, i) => ({ pedido_id: C(2000 + i), valor_compra: 10 + i }))],
    pcp_pedidos_faturamento: [{ id: C(301), pedido_id: C(101), numero_oc: 'OC-9999-0001', numero_pedido: 'PC-90101', fornecedor: 'FORNECEDOR INVENTADO 1', centro_custo: 'PROD-001.01', status_faturamento: 'pago', recebimento_confirmado: true, nf_fornecedor_numero: '4321', nf_fornecedor_url: 'privado:compras/nf-inventada.pdf', valor: null, data_pagamento: dia(5), pago_por_titulos_em: null, criado_em: doMes(4) },
      { id: C(302), pedido_id: C(103), numero_oc: 'OC-9999-0003', numero_pedido: 'PC-90103', fornecedor: 'FORNECEDOR INVENTADO 3', centro_custo: null, status_faturamento: 'liberado', recebimento_confirmado: true, valor: null, data_pagamento: null, pago_por_titulos_em: null, criado_em: doMes(4) },
      { id: C(303), pedido_id: C(104), numero_oc: 'OC-9999-0004', numero_pedido: 'PC-90104', fornecedor: 'FORNECEDOR INVENTADO 4', centro_custo: null, status_faturamento: 'pago', recebimento_confirmado: true, valor: null, data_pagamento: dia(6), pago_por_titulos_em: doMes(6), criado_em: doMes(4) },
      { id: C(304), pedido_id: C(102), numero_oc: null, numero_pedido: 'PC-90102', fornecedor: 'FORNECEDOR INVENTADO 2', centro_custo: 'PROD-001', status_faturamento: 'aguardando_recebimento', recebimento_confirmado: false, valor: null, data_pagamento: null, pago_por_titulos_em: null, criado_em: doMes(4) }],
    pcp_pedidos_faturamento_valores: [{ faturamento_id: C(301), valor: 1000 }, { faturamento_id: C(302), valor: 300 }, { faturamento_id: C(303), valor: 250 }, { faturamento_id: C(304), valor: 500 }],
    centro_custo_despesas: vazio ? [] : [despesa(1, { valor: 120, descricao: 'Lona inventada', categoria_id: C(61) }), despesa(2, { parcelado: true, valor_total_negociado: 900, num_parcelas: 3, descricao: 'Reforma inventada' }), despesa(3, { valor: 300, despesa_pai_id: C(202), descricao: 'Parcela 1/3 — Reforma inventada' }),
      despesa(4, { centro_custo_id: C(3), valor: 80, titulo_id: C(777), descricao: 'Internet inventada' }), despesa(5, { centro_custo_id: C(3), valor: 60, descricao: 'Rateada inventada', rateio_grupo_id: C(888), rateio_percentual: 60 }), despesa(6, { centro_custo_id: C(2), valor: 40, descricao: 'Rateada inventada', rateio_grupo_id: C(888), rateio_percentual: 40 })],
    centro_custo_fechamentos: fechado ? [{ id: C(401), ano: ANO, mes: MES, fechado_em: doMes(9), fechado_por_nome: 'Pessoa que Fechou', reaberto_em: null }, { id: C(402), ano: ANO, mes: 1, fechado_em: doMes(1), fechado_por_nome: 'Pessoa que Fechou', reaberto_em: doMes(2), reaberto_por_nome: 'Pessoa que Reabriu', motivo_reabertura: 'faltou uma despesa inventada' }] : [],
    auth_usuarios: [{ id: C(501), nome: 'Pessoa Responsavel', email: 'responsavel@teste.invalid', ativo: true }], viagens: [], financeiro_titulos: [], financeiro_receber: [], terceiros_pagamentos: [], financeiro_tarefas: [],
  });
  const { ler: ler0, gravar: gravar0 } = b;
  b.ler = (url, r) => {
    if (/rpc\/centro_custo_contas_a_pagar/.test(url)) return b.falha.contas ? { status: 500, body: { message: 'leitura recusada no teste', code: 'XX000' } } : { body: [{ titulo_id: C(601), numero: 'TP-90001', descricao: 'Aluguel inventado', credor: 'IMOBILIARIA INVENTADA', empresa: 'ACN', centro_custo_id: C(3), percentual: 100, competencia: dia(1), vencimento: dia(20), valor: 70, valor_a_confirmar: false, origem: 'avulso', categoria_id: null, situacao: 'aberto', nota_numero: null }] };
    return ler0(url, r);
  };
  b.gravar = (url, metodo, dados, cab) => {
    const tab = (/\/rest\/v1\/([a-z_]+)\?/.exec(url) || [])[1];
    if (metodo === 'DELETE' && tab in T) {
      b.gravacoes.push({ tab, metodo, url });
      if (b.falha['gravar:' + tab]) return { status: 500, body: { message: 'gravação recusada no teste', code: 'XX000' } };
      const m = [...url.matchAll(/[?&]([a-z_]+)=eq\.([^&]+)/g)]; T[tab] = T[tab].filter(x => !m.every(([, k, v]) => String(x[k]) === v)); return { status: 204, bruto: '', body: null };
    }
    const r = gravar0(url, metodo, dados, cab);
    T.centro_custo_despesas.forEach(d => { d.rateio_grupo_id ??= null; });
    if (/rpc\/aplicar_centro_em_compras/.test(url)) { const itens = JSON.parse(dados).p_itens; itens.forEach(i => { const p = T.pcp_pedidos_compra.find(x => x.id === i.pedido_id); if (p) p.centro_custo_id = i.centro_id; }); return { body: { aplicados: itens.length, ja_tinham_centro: 0 } }; }
    if (/rpc\/renomear_codigo_centro_custo/.test(url)) return { body: { compras: 1 } };
    if (/functions\/v1\/send-email/.test(url)) return { body: { ok: true } };
    return r;
  };
  return b;
}
const SEM_ADMIN = { nome: 'Pessoa do Financeiro', perfil: 'Financeiro', abas_permitidas: ['financeiro'], ver_valores: false };
let unico; const simular = (url, r) => (unico ??= criar({ muitos: 12 })).ler(url, r);   // para a auditoria de layout (DADOS=este arquivo)
module.exports = { criar, simular, C, ANO, MES, dia, SEM_ADMIN };
