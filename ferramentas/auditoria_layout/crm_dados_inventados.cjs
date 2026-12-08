// Dados inventados para medir o layout da aba Comercial (CRM) — 08/12/2026, PLANO_CRM_LAYOUT.md.
// TODO o banco é de mentira: nenhum pedido sai do computador (nada vai ao Supabase), não precisa de senha e não há dado real.
// Nomes compridos e valores grandes são de propósito: é com eles que o layout quebra.
const puppeteer = require('puppeteer-core');   // aponte NODE_PATH, como no LEIA-ME
const fs = require('fs'), path = require('path');
const BASE = process.env.BASE || 'http://localhost:5173/ACN/';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const AUD = fs.readFileSync(path.join(__dirname, 'auditoria_dom.js'), 'utf8');
const dia = (d) => { const x = new Date(); x.setDate(x.getDate() + d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const HOJE = dia(0);
const ADMIN = { id: 'u-adm', nome: 'Pessoa de Teste Admin', email: 'exemplo@teste.local', perfil: 'Admin', abas_permitidas: [], permissoes_crm: ['totais_vendas', 'painel_faturamentos', 'relatorio_vendedores'], ver_valores: true, ativo: true };
const RESP = ['Pessoa de Teste Admin', 'Vendedora Exemplo Sobrenome Comprido', 'Vendedor Exemplo Segundo', 'Ana Exemplo'];

const estagios = [
  ['e1', 'Estimativa', 'estimativa', '#64748b', false], ['e2', 'Lead', 'lead', '#0ea5e9', false], ['e3', 'Enviado', 'enviado', '#8b5cf6', false],
  ['e4', 'Aguardando Empenho', 'aguardando_empenho', '#f59e0b', false], ['e5', 'Empenhado', 'ganho', '#16a34a', true], ['e6', 'Faturado', 'faturado', '#0d9488', true],
  ['e7', 'Perdido', 'perdido', '#dc2626', true], ['e8', 'Desistência', 'desistencia', '#9ca3af', true],
].map(([id, nome, tipo, cor, is_final], i) => ({ id, nome, tipo, cor, is_final, ordem: i + 1, funil: 'venda_direta', criado_em: dia(-300) }));

const TIT = ['Kit de sinalização para viaturas da Guarda Municipal', 'Aquisição de 12 barras sinalizadoras e sirenes eletrônicas para a Secretaria de Segurança Pública', 'Shopping Litoral', 'Adaptação de 4 caminhonetes — Defesa Civil', 'Rádios portáteis', 'Conversão de furgão em ambulância tipo B com maca retrátil e armários sob medida', 'Pintura e plotagem da frota 2027', 'ConsórcioIntermunicipalSemEspacoNoTitulo-ProcessoAdministrativo0000123456'];
const ORG = ['Prefeitura Municipal de Exemplo dos Campos Altos', 'Consórcio Intermunicipal de Desenvolvimento Sustentável do Vale de Exemplo', 'PMEX', 'Corpo de Bombeiros do Estado de Exemplo', 'Condomínio Residencial Exemplo'];
const ops = [];
const porEstagio = { e1: 4, e2: 4, e3: 14, e4: 4, e5: 5, e6: 3, e7: 3, e8: 2 };
let n = 0;
for (const [est, q] of Object.entries(porEstagio)) for (let i = 0; i < q; i++, n++) {
  ops.push({
    id: `00000000-0000-4000-8000-${String(n + 1).padStart(12, '0')}`, estagio_id: est, funil: 'venda_direta', posicao: i, titulo: TIT[n % TIT.length], orgao: ORG[n % ORG.length],
    numero_edital: n % 3 ? `PE ${100 + n}/2026-SRP` : null, valor_registrado: [3500, 48900.5, 1250000, 12480350.9, 780][n % 5], valor_acn: n % 4 === 0 ? 900000 : null,
    data_sessao: n % 2 ? dia((n % 7) - 3) : null, hora_sessao: n % 2 ? '14:30:00' : null, data_prev_fechamento: null,
    prox_contato: n % 3 === 0 ? HOJE : n % 3 === 1 ? dia(-4) : null, hora_prox_contato: n % 3 === 0 ? '09:15:00' : null,
    nome_contato: n % 2 ? 'Cap. Contato Exemplo de Nome Muito Comprido' : 'Júlia', contato: '(48) 99999-0000', contato_email: 'contato.muito.comprido.de.exemplo@prefeitura.exemplo.sc.gov.br',
    responsavel_nome: RESP[n % RESP.length], tipo_negocio: ['Revenda', 'Venda', 'Pós-vendas'][n % 3], temperatura: ['frio', 'morno', 'quente', null][n % 4],
    faturamento_empresa: n % 5 === 0 ? 'Detech' : 'ACN', classificacao: n % 6 === 0 ? 'Parceiro' : null, tipo_licitacao: n % 7 === 0 ? 'ata' : null, data_validade_ata: n % 7 === 0 ? dia(20) : null,
    carros_previstos: n % 2 ? 12 : null, sub_status: ['andamento', 'suspenso', 'aguardando'][n % 3], empresa_vencedora: est === 'e5' || est === 'e6' ? (n % 2 ? 'ACN' : 'DETECH') : null,
    motivo_perda: est === 'e7' ? 'Preço acima do concorrente em 18% e prazo de entrega não atendido pelo edital' : null, motivo_desistencia: est === 'e8' ? 'Órgão cancelou o processo por falta de dotação orçamentária' : null,
    atualizado_em: new Date().toISOString(), criado_em: new Date(Date.now() - n * 86400000).toISOString(), numero_pv: n % 4 ? String(1700 + n) : null, participantes: [], marcadores: [], areas_livres: null,
  });
}
const card = (i) => ops[i].id;
const doEst = (e) => ops.filter(o => o.estagio_id === e);

const opl = (i, extra) => Object.assign({
  id: `10000000-0000-4000-8000-${String(i).padStart(12, '0')}`, opl: `A18${10 + i}.2612`, opl_norm: `a18${10 + i}.2612`, cliente_nome: ORG[i % ORG.length], modelo: i % 2 ? 'RANGER XLS CD 2.0 DIESEL 4X4 AT' : 'XRE 300', placa: i % 2 ? 'ABC1D23' : null, chassi: i % 3 ? '9BWZZZ377VT004251' : null,
  status_geral: ['Em Espera PCP', 'Aguardando Almox', 'Em Producao', 'Devolvida Comercial', 'Aguardando Liberacao Comercial', 'Aguarda Emissao NF', 'Faturado e Disponivel para Entrega'][i % 7],
  tipo_projeto: ['Viatura', 'Rádio', 'Ambulância'][i % 3], fluxo_entrega: ['adaptacao_matriz', 'envio_material', 'adaptacao_externa'][i % 3], faturamento_empresa: 'ACN', data_entrada: new Date(Date.now() - i * 3 * 86400000).toISOString(),
  data_prevista_entrega: dia((i % 9) - 3), responsavel_comercial: RESP[i % 4], vendedor_nome: RESP[i % 4], obs_devolucao: i % 7 === 3 ? 'Faltou o CNPJ de faturamento e o endereço completo de entrega informado pelo cliente.' : null, crm_oportunidade_id: null,
  frete_responsavel: i % 4 === 0 ? 'FOB' : 'CIF', veiculo_id: null, data_chegada_pcp: null, itens_vendidos: [], envio_partes: null, cnpj_faturamento: i % 5 ? '12.345.678/0001-90' : null,
}, extra || {});
const oples = [];
for (let i = 1; i <= 12; i++) oples.push(opl(i));
for (let u = 1; u <= 3; u++) oples.push(opl(20 + u, { opl: `A1850.2612/0${u}`, crm_oportunidade_id: doEst('e5')[0].id }));
oples[0].crm_oportunidade_id = doEst('e5')[1].id; oples[1].crm_oportunidade_id = doEst('e3')[0].id;

const vendas = ops.filter(o => ['e5', 'e6'].includes(o.estagio_id)).map((o, i) => ({ id: 'v' + i, oportunidade_id: o.id, orgao_aderente: o.orgao, operador_nome: o.responsavel_nome, quantidade: 12, valor_unitario: 104166.66, valor_total: 1250000, numero_nf: i % 2 ? '000123456' : null, data_faturamento: i % 2 ? dia(-12) : null, status_faturamento: i % 2 ? 'faturado' : 'pendente', criado_em: new Date().toISOString() }));
const vinc = [0, 4, 8, 9, 10, 22, 26].map((i, k) => ({ id: k + 1, cotacao_id: 'c' + (k % 3), processo_id: card(i), tipo: 'crm' }));
const cots = [0, 1, 2].map(k => ({ id: 'c' + k, versao: 1, vencedora: false, parametros_globais: {}, itens: [{ custo_unit: 1000 * (k + 1), markup_pct: [18, 38, 72][k], qt: 4, ipi_pct: 0, st_pct: 0 }] }));
const chkItens = [1, 2, 3].map(i => ({ id: 'ci' + i, estagio_id: 'e3', descricao: 'Item ' + i, ordem: i, obrigatorio: true }));
const pedidos = [
  { id: 'p1', numero_pedido: 'PC-00123', oportunidade_id: doEst('e5')[0].id, status_compra: 'Comprado', data_prevista_recebimento: dia(9), vencedoras: [] },
  { id: 'p2', numero_pedido: 'PC-00124', oportunidade_id: doEst('e5')[1].id, status_compra: 'Pendente', vencedoras: [] },
];
const historico = [1, 2, 3, 4].map(i => ({ id: 'h' + i, oportunidade_id: card(8), usuario_nome: RESP[i % 4], texto: 'Contato feito com o setor de compras; pediram nova proposta com prazo estendido e o catálogo atualizado das barras sinalizadoras.', descricao: 'Contato feito com o setor de compras; pediram nova proposta.', tipo: 'andamento', criado_em: new Date(Date.now() - i * 86400000).toISOString() }));
const contatos = [1, 2, 3, 4, 5, 6].map(i => ({ id: 'ct' + i, nome: i % 2 ? 'Cap. Contato Exemplo de Nome Muito Comprido' : 'Júlia Exemplo', empresa: ORG[i % ORG.length], cargo: 'Diretor de Compras e Licitações', telefone: '(48) 3333-0000', whatsapp: '5548999990000', email: 'contato.muito.comprido.de.exemplo@prefeitura.exemplo.sc.gov.br', ativo: true, operador_nome: RESP[0], atualizado_em: new Date().toISOString() }));

const TAB = {
  auth_usuarios: [ADMIN, ...RESP.slice(1).map((nome, i) => ({ id: 'u' + i, nome, email: `u${i}@teste.local`, perfil: 'Comercial', ativo: true, abas_permitidas: ['crm'] }))],
  crm_estagios_funil: estagios, crm_oportunidades: ops, crm_oportunidades_basico: ops, crm_checklist_itens: chkItens, crm_checklist_progresso: [{ id: 'cp1', item_id: 'ci1', oportunidade_id: card(8), concluido: true }],
  crm_vendas: vendas, pcp_pedidos_compra: pedidos, oples, cotacoes_precos_vinculos: vinc, cotacoes_precos: cots, crm_historico: historico, crm_contatos: contatos, crm_interacoes: [],
  analise_solicitacoes: [8, 9, 10, 0].map((i, k) => ({ id: 'as' + i, origem_id: card(i), status: 'em_andamento', analise_setores: [{ status: 'analisado' }, { status: k % 2 ? 'analisado' : 'pendente' }] })),
  visualizacoes_recentes: [0, 8, 9, 22].map((i, k) => ({ registro_id: card(i), visualizado_em: new Date(Date.now() - k * 3600000).toISOString() })),
};

function filtrar(rows, sp) {
  let r = rows;
  for (const [k, v] of sp) {
    if (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns', 'or', 'and'].includes(k) || !r.length || !(k in r[0])) continue;
    const lista = (s) => s.slice(s.indexOf('(') + 1, s.lastIndexOf(')')).split(',').map(x => x.replace(/^"|"$/g, ''));
    if (v.startsWith('eq.')) r = r.filter(x => String(x[k]) === v.slice(3));
    else if (v.startsWith('neq.')) r = r.filter(x => String(x[k]) !== v.slice(4));
    else if (v.startsWith('in.(')) { const l = lista(v); r = r.filter(x => l.includes(String(x[k]))); }
    else if (v.startsWith('not.in.(')) { const l = lista(v); r = r.filter(x => !l.includes(String(x[k]))); }
    else if (v === 'is.null') r = r.filter(x => x[k] == null);
    else if (v === 'not.is.null') r = r.filter(x => x[k] != null);
  }
  return r;
}

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET,HEAD,POST,PATCH,DELETE,OPTIONS', 'Access-Control-Expose-Headers': 'content-range' };
const semTabela = new Set();

async function abrir(p) {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'], ignoreDefaultArgs: process.env.COM_BARRAS ? ['--hide-scrollbars'] : [] });   // COM_BARRAS=1 mostra as barras de rolagem nas fotos
  const page = await browser.newPage();
  await page.setViewport({ width: p.largura, height: p.altura, isMobile: !!p.toque, hasTouch: !!p.toque, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument((u) => {
    const b = (o) => btoa(JSON.stringify(o)).replace(/=/g, '');
    const exp = Math.floor(Date.now() / 1000) + 86400;
    localStorage.setItem('acn_sessao_banco', JSON.stringify({ access_token: `${b({ alg: 'none' })}.${b({ sub: u.id, exp, role: 'authenticated' })}.x`, refresh_token: 'x', expires_at: exp }));
    localStorage.setItem('user', JSON.stringify(u));
    const WS = window.WebSocket;   // o tempo real não sai do computador
    window.WebSocket = function (url, pr) { if (/localhost|127\.0\.0\.1/.test(url)) return new WS(url, pr); return { send() {}, close() {}, addEventListener() {}, removeEventListener() {}, readyState: 0 }; };
  }, ADMIN);
  await page.evaluateOnNewDocument(AUD);
  const erros = [];
  page.on('pageerror', e => erros.push(String(e.message).slice(0, 200)));
  page.on('dialog', d => d.dismiss());
  await page.setRequestInterception(true);
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (['localhost', '127.0.0.1'].includes(u.hostname) || u.protocol === 'data:' || u.protocol === 'blob:') return r.continue();
    const m = r.method();
    const j = (body, status = 200, h = {}) => r.respond({ status, headers: { ...CORS, 'content-type': 'application/json', ...h }, body: JSON.stringify(body) });
    if (m === 'OPTIONS') return j({});
    const t = u.pathname.match(/\/rest\/v1\/([a-z_0-9]+)$/);
    if (t && (m === 'GET' || m === 'HEAD')) {
      if (!TAB[t[1]]) semTabela.add(t[1]);
      const rows = filtrar(TAB[t[1]] || [], u.searchParams);
      const h = { 'content-range': rows.length ? `0-${rows.length - 1}/${rows.length}` : `*/0` };
      if ((r.headers().accept || '').includes('pgrst.object')) return rows[0] ? j(rows[0], 200, h) : j({ code: 'PGRST116', message: 'sem linha' }, 406);
      return j(rows, 200, h);
    }
    if (/\/rest\/v1\//.test(u.pathname)) return j([]);   // escrita e função: respondidas aqui, nada é gravado
    return j({});
  });
  return { browser, page, erros };
}
const PERFIS = {
  desktop: { largura: 1920, altura: 1080 }, notebook: { largura: 1366, altura: 768 }, meiatela: { largura: 960, altura: 900 }, tabletdeitado: { largura: 1180, altura: 820, toque: true },
  tablet: { largura: 820, altura: 1180, toque: true }, celular: { largura: 390, altura: 844, toque: true }, celularpeq: { largura: 360, altura: 740, toque: true },
};
const espera = (ms) => new Promise(r => setTimeout(r, ms));
module.exports = { abrir, PERFIS, BASE, espera, semTabela, ops, doEst, TAB };
