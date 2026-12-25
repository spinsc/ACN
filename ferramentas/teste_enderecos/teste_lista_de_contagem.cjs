// Lista de contagem e recontagem cega na tela (Almoxarifado 5.4, 14/12/2026), com itens INVENTADOS e toda gravação bloqueada.
// 1) a lista: filtros, impressão sem saldo, planilha; 2) códigos colados; 3) a janela "Contar" sem o saldo e a conferência depois de digitar; 4) celular.
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_lista_de_contagem.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const XLSX = require(path.join(__dirname, '../../node_modules/xlsx'));
const { abrir, espera, esperarSistema, lerAlertas, limparAlertas, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const GRUPO = uuid(770);
const item = (n, extra = {}) => ({ id: uuid(700 + n), codigo: String(9000 + n), nome: 'ZZ ITEM ' + n, unidade: 'UN', categoria: null, ativo: true, controla_estoque: true, estoque_atual: 4321, estoque_minimo: 1, estoque_ideal: 5,
  local_estoque: null, tem_inacabado: false, estoque_inacabado: 0, eh_conjunto_instalacao: false, categoria_estoque_id: null, origem_producao: 'externa', setor_fabricante: null, ...extra });
const ITENS = [item(1, { local_estoque: 'B-2' }), item(2, { local_estoque: 'A-10', categoria_estoque_id: GRUPO }), item(3, { local_estoque: 'A-2' }), item(4), item(5, { controla_estoque: false })];
const CONTROLADOS = ITENS.filter(i => i.controla_estoque);

let saldoAgora = 7, saldoFalha = false, codigosFalham = false;
const simular = (url, r) => {
  if (/\/rest\/v1\/cadastro_itens\?/.test(url)) {
    if (/select=estoque_atual,unidade&id=eq\./.test(url)) return saldoFalha ? { status: 500, body: { message: 'falha inventada' } } : { body: { estoque_atual: saldoAgora, unidade: 'UN' } };
    if (/codigo=in\./.test(url)) return codigosFalham ? { status: 500, body: { message: 'falha inventada' } } : { body: ITENS.filter(i => new RegExp(`[(,"]${i.codigo}[),"]`).test(url)) };
    if (/controla_estoque=eq\.true/.test(url)) return { body: CONTROLADOS };
  }
  if (/\/rest\/v1\/estoque_categorias\?/.test(url)) return { body: [{ id: GRUPO, nome: 'ZZ FIXAÇÃO', ativo: true, ordem: 1 }] };
  if (/\/rest\/v1\/oples\?/.test(url)) return { body: objeto(r.headers()) ? null : [] };
  return null;
};
const escritaSimulada = (url, metodo) => {
  if (/\/rest\/v1\/rpc\/estoque_movimentar/.test(url)) return { body: { ok: true, saldo_anterior: saldoAgora, saldo_depois: 9, estoque_minimo: 1, abaixo_do_minimo: false, negativo: false } };
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};

const contagens = (g) => g.filter(x => /rpc\/estoque_movimentar/.test(x.url)).map(x => JSON.parse(x.corpo));
const clicar = (page, dentro, texto) => page.evaluate((d, t) => {
  const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase()) && x.getClientRects().length);
  if (!b || b.disabled) return false;
  b.click(); return true;
}, dentro, texto);
const janela = (page) => page.evaluate(() => document.querySelector('.acn-contagem-jan')?.innerText.replace(/\s+/g, ' ') || '');
const quantos = (page) => page.evaluate(() => Number(document.querySelector('.acn-contagem-jan .acn-carga-resumo b')?.innerText));
const escrever = (page, seletor, valor) => page.evaluate((s, v) => {
  const e = document.querySelector(s); const proto = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement : e.tagName === 'SELECT' ? HTMLSelectElement : HTMLInputElement;
  Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(e, v);
  e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
}, seletor, valor);
const prenderImpressao = (page) => page.evaluate(() => { window.__impresso = ''; window.open = () => ({ document: { write: (h) => { window.__impresso += h; }, close() {} }, focus() {} }); });
const nomesImpressos = (html) => [...html.matchAll(/<td class="nome">(ZZ ITEM \d)/g)].map(m => m[1].slice(-1)).join();

async function computador() {
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  const { page, gravacoes, browser } = t;
  try {
    await page.goto(BASE + '#/almoxarifado/estoque', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('[data-teste=tabela-estoque]', { timeout: 30000 }); await espera(1500);

    console.log('1) A lista');
    confere('o painel tem o botão "Lista de contagem"', await clicar(page, '.acn-main', 'Lista de contagem'));
    await page.waitForSelector('.acn-contagem-jan', { timeout: 8000 }); await espera(300);
    confere('avisa que a folha não mostra o saldo, e não mostra saldo na janela', /não mostra o saldo/.test(await janela(page)) && !(await janela(page)).includes('4321'));
    confere('começa com os itens sob controle', (await quantos(page)) === 4, await quantos(page));
    await prenderImpressao(page); gravacoes.length = 0;
    confere('imprime', await clicar(page, '.acn-contagem-jan', 'Imprimir'));
    let html = await page.evaluate(() => window.__impresso);
    confere('na ordem dos endereços (A-2, A-10, B-2 e o sem endereço)', nomesImpressos(html) === '3,2,1,4', nomesImpressos(html));
    confere('a folha é cega: sem o saldo', html.length > 500 && !/4321|4\.321|saldo/i.test(html));
    await escrever(page, '.acn-contagem-jan select', GRUPO); await espera(200);
    confere('filtra pelo grupo do estoque', (await quantos(page)) === 1, await quantos(page));
    await escrever(page, '.acn-contagem-jan select', ''); await escrever(page, '.acn-contagem-local', 'a'); await espera(200);
    confere('filtra pelo começo do endereço', (await quantos(page)) === 2, await quantos(page));
    await page.evaluate(() => { window.__impresso = ''; });
    await clicar(page, '.acn-contagem-jan', 'Imprimir');
    html = await page.evaluate(() => window.__impresso);
    confere('a folha diz o filtro', /endereço começando com A/.test(html) && nomesImpressos(html) === '3,2', nomesImpressos(html));

    await page.evaluate(() => { window.__baixado = null; const o = URL.createObjectURL; URL.createObjectURL = (b) => { window.__baixado = b; return o.call(URL, b); }; });
    await clicar(page, '.acn-contagem-jan', 'Baixar planilha');
    await page.waitForFunction(() => !!window.__baixado, { timeout: 15000 });
    const b64 = await page.evaluate(async () => { const u = new Uint8Array(await window.__baixado.arrayBuffer()); let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); });
    const folha = XLSX.utils.sheet_to_json(XLSX.read(Buffer.from(b64, 'base64'), { type: 'buffer' }).Sheets['Contagem'], { header: 1, defval: '' });
    confere('a planilha tem as colunas da carga e a quantidade em branco', folha[0].join('|') === 'Código|Item|Unidade|Local|Quantidade contada' && folha.length === 3 && folha.slice(1).every(l => l[4] === ''), folha);
    await page.screenshot({ path: path.join(FOTOS, 'contagem-1-lista.png') });

    await page.evaluate(() => { window.open = () => null; });
    await clicar(page, '.acn-contagem-jan', 'Imprimir'); await espera(300);
    confere('janela bloqueada pelo navegador é dita em vermelho', /bloqueou a janela/.test(await janela(page)));

    console.log('2) Códigos colados');
    await clicar(page, '.acn-contagem-jan', 'Códigos que eu colar'); await espera(200);
    confere('sem códigos a lista fica vazia e os botões desligados', (await quantos(page)) === 0 && !(await clicar(page, '.acn-contagem-jan', 'Imprimir')));
    await escrever(page, '#contagem-codigos', 'Código\n9005\n9001\n123456'); await espera(200);
    await clicar(page, '.acn-contagem-jan', 'Buscar os códigos'); await espera(1500);
    confere('traz os dois que existem, inclusive o fora do controle', (await quantos(page)) === 2, await janela(page));
    confere('diz qual código ficou de fora', /1 código ficou de fora/.test(await janela(page)) && /123456/.test(await janela(page)), await janela(page));
    await prenderImpressao(page); await clicar(page, '.acn-contagem-jan', 'Imprimir');
    confere('imprime os dois', nomesImpressos(await page.evaluate(() => window.__impresso)) === '1,5');
    codigosFalham = true;
    await clicar(page, '.acn-contagem-jan', 'Buscar os códigos'); await espera(3500);
    confere('cadastro que não se lê é dito, sem lista', /Não foi possível ler o cadastro/.test(await janela(page)) && (await quantos(page)) === 0, await janela(page));
    codigosFalham = false;
    confere('a lista não grava nada', gravacoes.filter(g => /\/rest\/v1\/(cadastro_itens|estoque_movimentos|rpc\/estoque)/.test(g.url)).length === 0, gravacoes);
    await page.evaluate(() => document.querySelector('.acn-contagem-jan .acn-fechar').click()); await espera(300);

    console.log('3) Contar (recontagem cega)');
    const abrirContar = async () => {
      await page.evaluate(() => [...document.querySelectorAll('[data-teste=tabela-estoque] tbody tr[data-item]')].find(x => x.innerText.includes('ZZ ITEM 1')).querySelector('[data-acao=contar]').click());
      await page.waitForSelector('[role=dialog][aria-label=Contagem]', { timeout: 8000 }); await espera(200);
    };
    const campo = '[role=dialog][aria-label=Contagem] input[type=number]';
    const textoModal = () => page.evaluate(() => document.querySelector('[role=dialog][aria-label=Contagem]')?.innerText || '');
    const temDialogo = () => page.evaluate(() => !!document.querySelector('.acn-dialogo'));
    await abrirContar();
    confere('a janela abre vazia e sem o saldo do sistema', (await page.$eval(campo, e => e.value)) === '' && !/4321|4\.321|Sistema diz/.test(await textoModal()), await textoModal());

    gravacoes.length = 0; await limparAlertas(page);
    await escrever(page, campo, '9'); await clicar(page, '[role=dialog][aria-label=Contagem]', 'Gravar contagem');
    await page.waitForSelector('.acn-dialogo', { timeout: 8000 });
    const pergunta = await page.evaluate(() => document.querySelector('.acn-dialogo').innerText);
    confere('diferente: mostra o saldo de AGORA (7, não o da lista), o contado e a diferença', /tinha 7 UN/.test(pergunta) && /contou 9/.test(pergunta) && /\+2/.test(pergunta) && !/4321|4\.321/.test(pergunta), pergunta);
    await clicar(page, '.acn-dialogo', 'Cancelar'); await espera(600);
    confere('cancelar não grava e deixa a janela aberta para recontar', contagens(gravacoes).length === 0 && !!(await page.$('[role=dialog][aria-label=Contagem]')), contagens(gravacoes));

    await clicar(page, '[role=dialog][aria-label=Contagem]', 'Gravar contagem'); await page.waitForSelector('.acn-dialogo', { timeout: 8000 });
    await page.evaluate(() => document.querySelector('.acn-dialogo-btn.primario').click()); await espera(1500);
    let c = contagens(gravacoes);
    confere('confirmar grava uma contagem de 9', c.length === 1 && c[0].p_tipo === 'contagem' && c[0].p_quantidade === 9, c);
    confere('e fecha a janela', !(await page.$('[role=dialog][aria-label=Contagem]')));

    saldoAgora = 9; gravacoes.length = 0;
    await abrirContar(); await escrever(page, campo, '9'); await clicar(page, '[role=dialog][aria-label=Contagem]', 'Gravar contagem'); await espera(1500);
    c = contagens(gravacoes);
    confere('bateu com o sistema: grava direto, sem perguntar', !(await temDialogo()) && c.length === 1 && c[0].p_quantidade === 9, c);

    saldoFalha = true; gravacoes.length = 0; await limparAlertas(page);
    await abrirContar(); await escrever(page, campo, '3'); await clicar(page, '[role=dialog][aria-label=Contagem]', 'Gravar contagem'); await espera(3500);
    const avisos = (await lerAlertas(page)).join(' | ');
    confere('sem conseguir conferir o saldo, não grava e avisa', contagens(gravacoes).length === 0 && /não foi gravada/.test(avisos) && !!(await page.$('[role=dialog][aria-label=Contagem]')), avisos);
    saldoFalha = false;
    await page.screenshot({ path: path.join(FOTOS, 'contagem-2-contar.png') });
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

async function celular() {
  console.log('4) Celular');
  const t = await abrir({ largura: 375, altura: 740, toque: true, simular, escritaSimulada });
  const { page, browser } = t;
  try {
    await page.goto(BASE + '#/almoxarifado/estoque', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('[data-teste=tabela-estoque]', { timeout: 30000 }); await espera(1500);
    await clicar(page, '.acn-main', 'Lista de contagem'); await page.waitForSelector('.acn-contagem-jan', { timeout: 8000 }); await espera(500);
    const m = await page.evaluate(() => {
      const j = document.querySelector('.acn-contagem-jan'), r = j.getBoundingClientRect(), c = j.querySelector('.acn-modal-corpo');
      const fora = [...j.querySelectorAll('button, select, input, p')].filter(e => e.getClientRects().length).filter(e => { const b = e.getBoundingClientRect(); return b.right > r.right + 1 || b.left < r.left - 1; }).map(e => e.tagName + ' ' + (e.innerText || '').slice(0, 30));
      return { l: Math.round(r.left), d: Math.round(r.right), baixo: Math.round(j.querySelector('.acn-modal-rodape').getBoundingClientRect().bottom), alto: innerHeight, corpo: c.scrollWidth - c.clientWidth, fora };
    });
    confere('a janela cabe no celular, sem nada vazando, com o rodapé à vista', m.l >= 0 && m.d <= 375 && m.corpo <= 1 && m.fora.length === 0 && m.baixo <= m.alto, m);
    await page.screenshot({ path: path.join(FOTOS, 'contagem-3-celular.png') });
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

(async () => {
  await computador();
  await celular();
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
