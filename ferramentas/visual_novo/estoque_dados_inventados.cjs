// Dados INVENTADOS da aba Estoque do Almoxarifado (etapa 4 do visual novo): itens, reservas, movimentos e pedidos que não existem. Usado por teste_estoque.cjs.
const { simularCom, dia } = require('./almoxarifado_dados_inventados.cjs');
const id = (g, n) => `00000000-0000-4000-${g}-${String(n).padStart(12, '0')}`;
const CATEGORIAS = [{ id: id('9c00', 1), nome: 'Sinalização de exemplo', ordem: 1, ativo: true }, { id: id('9c00', 2), nome: 'Fixação de exemplo', ordem: 2, ativo: true }];
const ITEM = (n, nome, x = {}) => ({ id: id('9a00', n), codigo: 'E' + (200 + n), nome, unidade: 'UN', ativo: true, controla_estoque: true, estoque_atual: 50, estoque_minimo: 10, estoque_ideal: 40, origem_producao: null, setor_fabricante: null,
  tem_inacabado: false, estoque_inacabado: null, inacabado_minimo: null, inacabado_ideal: null, servico_acabamento: null, servico_bruto: null, categoria_estoque_id: CATEGORIAS[0].id, local_estoque: null, ...x });
const ITENS = [
  ITEM(1, 'Sirene inventada 100 W', { estoque_atual: 8, local_estoque: 'A-01' }),
  ITEM(2, 'Barra sinalizadora inventada', { estoque_atual: 0 }),
  ITEM(3, 'Cabo inventado 2,5 mm', { unidade: 'M', estoque_atual: 120.5, local_estoque: 'B-02' }),
  ITEM(4, 'Parafuso inventado', { estoque_atual: -3, categoria_estoque_id: CATEGORIAS[1].id }),
  ITEM(5, 'Suporte inventado com um nome bem comprido para ocupar mais de uma linha da tabela', { tem_inacabado: true, estoque_inacabado: 4, inacabado_minimo: 20, categoria_estoque_id: CATEGORIAS[1].id }),
  ITEM(6, 'Conector inventado', { estoque_atual: 5, estoque_minimo: null, estoque_ideal: null, categoria_estoque_id: null }),
];
const FORA = [{ id: id('9a00', 90), codigo: 'E290', nome: 'Relé inventado sem controle', unidade: 'UN', controla_estoque: false }];
const RESERVADO = [{ item_id: ITENS[2].id, reservado: 20 }, { item_id: ITENS[5].id, reservado: 9 }];
const MOV = (n, x) => ({ id: n, item_nome: ITENS[0].nome, tipo: 'saida', quantidade: 2, saldo_depois: 8, motivo: 'retirada', retirado_por_nome: 'Pessoa Exemplo', vinculo_descricao: 'PROD-008.05 · Uso geral', criado_por_nome: 'Almoxarife Exemplo', criado_em: dia(-n) + 'T12:00:00Z', ...x });
const MOVIMENTOS = [MOV(1, {}), MOV(2, { tipo: 'contagem', quantidade: 10, saldo_depois: 10, motivo: 'contagem' }), MOV(3, { motivo: 'kiting', vinculo_descricao: 'OP A901.2612' }), MOV(4, { tipo: 'entrada', motivo: 'kiting', vinculo_descricao: 'OP A990.2612' }), MOV(5, { tipo: 'entrada', motivo: 'compra_recebida' })];
const SOLICITACOES = [{ id: 1, item_nome: 'Suporte inventado', quantidade: 6, vinculo_descricao: 'OP A903.2612', status: 'Aguardando Liberação PCP', criado_em: dia(-1) }, { id: 2, item_nome: 'Chicote inventado', quantidade: 2, vinculo_descricao: null, status: 'Roteado para Chicotes', criado_em: dia(-2) }];
const PEDIDOS = [{ id: id('9e00', 1), numero_pedido: 'PC-90001', numero_oc: null, status_compra: 'Comprado', opl: null, vinculo_tipo: null, vinculo_id: null, fornecedor: 'Fornecedor inventado', vencedoras: null, vencedora_id: null, data_prevista_recebimento: dia(-5), quantidade: null, quantidade_comprada: null, tem_divergencia: false,
  itens: [{ nome: ITENS[0].nome, item_id: ITENS[0].id, quantidade: 30, unidade: 'UN' }] },
{ id: id('9e00', 2), numero_pedido: 'PC-90002', numero_oc: null, status_compra: 'Aprovado', opl: null, vinculo_tipo: null, vinculo_id: null, fornecedor: 'Fornecedor inventado', vencedoras: null, vencedora_id: null, data_prevista_recebimento: null, quantidade: null, quantidade_comprada: null, tem_divergencia: false,
  itens: [{ nome: ITENS[1].nome, item_id: ITENS[1].id, quantidade: 5, unidade: 'UN' }, { nome: 'Peça inventada sem cadastro', quantidade: 7 }] }];
const abre = u => { try { return decodeURIComponent(u); } catch { return u; } };
const erro = { status: 500, body: { message: 'falha inventada', code: 'XX000' } };
/** `o.itens` é a lista viva; `o.falha` = 'itens' | 'reservas' | 'extrato' | 'categorias' | 'tudo'; `o.semCategoria`: nenhuma categoria criada. */
const simularEstoque = (o = {}) => simularCom(undefined, (url, r) => {
  const u = abre(url), itens = o.itens || ITENS, falha = q => o.falha === q || o.falha === 'tudo', m = r && r.method ? r.method() : 'GET', objeto = /object\+json/.test(((r && r.headers && r.headers()) || {}).accept || '');
  if (m !== 'GET') return null;
  if (/\/cadastro_itens\?/.test(u)) {
    if (/controla_estoque=eq\.true/.test(u)) return falha('itens') ? erro : { body: itens };
    if (/controla_estoque=eq\.false/.test(u)) return o.falha === 'busca' ? erro : { body: FORA };
    if (/codigo\.ilike/.test(u)) return { body: [{ ...itens[0], origem_producao: 'interna', setor_fabricante: 'Serralheria' }] };
    const um = (u.match(/[?&]id=eq\.([^&]+)/) || [])[1];
    if (um) { const i = itens.find(x => x.id === um); return { body: objeto ? i || null : i ? [i] : [] }; }
    if (/[?&]id=in\./.test(u)) return { body: itens.filter(i => u.includes(i.id)) };
  }
  if (/\/estoque_categorias\?/.test(u)) return falha('categorias') ? erro : { body: o.semCategoria ? [] : CATEGORIAS };
  if (/\/estoque_reservas\?/.test(u)) return falha('reservas') ? erro : /select=id,item_id,opl_id/.test(u) ? { body: [{ id: 'r1', item_id: ITENS[2].id, opl_id: id('8a00', 1), numero_opl: 'A901.2612', quantidade: 20, quantidade_consumida: 0, criado_em: dia(-2) }] } : { body: RESERVADO.map(x => ({ item_id: x.item_id, quantidade: x.reservado, quantidade_consumida: 0, numero_opl: 'A901.2612' })) };
  if (/\/estoque_movimentos\?/.test(u)) return falha('extrato') ? erro : { body: /motivo=eq\.retirada/.test(u) ? [] : MOVIMENTOS };
  if (/reposicao|solicitac/i.test(u) && /\/rest\/v1\/(?!rpc)/.test(u)) return { body: SOLICITACOES };
  if (/\/pcp_pedidos_compra\?/.test(u)) { const um = (u.match(/[?&]id=eq\.([^&]+)/) || [])[1], l = um ? PEDIDOS.filter(x => x.id === um) : PEDIDOS; return { body: objeto ? l[0] || null : l }; }
  return null;
});
module.exports = { ITENS, FORA, CATEGORIAS, MOVIMENTOS, SOLICITACOES, simularEstoque, simular: simularEstoque() };
