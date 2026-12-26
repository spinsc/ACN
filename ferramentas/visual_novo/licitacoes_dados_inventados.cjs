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
function criar({ quantas = 0, comAndamento = false } = {}) {
  const L = {
    passou: licitacao(1, { prazo_entrega: '30 dias após o empenho', historico: [{ status: 'Aberta', usuario: 'Pessoa Inventada', data: diaMais(-20) + 'T12:00:00Z', obs: 'Licitação aberta.' }, { status: 'Em Andamento', usuario: 'Pessoa Inventada', data: diaMais(-9) + 'T12:00:00Z', obs: '<b>Lance dado</b>' }], data_disputa: diaMais(-4) + 'T17:00:00Z', marcadores: ['Em Recurso', 'Cadastrado'], epp: true, temperatura: 'quente', orgao: 'https://portal.inventado.invalid/compras' }),
    hoje: licitacao(2, { data_disputa: diaMais(0) + 'T23:30:00-03:00', temperatura: 'morno' }),
    longe: licitacao(3, { data_disputa: diaMais(40) + 'T17:00:00Z', nome_projeto: 'Câmara Inventada', temperatura: 'frio' }),
    semdata: licitacao(4, { data_disputa: null, data_limite_proposta: null }),
    parceiro: licitacao(5, { classificacao: 'Parceiro' }),
    ...(comAndamento ? { andamento: licitacao(9, { status: 'Em Andamento', classificacao: 'Parceiro' }) } : {}),
    vencida: licitacao(6, { status: 'Vencida', data_disputa: diaMais(-60) + 'T17:00:00Z', valor_estimado: 50000 }),
    perdida: licitacao(7, { status: 'Perdida', data_disputa: diaMais(-30) + 'T17:00:00Z' }),
    suspensa: licitacao(8, { status: 'Suspenso', classificacao: 'Adesão a ATA' }),
  };
  const muitas = Array.from({ length: quantas }, (_, i) => licitacao(20 + (i % 80), { id: `eeeeeeee-0000-4000-8000-00000017${String(i).padStart(4, '0')}` }));
  const T = { licitacoes: [...Object.values(L), ...muitas], recentes: [{ registro_id: L.perdida.id, visualizado_em: diaMais(0) + 'T10:00:00Z' }, { registro_id: L.longe.id, visualizado_em: diaMais(-1) + 'T10:00:00Z' }] };
  const I = { ata: { id: ID(90), licitacao_id: L.vencida.id, tipo: 'ata_srp', numero: '001/2026', orgao_gerenciador: 'Prefeitura Inventada 6', esfera: 'municipal', aceita_adesao: false, empresa: 'ACN', data_assinatura: diaMais(-30), vigencia_inicio: diaMais(-30), vigencia_fim: diaMais(200), prorrogavel: false, situacao: 'em_vigor', historico: [], criado_por_nome: 'Pessoa Inventada', criado_em: diaMais(-30) + 'T12:00:00Z', atualizado_por_nome: null, atualizado_em: diaMais(-30) + 'T12:00:00Z' } };
  const analises = [{ origem_id: L.longe.id, analise_setores: [{ setor: 'Engenharia', status: 'pendente' }, { setor: 'Telecom', status: 'concluido' }] }];
  // o que mora dentro da janela da licitação (fatia 2)
  const da = (lic, n, mais) => ({ id: ID(n), licitacao_id: lic.id, criado_em: diaMais(-3) + 'T12:00:00Z', criado_por: 'zz@teste.invalid', criado_por_nome: 'Pessoa Inventada', ...mais });
  Object.assign(T, {
    licitacao_contatos: [da(L.passou, 40, { nome: 'Pregoeira Inventada', tipo_contato: 'Pregoeiro', email: 'pregoeira@teste.invalid', observacao: 'Atende de manhã', telefones: [{ numero: '(48) 99999-0000', tipo: 'Celular' }] }), da(L.vencida, 41, { nome: 'Fiscal Inventado', email: 'fiscal@teste.invalid', telefones: [] })],
    licitacao_documentos: [da(L.passou, 42, { categoria: 'andamento', nome: 'Andamento', conteudo: 'Enviamos a proposta inventada', anexo_url: 'privado:licitacoes/x/proposta.pdf', anexo_nome: 'proposta.pdf' }), da(L.passou, 43, { categoria: 'edital_anexos', nome: 'edital.pdf', url: 'privado:licitacoes/x/edital.pdf', conteudo: 'Edital completo' }), da(L.passou, 44, { categoria: 'edital_anexos', nome: 'anexo.pdf', url: 'privado:licitacoes/x/anexo.pdf' }), da(L.passou, 45, { categoria: 'docs_enviados', nome: 'habilitacao.pdf', url: 'privado:licitacoes/x/hab.pdf', conteudo: 'Enviado pelo portal' })],
    licitacao_anexos: [da(L.passou, 46, { tipo: 'andamento', conteudo: 'Registro antigo inventado' })],
    licitacao_parceiros: [da(L.vencida, 47, { nome: 'Parceiro Inventado Um', vencedor: true }), da(L.vencida, 48, { nome: 'Parceiro Inventado Dois', vencedor: false }), da(L.andamento ?? L.longe, 49, { nome: 'Parceiro Inventado Três', vencedor: false })],
    licitacao_enderecos: [da(L.vencida, 50, { identificacao: 'Base Inventada', endereco: 'Rua Inventada, 10', cidade: 'Cidade Inventada', uf: 'SC', cep: '88000-000' })],
    licitacao_contrato_itens: [da(L.vencida, 51, { descricao: 'Item 1 — Adaptação inventada', unidade: 'UN', quantidade_contratada: 10, ordem: 1 }), da(L.vencida, 52, { descricao: 'Item 2 — Sirene inventada', unidade: 'UN', quantidade_contratada: 1, ordem: 2 })],
    licitacao_pedidos: [da(L.vencida, 53, { item_id: ID(51), quantidade: 2, data_pedido: diaMais(-2), prazo_entrega: diaMais(20), endereco_id: ID(50), documento: 'EMP-1', observacao: 'Primeiro lote', opl: null, opl_id: null }), da(L.vencida, 54, { item_id: ID(51), quantidade: 1, data_pedido: diaMais(-1), endereco_id: null, opl: 'A999.2612', opl_id: ID(98) }), da(L.vencida, 55, { item_id: ID(52), quantidade: 2, data_pedido: diaMais(-1), endereco_id: ID(50) })],
    licitacao_aditivos: [da(L.vencida, 56, { item_id: ID(51), quantidade: 3, data: diaMais(-1), documento: 'TA-1', observacao: 'Mais três' })],
  });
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
    if (tab === 'analise_solicitacoes') return { body: /licitacao/.test(url) && !/origem_id=eq/.test(url) ? analises : [] };
    if (Array.isArray(T[tab]) && /^licitacao_/.test(tab)) { if (falha[tab]) return erro; const q = (c) => (new RegExp('[?&]' + c + '=eq\\.([^&]+)').exec(url) || [])[1]; const s = T[tab].filter((x) => ['id', 'licitacao_id', 'categoria', 'tipo'].every((c) => !q(c) || String(x[c]) === decodeURIComponent(q(c)))); return { body: uma(r) ? s[0] || null : s }; }
    return null;
  };
  const gravar = (url, metodo, dados, cabecalhos) => {
    if (/\/object\/sign\//.test(url)) return { status: 200, body: { signedURL: '/object/sign/acn-privado/inventada?token=x' } };   // pedir o endereço do arquivo não é gravar
    const tab = (/\/rest\/v1\/(?:rpc\/)?([a-z_]+)/.exec(url) || [])[1]; let corpo = {}; try { corpo = JSON.parse(dados || '{}'); } catch { /* arquivo */ }
    gravacoes.push({ tab: tab || url, metodo, corpo });
    if (falha.gravar === tab) return { status: 500, body: { message: 'gravação recusada no teste', code: 'XX000' } };
    if (tab === 'licitacoes' && metodo === 'POST') { const nova = { ...licitacao(30, {}), ...(Array.isArray(corpo) ? corpo[0] : corpo), id: ID(30), status: 'Aberta' }; T.licitacoes.unshift(nova); return { status: 201, body: uma(cabecalhos) ? { id: nova.id } : [{ id: nova.id }] }; }
    if (tab === 'licitacoes' && metodo === 'PATCH') { const s = T.licitacoes.filter((l) => l.id === idDe(url)); s.forEach((l) => Object.assign(l, corpo)); return { status: 200, body: uma(cabecalhos) ? s[0] : s.map((l) => ({ id: l.id })) }; }
    if (/^licitacao_/.test(tab || '') && Array.isArray(T[tab])) {
      const id = idDe(url); let s = [];
      if (metodo === 'POST') { s = (Array.isArray(corpo) ? corpo : [corpo]).map((x, i) => ({ id: `eeeeeeee-0000-4000-8000-0000000018${String((gravacoes.length + i) % 100).padStart(2, '0')}`, ...x })); T[tab].push(...s); }
      if (metodo === 'PATCH') { s = T[tab].filter((x) => (id ? x.id === id : url.includes(x.licitacao_id))); s.forEach((x) => Object.assign(x, corpo)); }
      if (metodo === 'DELETE') { s = T[tab].filter((x) => x.id === id); T[tab] = T[tab].filter((x) => x.id !== id); }
      return { status: metodo === 'POST' ? 201 : 200, body: uma(cabecalhos) ? s[0] || null : s };
    }
    if (tab === 'lixeira') return { status: 201, body: uma(cabecalhos) ? { id: ID(95) } : [{ id: ID(95) }] };
    if (tab === 'licitacoes' && metodo === 'DELETE') { const id = idDe(url); T.licitacoes = T.licitacoes.filter((l) => l.id !== id); return { status: 200, body: [{ id }] }; }
    return { status: 201, body: uma(cabecalhos) ? {} : [{}] };
  };
  return { L, I, T, falha, gravacoes, naoVistas, ler, gravar };
}
const SEM_VALORES = { nome: 'Pessoa de Licitações Inventada', perfil: 'Licitações', abas_permitidas: ['licitacoes'], ver_valores: false };
module.exports = { criar, SEM_VALORES, diaMais };
