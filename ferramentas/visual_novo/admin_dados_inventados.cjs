// Dados INVENTADOS do Admin (etapa 27). `criar()` devolve um banco de mentira que guarda o que a tela grava. Nenhum nome, e-mail ou valor é real.
const EU = { id: '00000000-0000-0000-0000-000000000000', nome: 'ZZTESTE', email: 'zzteste@teste.local' };
const ID = n => `ffffffff-0000-4000-8000-0000000027${String(n).padStart(2, '0')}`;
const abrirUrl = u => { try { return decodeURIComponent(u.replace(/\+/g, ' ')); } catch { return u; } };
const ha = h => new Date(Date.now() - h * 36e5).toISOString();
const pessoa = (n, nome, x) => ({ id: ID(n), nome, email: nome.split(' ')[0].toLowerCase() + '@exemplo.invalid', perfil: 'Produção', ativo: true, abas_permitidas: ['dashboard', 'producao', 'pcp'], whatsapp: null, gestor_id: null, auth_id: null, created_at: ha(900), eh_dev: false,
  permissoes_crm: [], permissoes_rh: [], permissoes_terceiros: [], pode_alterar_numero_op: false, pode_aprovar_compra: false, pode_autorizar_rh: false, pode_copiar_op: false, pode_corrigir_data_nota: false, pode_deletar_anexos: false, pode_excluir_formacao: false, pode_excluir_op: false,
  pode_excluir_registros: false, pode_gerir_terceiros: false, pode_postar_inicio: false, primeiro_acesso: false, recebe_alerta_analise: false, ultimo_login: null, ve_todas_tarefas_financeiro: false, ver_saldos: false, ver_valores: true, ...x });
const cfg = (chave, valor) => ({ chave, valor });

function criar({ vazio = false } = {}) {
  const T = {
    auth_usuarios: [pessoa(1, 'MARINA EXEMPLO', { perfil: 'Admin', whatsapp: '5548999990000', pode_aprovar_compra: true, permissoes_crm: ['totais_vendas'] }), pessoa(2, 'RUI EXEMPLO', { gestor_id: ID(1), ver_valores: false }), pessoa(3, 'LIA EXEMPLO', { perfil: 'Perfil Inventado', abas_permitidas: [] }), pessoa(4, 'CAIO EXEMPLO', { ativo: false, perfil: 'Compras', abas_permitidas: ['dashboard', 'compras'] })],
    admin_perfis_sistema: [{ id: ID(11), nome: 'Perfil Inventado', descricao: 'Só para o teste', abas_permitidas: ['dashboard', 'crm', 'sac'], pode_autorizar_rh: true, extras: { pode_autorizar_rh: true, pode_copiar_op: true }, criado_em: ha(9) }, { id: ID(12), nome: 'Compras', descricao: '', abas_permitidas: ['dashboard', 'compras'], pode_autorizar_rh: false, extras: {}, criado_em: ha(8) }],
    plataformas_licitacao: [{ id: ID(21), nome: 'Plataforma Exemplo', desconto_pct: 2.5, retencao_pct: 1, ativo: true }, { id: ID(22), nome: 'Plataforma Antiga', desconto_pct: 0, retencao_pct: 0, ativo: false }],
    cotacoes_precos: [{ id: ID(23), plataforma_id: ID(21) }],
    compras_alcadas_aprovacao: [{ id: ID(31), nivel: 1, nome: 'Gerência', valor_minimo: 5000, perfis_aprovadores: ['Admin'], ativo: true }, { id: ID(32), nivel: 2, nome: 'Diretoria', valor_minimo: 1000, perfis_aprovadores: ['Admin', 'Gerente'], ativo: true }, { id: ID(33), nivel: 3, nome: 'Antiga', valor_minimo: 9000, perfis_aprovadores: [], ativo: false }],
    fretes_alcadas_aprovacao: [{ id: ID(34), nivel: 1, nome: 'Frete alto', valor_minimo: 1500, perfis_aprovadores: ['Logística'], ativo: true }],
    pcp_aprovacoes: [{ id: ID(35), tipo: 'alcada', status: 'pendente', nivel: 1 }], pcp_aprovacoes_fretes: [],
    compras_departamentos: [{ id: ID(41), nome: 'Engenharia', gestor_id: ID(2), gestor_nome: 'RUI EXEMPLO', ativo: true }, { id: ID(42), nome: 'Obras', gestor_id: ID(4), gestor_nome: 'CAIO EXEMPLO', ativo: false }],
    contratos_padrao: [{ id: ID(51), tipo: 'Comodato', nome: 'Comodato de equipamento', descricao: 'Empréstimo de equipamento inventado', arquivo_url: 'privado:contratos-padrao/x.pdf', arquivo_nome: 'comodato.pdf', ativo: true, criado_em: ha(5), criado_por: null }, { id: ID(52), tipo: 'Serviço', nome: 'Prestação de serviço', descricao: null, arquivo_url: 'privado:contratos-padrao/y.pdf', arquivo_nome: 'servico.pdf', ativo: false, criado_em: ha(6), criado_por: null }],
    notificacoes_responsaveis: [{ id: ID(61), perfil: 'PCP', usuario_id: ID(2), usuario: { nome: 'RUI EXEMPLO', ativo: true } }, { id: ID(62), perfil: 'Compras', usuario_id: ID(4), usuario: { nome: 'CAIO EXEMPLO', ativo: false } }],
    configuracoes_sistema: [cfg('email_fiscal_destino', 'fiscal@exemplo.invalid'), cfg('smtp_configurado', 'true'), cfg('cotacoes_ver_custos_margens', 'true'), cfg('cotacoes_ver_fornecedores', 'false'), cfg('cotacoes_ver_markup', 'false'), cfg('cotacoes_desconto_maximo_global', '10'), cfg('nfc_nome_empresa', 'Empresa Exemplo'), cfg('nfc_base_url', 'https://exemplo.invalid/veiculo.html'), cfg('frete_markup_pct', '30')],
    avisos_sistema: [{ id: ID(71), titulo: 'Reunião inventada', mensagem: 'Amanhã às 9h, na sala de teste.', tipo: 'admin', criticidade: 'alta', permanente: false, data_expiracao: ha(-30), ativo: true, criado_em: ha(3), criado_por: EU.email, criado_por_id: EU.id, criado_por_nome: EU.nome, criado_por_pessoa_id: EU.id }, { id: ID(72), titulo: 'Aviso vencido', mensagem: 'Já passou.', tipo: 'diretoria', criticidade: 'baixa', permanente: false, data_expiracao: ha(30), ativo: true, criado_em: ha(90), criado_por: EU.email, criado_por_id: EU.id, criado_por_nome: EU.nome, criado_por_pessoa_id: EU.id }],
    logs_movimentacao_opl: [{ id: ID(81), numero_opl: 'A9001.2612', setor: 'PCP', evento: 'Liberada para o kiting (inventado)', status_anterior: 'Em Espera PCP', status_novo: 'Aguardando Almox', usuario_nome: 'RUI EXEMPLO', usuario_email: null, data_hora: ha(2) }],
    oples: [{ id: ID(82), opl: 'A9001.2612', cliente_nome: 'Prefeitura Inventada', status_geral: 'Em Espera PCP', data_entrada: ha(20), veiculo_id: ID(91) }, { id: ID(83), opl: 'A9002.2612', cliente_nome: 'Empresa Exemplo', status_geral: 'Faturado', data_entrada: ha(40), veiculo_id: null }],
    lixeira: [{ id: ID(84), tabela: 'oples', registro_id: ID(85), dados: { id: ID(85), opl: 'A9009.2612', cliente_nome: 'Cliente Inventado', status_geral: 'Cancelado' }, restaurado: false, restaurado_em: null, deletado_em: ha(2) }, { id: ID(86), tabela: 'clientes', registro_id: ID(87), dados: { id: ID(87), nome: 'Cliente apagado', tipo: 'PJ' }, restaurado: false, restaurado_em: null, deletado_em: ha(23.5) }],
    clientes: [], feriados: [{ id: ID(88), data: '2026-12-25', data_fim: null, nome: 'Natal', abrangencia: 'nacional', criado_por_nome: null }, { id: ID(89), data: '2026-12-21', data_fim: '2027-01-02', nome: 'Férias coletivas inventadas', abrangencia: 'ferias', criado_por_nome: null }],
    fluxo_config: [{ fluxo: 'adaptacao_matriz', veiculo_modo: 'obrigatorio' }],
    veiculos: [{ id: ID(91), marca: 'MARCA', modelo: 'Modelo', nome_exibicao: 'Modelo Exemplo', tipo: 'carros', ano_de: 2024, ano_ate: 2026, criado_por_nome: 'RUI EXEMPLO', criado_em: ha(300), observacoes: 'Veículo inventado', ativo: true }],
    veiculos_fipe_sync: [{ id: 1, rodou_em: ha(24 * 90), rodou_por: 'RUI EXEMPLO', observacao: null }], veiculos_fipe_marcas: [{ id: 1 }], veiculos_fipe_modelos: [{ id: 1 }, { id: 2 }],
    audit_log: [{ id: ID(95), entity_type: 'auth_usuarios', entity_id: ID(2), user_nome: 'MARINA EXEMPLO', created_at: ha(4), change_type: 'UPDATE', field_name: 'perfil', old_value: 'Compras', new_value: 'Produção', metadata: {} }],
    demandas_setoriais: [], usuarios_renomeios: [{ usuario_id: ID(2), registros: 1234, em: ha(0) }],
  };
  if (vazio) for (const k of Object.keys(T)) if (k !== 'auth_usuarios') T[k] = [];
  const falha = {}, gravacoes = [], lidas = [];
  const ler = (url, r) => {
    const u = abrirUrl(url), tab = (/\/rest\/v1\/([a-z_]+)\?/.exec(u) || [])[1];
    if (!tab || !(tab in T) || /[?&]auth_id=/.test(u) || (tab === 'auth_usuarios' && !/order=nome|perfil=eq|select=id&/.test(u))) return null;
    lidas.push(u); if (falha[tab]) return { status: 500, body: { message: 'leitura recusada no teste', code: 'XX000' } };
    let l = T[tab];
    for (const [, k, v] of u.matchAll(/[?&](id|plataforma_id|perfil|ativo|nivel|status|tipo|setor|restaurado|entity_id|usuario_id)=eq\.([^&]*)/g)) l = l.filter(x => String(x[k]) === v);
    const op = /numero_opl=ilike\.%([^%]*)%/.exec(u); if (op) l = l.filter(x => x.numero_opl.includes(op[1]));
    const chaves = /chave=in\.\(([^)]*)\)/.exec(u); if (chaves) l = l.filter(x => chaves[1].includes(x.chave));
    const cab = { 'Content-Range': `0-${Math.max(0, l.length - 1)}/${l.length}`, 'Access-Control-Expose-Headers': 'Content-Range' };
    if (/pgrst\.object/.test(String((r && r.headers().accept) || ''))) return { body: l[0] || null };
    return { body: l, headers: cab };
  };
  const gravar = (url, metodo, dados) => {
    const u = abrirUrl(url), tab = (/\/(?:rest\/v1\/(?:rpc\/)?|functions\/v1\/)([a-z_-]+)/.exec(u) || [])[1] || (/storage/.test(u) ? 'storage' : u); let corpo = {}; try { corpo = JSON.parse(dados || '{}'); } catch { /* arquivo */ }
    if (tab !== 'ver_como_encerrar') gravacoes.push({ tab, metodo, corpo, url: u });
    if (falha['gravar:' + tab]) return { status: 500, body: { message: 'gravação recusada no teste', code: 'XX000' } };
    if (tab === 'auth_confirmar_senha') return { body: corpo.p_senha === 'certa' };
    if (tab === 'auth_admin_definir_senha') return { body: corpo.p_admin_senha === 'certa' ? { ok: true } : { ok: false, erro: 'sem_permissao' } };
    if (/^(save-email-config|send-email)$/.test(tab)) return { body: { ok: true } };
    if (/ver_como_iniciar/.test(tab)) return { body: { ok: false, erro: 'teste' } };
    if (!T[tab]) return { status: 201, body: Array.isArray(corpo) ? corpo : [corpo] };
    const id = (/[?&]id=eq\.([^&]*)/.exec(u) || [])[1], ids = id ? [id] : ((/[?&]id=in\.\(([^)]*)\)/.exec(u) || [])[1] || '').split(',').map(s => s.replace(/"/g, '')).filter(Boolean);
    const alvo = ids.length ? T[tab].filter(x => ids.includes(String(x.id))) : [];
    if (metodo === 'PATCH') { alvo.forEach(x => Object.assign(x, corpo)); return { body: alvo }; }
    if (metodo === 'DELETE') { const todos = ids.length ? alvo : T[tab].slice(); T[tab] = T[tab].filter(x => !todos.includes(x)); return { body: todos, headers: { 'Content-Range': `*/${todos.length}`, 'Access-Control-Expose-Headers': 'Content-Range' } }; }
    const novos = (Array.isArray(corpo) ? corpo : [corpo]).map((c, i) => ({ id: ID(70 + T[tab].length + i + 20), ...c }));
    if (/on_conflict=/.test(u)) { const k = /on_conflict=([a-z_]+)/.exec(u)[1]; novos.forEach(n => { const v = T[tab].find(x => x[k] === n[k]); if (v) Object.assign(v, n); else T[tab].push(n); }); } else T[tab].push(...novos);
    return { status: 201, body: /pgrst\.object|select=id/.test(u) && novos.length === 1 && tab === 'auth_usuarios' ? novos[0] : novos };
  };
  return { T, falha, gravacoes, lidas, ler, gravar };
}
module.exports = { criar, ID, EU };
