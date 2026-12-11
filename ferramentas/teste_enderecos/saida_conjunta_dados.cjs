// Os dados INVENTADOS da saída conjunta (OPs, fretes e grupos) e as respostas simuladas do banco (11/12/2026).
// Usado por teste_saida_conjunta.cjs (as conferências) e por ../auditoria_layout/saida_conjunta_medir.cjs (a medição de layout em celular e tablet).
// Nada daqui vai ao banco: toda gravação é simulada e a leitura de tudo o mais segue como o resto dos testes.
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const objeto = (headers) => /vnd\.pgrst\.object/.test((headers || {}).accept || '');
const corpoDe = (r) => { try { return JSON.parse(r.postData() || '{}'); } catch (e) { return {}; } };

// ── os dados inventados ──
const opBase = { cliente_nome: 'ZZTESTE Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'envio_material', status_geral: 'Aguardando Almox',
  status_almox: null, frete_responsavel: 'CIF', destino_cep: '88701-402', destino_cidade: 'Tubarão', destino_uf: 'SC', itens_vendidos: [{ nome: 'ITEM DE TESTE', qtd: 1 }], bom_itens: [],
  criado_em: '2026-12-01T12:00:00Z', data_entrada: '2026-12-01T12:00:00Z', data_chegada_pcp: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30', saida_conjunta_id: null, saida_conjunta_pronta_em: null };
const OP_A = { ...opBase, id: uuid(11), opl: 'A9921.2612', opl_norm: 'a9921.2612', status_geral: 'Aguardando Cotacao Frete', status_almox: 'Kit OK', saida_conjunta_id: uuid(101) };
const OP_B = { ...opBase, id: uuid(12), opl: 'A9922.2612', opl_norm: 'a9922.2612', frete_responsavel: 'FOB', status_almox: 'Kit OK', saida_conjunta_id: uuid(101), saida_conjunta_pronta_em: '2026-12-11T12:00:00Z' };
const OP_C = { ...opBase, id: uuid(13), opl: 'A9923.2612', opl_norm: 'a9923.2612', status_geral: 'Aguardando Cotacao Frete', status_almox: 'Kit OK', saida_conjunta_id: uuid(102) };
const OP_D = { ...opBase, id: uuid(14), opl: 'A9924.2612', opl_norm: 'a9924.2612', frete_responsavel: 'FOB', saida_conjunta_id: uuid(102) };        // FOB, ainda não embalada
const OP_E = { ...opBase, id: uuid(15), opl: 'A9925.2612', opl_norm: 'a9925.2612', frete_responsavel: 'FOB', status_almox: 'Kit OK', saida_conjunta_id: uuid(102) };   // embalada, sem o aviso ao grupo
const OP_X = { ...opBase, id: uuid(16), opl: 'A9926.2612', opl_norm: 'a9926.2612' };                                                                        // sem grupo
const OP_Y = { ...opBase, id: uuid(17), opl: 'A9927.2612', opl_norm: 'a9927.2612', cliente_nome: 'ZZTESTE Outro', destino_cidade: 'Lages' };
const OPS = [OP_A, OP_B, OP_C, OP_D, OP_E, OP_X, OP_Y];

const frete = (n, extra) => ({ id: uuid(n), direcao: 'outbound', status: 'Cotação', descricao: 'Frete ' + n, origem: 'Palhoça/SC', destino: 'Tubarão/SC', data_prevista: '2026-12-20', data_coleta: null,
  data_entrega: null, transportadora: null, valor_frete: null, vencedora_id: null, vinculo_tipo: 'op_os', vinculo_id: null, vinculo_desc: null, quantidade_volumes: 1, peso_total: 10,
  medida_altura: 30, medida_largura: 30, medida_comprimento: 30, criado_em: '2026-12-10T12:00:00Z', criado_por_nome: 'ZZTESTE', grupo_envio_id: null, ...extra });
const FRETE_A = frete(51, { descricao: 'OP A9921.2612 — ZZTESTE', status: 'Pronto para Sair', transportadora: 'ZZTESTE Transp', vinculo_id: OP_A.id });
const FRETE_C = frete(52, { descricao: 'OP A9923.2612 — ZZTESTE', status: 'Cotação', vinculo_id: OP_C.id });

const membro = (op, estado, fretes = []) => ({ id: op.id, opl: op.opl, cliente_nome: op.cliente_nome, status_geral: op.status_geral, frete_responsavel: op.frete_responsavel,
  destino_cidade: op.destino_cidade, destino_uf: op.destino_uf, pronta_em: op.saida_conjunta_pronta_em, no_grupo: true, pausa_motivo: null, excluida: false, estado, fretes });
const grupo = (n, numero, membros) => ({ id: uuid(n), numero, situacao: 'aberta', observacao: null, criado_em: '2026-12-11T10:00:00Z', criado_por: 'ZZTESTE Comercial', saiu_em: null, saiu_por: null,
  desfeita_em: null, desfeita_por: null, desfeita_motivo: null, historico: [], atualizado_em: '2026-12-11T10:00:00Z', membros });
const G1 = grupo(101, 'SC-00007', [membro(OP_A, 'pronta', [{ id: FRETE_A.id, status: 'Pronto para Sair', transportadora: 'ZZTESTE Transp' }]), membro(OP_B, 'pronta')]);
const G2 = grupo(102, 'SC-00008', [membro(OP_C, 'falta_frete', [{ id: FRETE_C.id, status: 'Cotação', transportadora: null }]), membro(OP_D, 'falta_embalar'), membro(OP_E, 'falta_embalar')]);
const GRUPOS = [G1, G2];

// o que a cena muda de uma conferência para outra (a leitura dos grupos recusada; as OPs que o Almoxarifado devolve)
const estado = { recusarGrupos: false, opsDoAlmox: [] };
const simular = (url, r) => {
  if (/\/rpc\/op_saidas_conjuntas_ler/.test(url)) {
    if (estado.recusarGrupos) return { status: 500, body: { message: 'falha simulada' } };
    const c = corpoDe(r);
    if (c.p_ids) return { body: GRUPOS.filter(g => c.p_ids.includes(g.id)) };
    if (c.p_op) return { body: GRUPOS.filter(g => g.membros.some(m => m.id === c.p_op)) };
    return { body: GRUPOS };
  }
  if (/\/rpc\/op_saida_conjunta_candidatas/.test(url)) return { body: [OP_X, OP_Y].map(o => ({ id: o.id, opl: o.opl, cliente_nome: o.cliente_nome, status_geral: o.status_geral, frete_responsavel: o.frete_responsavel, destino_cidade: o.destino_cidade, destino_uf: o.destino_uf, tipo_projeto: o.tipo_projeto, fluxo_entrega: o.fluxo_entrega })) };
  if (/\/rest\/v1\/pcp_fretes\?/.test(url)) return { body: [FRETE_A, FRETE_C] };
  if (/\/rest\/v1\/(pcp_fretes_valores|pcp_cotacoes_fretes|pcp_cotacoes_fretes_valores|pcp_aprovacoes_fretes|pcp_aprovacoes_fretes_valores)\?/.test(url)) return { body: [] };
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(url) && /status_compra=eq\.Comprado/.test(url)) return { body: [] };
  if (/\/rest\/v1\/oples\?/.test(url)) {
    const um = OPS.filter(o => url.includes(o.id) || url.includes(o.opl) || url.includes(o.opl_norm));
    if (um.length) return { body: objeto(r.headers()) ? um[0] : um };
    if (estado.opsDoAlmox.length) return { body: objeto(r.headers()) ? estado.opsDoAlmox[0] : estado.opsDoAlmox };
    return { body: objeto(r.headers()) ? null : [] };
  }
  if (/\/rest\/v1\/(op_remessas|op_remessa_complementos|opl_anexos)\?/.test(url)) return { body: [] };
  if (/viacep|brasilapi|opencep|awesomeapi/.test(url)) return { body: { cep: '88701-402', localidade: 'Tubarão', uf: 'SC', city: 'Tubarão', state: 'SC' } };
  return null;
};
const escritaSimulada = (url, metodo, corpo, headers) => {
  if (/\/rpc\/op_saida_conjunta_registrar/.test(url)) return { body: { numero: 'SC-00007', saiu: true } };
  if (/\/rpc\/op_saida_conjunta_criar/.test(url)) return { body: { id: uuid(103), numero: 'SC-00009' } };
  if (/\/rpc\/op_saida_conjunta_embalada/.test(url)) return { body: { numero: 'SC-00008', saiu: false, pendentes: 'A9923.2612', liberadas: [] } };
  if (/\/rest\/v1\/rpc\//.test(url)) return { body: [] };
  if (/\/rest\/v1\//.test(url)) { const linha = { id: OP_D.id }; return { status: metodo === 'POST' ? 201 : 200, body: objeto(headers) ? linha : [linha] }; }
  return null;
};

module.exports = { uuid, objeto, corpoDe, OP_A, OP_B, OP_C, OP_D, OP_E, OP_X, OP_Y, OPS, FRETE_A, FRETE_C, G1, G2, GRUPOS, estado, simular, escritaSimulada };
