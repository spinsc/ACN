// Dados INVENTADOS da janela da OP (etapa 2 do visual novo). Nenhum nome, cliente, chassi ou número é real.
const uuid = n => `cccccccc-0000-4000-8000-${String(n).padStart(12, '0')}`;
const dia = n => new Date(Date.now() + n * 864e5 - 3 * 36e5).toISOString().slice(0, 10);
const ha = h => new Date(Date.now() - h * 36e5).toISOString();
const op = (n, x) => ({
  id: uuid(n), opl: `A90${String(n).padStart(2, '0')}.2612`, opl_norm: `a90${String(n).padStart(2, '0')}.2612`, status_geral: 'Em Espera PCP', tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', faturamento_empresa: 'ACN',
  cliente_nome: 'Prefeitura de Vale Azul', modelo: 'Carro de teste', quantidade: 1, itens_vendidos: [], bom_itens: [], origem_venda: 'licitacao', data_criacao: ha(400), data_entrada: dia(-16), data_chegada_pcp: ha(390), veiculo_id: null, ...x,
});
const item = (nome, quantidade, codigo, x) => ({ item_id: null, nome, codigo, quantidade, unidade: 'un', ...x });
/** A cheia: tudo o que a janela sabe mostrar numa OP de adaptação. */
const CHEIA = op(1, {
  data_prevista_entrega: dia(-3), data_chegada_veiculo: dia(-8), veiculo_chegou_em: ha(180), veiculo_chegou_por: 'Lia Exemplo', prazo_dias_apos_chegada: 5, data_aceite_cliente: dia(-15), prazo_entrega_producao: dia(-4), prazo_entrega_comercial: dia(-3), prazo_garantia: '12 meses',
  cliente_documento: '11222333000181', cliente_final: 'Guarda de Vale Azul', vendedor: 'Rui Exemplo', canal_venda: 'Licitação direta', edital: 'PE 900/2026', proposta: 'P-9001', numero_nf: null, criado_por_nome: 'Marina Exemplo', crm_oportunidade_id: uuid(300),
  veiculo_id: uuid(310), chassi: '9BTESTE0000000001', placa: 'TST0A00', veiculo: 'Viatura de teste', local_instalacao: 'Matriz', destino_cidade: 'Vale Azul', destino_uf: 'SC', destino_cep: '88000-000', frete_responsavel: null, envio_obs: 'Avisar a portaria antes de chegar.',
  itens_vendidos: [{ nome: 'Barra sinalizadora de teste', quantidade: 1 }, { nome: 'Sinalizador vermelho de teste', quantidade: 4, descricao: 'na grade' }],
  bom_itens: [item('Barra sinalizadora de teste', 1, '9001'), item('Sinalizador vermelho de teste', 4, '9002'), item('Chicote da sirene de teste', 1, '9003')],
  kit_conferencia: { conferido_por: 'Otávio Exemplo', divergente: true, agrupado: true, linhas: [{ nome: 'Barra sinalizadora de teste', codigo: '9001', unidade: 'un', planejado: 1, separado: 1, seriais: 'SN-4471' }, { nome: 'Sinalizador vermelho de teste', codigo: '9002', unidade: 'un', planejado: 4, separado: 4 }, { nome: 'Chicote da sirene de teste', codigo: '9003', unidade: 'un', planejado: 1, separado: 0, obs: 'sem saldo na prateleira' }] },
  seriais_equipamentos: 'BARRA: SN-4471\nSINALIZADOR: V-1, V-2, V-3, V-4', servico_terceiro: true, tipos_servico_terceiro: ['Plotagem', 'Película'], obs_servico_terceiro: 'Faixas nas duas laterais.',
  resumo_servicos: 'Instalar a barra e os sinalizadores.\nDesenho em https://exemplo.invalid/desenho', especificacoes: 'Barra no teto, sem rack.', observacoes_comercial: 'Cliente pediu foto antes da entrega.', observacoes: 'Chave reserva no painel.', observacoes_atencao: 'Não furar o teto.',
  fotos_veiculo: [{ nome: 'frente.jpg', url: 'privado:opl/x/frente.jpg', criado_por_nome: 'Lia Exemplo' }], responsavel_comercial: 'Rui Exemplo', responsavel_engenharia: 'Lia Exemplo', responsavel_almox: 'Otávio Exemplo', responsavel_producao: 'Rui Exemplo', status_bom: 'BOM Liberado', status_almox: 'Separando',
  boxes: ['BOX 03'], boxes_historico: [{ boxes: ['BOX 03'], entrou_em: ha(30), saiu_em: null, por: 'Rui Exemplo' }], tem_mo_adaptacao: true, tem_mo_serralheria: true,
  cnpj_faturamento: '11.222.333/0001-81', razao_social_faturamento: 'Município de Vale Azul', centro_custo: 'PROD-900', observacoes_faturamento: 'Uma nota por carro.',
});
const OPS = [
  CHEIA,
  op(2, { status_geral: 'Aguardando Liberacao Comercial', resultado_cq: 'Aprovado', origem_venda: null, cliente_nome: 'Condomínio Mirante' }),
  op(3, { status_geral: 'Aguardando Almox', tipo_projeto: 'Garantia', fluxo_entrega: 'envio_material', garantia_id: uuid(320), data_chegada_pcp: null, frete_responsavel: 'CIF', cliente_nome: 'Transportes Horizonte' }),
  op(4, { status_geral: 'Cancelado', cliente_nome: 'Autarquia de Trânsito' }),
  op(5, { opl: 'A9005.2612/01', opl_norm: 'a9005.2612/01', itens_vendidos: [{ nome: 'Sirene de teste', quantidade: 1 }], quantidade: 1 }),
  op(6, { opl: 'A9005.2612/02', opl_norm: 'a9005.2612/02', itens_vendidos: [{ nome: 'Sirene de teste', quantidade: 1 }] }),
  op(7, { status_geral: 'Faturado', data_emissao_nf: ha(50), numero_nf: '9007', numero_nf_servico: '77', data_entrega: dia(-1), cliente_nome: 'Rodovias do Sul' }),
  op(8, { status_geral: 'Devolvida PCP', pausa_comercial_em: ha(5), pausa_comercial_por: 'Rui Exemplo', pausa_comercial_motivo: 'cliente vai trocar o carro', cliente_nome: 'Shopping Boa Vista' }),
  op(9, { status_geral: 'Aguardando Embalagem', fluxo_entrega: 'envio_material', frete_responsavel: 'FOB', cliente_nome: 'Defesa Civil Regional' }),
];
const VALORES = [{ opl_id: uuid(1), op_id: uuid(1), id: uuid(1), valor_total: 45210.5, valor_mao_de_obra: 3200, valor_mao_de_obra_serralheria: 800 }];
const LOGS = Array.from({ length: 7 }, (_, i) => ({ id: uuid(400 + i), opl_id: uuid(1), numero_opl: 'A9001.2612', setor: ['Comercial', 'PCP', 'Almoxarifado'][i % 3], evento: ['OP aberta.', 'BOM liberada para o kiting.', 'Falta o chicote da sirene na lista.'][i % 3], status_anterior: 'Aguardando Almox', status_novo: i ? 'Aguardando Almox' : 'Em Espera PCP', usuario_nome: 'Otávio Exemplo', data_hora: ha(24 * (i + 1)) }));
const COMPRAS = [
  { id: uuid(500), numero_pedido: 'PC-90001', descricao_material: 'Suporte de retrovisor de teste', status_compra: 'Aprovado', data_prevista_recebimento: dia(4), opl: 'A9001.2612', valor_compra: null },
  { id: uuid(501), numero_pedido: 'PC-90002', descricao_material: 'Rack de teto de teste, com um nome bem comprido para ver como a linha quebra no celular', status_compra: 'Comprado', data_prevista_recebimento: dia(-2), opl: 'A9001.2612', valor_compra: null },
  { id: uuid(502), numero_pedido: 'PC-90003', descricao_material: 'Abraçadeiras', status_compra: 'Recebido', data_prevista_recebimento: dia(-9), opl: 'A9001.2612', valor_compra: null },
  { id: uuid(503), numero_pedido: 'PC-90004', descricao_material: 'Silicone', status_compra: 'Pendente', data_prevista_recebimento: null, opl: 'A9001.2612', valor_compra: null },
];
const ANEXOS = [
  { id: uuid(510), opl_id: uuid(1), nome: 'pedido do cliente.pdf', url: 'privado:opl-anexos/x/pedido.pdf', tipo: 'proposta', setor: 'Comercial', criado_por: 'Rui Exemplo', criado_em: ha(300) },
  { id: uuid(511), opl_id: uuid(1), nome: 'foto da grade.jpg', url: 'privado:opl-anexos/x/grade.jpg', tipo: 'foto', setor: 'Produção', criado_por: 'Lia Exemplo', criado_em: ha(200) },
];
const EQUIPE = [{ id: uuid(520), tipo: 'op', referencia_id: uuid(1), papel: 'responsavel', tecnico_id: uuid(600), tecnico_nome: 'Rui Exemplo' }, { id: uuid(521), tipo: 'op', referencia_id: uuid(1), papel: 'apoio', tecnico_id: uuid(601), tecnico_nome: 'Lia Exemplo' }];
const PESSOAS = [['Rui Exemplo', 600], ['Lia Exemplo', 601], ['Otávio Exemplo', 602]].map(([nome, n]) => ({ id: uuid(n), nome, email: `p${n}@exemplo.invalid`, perfil: 'Produção', ativo: true, status: 'Ativo', departamento: 'Produção', cargo: 'Técnico', percentual_comissao: n === 600 ? 1 : null }));
const CQ = [{ seriais_instalados: [{ item: 'Barra de teste', quantidade: 1, seriais: ['SN-4471'] }, { item: 'Sirene de teste', quantidade: 1, sem_serial: true, motivo: 'etiqueta ilegível' }], data_auditoria: ha(20), auditor_nome: 'Lia Exemplo', opl_id: uuid(1) }];

/** `falha`: expressão dos endereços recusados. `naoLidos`: campos que outra pessoa mudou. */
function banco({ falha, naoLidos = [] } = {}) {
  return (url, r) => {
    if (r.method() !== 'GET' && !/\/rpc\//.test(url)) return null;
    if (falha && falha.test(url)) return { status: 500, body: { message: 'falha de prova' } };
    const u = url.replace(/\+/g, ' ').replace(/(%[0-9A-Fa-f]{2})+/g, x => { try { return decodeURIComponent(x); } catch { return x; } }), eq = k => (u.match(new RegExp(`[?&]${k}=eq\\.([^&]+)`)) || [])[1], dentro = k => (u.match(new RegExp(`[?&]${k}=in\\.\\(([^)]*)\\)`)) || [])[1];
    const um = l => ({ body: /pgrst\.object/.test(String(r.headers().accept || '')) ? l[0] || null : l });
    const daOp = l => { const id = eq('opl_id') || eq('referencia_id'); return id ? l.filter(x => (x.opl_id || x.referencia_id) === id) : l.filter(x => (dentro('opl_id') || dentro('referencia_id') || x.opl_id || x.referencia_id).includes(x.opl_id || x.referencia_id)); };
    if (/\/rest\/v1\/oples\?/.test(u)) {
      let l = OPS; const like = (u.match(/[?&]opl=like\.([^&]+)/) || [])[1];
      if (eq('id')) l = l.filter(o => o.id === eq('id')); if (dentro('id')) l = l.filter(o => dentro('id').includes(o.id));
      if (eq('opl')) l = l.filter(o => o.opl === eq('opl')); if (eq('opl_norm')) l = l.filter(o => o.opl_norm === eq('opl_norm'));
      if (like) l = l.filter(o => o.opl.startsWith(like.replace(/[%*]$/, '').replace(/\\/g, '')));
      return um(l);
    }
    if (/\/oples_valores\?/.test(u)) { const v = VALORES.filter(x => u.includes(x.id)); return um(v); }
    if (/\/logs_movimentacao_opl\?/.test(u)) return { body: daOp(LOGS) };
    if (/\/pcp_pedidos_compra\?/.test(u)) return eq('id') ? um(COMPRAS.filter(c => c.id === eq('id'))) : { body: /A9001\.2612/.test(u) ? COMPRAS : [] };
    if (/\/pcp_pedidos_compra_valores\?/.test(u)) return { body: [{ pedido_id: uuid(500), valor_compra: 320.4 }] };
    if (/\/opl_anexos\?/.test(u)) return { body: eq('tipo') ? [] : daOp(ANEXOS) };
    if (/\/responsaveis_producao\?/.test(u)) return { body: daOp(EQUIPE) };
    if (/\/cq_auditorias\?/.test(u)) return um(daOp(CQ));
    if (/\/op_acompanhamentos\?/.test(u)) { const l = /A9001\.2612/.test(u) ? [{ id: uuid(530), texto: 'O cliente confirmou a faixa.\nVer com @Lia Exemplo.', usuario_nome: 'Marina Exemplo', setor: 'Comercial', criado_em: ha(9) }] : []; return { body: l, headers: { 'Content-Range': l.length ? `0-0/${l.length + 2}` : '*/0' } }; }
    if (/\/veiculos\?/.test(u)) return um([{ id: uuid(310), marca: 'Marca Teste', nome_exibicao: 'CARRO DE TESTE', ano_inicio: 2024, ano_fim: 2026, tipo: 'carros' }]);
    if (/\/(rh_funcionarios_basico|auth_usuarios)\?/.test(u) && !/[?&](id|auth_id|email)=eq\./.test(u)) return { body: PESSOAS };
    if (naoLidos.length && /\/audit_log\?/.test(u)) return { body: naoLidos.map((f, i) => ({ id: uuid(540 + i), entity_type: 'oples', entity_id: uuid(1), field_name: f, user_id: uuid(602), user_nome: 'Otávio Exemplo', change_type: 'UPDATE', created_at: ha(1), metadata: {} })) };
    return null;
  };
}
module.exports = { uuid, OPS, banco, simular: banco() };
