// Dados INVENTADOS de Licitações para os testes do visual novo (etapa 16). `criar()` devolve um banco de mentira que guarda o que a tela grava.
const diaMais = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ID = (n) => `eeeeeeee-0000-4000-8000-0000000016${String(n).padStart(2, '0')}`;
const licitacao = (n, mais) => ({
  id: ID(n), numero: `PE ${n}/2026 Projeto Inventado ${n}`, nome_projeto: `Prefeitura Inventada ${n}`, orgao: 'Portal Inventado', objeto_principal: null, classificacao: 'Direta', status: 'Aberta', marcadores: [], prioridade: 'Média',
  data_registro: diaMais(-20) + 'T12:00:00Z', data_limite_esclarecimentos: null, data_limite_proposta: diaMais(3) + 'T15:00:00Z', data_disputa: diaMais(5) + 'T17:00:00Z', data_limite_analise_tecnica: null, analista_nome: 'Analista Inventado', analista_email: null,
  coordenador_nome: null, coordenador_email: null, obs_encerramento: null, historico: [{ status: 'Aberta', usuario: 'Pessoa Inventada', data: diaMais(-20) + 'T12:00:00Z', obs: 'Licitação aberta.' }], criado_por: 'zz@teste.invalid', criado_por_nome: 'Pessoa Inventada',
  criado_em: diaMais(-20) + 'T12:00:00Z', atualizado_em: diaMais(-2) + 'T12:00:00Z', faturamento_empresa: 'ACN', operador: null, valor_estimado: 1000 * n, horario_sessao: null, tipo_objeto: 'Contrato', julgamento: ['Item'], forma_disputa: 'Aberto',
  fluxo_entrega: null, destino_cidade: null, destino_uf: null, destino_cep: null, prazo_entrega: null, epp: false, temperatura: null, areas_livres: {}, ...mais,
});
function criar({ quantas = 0 } = {}) {
  const L = {
    passou: licitacao(1, { prazo_entrega: '30 dias após o empenho', historico: [{ status: 'Aberta', usuario: 'Pessoa Inventada', data: diaMais(-20) + 'T12:00:00Z', obs: 'Licitação aberta.' }, { status: 'Em Andamento', usuario: 'Pessoa Inventada', data: diaMais(-9) + 'T12:00:00Z', obs: '<b>Lance dado</b>' }], data_disputa: diaMais(-4) + 'T17:00:00Z', marcadores: ['Em Recurso', 'Cadastrado'], epp: true, temperatura: 'quente', orgao: 'https://portal.inventado.invalid/compras' }),
    hoje: licitacao(2, { data_disputa: diaMais(0) + 'T23:30:00-03:00', temperatura: 'morno' }),
    longe: licitacao(3, { data_disputa: diaMais(40) + 'T17:00:00Z', nome_projeto: 'Câmara Inventada', temperatura: 'frio' }),
    semdata: licitacao(4, { data_disputa: null, data_limite_proposta: null }),
    parceiro: licitacao(5, { classificacao: 'Parceiro' }),
    vencida: licitacao(6, { status: 'Vencida', data_disputa: diaMais(-60) + 'T17:00:00Z', valor_estimado: 50000 }),
    perdida: licitacao(7, { status: 'Perdida', data_disputa: diaMais(-30) + 'T17:00:00Z' }),
    suspensa: licitacao(8, { status: 'Suspenso', classificacao: 'Adesão a ATA' }),
  };
  const muitas = Array.from({ length: quantas }, (_, i) => licitacao(20 + (i % 80), { id: `eeeeeeee-0000-4000-8000-00000017${String(i).padStart(4, '0')}` }));
  const T = { licitacoes: [...Object.values(L), ...muitas], recentes: [{ registro_id: L.perdida.id, visualizado_em: diaMais(0) + 'T10:00:00Z' }, { registro_id: L.longe.id, visualizado_em: diaMais(-1) + 'T10:00:00Z' }] };
  const I = { ata: { id: ID(90), licitacao_id: L.vencida.id, tipo: 'ata_srp', numero: '001/2026', orgao_gerenciador: 'Prefeitura Inventada 6', esfera: 'municipal', aceita_adesao: false, empresa: 'ACN', data_assinatura: diaMais(-30), vigencia_inicio: diaMais(-30), vigencia_fim: diaMais(200), prorrogavel: false, situacao: 'em_vigor', historico: [], criado_por_nome: 'Pessoa Inventada', criado_em: diaMais(-30) + 'T12:00:00Z', atualizado_por_nome: null, atualizado_em: diaMais(-30) + 'T12:00:00Z' } };
  const analises = [{ origem_id: L.longe.id, analise_setores: [{ setor: 'Engenharia', status: 'pendente' }, { setor: 'Telecom', status: 'concluido' }] }];
  const falha = {}, gravacoes = [], naoVistas = [], erro = { status: 500, body: { message: 'leitura recusada no teste', code: 'XX000' } };
  const cab = (r) => String((typeof r?.headers === 'function' ? r.headers() : r)?.accept || '');
  const idDe = (url) => (/[?&]id=eq\.([^&]+)/.exec(url) || [])[1];
  const uma = (r) => /pgrst\.object/.test(cab(r));
  const ler = (url, r) => {
    if (/rpc\/entidades_com_alteracao_nao_vista/.test(url)) return { body: naoVistas };
    if (/rpc\/licitacao_instrumento_detalhe/.test(url)) return { body: { ve_valores: true, itens: [], empenhos: [], aditivos: [], notas: [], documentos: [], documentos_ocultos: 0 } };
    if (/rpc\/licitacao_instrumentos_saldos/.test(url)) return { body: [] };
    const tab = (/\/rest\/v1\/([a-z_]+)\?/.exec(url) || [])[1];
    if (tab === 'licitacoes') { if (falha.licitacoes) return erro; const id = idDe(url), s = id ? T.licitacoes.filter((l) => l.id === id) : T.licitacoes; return { body: uma(r) ? s[0] || null : s }; }
    if (tab === 'visualizacoes_recentes') return falha.recentes ? erro : { body: T.recentes };
    if (tab === 'licitacao_instrumentos') { if (falha.instrumentos) return erro; const id = idDe(url), s = Object.values(I).filter((i) => (!id || i.id === id) && (!/licitacao_id=eq/.test(url) || url.includes('licitacao_id=eq.' + i.licitacao_id))); return { body: uma(r) ? s[0] || null : s }; }
    if (tab === 'analise_solicitacoes') return { body: analises };
    return null;
  };
  const gravar = (url, metodo, dados, cabecalhos) => {
    const tab = (/\/rest\/v1\/(?:rpc\/)?([a-z_]+)/.exec(url) || [])[1]; let corpo = {}; try { corpo = JSON.parse(dados || '{}'); } catch { /* arquivo */ }
    gravacoes.push({ tab: tab || url, metodo, corpo });
    if (falha.gravar === tab) return { status: 500, body: { message: 'gravação recusada no teste', code: 'XX000' } };
    if (tab === 'licitacoes' && metodo === 'POST') { const nova = { ...licitacao(30, {}), ...(Array.isArray(corpo) ? corpo[0] : corpo), id: ID(30), status: 'Aberta' }; T.licitacoes.unshift(nova); return { status: 201, body: uma(cabecalhos) ? { id: nova.id } : [{ id: nova.id }] }; }
    if (tab === 'licitacoes' && metodo === 'PATCH') { const s = T.licitacoes.filter((l) => l.id === idDe(url)); s.forEach((l) => Object.assign(l, corpo)); return { status: 200, body: uma(cabecalhos) ? s[0] : s.map((l) => ({ id: l.id })) }; }
    if (tab === 'lixeira') return { status: 201, body: uma(cabecalhos) ? { id: ID(95) } : [{ id: ID(95) }] };
    if (tab === 'licitacoes' && metodo === 'DELETE') { const id = idDe(url); T.licitacoes = T.licitacoes.filter((l) => l.id !== id); return { status: 200, body: [{ id }] }; }
    return { status: 201, body: uma(cabecalhos) ? {} : [{}] };
  };
  return { L, I, T, falha, gravacoes, naoVistas, ler, gravar };
}
const SEM_VALORES = { nome: 'Pessoa de Licitações Inventada', perfil: 'Licitações', abas_permitidas: ['licitacoes'], ver_valores: false };
module.exports = { criar, SEM_VALORES, diaMais };
