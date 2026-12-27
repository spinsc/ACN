// Dados INVENTADOS da Formação de preços (etapa 18). `criar()` devolve o banco de mentira de cadastros_dados_inventados.cjs com as formações, as funções do banco e a trava de edição simultânea.
const C = require('./cadastros_dados_inventados.cjs');
const ID = (n) => `ffffffff-0000-4000-8000-0000000018${String(n).padStart(2, '0')}`;
const abrirUrl = (u) => { try { return decodeURIComponent(u); } catch { return u; } };
const DIA = (n) => new Date(Date.now() - n * 864e5).toISOString();
const item = (produto, mais) => ({ lote_nome: 'Lote 1', grupo_nome: 'Item 1', produto, marca: 'Marca Inventada', modelo: 'M1', fornecedor: 'Fornecedor Inventado', qt: 1, moeda: 'REAL', custo_unit: 100, ipi_pct: 0, st_pct: 0, tipo_calculo: 'CUSTO', markup_pct: 100, difal_pct: 0, imposto_pct: 10, custo_fixo_pct: 0, ...mais });
const formacao = (n, mais) => ({ id: ID(n), nome: 'Formação inventada ' + n, tipo: 'Pregão', empresa: 'ACN', status: 'rascunho', versao: 1, versao_raiz_id: null, vencedora: false, plataforma_id: null, desconto_maximo_pct: 0, opl_id: null, opl_numero: null, orgao_cliente: null, numero_cotacao: null,
  parametros_globais: { difal_pct: 0, imposto_pct: 10, custo_fixo_pct: 0, markup_pct: 100, lote_qtd: 1, usar_globais: true, usar_markup_global: false }, itens: [item('Sirene inventada')], criado_por: 'Vendedora Inventada', criado_em: DIA(n), atualizado_em: DIA(n), atualizado_por: 'Vendedora Inventada', ...mais });

function criar({ muitas = 0 } = {}) {
  const b = C.criar(), base = { ler: b.ler, gravar: b.gravar };
  Object.assign(b.T, {
    cotacoes_precos: [
      formacao(1, { nome: 'Viatura da Prefeitura Inventada', desconto_maximo_pct: 10, plataforma_id: ID(70), itens: [item('Sirene inventada', { qt: 2, item_id: 'f1' }), item('Barra inventada', { custo_unit: 500, markup_pct: 50 }), item('Rádio inventado', { lote_nome: 'Lote 2', grupo_nome: 'Item 9', markup_pct: 2 })] }),
      formacao(2, { nome: 'Ambulância inventada', status: 'finalizada', vencedora: true, finalizada_por_nome: 'Gerente Inventado', finalizada_em: DIA(2), versao: 2, versao_raiz_id: ID(3), opl_numero: 'A901.2612', opl_id: C.ID(61) }),
      formacao(3, { nome: 'Ambulância inventada', status: 'finalizada', finalizada_por_nome: 'Gerente Inventado', finalizada_em: DIA(3) }),
      formacao(4, { nome: 'Radiocomunicação inventada', tipo: 'Venda direta', empresa: 'DETECH', criado_por: 'Outra Pessoa Inventada', itens: [item('Rádio móvel inventado', { subgrupo_nome: 'A' }), item('Antena inventada', { subgrupo_nome: 'B', custo_unit: 50 })] }),
      ...Array.from({ length: muitas }, (_, i) => formacao(9, { id: `ffffffff-0000-4000-8000-0000001${String(i).padStart(5, '0')}`, nome: 'Formação de volume ' + i, tipo: null })),
    ],
    cotacoes_propostas: [{ id: ID(21), cotacao_id: ID(1), desconto_pct: 5, valor_total: 1252, valor_com_desconto: 1189.4, observacoes: 'Entrega na sede', criado_por: 'Vendedora Inventada', criado_em: DIA(2) }],
    formacao_precos_tipos: [{ id: ID(31), nome: 'Pregão', ativo: true }, { id: ID(32), nome: 'Venda direta', ativo: true }, { id: ID(33), nome: 'Antiga inventada', ativo: false }],
    plataformas_licitacao: [{ id: ID(70), nome: 'Portal Inventado', desconto_pct: 2, retencao_pct: 1, ativo: true }, { id: ID(71), nome: 'Outro Portal', desconto_pct: 0, retencao_pct: 0, ativo: true }],
    cotacoes_precos_log: [{ id: ID(41), cotacao_id: ID(2), tipo: 'finalizada', descricao: 'Nova versão (v2) registrada como final.', usuario_nome: 'Gerente Inventado', criado_em: DIA(2) }],
    cotacoes_precos_relacionadas: [{ raiz_id: ID(1), raiz_relacionada_id: ID(4) }],
    cotacoes_precos_ordens_compra: [{ raiz_id: ID(1), pedido_id: ID(51) }], cotacoes_precos_vinculos: [],
    pcp_pedidos_compra: [{ id: ID(51), numero_pedido: 'PC-90001', numero_oc: 'OC-2026-9001', descricao_material: 'Sirene inventada', fornecedor: 'Fornecedor Inventado', status_compra: 'Comprado', data_criacao: DIA(3) }, { id: ID(52), numero_pedido: 'PC-90002', numero_oc: 'OC-2026-9002', descricao_material: 'Cabo inventado', fornecedor: 'Fornecedor Dois', status_compra: 'Comprado', data_criacao: DIA(2) }],
    cadastro_itens: [{ id: 'f1', codigo: '900', nome: 'Sirene do catálogo inventada', marca: 'Marca C', fornecedor: 'Fornecedor C', unidade: 'un', moeda: 'REAL', ipi_pct: 0, st_pct: 0, tipo_calculo: 'CUSTO', difal_pct: 0, imposto_pct: 0, compra_multiplo: 2, ativo: true }],
    cadastro_itens_valores: [{ item_id: 'f1', custo_unit: 200, custo_embalagem: null, custo_fixo_pct: null, markup_pct: null }],
    cadastro_produtos: [{ id: ID(61), codigo: 'K1', nome: 'Kit sirene inventado', categoria: 'Kit', unidade: 'UN', preco_venda: 900, markup_pct: 0, difal_pct: 0, imposto_pct: 0, custo_fixo_pct: 0, ativo: true }], cadastro_produtos_itens: [],
    opl_anexos: [],
  });
  const excluidas = [{ id: ID(8), nome: 'Formação excluída inventada', versao: 1, criado_por: 'Vendedora Inventada', excluida_por: 'Gerente Inventado', excluida_em: DIA(1), excluida_motivo: 'Duplicada', excluida_escopo: 'formacao', excluida_desligado: { desligados: ['1 ligação com card'], avisos: [] } }];
  const daFamilia = (url) => { const m = /or=\(id\.(?:eq|in)\.\(?([^,)]+)/.exec(abrirUrl(url)); if (!m) return null; const ids = [...abrirUrl(url).matchAll(/ffffffff-0000-4000-8000-\d{12}/g)].map((x) => x[0]); return b.T.cotacoes_precos.filter((x) => ids.includes(x.id) || ids.includes(x.versao_raiz_id)); };
  const ler = (url, r) => {
    let corpo = {}; try { corpo = JSON.parse(r?.postData?.() || '{}'); } catch { /* sem corpo */ }
    const f = /rpc\/([a-z_]+)/.exec(url)?.[1];
    if (f && b.falha[f]) return { status: 500, body: { message: 'leitura recusada no teste', code: 'XX000' } };
    if (f === 'formacao_excluir_conferir') return { body: b.conferencia || { bloqueios: [], desligados: ['1 ligação com o card do Comercial'], avisos: ['1 proposta já gerada'] } };
    if (f === 'formacoes_excluidas') return { body: excluidas };
    if (f === 'formacao_fichas') return { body: b.T.cotacoes_precos.filter((x) => (corpo.p_ids || []).includes(x.id)) };
    if (f === 'fiscal_custo_das_entradas') return { body: { pode_ler: true, ver_valores: true, linhas: [{ item_id: 'f1', fator: 1, chave: 'c'.repeat(44), n: 1, numero: 1, serie: 1, emissao_dia: '2026-12-20', empresa: 'ACN', fornecedor: 'X', cnpj: '1', unidade: 'un', descricao: 'SIRENE', quantidade: 1, valor_total: 150, valor_desconto: 0, valor_frete: 0, valor_outras: 0, valor_ipi: 0, valor_st: 0 }] } };
    if (/\/rest\/v1\/cotacoes_precos\?/.test(url) && !b.falha.cotacoes_precos) { const fam = daFamilia(url); if (fam) { b.lidas.push(abrirUrl(url)); return { body: fam }; } }
    return base.ler(url, r);
  };
  const gravar = (url, metodo, dados, cab) => {
    const f = /rpc\/([a-z_]+)/.exec(url)?.[1]; let corpo = {}; try { corpo = JSON.parse(dados || '{}'); } catch { /* arquivo */ }
    if (f === 'auth_confirmar_senha') return { status: 200, body: corpo.p_senha === 'certa' };
    if (['formacao_excluir_conferir', 'formacoes_excluidas', 'formacao_fichas', 'fiscal_custo_das_entradas'].includes(f)) return ler(url, { postData: () => dados });
    if (f === 'formacao_excluir') { b.gravacoes.push({ tab: f, metodo, corpo, url }); const so = corpo.p_escopo === 'versao'; const eu = b.T.cotacoes_precos.find((x) => x.id === corpo.p_id), raiz = eu.versao_raiz_id || eu.id; const saem = b.T.cotacoes_precos.filter((x) => (so ? x.id === eu.id : x.id === raiz || x.versao_raiz_id === raiz)); b.T.cotacoes_precos = b.T.cotacoes_precos.filter((x) => !saem.includes(x)); return { status: 200, body: { escopo: corpo.p_escopo, ids: saem.map((x) => x.id), versoes: 'v1', desligados: [], nome: eu.nome } }; }
    if (/\/rest\/v1\/cotacoes_precos\?/.test(url) && metodo === 'PATCH' && !b.falha['gravar:cotacoes_precos']) { const fam = daFamilia(url); if (fam) { b.gravacoes.push({ tab: 'cotacoes_precos', metodo, corpo, url: abrirUrl(url) }); fam.forEach((x) => Object.assign(x, corpo)); return { status: 200, body: fam }; } }
    const r = base.gravar(url, metodo, dados, cab), nova = [r?.body].flat()[0];
    // o que o banco preenche sozinho na formação nova (sem isto a trava de "outra pessoa salvou" não tinha com o que comparar)
    if (metodo === 'POST' && r.status === 201 && /\/rest\/v1\/cotacoes_precos\?/.test(url) && nova && !nova.atualizado_em) Object.assign(nova, { atualizado_em: new Date().toISOString(), versao: nova.versao ?? 1, status: nova.status ?? 'rascunho' });
    return r;
  };
  return Object.assign(b, { ler, gravar });
}
const ABAS = ['formacao_precos', 'crm'];
const VENDEDORA = { nome: 'Vendedora Inventada', perfil: 'Compras', abas_permitidas: ABAS, ver_valores: false };
const GERENTE = { nome: 'Gerente Inventado', perfil: 'Gerente Comercial', abas_permitidas: ABAS, ver_valores: true };
const simular = criar({ muitas: 30 }).ler;   // para a auditoria de layout (DADOS=…)
module.exports = { criar, simular, ID, VENDEDORA, GERENTE, formacao, item };
