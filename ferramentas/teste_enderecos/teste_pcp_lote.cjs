// PCP 2.6 (17/12/2026): as ações em lote — grupos iguais na Configurar, marcar todas, copiar a lista no lote, liberar só as prontas e devolver ao Comercial em lote. Tudo inventado (SEM_BANCO=1) e gravações barradas.
// BASE=http://localhost:5198/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_pcp_lote.cjs [pasta das fotos]    (SO=A,B,C,D,E roda só alguns)
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const SO = process.env.SO ? process.env.SO.split(',') : null;
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const SIRENE = uuid(62), BARRA = uuid(63), VEIC = uuid(66), VEND = uuid(70);
const item = (id, codigo, nome) => ({ id, codigo, nome, unidade: 'UN', categoria: 'PECA', ativo: true, controla_estoque: false, estoque_atual: 0, local_estoque: null, tem_inacabado: false, eh_conjunto_instalacao: false, setor_separacao: null });
const ITENS = [item(SIRENE, '900', 'ZZ SIRENE'), item(BARRA, '901', 'ZZ BARRA')];
const linha = (i) => ({ item_id: i.id, nome: i.nome, codigo: i.codigo, unidade: 'UN', quantidade: 1 });
const vendido = (i) => [{ item_id: i.id, nome: i.nome, quantidade: 1 }];
const base = { cliente_nome: 'ZZ Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Em Espera PCP', veiculo_id: VEIC, modelo: 'ZZ CARRO T', chassi: 'ZZCHASSI',
  vendedor: 'ZZ Vendedora', data_chegada_pcp: '2026-12-14T12:00:00Z', data_entrada: '2026-12-14T12:00:00Z', data_prevista_entrega: '2027-01-15', almox_horas_na_fila: 0, status_bom: null, data_liberacao_bom: null, obs_liberacao_bom: null, bom_itens: [], itens_vendidos: [], kit_conferencia: null, pausa_comercial_em: null };
const op = (n, opl, extra) => ({ ...base, id: uuid(n), opl, opl_norm: opl.toLowerCase(), ...extra });
// lote com DOIS grupos (nenhuma com BOM liberada): /01 e /02 levam sirene, /03 e /04 levam barra
const G1 = { itens_vendidos: vendido(ITENS[0]), bom_itens: [linha(ITENS[0])] }, G2 = { itens_vendidos: vendido(ITENS[1]), bom_itens: [linha(ITENS[1])] };
const A = [op(81, 'A9931.2612/01', G1), op(82, 'A9931.2612/02', G1), op(83, 'A9931.2612/03', G2), op(84, 'A9931.2612/04', G2)];
// lote para o kiting: duas com BOM liberada, uma sem
const PRONTA = { itens_vendidos: vendido(ITENS[0]), bom_itens: [linha(ITENS[0])], status_bom: 'BOM Liberado', data_liberacao_bom: '2026-12-15T12:00:00Z' };
const K = [op(91, 'A9932.2612/01', PRONTA), op(92, 'A9932.2612/02', PRONTA), op(93, 'A9932.2612/03', { itens_vendidos: vendido(ITENS[0]) })];
// outra OP com BOM, para copiar a lista
const OUTRA = op(95, 'A9940.2612', { status_geral: 'Aguardando Almox', status_bom: 'BOM Liberado', itens_vendidos: vendido(ITENS[1]), bom_itens: [linha(ITENS[1])], data_liberacao_bom: '2026-12-10T12:00:00Z' });

// OP avulsa, para o celular
const S1 = op(97, 'A9945.2612', { itens_vendidos: vendido(ITENS[0]), bom_itens: [linha(ITENS[0])] });
const estado = { triagem: [...A, ...K, S1], recusa: new Set() };
const TODAS = [...A, ...K, OUTRA, S1];
const desc = (u) => { try { return decodeURIComponent(String(u).replace(/\+/g, ' ')); } catch { return String(u); } };
const simular = (url, r) => {
  const u = desc(url), obj = objeto(r.headers());
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(u)) return null;
  if (/\/rest\/v1\/oples\?/.test(u)) {
    if (/pausa_comercial_em=not\.is\.null/.test(u)) return { body: [] };
    if (/bom_itens=not\.is\.null/.test(u)) return { body: [OUTRA] };
    const ids = ((u.match(/id=in\.\(([^)]*)\)/) || [, ''])[1] || '').split(',').map((s) => s.replace(/"/g, '')).filter(Boolean);
    if (ids.length) return { body: TODAS.filter((o) => ids.includes(o.id)) };
    const um = TODAS.find((o) => u.includes(`id=eq.${o.id}`));
    if (um) return { body: obj ? um : [um] };
    if (/status_geral=in\./.test(u) && /select=\*/.test(u)) return { body: estado.triagem };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/cadastro_itens\?/.test(u)) {
    const ids = ((u.match(/id=in\.\(([^)]*)\)/) || [, ''])[1] || '').split(',').map((s) => s.replace(/"/g, '')).filter(Boolean);
    if (/ativo=eq\.false/.test(u)) return { body: [] };   // nenhum desativado
    if (ids.length) return { body: ITENS.filter((i) => ids.includes(i.id)) };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/auth_usuarios\?/.test(u) && /select=id,nome,email,ativo,perfil,abas_permitidas/.test(u)) return { body: [{ id: VEND, nome: 'ZZ Vendedora', email: 'zzv@teste.acn.invalid', ativo: true, perfil: 'Comercial', abas_permitidas: ['crm'] }] };
  if (/\/rest\/v1\/veiculos\?/.test(u)) return { body: obj ? { tipo: 'carros' } : [{ id: VEIC, tipo: 'carros', marca: 'ZZ', nome: 'CARRO', modelo: 'T' }] };
  return null;
};
const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/oples\?/.test(url) && metodo === 'PATCH') { const id = (desc(url).match(/id=eq\.([0-9a-f-]+)/) || [])[1]; return { body: estado.recusa.has(id) ? [] : [{ id }] }; }
  if (/\/rest\/v1\/rpc\//.test(url)) return { body: [] };
  return { status: metodo === 'POST' ? 201 : 200, body: [] };
};

const clicarTexto = (page, re, raiz = 'body') => page.evaluate((fonte, r) => { const b = [...document.querySelectorAll(`${r} button, ${r} [role="menuitem"]`)].reverse().find((x) => new RegExp(fonte, 'i').test(x.innerText.trim()) && x.offsetParent); if (!b || b.disabled) return false; b.click(); return true; }, re, raiz);
const linhaLote = (page, base) => page.evaluate((b) => { const tr = [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find((x) => x.innerText.includes(b) && /LOTE/.test(x.innerText)); return tr ? tr.innerText.replace(/\s+/g, ' ') : null; }, base);
const clicarNoLote = (page, base, re) => page.evaluate((b, fonte) => { const tr = [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find((x) => x.innerText.includes(b) && /LOTE/.test(x.innerText)); const bt = tr && [...tr.querySelectorAll('button')].find((x) => new RegExp(fonte, 'i').test(x.innerText.trim() || x.getAttribute('aria-label') || '')); if (!bt || bt.disabled) return false; bt.click(); return true; }, base, re);
const dialogo = (page) => page.evaluate(() => { const d = document.querySelector('.acn-dialogo'); return d ? d.innerText.replace(/\s+/g, ' ') : null; });
const responder = async (page, sim) => { await page.evaluate((s) => document.querySelector('.acn-dialogo-btn' + (s ? ':not(.secundario)' : '.secundario'))?.click(), sim); await espera(900); };
const avisos = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-aviso')].map((a) => a.innerText.replace(/\s+/g, ' ')));
const patches = (gravacoes) => gravacoes.filter((g) => /\/rest\/v1\/oples\?/.test(g.url) && g.metodo === 'PATCH').map((g) => ({ id: (desc(g.url).match(/id=eq\.([0-9a-f-]+)/) || [])[1], corpo: JSON.parse(g.corpo || '{}') }));
const posts = (gravacoes, tabela) => gravacoes.filter((g) => new RegExp(`/rest/v1/${tabela}\\b`).test(g.url) && g.metodo === 'POST').flatMap((g) => [JSON.parse(g.corpo || 'null')].flat());
const marcadas = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-eng-bom .acn-eng-selecao-linha')].filter((l) => l.querySelector('input').checked).map((l) => l.innerText.split('\n')[0].replace(/\s+/g, ' ').trim().split(' ')[0]));
const itensDaBom = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-eng-bom .acn-opit-linha')].map((l) => l.querySelector('.acn-dmi-busca input')?.value));
const esperarBom = async (page) => { await page.waitForSelector('.acn-eng-bom .acn-opit-linha', { timeout: 30000 }); await page.waitForFunction(() => !document.querySelector('[data-teste="montando-bom"]'), { timeout: 30000 }); await espera(900); };
const abrirPcp = async (opcoes = {}) => {
  estado.triagem = [...A, ...K, S1]; estado.recusa = new Set();
  const t = await abrir({ largura: 1500, altura: 950, simular, escritaSimulada, ...opcoes });
  await t.page.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' }); await t.page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(t.page);
  await t.page.waitForFunction(() => document.querySelector('#pcp-bloco-triagem tbody tr td'), { timeout: 30000 }); await espera(2500);
  return t;
};
const semErros = (f) => confere('sem erro de página', !f.length, f);

(async () => {
  const rodar = (l) => !SO || SO.includes(l);

  if (rodar('A')) {
    console.log('\nA) um grupo de cada vez');
    const t = await abrirPcp(); const { page } = t;
    confere('abre o CONFIGURAR do lote', await clicarNoLote(page, 'A9931.2612', '^(rever|configurar)'));
    await esperarBom(page);
    let g = await page.evaluate(() => document.querySelector('[data-teste="grupos-do-lote"]')?.innerText.replace(/\s+/g, ' ') || '');
    confere('a janela diz que há 2 grupos, com o que cada um leva', /2 grupos diferentes/.test(g) && /Grupo 1 — A9931\.2612\/01 e \/02: .*ZZ SIRENE/.test(g) && /Grupo 2 — A9931\.2612\/03 e \/04: .*ZZ BARRA/.test(g), g);
    confere('só o grupo 1 vem marcado', (await marcadas(page)).join() === 'A9931.2612/01,A9931.2612/02', await marcadas(page));
    confere('e a lista é a do grupo 1', (await itensDaBom(page)).join() === 'ZZ SIRENE', await itensDaBom(page));
    confere('sem o aviso de carros diferentes', !(await page.evaluate(() => document.querySelector('.acn-eng-bom').innerText.includes('não têm o mesmo veículo'))));
    await page.screenshot({ path: path.join(FOTOS, 'lote_1_grupos.png') });
    confere('salva o grupo 1', await clicarTexto(page, '^salvar configura', '.acn-eng-bom .acn-modal-rodape')); await espera(1500);
    if (await dialogo(page)) await responder(page, true);
    await espera(2500);
    let p = patches(t.gravacoes);
    confere('gravou só /01 e /02', p.map((x) => x.id).sort().join() === [A[0].id, A[1].id].sort().join() && p.every((x) => x.corpo.bom_itens?.[0]?.nome === 'ZZ SIRENE'), p);
    confere('a janela continua aberta, no grupo 2', (await marcadas(page)).join() === 'A9931.2612/03,A9931.2612/04' && (await itensDaBom(page)).join() === 'ZZ BARRA', { m: await marcadas(page), b: await itensDaBom(page) });
    confere('e avisa qual é o próximo', (await avisos(page)).some((a) => /próximo grupo do lote: A9931\.2612\/03 e \/04/.test(a)), await avisos(page));
    confere('salva o grupo 2', await clicarTexto(page, '^salvar configura', '.acn-eng-bom .acn-modal-rodape')); await espera(1500);
    if (await dialogo(page)) await responder(page, true);
    await espera(2500);
    p = patches(t.gravacoes).slice(2);
    confere('gravou /03 e /04 com a barra', p.map((x) => x.id).sort().join() === [A[2].id, A[3].id].sort().join() && p.every((x) => x.corpo.bom_itens?.[0]?.nome === 'ZZ BARRA'), p);
    confere('e aí a janela fecha', !(await page.$('.acn-eng-bom')));
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('B')) {
    console.log('\nB) trocar de grupo, marcar todas e copiar a lista');
    const t = await abrirPcp(); const { page } = t;
    // o lote volta a não ter BOM (o cenário A mexe nos objetos da tela, não nos daqui)
    await clicarNoLote(page, 'A9931.2612', '^(rever|configurar)'); await esperarBom(page);
    await page.focus('.acn-eng-bom .acn-opit-linha[data-bom-linha="0"] input.acn-opit-qtd');
    await page.keyboard.press('End'); await page.keyboard.type('5'); await espera(400);
    confere('troca com a lista mexida pergunta', await clicarTexto(page, '^configurar este grupo$', '[data-teste="grupos-do-lote"]') && /Trocar de grupo descarta/.test((await dialogo(page)) || ''), await dialogo(page));
    await responder(page, false);
    confere('e "não" fica no grupo 1', (await marcadas(page)).join() === 'A9931.2612/01,A9931.2612/02');
    await clicarTexto(page, '^configurar este grupo$', '[data-teste="grupos-do-lote"]'); await responder(page, true); await esperarBom(page);
    confere('"sim" vai ao grupo 2 com a lista dele', (await marcadas(page)).join() === 'A9931.2612/03,A9931.2612/04' && (await itensDaBom(page)).join() === 'ZZ BARRA', { m: await marcadas(page), b: await itensDaBom(page) });
    confere('marcar todas', await clicarTexto(page, '^marcar todas$', '.acn-eng-bom')); await espera(600);
    confere('as 4 marcadas e o aviso de carros diferentes', (await marcadas(page)).length === 4 && await page.evaluate(() => document.querySelector('.acn-eng-bom').innerText.includes('não têm o mesmo veículo')));
    confere('desmarcar todas', await clicarTexto(page, '^desmarcar todas$', '.acn-eng-bom')); await espera(600);
    confere('nenhuma marcada', (await marcadas(page)).length === 0);
    await clicarTexto(page, '^marcar todas$', '.acn-eng-bom'); await espera(400);
    confere('o "Copiar a lista de outra OP" aparece no lote', await clicarTexto(page, '^copiar a lista de outra op$', '.acn-eng-bom')); await espera(1500);
    await page.evaluate(() => { const c = document.querySelector('.acn-opit-copiar'); const alvo = c && (c.querySelector('input, [role="combobox"], button.acn-selb, .acn-selb') || [...c.querySelectorAll('button')].find((b) => b.innerText.includes('procure a OP'))); if (alvo) { alvo.focus(); alvo.click(); } }); await espera(900);
    confere('e lista a OP com BOM', await page.evaluate(() => document.body.innerText.includes('A9940.2612')));
    await page.screenshot({ path: path.join(FOTOS, 'lote_2_copiar.png') });
    confere('sem gravação', !patches(t.gravacoes).length, patches(t.gravacoes));
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('C')) {
    console.log('\nC) liberar o kiting só das prontas');
    const t = await abrirPcp(); const { page } = t;
    confere('clica em KITING (3)', await clicarNoLote(page, 'A9932.2612', '^kiting')); await espera(1200);
    let d = await dialogo(page);
    confere('pergunta antes: só as 2 prontas', d && /Uma unidade ainda não tem BOM: • A9932\.2612\/03/.test(d) && /só das 2 que já têm/.test(d), d);
    await responder(page, false);
    confere('"não" não abre nada', !(await page.$('.acn-pcp-kiting')) && !patches(t.gravacoes).length);
    await clicarNoLote(page, 'A9932.2612', '^kiting'); await espera(1000); await responder(page, true); await espera(2000);
    const titulo = await page.evaluate(() => document.querySelector('.acn-pcp-kiting .modal-title')?.innerText || '');
    confere('a janela abre com 2 OPs', /\(2 OPs\)/.test(titulo), titulo);
    await page.screenshot({ path: path.join(FOTOS, 'lote_3_kiting.png') });
    confere('libera', await clicarTexto(page, '^liberar kiting', '.acn-pcp-kiting .acn-modal-rodape')); await espera(3500);
    const p = patches(t.gravacoes);
    confere('só as 2 com BOM saem; a sem BOM continua na triagem', p.map((x) => x.id).sort().join() === [K[0].id, K[1].id].sort().join() && p.every((x) => x.corpo.status_geral === 'Aguardando Almox'), p);
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('D')) {
    console.log('\nD) devolver o lote ao Comercial');
    const t = await abrirPcp(); const { page } = t;
    confere('abre o menu do lote', await clicarNoLote(page, 'A9931.2612', 'Mais ações do lote')); await espera(600);
    confere('item Devolver ao Comercial (4)', await clicarTexto(page, '^devolver ao comercial \\(4\\)$')); await espera(900);
    const jan = '.acn-dvo-jan';
    confere('a janela lista as 4, todas marcadas', (await page.$$eval(`${jan} [data-teste="unidades-a-devolver"] input:checked`, (l) => l.length)) === 4);
    await page.evaluate(() => [...document.querySelectorAll('.acn-dvo-jan [data-teste="unidades-a-devolver"] label')].find((l) => l.innerText.includes('/04')).querySelector('input').click()); await espera(300);
    confere('sem categoria não devolve', await clicarTexto(page, '^devolver 3 op', jan)); await espera(800);
    confere('avisa que falta a categoria', (await avisos(page)).some((a) => /Escolha a categoria/.test(a)) && !patches(t.gravacoes).length, await avisos(page));
    await page.select('#dvl-categoria', 'falta_veiculo');
    await page.type('#dvl-motivo', 'ZZ faltou o carro');
    await page.screenshot({ path: path.join(FOTOS, 'lote_4_devolver.png') });
    await clicarTexto(page, '^devolver 3 op', jan); await espera(5000);
    const p = patches(t.gravacoes);
    confere('devolve as 3 marcadas com o motivo', p.length === 3 && p.every((x) => x.corpo.status_geral === 'Devolvida Comercial' && /\[Falta o veículo\] ZZ faltou o carro/.test(x.corpo.obs_devolucao)) && !p.some((x) => x.id === A[3].id), p);
    confere('registra uma devolução por OP', posts(t.gravacoes, 'op_devolucoes').length === 3, posts(t.gravacoes, 'op_devolucoes').length);
    const m = posts(t.gravacoes, 'mencoes');
    confere('um aviso só ao vendedor, com as unidades', m.length === 1 && m[0].mencionado_id === VEND && /3 OPs devolvidas \(A9931\.2612\/01, \/02 e \/03\) ao Comercial pelo PCP: \[Falta o veículo\] ZZ faltou o carro/.test(m[0].texto_trecho), m);
    confere('a janela fecha', !(await page.$(jan)));
    confere('e diz quantas', (await avisos(page)).some((a) => /3 OP\(s\) devolvida/.test(a)), await avisos(page));
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('E')) {
    console.log('\nE) devolução que para no meio');
    const t = await abrirPcp(); const { page } = t;
    estado.recusa = new Set([A[1].id]);   // a /02 "mudou de etapa": o banco devolve 0 linhas
    await clicarNoLote(page, 'A9931.2612', 'Mais ações do lote'); await espera(600);
    await clicarTexto(page, '^devolver ao comercial'); await espera(900);
    await page.select('#dvl-categoria', 'venda_errada'); await page.type('#dvl-motivo', 'ZZ parou no meio');
    await clicarTexto(page, '^devolver 4 op', '.acn-dvo-jan'); await espera(5000);
    const a = await avisos(page);
    confere('diz onde parou e quantas saíram antes', a.some((x) => /Não foi possível devolver a OP A9931\.2612\/02.*Antes dela, 1 foram devolvidas/.test(x)), a);
    confere('a janela fica aberta com as 3 que faltam', (await page.$$eval('.acn-dvo-jan [data-teste="unidades-a-devolver"] label', (l) => l.length)) === 3);
    const m = posts(t.gravacoes, 'mencoes');
    confere('o aviso cobre só a que saiu', m.length === 1 && /OP A9931\.2612\/01 devolvida ao Comercial/.test(m[0].texto_trecho), m);
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  if (rodar('F')) {
    console.log('\nF) celular');
    const t = await abrirPcp({ largura: 390, altura: 780, toque: true }); const { page } = t;
    await clicarNoLote(page, 'A9931.2612', '^(rever|configurar)'); await esperarBom(page);
    const medir = () => page.evaluate(() => { const c = document.querySelector('.acn-eng-bom .acn-modal-corpo'); if (!c) return null; const cr = c.getBoundingClientRect(); return { rola: c.scrollWidth - c.clientWidth, fora: [...c.children].filter((f) => { const r = f.getBoundingClientRect(); return r.width && (r.right > cr.right + 1 || r.left < cr.left - 1); }).length }; });
    let m = await medir();
    confere('no lote, nada sai para o lado no celular (os grupos cabem)', m && m.rola <= 1 && m.fora === 0, m);
    await page.screenshot({ path: path.join(FOTOS, 'lote_5_celular.png') });
    await clicarTexto(page, '^cancelar$', '.acn-eng-bom .acn-modal-rodape'); await espera(900);
    if (await dialogo(page)) await responder(page, true);
    confere('abre a OP avulsa no celular', await page.evaluate(() => { const tr = [...document.querySelectorAll('#pcp-bloco-triagem tbody tr')].find((x) => x.innerText.includes('A9945.2612')); const b = tr && [...tr.querySelectorAll('button')].find((x) => /^(rever|configurar)/i.test(x.innerText.trim())); if (!b) return false; b.click(); return true; }));
    await esperarBom(page);
    m = await medir();
    confere('na OP avulsa (copiar + colar lista) também nada sai para o lado', m && m.rola <= 1 && m.fora === 0, m);
    await page.screenshot({ path: path.join(FOTOS, 'lote_6_celular_avulsa.png') });
    semErros(t.falhasDePagina);
    await t.browser.close();
  }

  console.log(`\n${ok} conferências ok, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
