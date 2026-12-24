// A Onda 0 do PCP na tela (plano de 15/12/2026), com OPs INVENTADAS e toda gravação simulada (nada chega ao banco; com SEM_BANCO=1 nenhuma leitura vai ao banco):
// 1) LIBERAR PRODUÇÃO: clique duplo grava UMA vez, só vale se a OP ainda está na etapa da tela (o PATCH leva a conferência), a OP já movida ("0 linhas") não diz "liberada" e avisa em vermelho;
//    a OP devolvida ao PCP que guardava a marca "Liberado com Pendencia" NÃO ganha o botão de liberar;
// 2) LIBERAR KITING (uma OP): a OP movida não é reservada nem vira histórico e a janela FICA aberta; depois, clique duplo grava uma vez e a janela fecha;
// 3) KITING EM LOTE: o lote que para no meio (erro do banco na 2ª unidade) deixa a janela aberta só com a unidade que falta; a unidade já movida por outra pessoa é PULADA e as outras seguem;
// 4) CONFIGURAR OP: Cancelar intacto fecha sem perguntar; com a observação digitada pergunta antes; salvar com a OP movida avisa e a janela fica; com a BOM mudada no banco pergunta antes de substituir.
// BASE=http://localhost:5173/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_onda0.cjs [pasta das fotos]    (SO=1,2,3,4 roda só alguns)
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

// ── os dados inventados ──
const BOM = [{ item_id: 'eeeeeeee-0000-4000-8000-000000000099', nome: 'ZZ CABO', codigo: '', unidade: 'UN', quantidade: 2, descricao: '' }];   // item inventado fora do controle de estoque: a reserva não acha o que reservar (16/12: com item, a porteira da BOM não pergunta)
const base = { cliente_nome: 'ZZTESTE Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Em Espera PCP', status_almox: null,
  status_bom: 'BOM Liberado', bom_itens: BOM, frete_responsavel: 'CIF', destino_cep: '88701-402', destino_cidade: 'Tubarão', destino_uf: 'SC', itens_vendidos: [{ nome: 'ITEM DE TESTE', quantidade: 1 }],
  criado_em: '2026-12-01T12:00:00Z', data_entrada: '2026-12-01T12:00:00Z', data_chegada_pcp: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30', modelo: 'ZZ MODELO', chassi: null, placa: null };
const op = (n, extra) => ({ ...base, id: uuid(n), opl: 'A99' + n + '.2612', opl_norm: 'a99' + n + '.2612', ...extra });
const OP_KIT = op(41, { status_geral: 'Kit OK - Aguardando PCP', status_almox: 'Kit OK', veiculo_chegou_em: '2026-12-14T12:00:00Z' });   // carro anotado: sem isso a conferência da liberação (5.1) pergunta antes (teste_pcp_liberar.cjs)
const OP_NOVA = op(42);
const OP_DEV = op(43, { status_geral: 'Devolvida PCP', status_almox: 'Liberado com Pendencia', status_bom: null });
const OP_CONF = op(44, { status_bom: null });
const OP_L1 = op(45, { opl: 'A9945.2612/01', opl_norm: 'a9945.2612/01' });
const OP_L2 = op(46, { opl: 'A9945.2612/02', opl_norm: 'a9945.2612/02' });
const TODAS = [OP_KIT, OP_NOVA, OP_DEV, OP_CONF, OP_L1, OP_L2];

const estado = { fila: [], patchVazio: false, vazioPara: new Set(), erroPara: new Set(), bomNoBanco: {} };
const reset = () => Object.assign(estado, { fila: [], patchVazio: false, vazioPara: new Set(), erroPara: new Set(), bomNoBanco: {} });

const simular = (url, r) => {
  const obj = objeto(r.headers());
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/pausa_comercial_em=not\.is\.null/.test(url)) return { body: [] };
    if (/select=id,opl,status_geral,bom_itens/.test(url)) {   // o salvar da BOM relê a BOM gravada
      const ids = ((url.match(/id=in\.\(([^)]*)\)/) || [, ''])[1] || '').split(',').map(s => s.replace(/"/g, ''));
      return { body: TODAS.filter(o => ids.includes(o.id)).map(o => ({ id: o.id, opl: o.opl, status_geral: o.status_geral, bom_itens: estado.bomNoBanco[o.id] || o.bom_itens })) };
    }
    if (/status_geral=in\./.test(url) && /select=\*/.test(url)) return { body: estado.fila };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) return null;   // 15/12/2026 (Onda 1.4): sem marcas o PCP lê a fila inteira, como antes
  if (/\/rest\/v1\/rpc\//.test(url)) return { body: [] };
  if (/\/rest\/v1\//.test(url)) return { body: [] };
  return null;
};
const idDaUrl = (url) => (decodeURIComponent(url).match(/id=eq\.([0-9a-f-]{36})/) || [])[1];
const escritaSimulada = (url, metodo, corpo, headers) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') {
    const id = idDaUrl(url);
    if (estado.erroPara.has(id)) return { status: 500, body: { message: 'falha simulada do banco' } };
    if (estado.patchVazio || estado.vazioPara.has(id)) return { body: [] };
    return { body: objeto(headers) ? { id } : [{ id }] };
  }
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};

// ── ajudantes ──
const botaoNaLinha = (page, opl, texto) => page.evaluate((o, t) => {
  const tr = [...document.querySelectorAll('tr')].find(x => x.innerText.includes(o));
  return !!tr && [...tr.querySelectorAll('button')].some(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase()) && !x.disabled);
}, opl, texto);
const clicarNaLinha = (page, opl, texto) => page.evaluate((o, t) => {
  const tr = [...document.querySelectorAll('tr')].find(x => x.innerText.includes(o));
  const b = tr && [...tr.querySelectorAll('button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase()));
  if (!b || b.disabled) return false;
  b.click(); return true;
}, opl, texto);
const botoesDaLinha = (page, opl) => page.evaluate((o) => { const tr = [...document.querySelectorAll('tr')].find(x => x.innerText.includes(o)); return tr ? [...tr.querySelectorAll('button')].map(b => b.innerText.trim()).filter(Boolean) : null; }, opl);
const clicarEm = (page, dentro, texto) => page.evaluate((d, t) => {
  const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase()));
  if (!b || b.disabled) return false;
  b.click(); return true;
}, dentro, texto);
const cliqueDuplo = (page, dentro, texto) => page.evaluate((d, t) => {
  const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase()));
  if (!b || b.disabled) return false;
  b.click(); b.click(); return true;   // os dois no mesmo instante, antes de a tela redesenhar: é o clique duplo de verdade
}, dentro, texto);
const cliqueDuploNaLinha = (page, opl, texto) => page.evaluate((o, t) => {
  const tr = [...document.querySelectorAll('tr')].find(x => x.innerText.includes(o));
  const b = tr && [...tr.querySelectorAll('button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase()));
  if (!b || b.disabled) return false;
  b.click(); b.click(); return true;
}, opl, texto);
const avisos = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-aviso')].map(a => ({ tom: [...a.classList].find(c => c.startsWith('tom-')), texto: a.innerText.replace(/\s+/g, ' ') })));
const fecharAvisos = (page) => page.evaluate(() => document.querySelectorAll('.acn-aviso-fechar').forEach(b => b.click()));
const dialogo = (page) => page.evaluate(() => { const d = document.querySelector('.acn-dialogo'); return d ? d.innerText.replace(/\s+/g, ' ') : null; });
const clicarNoDialogo = (page, secundario) => page.evaluate((sec) => { const b = document.querySelector('.acn-dialogo-btn' + (sec ? '.secundario' : ':not(.secundario)')); if (!b) return false; b.click(); return true; }, secundario);
const patchesDaOp = (gravacoes) => gravacoes.filter(g => g.metodo === 'PATCH' && /\/rest\/v1\/oples\?/.test(decodeURIComponent(g.url)));
const logs = (gravacoes) => gravacoes.filter(g => g.metodo === 'POST' && /\/rest\/v1\/logs_movimentacao_opl/.test(g.url));
const reservas = (gravacoes) => gravacoes.filter(g => /\/rest\/v1\/(estoque_reservas|estoque_movimentos|pcp_pedidos_compra|demandas_setoriais|ofis)/.test(g.url));
const corpo = (g) => { try { return JSON.parse(g.corpo); } catch (e) { return {}; } };
const urlDe = (g) => decodeURIComponent(g.url);
const abrirPcp = async (ops) => {
  reset(); estado.fila = ops;
  const t = await abrir({ largura: 1600, altura: 950, simular, escritaSimulada });
  await t.page.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page); await espera(4500);
  return t;
};

async function producao() {
  console.log('1) Liberar produção');
  const t = await abrirPcp([OP_KIT, OP_DEV]);
  const { page, gravacoes, browser } = t;
  try {
    confere('a OP com o kit 100% fechado oferece LIBERAR PRODUÇÃO', await botaoNaLinha(page, OP_KIT.opl, 'LIBERAR PRODUÇÃO'), await botoesDaLinha(page, OP_KIT.opl));
    const bd = await botoesDaLinha(page, OP_DEV.opl);
    confere('a OP devolvida ao PCP com a marca "Liberado com Pendencia" NÃO oferece liberar a produção', Array.isArray(bd) && !bd.some(b => /LIBERAR/i.test(b)), bd);
    gravacoes.length = 0;
    confere('o clique duplo achou o botão', await cliqueDuploNaLinha(page, OP_KIT.opl, 'LIBERAR PRODUÇÃO'));
    await espera(2500);
    const p = patchesDaOp(gravacoes);
    confere('clique duplo em LIBERAR PRODUÇÃO grava UMA vez só', p.length === 1, p.length);
    confere('grava a etapa nova e o responsável', p.length === 1 && corpo(p[0]).status_geral === 'Aguardando Inicio Producao' && corpo(p[0]).liberado_producao_por === 'ZZTESTE', p.map(corpo));
    confere('a gravação só vale se a OP ainda está na etapa que a tela mostrava (conferência no próprio PATCH)', p.length === 1 && /status_geral=eq\.Kit OK - Aguardando PCP/.test(urlDe(p[0])), p.map(urlDe));
    confere('e deixa UMA linha de histórico', logs(gravacoes).length === 1, logs(gravacoes).length);

    // a OP já foi movida por outra pessoa: o banco responde "ok, 0 linhas"
    estado.patchVazio = true; gravacoes.length = 0; await fecharAvisos(page);
    await clicarNaLinha(page, OP_KIT.opl, 'LIBERAR PRODUÇÃO'); await espera(2200);
    const av = await avisos(page);
    confere('OP movida (0 linhas): avisa em vermelho que NADA foi gravado', av.some(a => a.tom === 'tom-erro' && /mudou de etapa/.test(a.texto) && /Nada foi gravado/.test(a.texto)), av);
    confere('e não grava histórico', logs(gravacoes).length === 0, logs(gravacoes).length);
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

async function kitingUma() {
  console.log('2) Liberar kiting (uma OP)');
  const t = await abrirPcp([OP_NOVA]);
  const { page, gravacoes, browser } = t;
  try {
    confere('a OP nova oferece LIBERAR KITING', await clicarNaLinha(page, OP_NOVA.opl, 'LIBERAR KITING'));
    await page.waitForSelector('.acn-pcp-kiting', { timeout: 15000 }); await espera(800);
    // a OP foi movida por outra pessoa enquanto a janela estava aberta
    estado.patchVazio = true; gravacoes.length = 0;
    await clicarEm(page, '.acn-pcp-kiting', 'LIBERAR KITING'); await espera(2500);
    const av = await avisos(page);
    confere('OP movida (0 linhas): aviso vermelho de que nada foi gravado', av.some(a => a.tom === 'tom-erro' && /mudou de etapa/.test(a.texto) && /Nada foi gravado/.test(a.texto)), av);
    confere('a janela do kiting FICA aberta (não perde o que foi marcado)', !!(await page.$('.acn-pcp-kiting')));
    confere('nada é reservado, pedido ou aberto e não há histórico', reservas(gravacoes).length === 0 && logs(gravacoes).length === 0, gravacoes.map(g => g.metodo + ' ' + g.url.slice(0, 90)));
    // agora a OP está onde a tela a mostrava: clique duplo grava uma vez e a janela fecha
    estado.patchVazio = false; gravacoes.length = 0; await fecharAvisos(page);
    confere('o clique duplo achou o botão', await cliqueDuplo(page, '.acn-pcp-kiting', 'LIBERAR KITING'));
    await espera(3500);
    const p = patchesDaOp(gravacoes);
    confere('clique duplo grava UMA vez só, com a conferência da etapa', p.length === 1 && /status_geral=eq\.Em Espera PCP/.test(urlDe(p[0])) && corpo(p[0]).status_geral === 'Aguardando Almox', p.map(g => urlDe(g) + ' ' + g.corpo));
    confere('deixa a linha de histórico e fecha a janela', logs(gravacoes).length >= 1 && !(await page.$('.acn-pcp-kiting')), { logs: logs(gravacoes).length });
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

async function kitingLote() {
  console.log('3) Kiting em lote');
  const t = await abrirPcp([OP_L1, OP_L2]);
  const { page, gravacoes, browser } = t;
  try {
    confere('o lote oferece KITING (2)', await clicarNaLinha(page, 'A9945.2612', 'KITING ('));
    await page.waitForSelector('.acn-pcp-kiting', { timeout: 15000 }); await espera(800);
    confere('a janela fala em 2 OPs', /\(2 OPs\)/.test(await page.evaluate(() => document.querySelector('.acn-pcp-kiting .modal-title').innerText)));
    // o banco recusa a 2ª unidade
    estado.erroPara = new Set([OP_L2.id]); gravacoes.length = 0;
    await clicarEm(page, '.acn-pcp-kiting', 'LIBERAR KITING'); await espera(3500);
    const p = patchesDaOp(gravacoes);
    confere('liberou a 1ª e parou na 2ª (duas tentativas, nenhuma depois)', p.length === 2 && p[0].url.includes(OP_L1.id) && p[1].url.includes(OP_L2.id), p.map(urlDe));
    const av = await avisos(page);
    confere('o aviso vermelho diz onde o lote parou e que o resto continua como estava', av.some(a => a.tom === 'tom-erro' && /parou na OP A9945\.2612\/02/.test(a.texto) && /1 unidade\(s\) foram liberadas para o Kiting/.test(a.texto) && /continuam como estavam/.test(a.texto)), av);
    confere('o histórico é só da unidade que saiu', logs(gravacoes).length === 1 && corpo(logs(gravacoes)[0]).length === 1 && corpo(logs(gravacoes)[0])[0].numero_opl === OP_L1.opl, logs(gravacoes).map(g => g.corpo));
    confere('a janela FICA aberta, só com a unidade que falta', !!(await page.$('.acn-pcp-kiting')) && /\(1 OPs\)/.test(await page.evaluate(() => document.querySelector('.acn-pcp-kiting .modal-title').innerText)));
    // repete: só a que faltou grava
    estado.erroPara = new Set(); gravacoes.length = 0; await fecharAvisos(page);
    await clicarEm(page, '.acn-pcp-kiting', 'LIBERAR KITING'); await espera(3000);
    const p2 = patchesDaOp(gravacoes);
    confere('repetir libera só a que faltou e a janela fecha', p2.length === 1 && p2[0].url.includes(OP_L2.id) && !(await page.$('.acn-pcp-kiting')), p2.map(urlDe));
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }

  console.log('3b) Kiting em lote: uma unidade já movida por outra pessoa');
  const u = await abrirPcp([OP_L1, OP_L2]);
  try {
    await clicarNaLinha(u.page, 'A9945.2612', 'KITING (');
    await u.page.waitForSelector('.acn-pcp-kiting', { timeout: 15000 }); await espera(800);
    estado.vazioPara = new Set([OP_L2.id]); u.gravacoes.length = 0;
    await clicarEm(u.page, '.acn-pcp-kiting', 'LIBERAR KITING'); await espera(3500);
    const av = await avisos(u.page);
    confere('a unidade movida é PULADA, a outra sai e o aviso é vermelho', patchesDaOp(u.gravacoes).length === 2 && av.some(a => a.tom === 'tom-erro' && /Não foi possível liberar 1 unidade\(s\)/.test(a.texto) && /A9945\.2612\/02/.test(a.texto)), av);
    confere('a janela fecha (não sobra o que fazer)', !(await u.page.$('.acn-pcp-kiting')));
    confere('o histórico é só da unidade que saiu', logs(u.gravacoes).length === 1 && corpo(logs(u.gravacoes)[0]).length === 1, logs(u.gravacoes).map(g => g.corpo));
    confere('sem erro de página', u.falhasDePagina.length === 0, u.falhasDePagina);
  } finally { await u.browser.close(); }
}

async function configurar() {
  console.log('4) Configurar OP');
  const t = await abrirPcp([OP_CONF]);
  const { page, gravacoes, browser } = t;
  const abrirJanela = async () => { await clicarNaLinha(page, OP_CONF.opl, 'CONFIGURAR'); await page.waitForSelector('#pcp-obs-bom', { timeout: 15000 }); await espera(1500); };
  try {
    await abrirJanela();
    await clicarEm(page, '.acn-eng-bom', 'Cancelar'); await espera(600);
    confere('Cancelar com a janela intacta fecha sem perguntar', !(await page.$('#pcp-obs-bom')) && (await dialogo(page)) === null, await dialogo(page));

    await abrirJanela();
    await page.type('#pcp-obs-bom', 'Cuidado com o chicote');
    await clicarEm(page, '.acn-eng-bom', 'Cancelar'); await espera(600);
    const d = await dialogo(page);
    confere('Cancelar com a observação digitada PERGUNTA antes (e a janela continua aberta)', !!d && /Fechar sem salvar\?/.test(d) && !!(await page.$('#pcp-obs-bom')), d);
    await clicarNoDialogo(page, true); await espera(500);
    confere('"Cancelar" da pergunta mantém a janela e o que foi digitado', !!(await page.$('#pcp-obs-bom')) && (await page.$eval('#pcp-obs-bom', e => e.value)) === 'Cuidado com o chicote');
    await clicarEm(page, '.acn-eng-bom', 'Cancelar'); await espera(500);
    await clicarNoDialogo(page, false); await espera(600);
    confere('confirmar a pergunta fecha a janela', !(await page.$('#pcp-obs-bom')));

    // salvar com a OP já movida por outra pessoa
    await abrirJanela();
    estado.patchVazio = true; gravacoes.length = 0; await fecharAvisos(page);
    confere('achou o botão de salvar', await clicarEm(page, '.acn-eng-bom', 'SALVAR CONFIGURA')); await espera(2500);
    const av = await avisos(page);
    confere('OP movida (0 linhas): aviso vermelho de que nada foi gravado', av.some(a => a.tom === 'tom-erro' && /mudou de etapa/.test(a.texto) && /Nada foi gravado/.test(a.texto)), av);
    const p = patchesDaOp(gravacoes);
    confere('o PATCH da BOM leva a conferência da etapa', p.length === 1 && /status_geral=eq\.Em Espera PCP/.test(urlDe(p[0])) && corpo(p[0]).status_bom === 'BOM Liberado', p.map(urlDe));
    confere('a janela fica aberta e não grava histórico', !!(await page.$('#pcp-obs-bom')) && logs(gravacoes).length === 0);

    // a BOM gravada mudou desde que a janela abriu: pergunta antes de substituir
    estado.patchVazio = false; estado.bomNoBanco = { [OP_CONF.id]: [{ ...BOM[0], quantidade: 9 }] }; gravacoes.length = 0; await fecharAvisos(page);
    await clicarEm(page, '.acn-eng-bom', 'SALVAR CONFIGURA'); await espera(2000);
    const d2 = await dialogo(page);
    confere('com a BOM mudada no banco PERGUNTA antes de substituir (e nada foi gravado ainda)', !!d2 && /foi alterada por outra pessoa/.test(d2) && /SUBSTITUI/.test(d2) && patchesDaOp(gravacoes).length === 0, d2);
    await clicarNoDialogo(page, true); await espera(600);
    confere('responder "Cancelar" não grava', patchesDaOp(gravacoes).length === 0 && !!(await page.$('#pcp-obs-bom')));
    await clicarEm(page, '.acn-eng-bom', 'SALVAR CONFIGURA'); await espera(1500);
    await clicarNoDialogo(page, false); await espera(3000);
    const p2 = patchesDaOp(gravacoes);
    confere('confirmar grava UMA vez, com a conferência, deixa o histórico e fecha a janela', p2.length === 1 && logs(gravacoes).length === 1 && !(await page.$('#pcp-obs-bom')), { patches: p2.length, logs: logs(gravacoes).length });
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

(async () => {
  const so = process.env.SO ? process.env.SO.split(',') : ['1', '2', '3', '4'];
  const cenas = { 1: producao, 2: kitingUma, 3: kitingLote, 4: configurar };
  for (const n of so) { try { await cenas[n](); } catch (e) { falhas++; console.log('  FALHA cena ' + n + ' quebrou →', e && e.message); } }
  console.log(`\n${ok} conferências ok, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})();
