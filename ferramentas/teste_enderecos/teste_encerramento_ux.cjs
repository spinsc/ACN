// Encerramento do plano de UX e fluxo (24/12/2026): o que faltava de regra, no navegador. Tudo inventado (SEM_BANCO=1) e gravações barradas (o que SERIA gravado é lido do corpo do pedido).
//   A. a formação de preços com plataforma DESATIVADA abre com ela, e salvar não a apaga; outra formação não consegue escolher a desativada
//   B. a lista de plataformas que não carrega, que demora ou de que a plataforma sumiu: salvar mantém a ligação e a tela diz o que houve
//   C. a janela da OP leva ao pedido de frete na Logística; o Voltar reabre a OP; quem não tem a Logística não vê atalho; link colado, código inexistente e fechar
//   D. o histórico da estrutura: mudança de vários campos numa linha, só do veículo, busca, leitura recusada
//   E. o total de hora extra das demandas por pessoa, e a leitura recusada
//   F. o histórico que o banco recusa vira UM aviso âmbar, não um por gravação
// DIST=<pasta de um vite build> SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_encerramento_ux.cjs [pasta das fotos]    (SO=A,B,…)
// Sem DIST, usa o servidor de desenvolvimento de BASE.
const fs = require('fs'), http = require('http'), os = require('os'), path = require('path');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
let servidor = null;
if (process.env.DIST) {
  const PORTA = Number(process.env.PORTA || 5197), RAIZ = path.resolve(process.env.DIST);
  servidor = http.createServer((q, r) => {
    const p = decodeURIComponent(q.url.split('?')[0]).replace(/^\/ACN\/?/, '') || 'index.html';
    const arq = path.join(RAIZ, p);
    if (!arq.startsWith(RAIZ) || !fs.existsSync(arq) || !fs.statSync(arq).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TIPOS[path.extname(arq)] || 'application/octet-stream' }); fs.createReadStream(arq).pipe(r);
  }).listen(PORTA, '127.0.0.1');
  process.env.BASE = `http://localhost:${PORTA}/ACN/`;
}
const { abrir: abrirNormal, espera, esperarSistema, lerAlertas, limparAlertas, BASE } = require('./lib_enderecos.cjs');
// CELULAR=1 e ESCURO=1: as mesmas cenas em celular e no modo escuro (para olhar as fotos)
const VARIANTE = (process.env.CELULAR ? '_celular' : '') + (process.env.ESCURO ? '_escuro' : '');
const abrir = async (o) => { const t = await abrirNormal({ ...o, ...(process.env.CELULAR ? { largura: 390, altura: 844, toque: true } : {}) }); if (process.env.ESCURO) await t.page.evaluateOnNewDocument(() => { try { localStorage.setItem('acn-dark', '1'); } catch { /* sem armazenamento */ } }); return t; };
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');
const FOTOS = process.argv[2] || os.tmpdir();
const SO = process.env.SO ? process.env.SO.split(',') : null;
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };
const ID = '00000000-0000-0000-0000-000000000000';
const pessoa = (perfil, abas) => ({ id: ID, nome: 'ZZ Ana', email: 'zzteste@teste.local', ativo: true, perfil, abas_permitidas: abas });
const umOuLista = (r, x) => ({ body: objeto(r.headers()) ? x : x ? [x] : [] });
const texto = (page, sel = 'body') => page.evaluate((s) => (document.querySelector(s)?.innerText || '').replace(/\s+/g, ' '), sel);
const avisos = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-aviso')].map(a => ({ texto: a.innerText.replace(/\s+/g, ' ').trim(), tom: a.className + ' ' + (a.getAttribute('data-tom') || '') })));
const clicar = async (page, rotulo, dentro = 'body') => { const f = await page.evaluate((t, d) => { const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.replace(/\s+/g, ' ').trim().startsWith(t) && !x.disabled); if (b) b.click(); return !!b; }, rotulo, dentro); if (!f) throw new Error('botão não achado: ' + rotulo); };
const foto = (page, nome) => page.screenshot({ path: path.join(FOTOS, `encerramento_${nome}${VARIANTE}.png`) }).catch(() => {});
const cena = async (letra, titulo, fazer) => { if (SO && !SO.includes(letra)) return; console.log(`\n${letra}. ${titulo}`); try { await fazer(); } catch (e) { falhas++; console.log('  FALHA a cena parou:', e.message); } };

// ── A e B: formação de preços ──
const PLATS = [{ id: uuid(501), nome: 'ZZ Alfa', ativo: true, desconto_pct: 5, retencao_pct: 0 }, { id: uuid(502), nome: 'ZZ Antiga', ativo: false, desconto_pct: 2, retencao_pct: 6 }];
const formacao = (plataforma_id) => ({ id: uuid(601), nome: 'ZZ Formação', tipo: 'Pregão', empresa: 'ACN', status: 'rascunho', versao: 1, versao_raiz_id: null, parametros_globais: { lote_qtd: 1, markup_pct: 100 }, vencedora: false, opl_numero: null, opl_id: null,
  itens: [{ produto: 'ZZ Sirene', marca: '', qt: 1, custo_unit: 100, moeda: 'REAL', grupo_nome: 'Item 1' }], desconto_maximo_pct: 0, plataforma_id, criado_por: 'ZZ Ana', criado_em: '2026-12-20T12:00:00Z', atualizado_em: '2026-12-20T12:00:00Z', atualizado_por: 'ZZ Ana' });
async function abrirFormacao(plataforma, listaDePlataformas, antes) {
  const f = { ...formacao(plataforma), opl_numero: 'A9911.2612' };
  const t = await abrir({ usuario: pessoa('Admin', []), simular: (url, r) => {
    if (r.method() !== 'GET') return null;
    if (/\/rest\/v1\/oples\?/.test(url) && /opl=eq\.A9911/.test(url)) return umOuLista(r, { id: uuid(11), opl: 'A9911.2612', cliente_nome: 'ZZ Cliente', status_geral: 'Em Espera PCP' });
    if (/\/rest\/v1\/plataformas_licitacao\?/.test(url)) return listaDePlataformas(url);
    if (/\/rest\/v1\/cotacoes_precos\?/.test(url)) return /[?&]id=eq\./.test(url) ? umOuLista(r, f) : { body: [f] };
    return null;
  }, escritaSimulada: (url, metodo) => (/\/cotacoes_precos\?/.test(url) && metodo === 'PATCH' ? { body: [{ ...f, atualizado_em: '2026-12-24T12:00:00Z' }] } : { status: metodo === 'POST' ? 201 : 200, body: [] }) });
  if (antes) await antes(t);
  await t.page.goto(BASE + '#/formacao-precos/precos-formados', { waitUntil: 'domcontentloaded' });
  await esperarSistema(t.page);
  await t.page.waitForSelector('.acn-vn-item-abrir', { timeout: 30000 }); await t.page.click('.acn-vn-item-abrir'); await t.page.waitForSelector('.acn-vn-detalhe', { timeout: 10000 });
  await clicar(t.page, 'Editar', '.acn-vn-detalhe');
  await t.page.waitForSelector('.acn-fp-plat-campo', { timeout: 20000 });
  return t;
}
const lista = (page) => page.evaluate(() => { const s = document.querySelector('.acn-fp-plat-campo'); return { valor: s.value, escolhida: s.selectedOptions[0]?.textContent.trim(), opcoes: [...s.options].map(o => o.textContent.trim()), faixas: [...document.querySelectorAll('.acn-main .acn-faixa')].map(x => x.innerText.replace(/\s+/g, ' ')), info: (document.querySelector('.acn-fp-plat-info')?.innerText || '').replace(/\s+/g, ' ') }; });
async function salvar(t) {
  await clicar(t.page, 'Atualizar Cotação');
  await t.page.waitForSelector('.acn-fp-jan', { timeout: 10000 });
  await t.page.evaluate(() => { const j = document.querySelector('.acn-fp-jan'); const s = j.querySelector('select'); if (s && !s.value) { s.value = [...s.options].find(o => o.value)?.value || ''; s.dispatchEvent(new Event('change', { bubbles: true })); } });
  await espera(200);
  await t.page.evaluate(() => { document.querySelector('.acn-fp-jan [data-acn-salvar]').click(); });
  await espera(1200);
  const g = t.gravacoes.filter(x => /\/cotacoes_precos\?/.test(x.url) && x.metodo === 'PATCH').map(x => JSON.parse(x.corpo));
  return g[g.length - 1];
}

// ── C: OP e frete ──
const OP = { id: uuid(11), opl: 'A9911.2612', opl_norm: 'a9911.2612', status_geral: 'Aguardando Cotacao Frete', tipo_projeto: 'Sinalização', fluxo_entrega: 'envio_material', cliente_nome: 'ZZ Cliente', frete_responsavel: 'CIF', quantidade: 1, itens_vendidos: [], bom_itens: [], data_entrada: '2026-12-10T12:00:00Z', criado_por_nome: 'ZZ Ana' };
const frete = (n, extra) => ({ id: uuid(n), direcao: 'outbound', status: 'Cotação', descricao: 'ZZ Frete ' + n, origem: 'Palhoça/SC', destino: 'Tubarão/SC', vinculo_tipo: 'op_os', vinculo_id: OP.id, vinculo_desc: OP.opl, quantidade_volumes: 1, peso_total: 5, medida_altura: 10, medida_largura: 10, medida_comprimento: 10, criado_em: '2026-12-1' + (n % 10) + 'T12:00:00Z', criado_por_nome: 'ZZ Ana', ...extra });
const FRETES = [frete(201), frete(202, { status: 'Em Trânsito', transportadora: 'ZZ Cargas', data_coleta: '2026-12-20T12:00:00Z' }), frete(203, { status: 'Cancelado' })];   // o cancelado é o mais novo de propósito
const bancoDaOp = (url, r) => {
  if (r.method() !== 'GET') return null;
  if (/\/rest\/v1\/oples\?/.test(url)) return objeto(r.headers()) ? { body: OP } : { body: /[?&](id|opl|opl_norm)=/.test(url) || true ? [OP] : [] };
  if (/\/rest\/v1\/pcp_fretes\?/.test(url)) {
    const id = (url.match(/[?&]id=eq\.([^&]+)/) || [])[1];
    if (id) { const f = FRETES.find(x => x.id === id); return umOuLista(r, f || null); }
    return { body: FRETES };
  }
  return null;
};
const naJanelaDoFrete = (page) => page.evaluate(() => { const j = document.querySelector('.acn-fre-jan'); return { hash: location.hash, titulo: j ? j.querySelector('h1').innerText : null, op: !!document.querySelector('.acn-oea'), aba: document.querySelector('.acn-main [role="tab"][aria-selected="true"]')?.innerText.trim() || '' }; });
const chips = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-oea button, .acn-oea .acn-oea-chip')].filter(x => /^\s*Frete:/.test(x.innerText)).map(x => ({ tag: x.tagName, texto: x.innerText.trim(), dica: x.title })));

// ── D: histórico da estrutura ──
const VEIC = uuid(66);
const aud = (n, x) => ({ id: uuid(7000 + n), created_at: `2026-12-2${n % 4}T13:0${n}:00Z`, user_nome: 'ZZ Ana do PCP', module: 'estrutura', entity_type: 'veiculo_item_materiais', entity_id: uuid(800 + n), change_type: 'CREATE', field_name: null, old_value: null, new_value: null, metadata: { descricao: 'ZZ mudança ' + n }, ...x });
const mudou = { change_type: 'UPDATE', entity_id: uuid(899), created_at: '2026-12-23T15:00:00Z', metadata: { descricao: 'Trocou o parafuso da sirene', veiculo_id: VEIC } };
const HIST = [
  aud(1, { ...mudou, field_name: 'material_item_id', old_value: '303 PARAFUSO A', new_value: '2253 PARAFUSO B' }), aud(2, { ...mudou, field_name: 'quantidade', old_value: '1', new_value: '2' }),
  aud(3, { user_nome: 'ZZ José', metadata: { descricao: 'Criou o chicote do outro carro', veiculo_id: uuid(67) } }), aud(4, { entity_type: 'item_perguntas', change_type: 'DELETE', metadata: { descricao: 'Apagou a pergunta do rack' } }),
];

// ── E: hora extra ── 2026-12-14 é segunda-feira
const em = (dia, h) => new Date(`${dia}T${h}:00`).toISOString();
const DEMANDAS = [
  { id: uuid(901), titulo: 'ZZ Suporte da barra', setor: 'Engenharia', responsavel_nome: 'ZZ Resp', data_inicio: em('2026-12-14', '09:00'), data_fim: null, etapas: [], trechos: [{ de: em('2026-12-14', '09:00'), ate: em('2026-12-14', '11:00'), por: 'ZZ Ana' }, { de: em('2026-12-14', '18:00'), ate: em('2026-12-14', '19:00'), por: 'ZZ Ana' }, { de: em('2026-12-14', '20:00'), ate: em('2026-12-14', '20:30'), por: 'ZZ Ana Antiga' }] },
  { id: uuid(902), titulo: 'ZZ Composta', setor: 'Compras', responsavel_nome: null, data_inicio: em('2026-12-15', '09:00'), data_fim: null, trechos: null, etapas: [{ num: 1, responsavel_nome: 'ZZ Bia', data_inicio: em('2026-12-15', '18:00'), trechos: [{ de: em('2026-12-15', '18:00'), ate: em('2026-12-15', '20:00'), por: 'ZZ Bia' }] }, { num: 2, responsavel_nome: 'ZZ Caio', trechos: [] }] },
];

(async () => {
  await cena('A', 'plataforma desativada', async () => {
    const t = await abrirFormacao(uuid(502), () => ({ body: PLATS }));
    await espera(800);
    const l = await lista(t.page);
    confere('a formação abre com a plataforma dela, marcada como desativada', l.valor === uuid(502) && l.escolhida === 'ZZ Antiga (desc: 2%) (ret: 6%) (desativada)', l);
    confere('o desconto e a retenção dela continuam na conta', /Desconto: 2%/.test(l.info) && /Retenção: 6%/.test(l.info), l.info);
    await foto(t.page, 'plataforma_desativada');
    const g = await salvar(t);
    confere('salvar mantém a ligação com a plataforma', g && g.plataforma_id === uuid(502), g);
    await t.page.select('.acn-fp-plat-campo', uuid(501)); await espera(300);
    const l2 = await lista(t.page);
    confere('trocou por outra: a que estava gravada continua na lista, para poder voltar', l2.valor === uuid(501) && l2.opcoes.some(o => /ZZ Antiga/.test(o)), l2.opcoes);
    await t.page.select('.acn-fp-plat-campo', ''); await espera(300);
    const g2 = await salvar(t);
    confere('escolher "Sem Plataforma" continua tirando a plataforma', g2 && g2.plataforma_id === null, g2);
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
    await t.browser.close();
    const u = await abrirFormacao(uuid(501), () => ({ body: PLATS }));
    await espera(800);
    const l3 = await lista(u.page);
    confere('formação de outra plataforma não oferece a desativada', l3.valor === uuid(501) && !l3.opcoes.some(o => /ZZ Antiga/.test(o)), l3.opcoes);
    confere('quem vê todos os custos continua vendo (o modo vendedor saiu e nada se escondeu)', /Total de Custos/.test(await texto(u.page, '.acn-main')) && /Margem Real Total/.test(await texto(u.page, '.acn-main')));
    await u.browser.close();
    // o rascunho que uma versão anterior do site deixou no navegador, "sem plataforma" pelo próprio defeito
    const rascunho = (marca) => (t2) => t2.page.evaluateOnNewDocument((id, m) => localStorage.setItem('acn:formacao-rascunho:avulso:-:' + id, JSON.stringify({ conteudo: { nome: 'ZZ Rascunho', empresa: 'ACN', plataforma_id: null, params: {}, itens: [], desconto_maximo_pct: 3 }, salvoEm: '2026-12-20T12:00:00Z', ...(m ? { plataformaPorCodigo: true } : {}) })), uuid(601), marca);
    const r = await abrirFormacao(uuid(501), () => ({ body: PLATS }), rascunho(false));
    await clicar(r.page, 'Restaurar'); await espera(500);
    confere('rascunho antigo sem plataforma: fica a que está gravada, e a tela avisa', (await lista(r.page)).valor === uuid(501) && (await avisos(r.page)).some(a => /rascunho é antigo/.test(a.texto)), [await lista(r.page), await avisos(r.page)]);
    await r.browser.close();
    const n = await abrirFormacao(uuid(501), () => ({ body: PLATS }), rascunho(true));
    await clicar(n.page, 'Restaurar'); await espera(500);
    confere('rascunho novo com "Sem Plataforma" vale como a pessoa deixou', (await lista(n.page)).valor === '' && !(await avisos(n.page)).some(a => /rascunho é antigo/.test(a.texto)), await lista(n.page));
    await n.browser.close();
  });
  await cena('B', 'lista de plataformas que falha, demora ou não tem mais a plataforma', async () => {
    const t = await abrirFormacao(uuid(501), () => ({ status: 500, body: { message: 'falha simulada' } }));
    await espera(800);
    const l = await lista(t.page);
    confere('a leitura que falha é dita, e que a plataforma não se perde', l.faixas.some(x => /Não foi possível ler a lista de plataformas/.test(x) && /não se perde ao salvar/.test(x)), l.faixas);
    const g = await salvar(t);
    confere('salvar com a lista fora do ar mantém a plataforma', g && g.plataforma_id === uuid(501), g);
    await limparAlertas(t.page); const antes = t.gravacoes.length;
    await t.page.evaluate(() => [...document.querySelectorAll('.acn-main button')].find(b => /PDF/.test(b.innerText) && /[Ff]inalizar/.test(b.innerText + b.title)).click()); await espera(900);
    confere('sem a lista, o PDF não é gerado nem anexado à OP (sairia sem o desconto e a retenção)', (await lerAlertas(t.page)).some(a => /Não foi possível gerar o PDF: a lista de plataformas ainda não foi lida/.test(a)) && t.gravacoes.length === antes, [await lerAlertas(t.page), t.gravacoes.slice(antes).map(x => x.url)]);
    await t.browser.close();
    let solta; const espera1 = new Promise(r => { solta = r; });
    const u = await abrirFormacao(uuid(501), () => espera1.then(() => ({ body: PLATS })));
    const g2 = await salvar(u);
    confere('salvar ANTES de a lista chegar mantém a plataforma (antes apagava, sem aviso nenhum)', g2 && g2.plataforma_id === uuid(501), g2);
    solta(); await espera(800);
    confere('quando a lista chega, o nome aparece', (await lista(u.page)).escolhida === 'ZZ Alfa (desc: 5%)', await lista(u.page));
    await u.browser.close();
    const v = await abrirFormacao(uuid(599), () => ({ body: PLATS }));
    await espera(800);
    const l3 = await lista(v.page);
    confere('plataforma que saiu do cadastro: faixa vermelha e a opção dizendo isso', l3.faixas.some(x => /não existe mais no cadastro/.test(x)) && /não existe mais/.test(l3.escolhida), l3);
    await v.browser.close();
  });
  await cena('C', 'da OP para o frete', async () => {
    const t = await abrir({ usuario: pessoa('Gerente Comercial', ['crm', 'logistica']), simular: bancoDaOp, escritaSimulada: (u, m) => ({ status: m === 'POST' ? 201 : 200, body: [] }) });
    await t.page.goto(BASE + '#/op/A9911.2612', { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page);
    await t.page.waitForFunction(() => [...document.querySelectorAll('.acn-oea button')].some(b => /Frete:/.test(b.innerText)), { timeout: 30000 });
    const c = await chips(t.page);
    confere('cada pedido de frete vivo tem o seu atalho; o cancelado fica de fora', c.length === 2 && c.every(x => x.tag === 'BUTTON') && c.map(x => x.texto).sort().join('|') === 'Frete: Cotação|Frete: Em Trânsito', c);
    await foto(t.page, 'op_com_atalho');
    await t.page.evaluate(() => [...document.querySelectorAll('.acn-oea button')].find(b => /Em Trânsito/.test(b.innerText)).click());
    await t.page.waitForSelector('.acn-fre-jan', { timeout: 20000 }); await espera(600);
    const f = await naJanelaDoFrete(t.page);
    confere('abre o pedido certo na Logística, na aba Fretes, com endereço, e a janela da OP se fecha', f.hash === '#/logistica/frete/' + uuid(202) && /ZZ Frete 202/.test(f.titulo) && !f.op && /Fretes/.test(f.aba), f);
    await foto(t.page, 'frete_aberto');
    await t.page.goBack(); await espera(1500);
    const v = await naJanelaDoFrete(t.page);
    // a OP reabre POR CIMA do frete (a mesma regra de toda janela de registro, RegistroNoEndereco.ts): o que importa é o que a pessoa vê e que nada sobre ao fechar
    const porCima = await t.page.evaluate(() => { const o = document.querySelector('.acn-oea'), r = o.getBoundingClientRect(); return o.contains(document.elementFromPoint(r.left + 20, r.top + 10)); });
    confere('o Voltar do navegador reabre a OP, por cima do frete', v.hash === '#/op/A9911.2612' && v.op && porCima, { ...v, porCima });
    await foto(t.page, 'voltou_para_a_op');
    await t.page.evaluate(() => [...document.querySelectorAll('.acn-jop > .acn-modal-cab [aria-label="Fechar"]')].pop().click()); await espera(900);
    const x = await naJanelaDoFrete(t.page);
    confere('fechar a OP não deixa a janela do frete solta', !x.op && !x.titulo && /^#\/logistica/.test(x.hash) && !/\/frete\//.test(x.hash), x);
    confere('abrir o frete não grava nada', !t.gravacoes.some(g => /pcp_fretes|oples/.test(g.url)), t.gravacoes.map(g => g.url));
    await t.page.goto(BASE + '#/logistica/frete/' + uuid(201), { waitUntil: 'domcontentloaded' }); await t.page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(t.page);
    await t.page.waitForSelector('.acn-fre-jan', { timeout: 30000 }); await espera(500);
    confere('link colado (e F5) abre o mesmo pedido', /ZZ Frete 201/.test((await naJanelaDoFrete(t.page)).titulo));
    await t.page.evaluate(() => document.querySelector('.acn-fre-jan [aria-label="Fechar"], .acn-fre-jan .acn-modal-cab button:last-child').click()); await espera(900);
    const d = await naJanelaDoFrete(t.page);
    confere('fechar o frete do link fica na aba Fretes, sem o endereço do frete', !d.titulo && /^#\/logistica\/fretes/.test(d.hash), d);
    await limparAlertas(t.page);
    await t.page.evaluate((h) => { location.hash = h; }, '#/logistica/frete/' + uuid(299)); await espera(1500);
    confere('código que não existe: aviso, sem janela e sem o endereço', (await lerAlertas(t.page)).some(a => /Não foi possível abrir o pedido de frete: não o encontrei/.test(a)) && !(await naJanelaDoFrete(t.page)).titulo && !/\/frete\//.test((await naJanelaDoFrete(t.page)).hash), await lerAlertas(t.page));
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
    await t.browser.close();
    const u = await abrir({ usuario: pessoa('Gerente Comercial', ['crm']), simular: bancoDaOp });
    await u.page.goto(BASE + '#/op/A9911.2612', { waitUntil: 'domcontentloaded' }); await esperarSistema(u.page);
    await u.page.waitForFunction(() => /Frete:/.test(document.querySelector('.acn-oea')?.innerText || ''), { timeout: 30000 });
    const s = await chips(u.page);
    confere('quem não tem a Logística vê a situação do frete vivo (não a do cancelado mais novo), sem atalho', s.length === 1 && s[0].tag === 'SPAN' && /Em Trânsito/.test(s[0].texto), s);
    await u.browser.close();
  });
  await cena('D', 'histórico da estrutura', async () => {
    const estado = { falha: false };
    const t = await abrir({ usuario: pessoa('Engenharia', ['engenharia']), simular: (url, r) => {
      if (r.method() !== 'GET') return null;
      if (/\/rest\/v1\/audit_log\?/.test(url) && /module=eq\.estrutura/.test(url) && estado.muitas) { const de = Number((url.match(/offset=(\d+)/) || [])[1] || 0), q = Math.min(1000, Number((url.match(/limit=(\d+)/) || [])[1] || 1000)); return { body: estado.muitas.slice(de, de + q) }; }
      if (/\/rest\/v1\/audit_log\?/.test(url) && /module=eq\.estrutura/.test(url)) return estado.falha ? { status: 500, body: { message: 'falha simulada' } } : { body: HIST };
      if (/\/rest\/v1\/veiculos\?/.test(url)) return umOuLista(r, { id: VEIC, tipo: 'carros', marca: 'ZZ', nome: 'CARRO', modelo: 'TESTE' });
      return null;
    } });
    await t.page.goto(BASE + '#/engenharia/estruturas', { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page);
    await t.page.waitForFunction(() => /Estrutura de instalação/.test(document.body.innerText), { timeout: 30000 }); await espera(500);
    await clicar(t.page, 'Histórico', '.acn-cet');
    const J = '[data-teste="historico-da-estrutura"]', linhas = () => t.page.evaluate(() => [...document.querySelectorAll('[data-teste="mudanca-da-estrutura"]')].map(x => x.innerText.replace(/\s+/g, ' ')));
    await t.page.waitForSelector('[data-teste="mudanca-da-estrutura"]', { timeout: 15000 });
    let l = await linhas();
    confere('a mudança de dois campos é uma linha só, com o antes e o depois dos dois', l.length === 3 && l.some(x => /Trocou o parafuso/.test(x) && /Material: 303 PARAFUSO A → 2253 PARAFUSO B/.test(x) && /Quantidade: 1 → 2/.test(x)), l);
    confere('sem veículo escolhido não há o filtro de veículo', !/Todos os veículos/.test(await texto(t.page, J)));
    await foto(t.page, 'historico_estrutura');
    const digitar = async (v) => { await t.page.evaluate((s, x) => { const i = document.querySelector(s + ' input[type="search"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, x); i.dispatchEvent(new Event('input', { bubbles: true })); }, J, v); await espera(250); };
    await digitar('jose chicote'); l = await linhas();
    confere('a busca acha pela pessoa sem acento e pela frase', l.length === 1 && /ZZ José/.test(l[0]), l);
    await digitar('zzz'); confere('busca sem resultado diz isso', /Nenhuma mudança combina com a busca/.test(await texto(t.page, J)));
    await t.page.evaluate((s) => [...document.querySelectorAll(s + ' .acn-modal-rodape button')].pop().click(), J); await espera(300);
    confere('fechar não pergunta nada (é só leitura)', !(await t.page.$(J)) && !(await t.page.evaluate(() => /Salvar e fechar|sem salvar/.test(document.body.innerText))));
    estado.falha = true; await clicar(t.page, 'Histórico', '.acn-cet'); await espera(900);
    const e = await texto(t.page, J);
    confere('leitura recusada é dita, e nunca vira "nenhuma mudança"', /Não foi possível ler o histórico/.test(e) && !/Nenhuma mudança/.test(e), e);
    estado.falha = false; await clicar(t.page, 'Tentar de novo', J); await espera(900);
    confere('"Tentar de novo" lê', (await linhas()).length === 3);
    await t.page.evaluate((s) => [...document.querySelectorAll(s + ' .acn-modal-rodape button')].pop().click(), J); await espera(300);
    // 1.300 linhas, e o banco nunca devolve mais de 1.000 por consulta: a busca pela mais antiga só acha depois de ler até o fim
    estado.muitas = Array.from({ length: 1300 }, (_, i) => aud(1, { id: uuid(20000 + i), entity_id: uuid(20000 + i), created_at: new Date(Date.parse('2026-12-20T12:00:00Z') - i * 60000).toISOString(), metadata: { descricao: 'ZZ linha ' + i } }));
    await clicar(t.page, 'Histórico', '.acn-cet'); await espera(1200); await digitar('zz linha 1299');
    confere('com mais linhas para ler, a tela diz que procurou só nas mais recentes', /nas mais recentes/.test(await texto(t.page, J)), await texto(t.page, J));
    let voltas = 0; while (voltas < 8 && await t.page.evaluate((s) => { const b = [...document.querySelectorAll(s + ' .acn-modal-rodape button')].find(x => /Ver mais antigas/.test(x.innerText)); if (b) b.click(); return !!b; }, J)) { voltas++; await espera(900); }
    confere('"Ver mais antigas" passa das 1.000 linhas e chega à mais antiga', voltas === 4 && (await linhas()).length === 1, { voltas, linhas: await linhas() });
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
    await t.browser.close();
  });
  await cena('E', 'hora extra das demandas por pessoa', async () => {
    const estado = { falha: false };
    const t = await abrir({ usuario: pessoa('Admin', []), simular: (url, r) => {
      // as duas funções do banco que sabem o nome de hoje: "ZZ Ana Antiga" é a ZZ Ana; a ZZ Bia o banco não acha
      if (/rpc\/pessoa_id_por_texto/.test(url)) return { body: /Ana/.test(r.postData()) ? uuid(77) : null };
      if (/rpc\/pessoa_nome/.test(url)) return { body: 'ZZ Ana' };
      if (/\/rest\/v1\/demandas_setoriais\?/.test(url) && estado.falha) return { status: 500, body: { message: 'falha simulada' } };
      if (r.method() !== 'GET' || !/\/rest\/v1\/demandas_avulsas\?/.test(url) || !/trechos\.not\.is\.null/.test(url)) return null;
      return estado.falha ? { status: 500, body: { message: 'falha simulada' } } : { body: DEMANDAS };
    } });
    await t.page.goto(BASE + '#/relatorios/avulsas', { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page);
    const Q = '[data-teste="rel-hora-extra-demandas"]';
    await t.page.waitForSelector(Q, { timeout: 30000 });
    const periodo = async (a, b) => { await t.page.evaluate((x, y) => { const d = [...document.querySelectorAll('.acn-main input[type="date"]')]; const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; [x, y].forEach((v, i) => { set.call(d[i], v); d[i].dispatchEvent(new Event('input', { bubbles: true })); d[i].dispatchEvent(new Event('change', { bubbles: true })); }); }, a, b); await espera(200); await clicar(t.page, 'Filtrar', '.acn-main'); await espera(900); };
    await periodo('2026-12-01', '2026-12-31');
    const l = await t.page.evaluate((s) => [...document.querySelectorAll(s + ' tbody tr')].map(x => x.innerText.replace(/\s+/g, ' ')), Q);
    confere('uma linha por pessoa (também quem mudou de nome), da que tem mais para a que tem menos; a hora útil não entra', l.length === 2 && /^ZZ Bia 2h /.test(l[0]) && /ZZ Composta \(etapa 1\)/.test(l[0]) && /^ZZ Ana 1h 30min /.test(l[1]) && /ZZ Suporte da barra · Demanda · Engenharia · 1h 30min · 14\/12\/2026/.test(l[1]), l);
    confere('diz que não é a hora extra aprovada nem o ponto', /não é a hora extra aprovada pelo gestor nem o ponto/.test(await texto(t.page, Q)));
    await foto(t.page, 'hora_extra');
    await periodo('2026-12-15', '2026-12-15');
    const l2 = await t.page.evaluate((s) => [...document.querySelectorAll(s + ' tbody tr')].map(x => x.innerText), Q);
    confere('o período do relatório vale para o quadro', l2.length === 1 && /ZZ Bia/.test(l2[0]), l2);
    estado.falha = true; await clicar(t.page, 'Filtrar', '.acn-main'); await espera(900);
    const e = await texto(t.page, Q);
    confere('a lista das demandas também diz a leitura recusada', /Não foi possível ler as demandas avulsas/.test(await texto(t.page, '.acn-main')) && !/Nenhuma demanda avulsa/.test(await texto(t.page, '.acn-main')));
    confere('leitura recusada é dita, e nunca vira "nenhuma hora extra"', /Não foi possível ler as demandas/.test(e) && !/Nenhuma hora extra/.test(e), e);
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
    await t.browser.close();
  });
  await cena('F', 'histórico que o banco recusa', async () => {
    const PL = { ...PLATS[0], criado_em: '2026-12-01T12:00:00Z' }; let recusas = 0;
    const t = await abrir({ usuario: pessoa('Admin', []), simular: (url, r) => {
      if (r.method() !== 'GET') return null;
      if (/\/rest\/v1\/cotacoes_precos\?/.test(url)) return /[?&]id=eq\./.test(url) ? umOuLista(r, formacao(uuid(501))) : { body: [formacao(uuid(501))] };
      if (/\/rest\/v1\/plataformas_licitacao\?/.test(url)) return { body: [PL] };
      if (/\/rest\/v1\/pcp_fretes\?/.test(url)) return /[?&]id=eq\./.test(url) ? umOuLista(r, FRETES[1]) : { body: [FRETES[1]] };
      return null;
    }, escritaSimulada: (url, metodo) => { if (/\/audit_log/.test(url)) { recusas++; return { status: 500, body: { message: 'falha simulada' } }; } return { status: metodo === 'POST' ? 201 : 200, body: [FRETES[1]] }; } });
    await t.page.goto(BASE + '#/logistica/frete/' + uuid(202), { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page);
    await t.page.waitForSelector('.acn-fre-jan', { timeout: 30000 }); await espera(600);
    const reprogramar = async (dia) => {
      await clicar(t.page, 'Reprogramar', '.acn-fre-jan').catch(() => clicar(t.page, 'Definir', '.acn-fre-jan')); await espera(250);
      await t.page.evaluate((v) => { const i = [...document.querySelectorAll('.acn-fre-jan input[type="date"]')].pop(); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, v); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, dia);
      await espera(150); await clicar(t.page, 'Salvar', '.acn-fre-jan'); await espera(900);
    };
    await reprogramar('2027-01-10');
    const a = (await avisos(t.page)).filter(x => /registro dela no histórico não/.test(x.texto));
    confere('a pessoa fica sabendo que a alteração foi salva e o histórico não', recusas === 1 && a.length === 1 && /Não precisa salvar de novo/.test(a[0].texto), { recusas, avisos: await avisos(t.page) });
    confere('o aviso é âmbar (não vermelho: a alteração foi salva)', a.length === 1 && /atencao/.test(a[0].tom) && !/erro/.test(a[0].tom), a);
    await foto(t.page, 'historico_nao_gravado');
    await espera(8500);   // o âmbar some sozinho
    await reprogramar('2027-01-11');
    confere('outra recusa logo em seguida não repete o aviso', recusas === 2 && !(await avisos(t.page)).some(x => /registro dela no histórico não/.test(x.texto)), { recusas, avisos: await avisos(t.page) });
    confere('sem erro de página', !t.falhasDePagina.length, t.falhasDePagina);
    await t.browser.close();
  });
  console.log(`\n${ok} conferências certas, ${falhas} falhas`);
  if (servidor) servidor.close();
  process.exit(falhas ? 1 : 0);
})();
