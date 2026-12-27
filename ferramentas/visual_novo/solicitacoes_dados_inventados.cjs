// Dados INVENTADOS de Demandas gerais, Minhas solicitações e Manuais (etapa 26). `criar()` devolve um banco de mentira que guarda o que a tela grava. Nenhum nome é real.
const EU = { id: '00000000-0000-0000-0000-000000000000', nome: 'ZZTESTE', email: 'zzteste@teste.local' };
const ID = n => `ffffffff-0000-4000-8000-0000000026${String(n).padStart(2, '0')}`;
const abrirUrl = u => { try { return decodeURIComponent(u.replace(/\+/g, ' ')); } catch { return u; } };
const ha = h => new Date(Date.now() - h * 36e5).toISOString();
const OUTRA = { criado_por: 'marina@exemplo.invalid', criado_por_nome: 'Marina Exemplo' }, MEU = { criado_por: EU.email, criado_por_nome: EU.nome };
const demanda = (n, titulo, x) => ({ id: ID(n), titulo, descricao: null, setor: 'Serralheria', status: 'Pendente', prioridade: 'Média', prazo: null, criado_em: ha(n), atualizado_em: ha(n), responsavel_nome: null, vinculo_tipo: null, vinculo_id: null, vinculo_descricao: null,
  vinculos: [], itens: [], informacoes: [], motivo_cancelamento: null, cancelada_em: null, cancelada_por: null, observacoes: null, centro_custo: null, pintura: false, pintura_tipo: null, membros: [], pagamento_terceiro: null, etapas: [], data_inicio: null, data_fim: null, grupo_id: null, ...MEU, ...x });
const compra = (n, x) => ({ id: ID(n), numero_pedido: 'PC-900' + n, descricao_material: 'Material inventado\nPrimeiro item', quantidade: 1, status_compra: 'Pendente', valor_compra: null, comprador_nome: null, fornecedor: null, prazo_entrega: null, data_prevista_recebimento: null, data_criacao: ha(n), ultima_movimentacao_em: ha(n),
  vinculo_tipo: null, vinculo_descricao: null, opl: null, numero_oc: null, centro_custo: null, motivo_descarte: null, reprocessos: 0, observacoes_compra: null, itens: [], criado_por_setor: 'Setor de teste', link_url: null, observacoes: null, data_recebimento_real: null, forma_recebimento: null,
  coletado_em: null, vencedoras: null, vencedora_id: null, tem_divergencia: false, status_antes_devolucao: null, motivo_devolucao: null, devolvida_em: null, corrigida_em: null, ...MEU, ...x });
const ajuste = (n, texto, x) => ({ id: ID(n), numero_demanda: 'D-' + n, descricao: '[AJUSTE] ' + texto, setor_destino: 'Engenharia', setor_origem: 'Ajustes', status: 'Pendente', prioridade: null, data_abertura: ha(n), data_inicio: null, data_conclusao: null, updated_at: ha(n), responsavel_nome: null, numero_opl: null, opl: null,
  chassi: null, tipo_solicitacao: null, quantidade: null, unidade: null, logs_demanda: [], observacoes_execucao: null, centro_custo: null, anexos: [], valor_compra: null, data_prevista_recebimento: null, sac_os_id: null, tempo_execucao_horas: null, ...OUTRA, ...x });

function criar({ vazio = false } = {}) {
  const T = vazio ? { demandas_avulsas: [], demandas_setoriais: [], pcp_pedidos_compra: [], analise_solicitacoes: [] } : {
    demandas_avulsas: [
      demanda(1, 'Suporte da sirene inventado', { descricao: 'Fazer dois suportes.\nPreto fosco.', prazo: '2027-01-20T15:00:00Z', responsavel_nome: 'Rui Exemplo', vinculo_tipo: 'op', vinculo_id: ID(90), vinculo_descricao: 'A9001.2612 — Prefeitura Inventada', prioridade: 'Alta', observacoes: 'Combinar a furação.', centro_custo: 'Centro inventado', pintura: true, pintura_tipo: 'eletrostática',
        itens: [{ nome: 'Suporte dobrado', quantidade: 2, descricao: '3 mm', valor_unitario: 55 }], membros: [{ email: 'lia@exemplo.invalid', nome: 'Lia Exemplo' }], informacoes: [{ texto: 'Primeira nota.', usuario: 'Rui Exemplo', data: ha(5) }, { texto: 'Segunda nota.', usuario: 'Rui Exemplo', data: ha(2) }],
        etapas: [{ num: 1, setor: 'Serralheria', obs_criacao: 'Corte', responsavel_nome: 'Rui Exemplo', status: 'Pendente' }], data_inicio: ha(4) }),
      demanda(2, 'Pagar plotagem inventada', { setor: 'Financeiro', status: 'Em Andamento', grupo_id: ID(80), pagamento_terceiro: { favorecido: 'Plotagem Exemplo', documento: '00.000.000/0001-00', valor: 1250.5, vencimento: '2027-01-15', tipo: 'servico', forma: 'pix', dados_pagamento: 'chave inventada', observacao: 'Sem pressa' } }),
      demanda(3, 'Demanda concluída inventada', { status: 'Concluída', data_fim: ha(1) }),
      demanda(4, 'Demanda cancelada inventada', { status: 'Cancelada', cancelada_em: ha(1), cancelada_por: 'Marina Exemplo', motivo_cancelamento: 'Aberta duas vezes' }),
      demanda(5, 'Demanda de outra pessoa', { ...OUTRA, setor: 'Engenharia', membros: [{ email: EU.email, nome: EU.nome, pessoa_id: EU.id }] })],
    demandas_setoriais: [
      ajuste(11, 'Trocar o desenho do painel', { status: 'Em Andamento', data_inicio: ha(2), numero_opl: 'A9002.2612', responsavel_nome: 'Lia Exemplo', logs_demanda: [{ texto: 'Prioridade: Alta', usuario: 'Marina Exemplo', hora: ha(11) }] }),
      ajuste(12, 'Cotar parafusos', { setor_destino: 'Compras', tipo_solicitacao: 'cotacao' }),
      ajuste(13, 'Ajuste já terminado', { status: 'Concluido', data_conclusao: ha(3), tempo_execucao_horas: 2.5, logs_demanda: [{ texto: 'Feito', usuario: 'Lia Exemplo', hora: ha(3) }] }),
      ajuste(14, 'Chicote inventado', { ...MEU, descricao: 'Chicote inventado', setor_destino: 'Chicotes', setor_origem: 'PCP', quantidade: 3, unidade: 'un', tipo_solicitacao: 'falta_op', numero_opl: 'A9003.2612', chassi: '9ZZINVENTADO', valor_compra: 77, anexos: [{ nome: 'desenho.pdf', url: 'https://exemplo.invalid/desenho.pdf' }], logs_demanda: [{ texto: 'Começou', usuario: 'Rui Exemplo', hora: ha(1) }] })],
    pcp_pedidos_compra: [
      compra(21, { status_compra: 'Devolvida', status_antes_devolucao: 'Em Andamento', motivo_devolucao: 'A quantidade está errada', devolvida_em: ha(1), itens: [{ nome: 'Parafuso inventado', quantidade: 10 }, { nome: 'Porca inventada', quantidade: 5 }] }),
      compra(22, { status_compra: 'Aprovado', fornecedor: 'Fornecedor Exemplo', prazo_entrega: '2027-01-10', vinculo_tipo: 'op', vinculo_descricao: 'A9001.2612', centro_custo: 'Centro inventado', comprador_nome: 'Comprador Exemplo', link_url: 'https://exemplo.invalid/peca', observacoes_compra: 'Prioridade: Alta\nComprar da marca X', numero_oc: 'OC-2026-9022', data_prevista_recebimento: '2027-01-12',
        forma_recebimento: 'coleta', reprocessos: 1, descricao_material: 'Material aprovado', itens: [{ nome: 'Item A', quantidade: 1, valor_unitario: 10 }, { nome: 'Item B', quantidade: 2 }] }),
      compra(23, { status_compra: 'Recebido', data_recebimento_real: '2026-12-20', descricao_material: 'Material recebido' }), compra(24, { status_compra: 'Descartada', motivo_descarte: 'Não precisa mais', descricao_material: 'Material descartado' }),
      compra(25, { status_compra: 'Comprado', descricao_material: 'Material comprado', itens: [{ nome: 'Item C', quantidade: 1 }, { nome: 'Item D', quantidade: 1 }] })],
    analise_solicitacoes: [{ id: ID(31), origem: 'crm', origem_titulo: 'Card inventado', origem_numero: '', status: 'em_andamento', criado_por: EU.nome, criado_em: ha(31), cancelada_em: null, cancelada_por: null, motivo_cancelamento: null, analise_setores: [{ setor: 'Engenharia', status: 'analisado', analisado_em: ha(3), analisado_por: 'Lia Exemplo' }, { setor: 'Compras', status: 'pendente', analisado_em: null, analisado_por: null }] }],
  };
  Object.assign(T, { pcp_pedidos_compra_anexos: vazio ? [] : [{ id: ID(41), pedido_id: ID(22), nome: 'orçamento inventado.pdf', url: 'privado:compras-anexos/x/orcamento.pdf', criado_em: ha(2) }], demanda_avulsa_anexos: vazio ? [] : [{ id: ID(42), demanda_id: ID(1), nome: 'medidas.pdf', url: 'privado:demandas-avulsas/x/medidas.pdf', descricao: 'Medidas finais', criado_em: ha(2) }],
    frota_reservas: vazio ? [] : [{ id: ID(43), frota_id: ID(44), demanda_id: ID(1), data_inicio: '2027-01-04', data_fim: '2027-01-05', motivo: 'Buscar material', responsavel_nome: 'Rui Exemplo', observacao: null, status: 'ativa', motivo_cancelamento: null }], frota_veiculos: [{ id: ID(44), apelido: 'Furgão inventado', modelo: 'Modelo X', placa: 'ZZZ1A26' }],
    pcp_pedidos_compra_valores: vazio ? [] : [{ pedido_id: ID(22), valor_compra: 432.1 }], pcp_pedidos_compra_historico: [{ pedido_id: ID(21), usuario_nome: 'Comprador Exemplo', criado_em: ha(1), tipo: 'devolucao' }],
    auth_usuarios: [{ email: EU.email, nome: EU.nome, perfil: 'Admin', ativo: true }, { email: 'marina@exemplo.invalid', nome: 'Marina Exemplo', perfil: 'Producao', ativo: true }] });
  const falha = {}, gravacoes = [], lidas = []; const naoVistos = vazio ? [] : [ID(11)];
  const ler = (url, r) => {
    const u = abrirUrl(url);
    if (/rpc\/entidades_com_alteracao_nao_vista/.test(u)) return { body: naoVistos };
    const tab = (/\/rest\/v1\/([a-z_]+)\?/.exec(u) || [])[1]; if (!tab || !(tab in T) || (tab === 'auth_usuarios' && !/order=nome/.test(u))) return null;
    lidas.push(u); if (falha[tab]) return { status: 500, body: { message: 'leitura recusada no teste', code: 'XX000' } };
    let l = T[tab];
    for (const [, k, v] of u.matchAll(/[?&](id|pedido_id|demanda_id|criado_por)=eq\.([^&]*)/g)) l = l.filter(x => String(x[k]) === v);
    if (/criado_por=ilike\./.test(u)) l = l.filter(x => x.criado_por === EU.email);
    const dentro = /[?&]criado_por=in\.\(([^)]*)\)/.exec(u); if (dentro && tab === 'demandas_avulsas') l = l.filter(x => dentro[1].includes(x.criado_por));
    const membro = /[?&]membros=cs\.(\[\{.*?\}\])/.exec(u); if (membro) { const m = JSON.parse(membro[1])[0]; l = l.filter(x => x.membros.some(y => Object.entries(m).every(([k, v]) => y[k] === v))); }
    if (/descricao=ilike\.\[AJUSTE\]/.test(u)) l = l.filter(x => x.descricao.startsWith('[AJUSTE]'));
    return { body: /pgrst\.object/.test(String((r && r.headers().accept) || '')) ? l[0] || null : l };
  };
  const gravar = (url, metodo, dados) => {
    const u = abrirUrl(url), tab = (/\/rest\/v1\/(?:rpc\/)?([a-z_]+)/.exec(u) || [])[1]; let corpo = {}; try { corpo = JSON.parse(dados || '{}'); } catch { /* arquivo */ }
    if (tab === 'entidades_com_alteracao_nao_vista') return { body: naoVistos };
    if (tab !== 'ver_como_encerrar') gravacoes.push({ tab, metodo, corpo: Array.isArray(corpo) ? corpo[0] : corpo, url: u });
    if (falha['gravar:' + tab]) return { status: 500, body: { message: 'gravação recusada no teste', code: 'XX000' } };
    if (metodo === 'PATCH' && T[tab]) { const id = (/[?&]id=eq\.([^&]*)/.exec(u) || [])[1]; T[tab].filter(x => x.id === id).forEach(x => Object.assign(x, corpo)); }
    if (metodo === 'POST' && tab === 'pcp_pedidos_compra_anexos') T[tab].push({ id: ID(60 + T[tab].length), criado_em: ha(0), ...(Array.isArray(corpo) ? corpo[0] : corpo) });
    return { status: 201, body: Array.isArray(corpo) ? corpo : [corpo] };
  };
  return { T, falha, gravacoes, lidas, naoVistos, ler, gravar };
}
module.exports = { criar, ID, EU };
