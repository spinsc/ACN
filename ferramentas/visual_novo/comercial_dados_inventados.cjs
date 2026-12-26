// Dados INVENTADOS do Comercial / CRM para o teste do visual novo (etapa 15): os mesmos cards e OPs da medição de layout (crm_dados_inventados.cjs), num banco de mentira que guarda o que a tela grava.
const BASE_CRM = require('../auditoria_layout/crm_dados_inventados.cjs');
const quandoMudou = '2026-12-10T12:00:00Z';
function criar() {
  const T = JSON.parse(JSON.stringify(BASE_CRM.TAB));
  T.oples.forEach((o, i) => { o.quantidade = 1; if (i === 2) o.fat_antecipado_em = quandoMudou; });
  // o card aberto, os documentos e os contatos
  const card = BASE_CRM.doEst('e3')[0].id, quem = 'ZZTESTE';
  T.crm_historico.push({ id: 'ob1', oportunidade_id: card, tipo: 'observacao', texto: 'Cliente pediu prazo maior para a segunda leva.', usuario_nome: quem, criado_em: quandoMudou }, { id: 'ob2', oportunidade_id: card, tipo: 'observacao', texto: 'Enviado o catálogo atualizado.', usuario_nome: 'Vendedor Exemplo Segundo', criado_em: '2026-12-09T12:00:00Z', editado_em: quandoMudou, editado_por: quem });
  T.licitacao_documentos = [{ id: 'd1', licitacao_id: card, categoria: 'processo', nome: 'Termo de referência inventado.pdf', url: 'privado:crm-docs/inventado/termo.pdf', conteudo: 'Versão assinada', criado_por_nome: quem, criado_em: quandoMudou }, { id: 'd2', licitacao_id: card, categoria: 'analise', nome: null, url: null, conteudo: 'Conferir o prazo de entrega com o PCP.', criado_por_nome: quem, criado_em: quandoMudou }];
  T.crm_anexos = [{ id: 'an1', oportunidade_id: card, tipo: 'proposta', nome: 'Proposta comercial inventada com nome comprido.pdf', url: 'privado:crm-anexos/inventado/proposta.pdf', tamanho: 120000, mime_type: 'application/pdf', criado_por: quem, criado_em: quandoMudou }, { id: 'an2', oportunidade_id: card, tipo: 'edital', nome: 'Edital inventado.pdf', url: 'privado:crm-anexos/inventado/edital.pdf', tamanho: 90000, mime_type: 'application/pdf', criado_por: quem, criado_em: quandoMudou }];
  T.crm_interacoes = [{ id: 'in1', contato_id: 'ct1', tipo: 'ligacao', resultado: 'positivo', descricao: 'Confirmou a visita.', operador_nome: quem, data_interacao: quandoMudou, transcricao: null, audio_url: null }, { id: 'in2', contato_id: 'ct1', tipo: 'reuniao', resultado: 'negativo', descricao: 'Pediu desconto maior.', operador_nome: quem, data_interacao: '2026-12-08T12:00:00Z', transcricao: 'Texto inventado da conversa.', audio_url: null }];
  T.licitacoes = [{ id: '30000000-0000-4000-8000-000000000001', numero: 'PE 900/2026', nome_projeto: 'Processo inventado', orgao: 'Órgão Inventado', status: 'Aberta' }];
  T.crm_contatos[0].observacoes = 'Prefere contato pela manhã.';
  const falha = {}, gravacoes = [], naoVistas = [], excluidas = [], erro = { status: 500, body: { message: 'leitura recusada no teste', code: 'XX000' } };
  const cab = (r) => String((typeof r?.headers === 'function' ? r.headers() : r)?.accept || '');
  const nomeDe = (url) => (/\/rest\/v1\/(?:rpc\/)?([a-z_0-9]+)/.exec(url) || [])[1];
  const filtrar = (linhas, url) => {
    let r = linhas;
    for (const [k, v] of new URL(url).searchParams) {
      if (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns', 'or', 'and'].includes(k) || !r.length || !(k in r[0])) continue;
      const lista = () => v.slice(v.indexOf('(') + 1, v.lastIndexOf(')')).split(',').map((x) => x.replace(/^"|"$/g, ''));
      if (v.startsWith('eq.')) r = r.filter((x) => String(x[k]) === v.slice(3));
      else if (v.startsWith('neq.')) r = r.filter((x) => String(x[k]) !== v.slice(4));
      else if (v.startsWith('in.(')) { const l = lista(); r = r.filter((x) => l.includes(String(x[k]))); }
      else if (v.startsWith('not.in.(')) { const l = lista(); r = r.filter((x) => !l.includes(String(x[k]))); }
      else if (v === 'is.null') r = r.filter((x) => x[k] == null);
      else if (v === 'not.is.null') r = r.filter((x) => x[k] != null);
    }
    return r;
  };
  const ler = (url, r) => {
    const tab = nomeDe(url);
    if (!tab) return null;
    if (tab === 'entidades_com_alteracao_nao_vista') return { body: naoVistas };
    if (tab === 'ops_excluidas_para_o_comercial') return { body: excluidas };
    if (tab === 'auth_usuarios') return null;   // a pessoa que entrou é a da biblioteca
    if (falha[tab]) return erro;
    if (/cancel_pedido_em=not\.is\.null|pausa_comercial_em=not\.is\.null/.test(url)) return { body: T.oples.filter((o) => (/cancel/.test(url) ? o.cancel_pedido_em : o.pausa_comercial_em)) };
    if (!T[tab]) return null;
    const s = filtrar(T[tab], url);
    return { headers: { 'content-range': s.length ? `0-${s.length - 1}/${s.length}` : '*/0' }, body: /pgrst\.object/.test(cab(r)) ? s[0] || null : s };
  };
  const gravar = (url, metodo, dados, cabecalhos) => {
    const tab = nomeDe(url); let corpo = {}; try { corpo = JSON.parse(dados || '{}'); } catch { /* arquivo */ }
    if (/ops_excluidas_para_o_comercial/.test(url)) return { status: 200, body: excluidas };
    if (/\/rpc\//.test(url) && !/reordenar/.test(url)) return { status: 200, body: [] };
    gravacoes.push({ tab: tab || url, metodo, corpo, url: decodeURIComponent(url) });
    const uma = /pgrst\.object/.test(cab(cabecalhos));
    if (falha.gravar === tab) return { status: 500, body: { message: 'gravação recusada no teste', code: 'XX000' } };
    if (T[tab] && metodo === 'PATCH') { const s = filtrar(T[tab], url); s.forEach((v) => Object.assign(v, corpo)); return { status: 200, body: s.map((v) => ({ id: v.id })) }; }
    return { status: 201, body: uma ? { id: 'novo-0001' } : [{ id: 'novo-0001' }] };
  };
  return { T, falha, gravacoes, naoVistas, excluidas, ler, gravar };
}
const VENDEDOR = { nome: 'Vendedora Exemplo Sobrenome Comprido', perfil: 'Comercial', abas_permitidas: ['crm'], permissoes_crm: [], ver_valores: false };
const EXCLUIDA = { id: '20000000-0000-4000-8000-000000000001', opl: 'A1777.2611', cliente_nome: 'Cliente Inventado', tipo_projeto: 'Viatura', excluida_em: quandoMudou, excluida_por: 'Gerente Inventado', excluida_motivo: 'Lançada em dobro', excluida_status_anterior: 'Em Espera PCP', itens_vendidos: [] };
module.exports = { criar, VENDEDOR, EXCLUIDA, doEst: BASE_CRM.doEst };
