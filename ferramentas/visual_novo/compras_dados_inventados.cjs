// Dados INVENTADOS do Compras (etapa 10 do visual novo): pedidos, cotações, alçadas e fornecedores que não existem. Usado por teste_compras_vn.cjs, fotos.cjs e a auditoria de layout.
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const ha = n => new Date(Date.now() - n * 86400000).toISOString();
const id = (g, n) => `00000000-0000-4000-${g}-${String(n).padStart(12, '0')}`;
let n = 0;
const pedido = x => ({ id: id('8000', ++n), numero_pedido: 'PC-9' + String(n).padStart(4, '0'), codigo_antigo: null, numero_oc: null, status_compra: 'Pendente', status_execucao: 'Pendente', descricao_material: 'Material de exemplo', quantidade: 1, quantidade_comprada: null,
  itens: [{ nome: 'ITEM DE EXEMPLO', quantidade: 1 }], fornecedor: null, valor_compra: null, vencedora_id: null, vencedoras: null, forma_recebimento: 'envio', coletado_em: null, coletado_por_nome: null, reprocessos: 0,
  criado_por: 'solicitante@teste.invalid', criado_por_nome: 'Pessoa Exemplo', criado_por_setor: 'PCP', data_criacao: ha(n), ultima_movimentacao_em: ha(n), opl: null, vinculo_tipo: null, vinculo_id: null, vinculo_descricao: null, oportunidade_id: null, link_url: null,
  centro_custo: null, centro_custo_id: null, departamento_id: null, data_prevista_recebimento: null, prazo_prometido_entrega: null, prazo_prometido_destino: null, observacoes_compra: null, comprador_nome: null, empresa: null, corrigida_em: null, motivo_devolucao: null, motivo_descarte: null, ...x });
const PEDIDOS = [
  pedido({ descricao_material: 'Terminal macho' }),
  pedido({ descricao_material: 'Fita dupla face de exemplo com uma descrição bem comprida, que passa das duas linhas do cartão e por isso ganha o botão de ver mais', opl: 'A901.2612', vinculo_tipo: 'op', vinculo_id: id('9000', 1), vinculo_descricao: 'A901.2612 — Cliente Exemplo', observacoes_compra: 'Prioridade: Alta\nEntregar no turno da manhã' }),
  pedido({ descricao_material: 'Cabo 2 x 1,5 mm', status_compra: 'Em Andamento', comprador_nome: 'Comprador Exemplo', centro_custo: 'PROD-008', departamento_id: id('d000', 1) }),
  pedido({ descricao_material: 'Suporte de retrovisor', status_compra: 'Aguardando Aprovação', opl: 'A902.2612', vinculo_tipo: 'estoque', vinculo_id: 'i1', vinculo_descricao: 'SUPORTE DE EXEMPLO', reprocessos: 1 }),
  pedido({ descricao_material: 'Parafusos e porcas', status_compra: 'Aprovado', fornecedor: 'Ferragens Exemplo', valor_compra: 320.5, vencedora_id: id('c000', 3), quantidade: 200 }),
  pedido({ descricao_material: 'Rack de teto', status_compra: 'Comprado', fornecedor: 'Racks Exemplo', valor_compra: 1500, numero_oc: 'OC-2026-9001', empresa: 'ACN', data_prevista_recebimento: dia(-3), prazo_prometido_entrega: dia(2), prazo_prometido_destino: 'cliente' }),
  pedido({ descricao_material: 'Lâmpadas e lentes', status_compra: 'Comprado', fornecedor: 'Distribuidora Exemplo', valor_compra: 890, numero_oc: 'OC-2026-9002', empresa: 'DETECH', data_prevista_recebimento: dia(4), oportunidade_id: id('b000', 1), link_url: 'https://exemplo.invalid/item' }),
  pedido({ descricao_material: 'Chapas cortadas', status_compra: 'Comprado', fornecedor: 'Corte Exemplo', valor_compra: 410, numero_oc: 'OC-2026-9003', empresa: 'ACN', forma_recebimento: 'coleta', data_prevista_recebimento: dia(0) }),
  pedido({ descricao_material: 'Abraçadeiras', status_compra: 'Devolvida', status_antes_devolucao: 'Em Andamento', motivo_devolucao: 'Falta dizer a medida' }),
  pedido({ descricao_material: 'Silicone preto', status_compra: 'Em Andamento', corrigida_em: ha(0) }),
  pedido({ descricao_material: 'Compra que não é mais necessária', status_compra: 'Descartada', motivo_descarte: 'Já havia no estoque' }),
  ...Array.from({ length: 12 }, (_, i) => pedido({ descricao_material: 'Recebido de exemplo ' + (i + 1), status_compra: 'Recebido', fornecedor: 'Fornecedor Exemplo', valor_compra: 100 + i, numero_oc: 'OC-2026-91' + String(i).padStart(2, '0'), data_prevista_recebimento: dia(-9), data_conclusao: ha(i + 1), quantidade_recebida: 1 })),
];
const DEPARTAMENTOS = [{ id: id('d000', 1), nome: 'Produção', gestor_nome: 'Gestor Exemplo', ativo: true }];
const CENTROS = [{ id: id('e000', 1), codigo: 'PROD-008', nome: 'Material de produção', ativo: true, pai_id: null, tipo: 'analitico' }];
const APROVADORES = [{ id: 'u1', nome: 'Aprovador Exemplo', email: 'aprovador@teste.invalid', pode_aprovar_compra: true, ativo: true }];
const FORNECEDORES = [{ id: id('f000', 1), nome: 'Ferragens Exemplo', ativo: true, cnpj_cpf: null }, { id: id('f000', 2), nome: 'Racks Exemplo', ativo: true }, { id: id('f000', 3), nome: 'Fornecedor Parado Exemplo', ativo: false }];
const COTACOES = [{ id: id('c000', 1), pedido_id: PEDIDOS[3].id, fornecedor_nome: 'Ferragens Exemplo', fornecedor_id: FORNECEDORES[0].id, valor: 200, valor_unitario: 200, quantidade: 1, criado_em: ha(2), itens: null, servicos: null, frete_tipo: 'gratis' }];
const DEMANDAS = [{ id: id('a000', 1), setor_destino: 'Compras', status: 'Pendente', descricao: 'Demanda de compra de exemplo', numero_opl: null, data_abertura: ha(1), tipo_solicitacao: 'compra', logs_demanda: [] }];
const abre = u => { try { return decodeURIComponent(u); } catch { return u; } };
const simular = (url, r) => {
  const u = abre(url).replace(/\+/g, ' '), objeto = /object\+json/.test(((r && r.headers && r.headers()) || {}).accept || ''), um = l => ({ body: objeto ? l[0] || null : l });
  const eq = c => (u.match(new RegExp('[?&]' + c + '=eq\\.([^&]*)')) || [])[1];
  if (r && r.method && r.method() === 'HEAD') {
    if (/pcp_pedidos_compra\?/.test(u) && /forma_recebimento=eq\.coleta/.test(u)) return { body: '', headers: { 'content-range': '*/1' } };
    if (/pcp_cotacoes_fornecedores\?/.test(u)) return { body: '', headers: { 'content-range': '*/' + COTACOES.filter(c => c.pedido_id === eq('pedido_id')).length } };
    return null;
  }
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(u)) {
    let l = PEDIDOS; if (eq('id')) l = l.filter(p => p.id === eq('id')); if (eq('status_compra')) l = l.filter(p => p.status_compra === eq('status_compra')); if (eq('forma_recebimento')) l = l.filter(p => p.forma_recebimento === eq('forma_recebimento'));
    return um(l);
  }
  if (/\/rest\/v1\/pcp_pedidos_compra_valores\?/.test(u)) return { body: PEDIDOS.map(p => ({ pedido_id: p.id, valor_compra: p.valor_compra, vencedoras_valores: null, itens_valores: null })) };
  if (/\/rest\/v1\/pcp_cotacoes_fornecedores\?/.test(u)) return { body: COTACOES.filter(c => !eq('pedido_id') || c.pedido_id === eq('pedido_id')) };
  if (/\/rest\/v1\/compras_departamentos\?/.test(u)) return { body: DEPARTAMENTOS };
  if (/\/rest\/v1\/centros_custo\?/.test(u)) return { body: CENTROS };
  if (/\/rest\/v1\/compras_fornecedores\?/.test(u)) return { body: FORNECEDORES };
  if (/\/rest\/v1\/auth_usuarios/.test(u) && /pode_aprovar_compra/.test(u)) return { body: APROVADORES };
  if (/\/rest\/v1\/demandas_setoriais\?/.test(u) && /Compras/.test(u)) return { body: DEMANDAS };
  if (/\/rest\/v1\/oples\?/.test(u) && /opl/.test(u)) return um([{ id: id('9000', 1), opl: 'A901.2612', cliente_nome: 'Cliente Exemplo', tipo_projeto: 'Adaptação' }]);
  return null;
};
module.exports = { PEDIDOS, DEPARTAMENTOS, CENTROS, APROVADORES, FORNECEDORES, COTACOES, DEMANDAS, dia, simular };
