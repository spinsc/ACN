// PCP 3.4 (18/12/2026): "BOM × estrutura de hoje" — o selo na triagem, a diferença na janela Configurar, a foto gravada junto da lista, o aviso da Engenharia
// e o conserto do 2.6 (o painel não compara um grupo do lote com o outro). Tudo inventado (SEM_BANCO=1) e gravações barradas.
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_bom_defasada.cjs [pasta das fotos]    (SO=A,B,C,D,E,F)
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const SO = process.env.SO ? process.env.SO.split(',') : null;
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const CONJ = uuid(61), SIRENE = uuid(62), BARRA = uuid(63), CHIC_A = uuid(64), CHIC_B = uuid(65), PARAF = uuid(68), VEIC = uuid(66);
const item = (id, codigo, nome) => ({ id, codigo, nome, unidade: 'UN', categoria: 'PECA', ativo: true, controla_estoque: false, estoque_atual: 0, local_estoque: null, tem_inacabado: false, eh_conjunto_instalacao: id === CONJ, setor_separacao: null });
const ITENS = [item(CONJ, '1687', 'CONJUNTO ELETRICO'), item(SIRENE, '900', 'ZZ SIRENE'), item(BARRA, '901', 'ZZ BARRA'), item(CHIC_A, '902', 'ZZ CHICOTE A'), item(CHIC_B, '903', 'ZZ CHICOTE B'), item(PARAF, '904', 'ZZ PARAFUSO')];
const porId = (id) => ITENS.find((i) => i.id === id);
// a linha da lista e da foto: material sob o item vendido
const mat = (id, quantidade, pai = SIRENE) => ({ item_id: id, nome: porId(id).nome, codigo: porId(id).codigo, unidade: 'UN', quantidade, pai_item_id: pai, pai_nome: porId(pai).nome });
const foto = (linhas) => ({ em: '2026-12-15T12:00:00Z', veiculo_id: VEIC, linhas });
const vendido = (...ids) => ids.map((id) => ({ item_id: id, nome: porId(id).nome, quantidade: 1 }));
const base = { cliente_nome: 'ZZ Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Em Espera PCP', veiculo_id: VEIC, modelo: 'ZZ CARRO T', chassi: 'ZZCHASSI',
  vendedor: 'ZZ Vendedora', data_chegada_pcp: '2026-12-14T12:00:00Z', data_entrada: '2026-12-14T12:00:00Z', data_prevista_entrega: '2027-01-15', almox_horas_na_fila: 0, status_bom: 'BOM Liberado', data_liberacao_bom: '2026-12-15T12:00:00Z', obs_liberacao_bom: null, bom_itens: [], bom_estrutura: null, itens_vendidos: vendido(CONJ, SIRENE), kit_conferencia: null, pausa_comercial_em: null };
const op = (n, opl, extra) => ({ ...base, id: uuid(n), opl, opl_norm: opl.toLowerCase(), ...extra });
const ANTIGA = [mat(CHIC_A, 1), mat(PARAF, 4)], NOVA = [mat(CHIC_B, 1), mat(PARAF, 4)];
const Z1 = op(81, 'A9950.2612', { bom_itens: ANTIGA, bom_estrutura: foto(ANTIGA) });                 // a estrutura mudou: chicote A → B
const Z2 = op(82, 'A9951.2612', { bom_itens: ANTIGA });                                             // lista montada antes: sem foto
const Z3 = op(83, 'A9952.2612', { bom_itens: NOVA, bom_estrutura: foto(NOVA) });                     // estrutura igual à de quando montou
const Z4 = op(84, 'A9953.2612', { bom_itens: NOVA, bom_estrutura: foto(ANTIGA) });                   // a lista já acompanhou
// cada grupo já vem com uma lista (a do item vendido), para o primeiro salvar sem digitar
const solto = (id) => ({ item_id: id, nome: porId(id).nome, codigo: porId(id).codigo, unidade: 'UN', quantidade: 1 });
const L1 = op(85, 'A9954.2612/01', { status_bom: null, data_liberacao_bom: null, bom_itens: [solto(SIRENE)] });
const L2 = op(86, 'A9954.2612/02', { status_bom: null, data_liberacao_bom: null, bom_itens: [solto(BARRA)], itens_vendidos: vendido(CONJ, BARRA) });
const TODAS = [Z1, Z2, Z3, Z4, L1, L2];

const desc = (u) => { try { return decodeURIComponent(String(u).replace(/\+/g, ' ')); } catch { return String(u); } };
const material = (id, itemId, materialId, quantidade) => ({ id, veiculo_id: VEIC, item_id: itemId, material_item_id: materialId, quantidade, acao: 'adicionar', opcao_id: null, multiplicar_pergunta_id: null,
  material: { id: materialId, codigo: porId(materialId).codigo, nome: porId(materialId).nome, unidade: 'UN', controla_estoque: false } });
const MATERIAIS = [material(uuid(71), SIRENE, CHIC_B, 1), material(uuid(72), SIRENE, PARAF, 4), material(uuid(73), BARRA, PARAF, 2)];
const simular = (url, r) => {
  const u = desc(url), obj = objeto(r.headers());
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(u)) return null;
  if (/\/rest\/v1\/oples\?/.test(u)) {
    if (/pausa_comercial_em=not\.is\.null/.test(u) || /bom_itens=not\.is\.null/.test(u)) return { body: [] };
    if (/bom_estrutura=not\.is\.null/.test(u)) return { body: TODAS.filter((o) => o.bom_estrutura) };
    const ids = ((u.match(/id=in\.\(([^)]*)\)/) || [, ''])[1] || '').split(',').map((s) => s.replace(/"/g, '')).filter(Boolean);
    if (ids.length) return { body: TODAS.filter((o) => ids.includes(o.id)) };
    const um = TODAS.find((o) => u.includes(`id=eq.${o.id}`));
    if (um) return { body: obj ? um : [um] };
    if (/status_geral=in\./.test(u) && /select=\*/.test(u)) return { body: TODAS };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/cadastro_itens\?/.test(u)) {
    const ids = ((u.match(/[?&]id=in\.\(([^)]*)\)/) || [, ''])[1] || '').split(',').map((s) => s.replace(/"/g, '')).filter(Boolean);
    if (/ativo=eq\.false/.test(u) || /inclui_item_id=not/.test(u)) return { body: [] };
    if (/eh_conjunto_instalacao=eq\.true/.test(u)) return { body: [ITENS[0]] };
    if (ids.length) return { body: ITENS.filter((i) => ids.includes(i.id)) };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/veiculos\?/.test(u)) return { body: obj ? { id: VEIC, tipo: 'carros', marca: 'ZZ', nome: 'CARRO', modelo: 'T' } : [{ id: VEIC, tipo: 'carros', marca: 'ZZ', nome: 'CARRO', modelo: 'T' }] };
  if (/\/rest\/v1\/veiculo_item_materiais\?/.test(u)) {
    const rows = MATERIAIS.filter((m) => u.includes(m.item_id));
    return { body: /select=item_id(&|$)/.test(u) ? rows.map((m) => ({ item_id: m.item_id })) : rows };
  }
  if (/\/rest\/v1\//.test(u)) return { body: obj ? null : [] };
  return null;
};
const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') return { body: [{ id: (desc(url).match(/id=eq\.([0-9a-f-]+)/) || [])[1] }] };
  if (/\/rest\/v1\/rpc\//.test(url)) return { body: [] };
  return { status: metodo === 'POST' ? 201 : 200, body: [] };
};

const clicarTexto = (page, re, raiz = 'body') => page.evaluate((fonte, r) => { const b = [...document.querySelectorAll(`${r} button, ${r} [role="menuitem"]`)].reverse().find((x) => new RegExp(fonte, 'i').test(x.innerText.trim()) && x.offsetParent); if (!b || b.disabled) return false; b.click(); return true; }, re, raiz);
const abrirNaLinha = (page, opl) => page.evaluate((o) => { const tr = [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find((x) => x.innerText.includes(o)); const b = tr && [...tr.querySelectorAll('button')].find((x) => /^(rever|configurar)/i.test(x.innerText.trim())); if (!b) return false; b.click(); return true; }, opl);
const seloDaLinha = (page, opl) => page.evaluate((o) => { const tr = [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find((x) => [...x.querySelectorAll('td')].some((c) => c.innerText.split('\n')[0].trim() === o));
  const s = tr && [...tr.querySelectorAll('[data-teste="estrutura"] span')].find((x) => /BOM defasada/.test(x.innerText)); return s ? s.title : ''; }, opl);
const caixa = (page) => page.evaluate(() => document.querySelector('.acn-eng-bom [data-teste="estrutura-mudou"]')?.innerText.replace(/\s+/g, ' ') || '');
const rodape = (page) => page.evaluate(() => document.querySelector('.acn-eng-bom [data-teste="falta-bom"]')?.innerText.replace(/\s+/g, ' ') || '');
const itensDaBom = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-eng-bom .acn-opit-linha')].map((l) => l.querySelector('.acn-dmi-busca input')?.value).filter(Boolean));
const dialogo = (page) => page.evaluate(() => { const d = document.querySelector('.acn-dialogo'); return d ? d.innerText.replace(/\s+/g, ' ') : null; });
const responder = async (page, sim) => { await page.evaluate((s) => document.querySelector('.acn-dialogo-btn' + (s ? ':not(.secundario)' : '.secundario'))?.click(), sim); await espera(900); };
const avisos = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-aviso')].map((a) => a.innerText.replace(/\s+/g, ' ')));
const patches = (gravacoes) => gravacoes.filter((g) => /\/rest\/v1\/oples\?/.test(g.url) && g.metodo === 'PATCH').map((g) => ({ id: (desc(g.url).match(/id=eq\.([0-9a-f-]+)/) || [])[1], corpo: JSON.parse(g.corpo || '{}') }));
const esperarBom = async (page) => { await page.waitForSelector('.acn-eng-bom .acn-opit-linha', { timeout: 30000 }); await page.waitForFunction(() => !document.querySelector('[data-teste="montando-bom"]') && !/Conferindo a estrutura/.test(document.querySelector('.acn-eng-bom')?.innerText || ''), { timeout: 30000 }); await espera(2000); };
const abrirTela = async (rota = '#/pcp', opcoes = {}) => {
  const t = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada, ...opcoes });
  await t.page.goto(BASE + rota, { waitUntil: 'domcontentloaded' }); await t.page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(t.page);
  if (rota === '#/pcp') await t.page.waitForFunction(() => document.querySelector('#pcp-bloco-triagem tbody tr td'), { timeout: 30000 });
  await espera(3500);
  return t;
};
const semErros = (f) => confere('sem erro de página', !f.length, f);

(async () => {
  const rodar = (l) => !SO || SO.includes(l);

  if (rodar('A')) {
    console.log('\nA) o selo na triagem');
    const t = await abrirTela(); const { page } = t;
    const s1 = await seloDaLinha(page, 'A9950.2612');
    confere('a OP cuja estrutura mudou tem "BOM defasada", dizendo o que sai e entra', /sai 1 UN ZZ CHICOTE A; entra 1 UN ZZ CHICOTE B/.test(s1), s1);
    confere('lista montada antes (sem foto): sem selo', (await seloDaLinha(page, 'A9951.2612')) === '');
    confere('estrutura igual à de quando montou: sem selo', (await seloDaLinha(page, 'A9952.2612')) === '');
    confere('a lista que já acompanhou: sem selo', (await seloDaLinha(page, 'A9953.2612')) === '');
    await page.screenshot({ path: path.join(FOTOS, 'defasada_1_triagem.png') });
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('B')) {
    console.log('\nB) aplicar a diferença e salvar');
    const t = await abrirTela(); const { page } = t;
    confere('abre a janela', await abrirNaLinha(page, 'A9950.2612')); await esperarBom(page);
    const c = await caixa(page);
    confere('a caixa diz o que sai e o que entra', /A estrutura mudou depois que esta lista foi montada/.test(c) && /sai 1 UN — 902 ZZ CHICOTE A/.test(c) && /entra 1 UN — 903 ZZ CHICOTE B/.test(c), c);
    confere('o rodapé também avisa antes de salvar', /estrutura mudou depois que a lista foi montada/.test(await rodape(page)), await rodape(page));
    await page.screenshot({ path: path.join(FOTOS, 'defasada_2_janela.png') });
    confere('clica em Aplicar na BOM', await clicarTexto(page, '^aplicar na bom$', '.acn-eng-bom [data-teste="estrutura-mudou"]')); await espera(1500);
    const itens = await itensDaBom(page);
    confere('a lista troca o chicote', itens.includes('ZZ CHICOTE B') && !itens.includes('ZZ CHICOTE A') && itens.includes('ZZ PARAFUSO'), itens);
    confere('a caixa some', (await caixa(page)) === '');
    confere('e o rodapé não avisa mais', !/estrutura mudou/.test(await rodape(page)), await rodape(page));
    await clicarTexto(page, '^salvar configura', '.acn-eng-bom .acn-modal-rodape'); await espera(1500);
    if (await dialogo(page)) await responder(page, true);
    await espera(2500);
    const p = patches(t.gravacoes).find((x) => x.id === Z1.id);
    const fotoGravada = (p?.corpo.bom_estrutura?.linhas || []).map((l) => `${l.item_id}:${l.quantidade}`).sort();
    confere('grava a lista nova', p && p.corpo.bom_itens.some((l) => l.item_id === CHIC_B) && !p.corpo.bom_itens.some((l) => l.item_id === CHIC_A), p?.corpo.bom_itens);
    confere('e a foto do que a estrutura pede hoje', fotoGravada.join() === [`${CHIC_B}:1`, `${PARAF}:4`].sort().join() && p.corpo.bom_estrutura.veiculo_id === VEIC, p?.corpo.bom_estrutura);
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('C')) {
    console.log('\nC) salvar sem aplicar pergunta antes');
    const t = await abrirTela(); const { page } = t;
    await abrirNaLinha(page, 'A9950.2612'); await esperarBom(page);
    await clicarTexto(page, '^salvar configura', '.acn-eng-bom .acn-modal-rodape'); await espera(1500);
    const d = await dialogo(page);
    confere('a pergunta diz a mudança da estrutura', /estrutura mudou depois que a lista foi montada: sai 1 UN ZZ CHICOTE A; entra 1 UN ZZ CHICOTE B/.test(d || ''), d);
    await responder(page, false);
    confere('"não" não grava', !patches(t.gravacoes).length, patches(t.gravacoes));
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('D')) {
    console.log('\nD) o lote: um grupo não é comparado com o outro (conserto do 2.6)');
    const t = await abrirTela(); const { page } = t;
    confere('abre o lote', await page.evaluate(() => { const tr = [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find((x) => x.innerText.includes('A9954.2612') && /LOTE/.test(x.innerText)); const b = tr && [...tr.querySelectorAll('button')].find((x) => /^(rever|configurar)/i.test(x.innerText.trim())); if (!b) return false; b.click(); return true; }));
    await esperarBom(page);
    confere('salva o grupo 1', await clicarTexto(page, '^salvar configura', '.acn-eng-bom .acn-modal-rodape')); await espera(1500);
    if (await dialogo(page)) await responder(page, true);
    await espera(2000); await esperarBom(page);
    confere('gravou o grupo 1 e passou ao grupo 2', patches(t.gravacoes).map((x) => x.id).join() === L1.id && (await itensDaBom(page)).join() === 'ZZ BARRA', { g: patches(t.gravacoes).map((x) => x.id), b: await itensDaBom(page) });
    const painel = await page.evaluate(() => document.querySelector('.acn-eng-bom .acn-aep')?.innerText.replace(/\s+/g, ' ') || '');
    confere('no grupo 2 não aparece "As respostas mudaram"', painel && !/As respostas mudaram/.test(painel), painel);
    confere('nem "a estrutura mudou"', (await caixa(page)) === '');
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('E')) {
    console.log('\nE) a Engenharia muda a estrutura');
    const t = await abrirTela('#/engenharia/estruturas'); const { page } = t;
    await page.waitForFunction(() => document.body.innerText.includes('Estrutura de instalação'), { timeout: 30000 });
    await page.evaluate(() => window.dispatchEvent(new Event('acn:estrutura-mudou')));   // o que `registrarNaEstrutura` dispara a cada mudança
    await espera(9000);
    const a = await avisos(page);
    confere('aviso vermelho com quantas e quais OPs', a.some((x) => /A estrutura mudou e 1 OP ficou com a lista de material desatualizada\. Na fila do PCP \(ele vê "BOM defasada"\): A9950\.2612\./.test(x)), a);
    await page.screenshot({ path: path.join(FOTOS, 'defasada_3_engenharia.png') });
    confere('sem gravação', !patches(t.gravacoes).length, patches(t.gravacoes));
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('F')) {
    console.log('\nF) celular');
    const t = await abrirTela('#/pcp', { largura: 390, altura: 780, toque: true }); const { page } = t;
    await abrirNaLinha(page, 'A9950.2612'); await esperarBom(page);
    const m = await page.evaluate(() => { const c = document.querySelector('.acn-eng-bom .acn-modal-corpo'); const cr = c.getBoundingClientRect(); return { rola: c.scrollWidth - c.clientWidth, fora: [...c.querySelectorAll('[data-teste="estrutura-mudou"], [data-teste="estrutura-mudou"] *')].filter((f) => { const r = f.getBoundingClientRect(); return r.width && (r.right > cr.right + 1 || r.left < cr.left - 1); }).length }; });
    confere('a caixa cabe no celular', m.rola <= 1 && m.fora === 0, m);
    await page.evaluate(() => document.querySelector('.acn-eng-bom [data-teste="estrutura-mudou"]')?.scrollIntoView({ block: 'center' })); await espera(600);
    await page.screenshot({ path: path.join(FOTOS, 'defasada_4_celular.png') });
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  console.log(`\n${ok} conferências ok, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
