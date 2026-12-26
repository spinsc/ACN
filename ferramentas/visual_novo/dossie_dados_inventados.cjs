// Dados INVENTADOS do Dossiê da OP, do Dossiê do lote e da janela do lote (etapa 2 do visual novo). Parte dos dados da janela da OP e acrescenta o que está ligado a ela. Nada é real.
const { uuid, OPS, banco: bancoDaOp } = require('./op_dados_inventados.cjs');
const dia = n => new Date(Date.now() + n * 864e5 - 3 * 36e5).toISOString().slice(0, 10);
const ha = h => new Date(Date.now() - h * 36e5).toISOString();
const [CHEIA, , , CANCELADA, U1, U2] = OPS;
const LOTE = [
  { ...U1, chassi: '9BTESTE0000000501', placa: 'TST5A01', destino_cidade: 'Vale Azul', destino_uf: 'SC', observacoes_atencao: 'Não furar o teto.', resumo_servicos: 'Instalar a sirene.', prazo_entrega_comercial: dia(5), numero_nf: null },
  { ...U2, fluxo_entrega: 'envio_material', frete_responsavel: 'CIF', status_geral: 'Aguardando Almox', destino_cidade: 'Serra Clara', destino_uf: 'PR', resumo_servicos: 'Enviar a sirene.', prazo_entrega_comercial: dia(9), itens_vendidos: [{ nome: 'Sirene de teste', quantidade: 2 }] },
  { ...U1, id: uuid(16), opl: 'A9005.2612/03', opl_norm: 'a9005.2612/03', chassi: '9BTESTE0000000503', placa: 'TST5A03', destino_cidade: 'Vale Azul', destino_uf: 'SC', resumo_servicos: 'Instalar a sirene.' },
];
const LIGADA = { ...CHEIA, numero_nf_servico: '78', tempo_pcp_horas: 6.5, tempo_almoxarifado_horas: 3.25, data_liberacao_bom: ha(200), data_kiting: ha(90) };
const ops = OPS.map(o => o === CHEIA ? LIGADA : o === U1 ? LOTE[0] : o === U2 ? LOTE[1] : o).concat(LOTE[2]);
const da = (id, x) => ({ vinculo_id: id, vinculos: [], ...x });
const T = {
  demandas_setoriais: [{ id: uuid(800), opl_id: uuid(1), numero_demanda: 'DS-90', setor_destino: 'Chicotes', descricao: 'Chicote da sirene de teste', status: 'Em andamento', responsavel_nome: 'Lia Exemplo', data_abertura: ha(120) },
    { id: uuid(801), opl_id: null, numero_opl: 'A9001.2612', setor_destino: 'Serralheria', descricao: 'Suporte achado pelo texto', status: 'Concluída', responsavel_nome: 'Rui Exemplo', data_abertura: ha(220) }],
  demandas_avulsas: [da(uuid(1), { id: uuid(802), titulo: 'Conferir a faixa', descricao: 'Medir as duas laterais antes de imprimir.', setor: 'Engenharia', status: 'Pendente', responsavel_nome: 'Lia Exemplo', criado_em: ha(60) }),
    { id: uuid(803), vinculo_id: null, vinculos: [{ id: LOTE[0].id }, { id: LOTE[1].id }, { id: LOTE[2].id }], titulo: 'Gabarito do lote', setor: 'Serralheria', status: 'Em andamento', responsavel_nome: 'Rui Exemplo', criado_em: ha(50) }],
  pcp_fretes: [da(uuid(1), { id: uuid(804), descricao: 'Frete de teste', status: 'Em Trânsito', transportadora: 'Transportes de Teste', criado_em: ha(40) })],
  engenharia_desenvolvimento: [{ id: uuid(805), opl_id: uuid(1), opl_ids: [], titulo: 'Suporte novo de teste', descricao: 'Peça da grade', concluida: false, criado_por_nome: 'Otávio Exemplo', criado_em: ha(300) }],
  engenharia_horas_tarefas: [], agendamentos_manutencao: [{ id: uuid(806), opl_id: uuid(1), periodo: 'manhã', agendado_por: 'Rui Exemplo', data_agendamento: dia(3), observacoes: 'Trazer a chave.' }],
  ajustes_trabalhos: [{ id: uuid(807), opl: 'A9001.2612', numero_ajuste: 'AJ-9', descricao_defeito: 'Parafuso solto de teste', status_ajuste: 'Concluído', setor_origem: 'Produção', responsavel_ajuste: 'Rui Exemplo', data_abertura: ha(30) }],
  crm_oportunidades_basico: [{ id: CHEIA.crm_oportunidade_id, titulo: 'Viaturas de Vale Azul', numero_pv: '9001', responsavel_nome: 'Rui Exemplo', orgao: 'Prefeitura de Vale Azul', licitacao_processo_id: uuid(330) }],
  licitacao_pedidos: [{ id: uuid(331), licitacao_id: uuid(330), opl_id: uuid(1), opl: 'A9001.2612', quantidade: 4, data_pedido: dia(-20), documento: 'NE 900/2026' }],
  licitacoes_basico: [{ id: uuid(330), numero: 'PE 900/2026', orgao: 'Município de Vale Azul' }],
  cotacoes_precos_vinculos: [{ cotacao_id: uuid(332), tipo: 'licitacao', processo_id: uuid(330) }],
  cotacoes_precos: [{ id: uuid(332), nome: 'Formação de teste', versao: 2, status: 'finalizada', vencedora: true, criado_em: ha(500), criado_por: 'Rui Exemplo' }],
  terceiros_servicos: [{ id: uuid(808), numero: 'TS-90001', tipo_id: uuid(809), descricao: 'Plotagem das laterais', status: 'agendado', prestador_id: null, data_agendada: dia(2), valor_combinado: 700, ligacao_tipo: 'op', ligacao_id: uuid(1), criado_em: ha(70) }],
  terceiros_tipos: [{ id: uuid(809), nome: 'Plotagem', ativo: true }], terceiros_prestadores: [],
  oples_valores: [{ opl_id: uuid(1), op_id: uuid(1), id: uuid(1), valor_total: 45210.5, valor_mao_de_obra: 3200, valor_mao_de_obra_serralheria: 800 }, ...LOTE.map(o => ({ opl_id: o.id, op_id: o.id, id: o.id, valor_total: 1000 }))],
};
const LOGS_DO_LOTE = LOTE.map((o, i) => ({ id: uuid(820 + i), opl_id: o.id, numero_opl: o.opl, setor: 'Comercial', evento: `Unidade ${i + 1} aberta.`, status_anterior: null, status_novo: 'Em Espera PCP', usuario_nome: 'Marina Exemplo', data_hora: ha(300) }));

/** `falha`: expressão dos endereços recusados. `semLigados`: a OP existe e nada está ligado a ela. */
function banco({ falha, semLigados } = {}) {
  const deBaixo = bancoDaOp({ falha });
  return (url, r) => {
    if (r.method() !== 'GET' && !/\/rpc\//.test(url)) return null;
    if (falha && falha.test(url)) return { status: 500, body: { message: 'falha de prova' } };
    if (/\/rpc\/formacao_fichas/.test(url)) { const ids = JSON.parse(r.postData() || '{}').p_ids || []; return { body: semLigados ? [] : T.cotacoes_precos.filter(x => ids.includes(x.id)) }; }   // onda 6e
    const u = (() => { try { return decodeURIComponent(url.replace(/\+/g, ' ')); } catch { return url; } })();
    const tabela = (u.match(/\/rest\/v1\/([a-z_]+)\?/) || [])[1]; if (!tabela) return deBaixo(url, r);
    const q = Object.fromEntries([...u.slice(u.indexOf('?') + 1).matchAll(/([a-z_]+)=((?:eq|in|like|ilike|is|cs|not)\.[^&]*|\([^&]*\))/g)].map(m => [m[1], m[2]]));
    const objeto = /pgrst\.object/.test(String(r.headers().accept || ''));
    const passa = (x, k, f) => { if (k === 'or' || k === 'order') return true; const v = x[k]; if (/^eq\./.test(f)) return String(v) === f.slice(3); if (/^in\./.test(f)) return f.includes(String(v)); if (/^is\.null/.test(f)) return v == null; if (/^cs\./.test(f)) { const id = (f.match(/"id":"([^"]+)"/) || [])[1]; return (v || []).some(y => y.id === id); }
      if (/^i?like\./.test(f)) return new RegExp('^' + f.replace(/^i?like\./, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*') + '$', 'i').test(String(v ?? '')); return true; };
    const filtrar = l => l.filter(x => Object.entries(q).every(([k, f]) => passa(x, k, f)) && (!q.or || Object.values(x).some(v => (typeof v === 'string' && v.length > 6 && q.or.includes(v)) || (Array.isArray(v) && v.some(y => y && y.id && q.or.includes(y.id))))));
    const dar = l => ({ body: objeto ? l[0] || null : l, headers: { 'Content-Range': l.length ? `0-${l.length - 1}/${l.length}` : '*/0' } });
    if (tabela === 'oples') { const base = (q.or || '').match(/opl\.like\."?([^"%/]+)\//); return dar(base ? ops.filter(o => o.opl.startsWith(base[1])) : filtrar(ops)); }
    if (tabela === 'logs_movimentacao_opl') { const l = filtrar(LOGS_DO_LOTE); return l.length || /in\./.test(q.opl_id || '') ? dar(l) : deBaixo(url, r); }
    if (tabela === 'pcp_pedidos_compra' && /eq\.|in\./.test(q.vinculo_id || '')) return dar([]);
    if (T[tabela]) return dar(semLigados ? [] : filtrar(T[tabela]));
    return deBaixo(url, r);
  };
}
module.exports = { uuid, banco, LOTE, CANCELADA, simular: banco() };
