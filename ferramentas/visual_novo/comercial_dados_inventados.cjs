// Dados INVENTADOS do Comercial / CRM para o teste do visual novo (etapa 15): os mesmos cards e OPs da medição de layout (crm_dados_inventados.cjs), num banco de mentira que guarda o que a tela grava.
const BASE_CRM = require('../auditoria_layout/crm_dados_inventados.cjs');
const quandoMudou = '2026-12-10T12:00:00Z';
function criar() {
  const T = JSON.parse(JSON.stringify(BASE_CRM.TAB));
  T.oples.forEach((o, i) => { o.quantidade = 1; if (i === 2) o.fat_antecipado_em = quandoMudou; });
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
