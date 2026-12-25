// Testa as PEÇAS do visual novo (src/VisualNovo*.tsx e a proteção do detalhe em JanelaFecharFora.ts) na vitrine, com dados inventados. Sem banco e sem senha.
//   BASE=http://localhost:5230/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/visual_novo/teste_pecas.cjs
//   SO=comportamento | layout  roda só uma parte;  FOTOS=<pasta fora do repositório>  guarda uma foto de cada cena.
const fs = require('fs'), path = require('path');
const puppeteer = require('puppeteer-core');
const BASE = process.env.BASE || 'http://localhost:5230/ACN/';
const URL_ = BASE + 'ferramentas/visual_novo/vitrine/index.html';
const DOM = fs.readFileSync(path.join(__dirname, '../auditoria_layout/auditoria_dom.js'), 'utf8');
const FOTOS = process.env.FOTOS; if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
let certos = 0; const erros = [];
const confere = (nome, ok, extra) => { if (ok) certos++; else erros.push(nome + (extra !== undefined ? ' → ' + JSON.stringify(extra) : '')); };
const espera = ms => new Promise(r => setTimeout(r, ms));

const PERFIS = {
  desktop: [1920, 1080, false], notebook: [1366, 768, false], 'meia-tela': [960, 900, false], 'tablet-deitado': [1180, 820, true],
  tablet: [820, 1180, true], celular: [390, 844, true], 'celular-pequeno': [360, 740, true],
};
async function pagina(browser, perfil, resto) {
  const p = await (await browser.createBrowserContext()).newPage();
  const [width, height, toque] = PERFIS[perfil];
  await p.setViewport({ width, height, isMobile: toque, hasTouch: toque });
  await p.evaluateOnNewDocument(DOM);
  p.falhas = []; p.on('pageerror', e => p.falhas.push(String(e.message || e)));
  await p.goto(URL_ + resto, { waitUntil: 'load' });
  await p.waitForSelector('.acn-vn', { timeout: 30000 }).catch(() => { throw new Error('a vitrine não montou: ' + p.falhas.join(' | ')); });
  await p.evaluate(() => document.fonts.ready); await espera(250);
  return p;
}

async function comportamento(browser) {
  const p = await pagina(browser, 'notebook', '#lista');
  const abrir = op => p.evaluate(o => document.querySelector(`.acn-vn-item-abrir[data-id="${o}"]`).click(), op);
  const aberto = () => p.evaluate(() => document.querySelector('.acn-vn-detalhe h1')?.textContent ?? null);
  const pergunta = () => p.evaluate(() => document.querySelector('.acn-dialogo-saida h4')?.textContent ?? null);
  const responder = async t => { await p.evaluate(x => [...document.querySelectorAll('.acn-dialogo button')].find(b => b.textContent.trim() === x).click(), t); await espera(120); };
  const obs = () => p.evaluate(() => document.querySelector('#v-obs')?.value ?? null);
  const digitar = async (sel, t) => { await p.click(sel); await p.type(sel, t); };
  const clicar = async (sel, t) => { await p.evaluate((s, x) => [...document.querySelectorAll(s)].find(b => b.textContent.includes(x)).click(), sel, t); await espera(120); };
  const [A, B, C, D] = [0, 1, 2, 3].map(i => `A${1841 + i}.2612`);

  confere('nada escolhido mostra o convite', (await p.$eval('.acn-vn-vazio', e => e.textContent)).includes('Escolha um item'));
  await abrir(A); await espera(100);
  confere('o item clicado abre ao lado', await aberto() === A);
  await digitar('#v-busca', 'abc'); await abrir(B); await espera(100);
  confere('campo de busca não conta como digitado', await aberto() === B && await pergunta() === null);
  await digitar('#v-obs', 'x'); await p.keyboard.press('Backspace'); await abrir(A); await espera(100);
  confere('digitar e apagar de volta não pergunta', await aberto() === A && await pergunta() === null);

  await digitar('#v-obs', 'recado um'); await abrir(B); await espera(150);
  confere('trocar de item com algo digitado pergunta', await pergunta() === 'Salvar antes de fechar?', await pergunta());
  confere('enquanto pergunta, nada troca', await aberto() === A);
  await responder('Continuar na janela');
  confere('continuar: fica no item com o digitado', await aberto() === A && await obs() === 'recado um');
  await clicar('.acn-vn-abas .acn-aba', 'Envio direto');
  confere('trocar de aba pergunta', await pergunta() !== null); await responder('Continuar na janela');
  confere('a aba não trocou', await p.$eval('.acn-vn-abas .ativa', e => e.textContent.includes('Triagem')));
  await clicar('.acn-vn-visao button', 'Tabela');
  confere('trocar de visão pergunta', await pergunta() !== null); await responder('Continuar na janela');
  await p.evaluate(() => document.querySelector('.acn-vn-painel').click()); await p.evaluate(() => document.querySelector('.acn-vn-detalhe').click()); await espera(80);
  confere('clicar no fundo do detalhe não pergunta nem fecha', await pergunta() === null && await aberto() === A);

  // releitura da lista
  await p.evaluate(() => { window.__no = document.querySelector('#v-obs'); window.__vitrine.reler(l => l.map(o => ({ ...o, cliente: o.cliente + ' (relido)' }))); }); await espera(120);
  confere('a releitura não apaga o digitado nem troca o campo', await obs() === 'recado um' && await p.evaluate(() => window.__no === document.querySelector('#v-obs')));
  confere('a lista releu', await p.$eval('.acn-vn-item-abrir b', e => e.textContent.includes('(relido)')));
  confere('com algo digitado, o detalhe fica com o que a pessoa abriu', !(await p.$eval('.acn-vn-titulo p', e => e.textContent)).includes('(relido)'));
  await p.evaluate(a => { window.__vitrine.reler(l => l.filter(o => o.op !== a)); }, A); await espera(120);
  confere('o item saiu da lista e o detalhe continua, com o digitado e o aviso', await aberto() === A && await obs() === 'recado um' && await p.evaluate(() => document.querySelector('.acn-vn-detalhe').textContent.includes('não está mais na fila')));

  await abrir(B); await espera(150); await responder('Fechar sem salvar');
  confere('fechar sem salvar: troca e o próximo vem limpo', await aberto() === B && await obs() === '');
  await p.evaluate(b => { window.__vitrine.reler(l => l.map(o => (o.op === b ? { ...o, cliente: 'Cliente de agora' } : o))); }, B); await espera(120);
  confere('sem nada digitado, o detalhe acompanha a releitura', (await p.$eval('.acn-vn-titulo p', e => e.textContent)).includes('Cliente de agora'));

  await digitar('#v-obs', 'recusar'); await abrir(C); await espera(150); await responder('Salvar e fechar'); await espera(500);
  confere('salvar que falha: fica no item, com o digitado', await aberto() === B && await obs() === 'recusar');
  await p.click('#v-obs', { clickCount: 3 }); await p.keyboard.type('recado dois'); await abrir(C); await espera(150); await responder('Salvar e fechar'); await ate(p, () => document.querySelector('.acn-vn-detalhe h1')?.textContent === 'A1843.2612');
  confere('salvar e fechar: grava e troca', await aberto() === C && await p.evaluate(b => document.querySelector(`[data-id="${b}"]`).textContent.includes('recado dois'), B));
  await digitar('#v-obs', 'pelo botão'); await clicar('.acn-vn-acoes button', 'Salvar e mandar'); await espera(150); await abrir(D); await espera(150);
  confere('salvou pelo botão: trocar não pergunta mais', await aberto() === D && await pergunta() === null);

  // janela aberta de dentro do detalhe
  await p.click('#v-abrir'); await espera(150);
  const fora = () => p.mouse.click(8, 400);
  confere('a janela cobre a tela inteira (não fica presa no detalhe)', await p.$eval('.modal-overlay', e => { const r = e.getBoundingClientRect(); return r.left === 0 && r.top === 0 && r.width === innerWidth && r.height === innerHeight; }));
  await fora(); await espera(150);
  confere('clicar fora fecha a janela intacta', !(await p.$('.modal-overlay')) && await pergunta() === null);
  await p.click('#v-abrir'); await espera(150); await digitar('#v-nota', 'nota'); await fora(); await espera(150);
  confere('clicar fora da janela mexida pergunta', await pergunta() !== null); await responder('Fechar sem salvar'); await espera(100);
  confere('a janela fechou', !(await p.$('.modal-overlay')));
  await abrir(C); await espera(150);
  confere('o que se digitou na janela não suja o detalhe', await aberto() === C && await pergunta() === null);

  // teclado
  await p.focus(`[data-id="${C}"]`); await p.keyboard.press('ArrowDown'); 
  confere('seta para baixo só move o foco', await p.evaluate(() => document.activeElement.dataset.id) === D && await aberto() === C);
  await p.keyboard.press('Enter'); await espera(120);
  confere('Enter abre', await aberto() === D);
  await p.keyboard.press('End');
  confere('End vai ao último', await p.evaluate(() => { const l = [...document.querySelectorAll('.acn-vn-item-abrir')]; return document.activeElement === l[l.length - 1]; }));
  await p.emulateMediaType('print'); await espera(100);
  confere('no papel o detalhe sai inteiro, sem abas nem botões', await p.evaluate(() => { const d = document.querySelector('.acn-vn-painel'); return d.scrollHeight <= d.clientHeight + 1 && getComputedStyle(document.querySelector('.acn-vn-abas')).display === 'none' && getComputedStyle(document.querySelector('.acn-vn-acoes')).display === 'none'; }));
  confere('sem erro na página', !p.falhas.length, p.falhas);
}
const ate = (p, f) => p.waitForFunction(f, { timeout: 4000 }).catch(() => {});

// lista e detalhe na tela e outra na janela por cima; e o salvar que não responde (achados da revisão de 24/12/2026)
async function duas(browser) {
  const p = await pagina(browser, 'notebook', '#duas');
  const pergunta = () => p.evaluate(() => !!document.querySelector('.acn-dialogo-saida'));
  const responder = async t => { await p.evaluate(x => [...document.querySelectorAll('.acn-dialogo button')].find(b => b.textContent.trim() === x).click(), t); await espera(150); };
  const item = async (onde, n) => { await p.evaluate((o, i) => document.querySelector(o).querySelector(`[data-id="${i}"]`).click(), onde, n); await espera(150); };
  const J = '.acn-vn-janela', T = '.acn-vn-conteudo';
  const por = (id, v) => p.evaluate((i, x) => { const e = document.querySelector(i); e.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, x); e.dispatchEvent(new Event('input', { bubbles: true })); }, id, v);
  await por('#v-fora', 'de fora'); await item(J, '2');
  confere('duas listas: o digitado na de fora não faz a de dentro perguntar', !(await pergunta()));
  await por('#v-dentro', 'de dentro'); await item(J, '1');
  confere('duas listas: a de dentro pergunta por ela', await pergunta()); await responder('Continuar na janela');
  await p.mouse.click(8, 400); await espera(150);
  confere('clicar fora da janela com o detalhe de dentro por salvar pergunta', await pergunta()); await responder('Salvar e fechar');
  await ate(p, () => !document.querySelector('.acn-vn-janela'));
  confere('salvou o detalhe pelo botão dele e a janela fechou', !(await p.$(J)) && await p.evaluate(() => [...document.querySelectorAll('.acn-aviso')].some(a => a.textContent.includes('Salvo'))));
  await item(T, '2');
  confere('o detalhe de fora continua protegido', await pergunta()); await responder('Fechar sem salvar');

  await por('#v-fora', 'mudo'); await item(T, '1'); await responder('Salvar e fechar');
  confere('salvar sem resposta não troca o registro', await p.$eval('#v-fora', e => e.value) === 'mudo');
  await p.click('#v-fora'); await espera(50); await p.keyboard.type('x');
  await p.evaluate(() => [...document.querySelectorAll('.acn-vn-acoes button')].find(b => b.textContent === 'Salvar item').click()); await espera(500);
  confere('quem volta a mexer e salva à mão fica no registro', await p.$eval('#v-fora', e => e.value.includes('x')) && await p.$eval('.acn-vn-item[data-escolhido] strong', e => e.textContent) === 'fora 2');
  confere('duas: sem erro na página', !p.falhas.length, p.falhas);

  const q = await pagina(browser, 'notebook', '#lista');
  await q.evaluate(() => document.querySelector('.acn-vn-item-abrir').click()); await espera(100);
  await q.type('#v-obs', 'demora');
  await q.evaluate(() => window.__vitrine.reler(l => l.map(o => ({ ...o, cliente: 'Relido' })))); await espera(100);
  confere('por salvar: segura o registro que a pessoa abriu', !(await q.$eval('.acn-vn-titulo p', e => e.textContent)).includes('Relido'));
  await q.evaluate(() => [...document.querySelectorAll('.acn-vn-acoes button')].find(b => b.textContent === 'Salvar e mandar').click()); await espera(600);
  confere('salvou: o detalhe mostra o registro de agora', (await q.$eval('.acn-vn-titulo p', e => e.textContent)).includes('Relido'));

  for (const perfil of ['notebook', 'celular']) {
    const r = await pagina(browser, perfil, '#lista');
    await r.evaluate(() => document.querySelector('.acn-vn-item-abrir').click()); await espera(150);
    await r.emulateMediaType('print'); await espera(150);
    const m = await r.evaluate(() => { const x = document.querySelector('.acn-main'); return { rola: x.scrollHeight - x.clientHeight, app: getComputedStyle(document.querySelector('.acn-app')).height, corpo: getComputedStyle(document.body).overflowY, lista: getComputedStyle(document.querySelector('.acn-vn-lista')).display, fim: document.querySelector('.acn-vn-detalhe').getBoundingClientRect().bottom <= document.documentElement.scrollHeight + 1 }; });
    confere('papel, ' + perfil + ': nada fica preso na altura da tela' + (perfil === 'celular' ? ' e a lista escondida não sai em branco' : ''), m.rola <= 1 && m.corpo === 'visible' && m.fim && (perfil !== 'celular' || m.lista === 'none'), m);
  }
}

async function estreito(browser) {
  const p = await pagina(browser, 'celular', '#lista');
  const visivel = s => p.evaluate(x => { const e = document.querySelector(x); return !!e && getComputedStyle(e).visibility === 'visible'; }, s);
  confere('celular: começa na lista', await visivel('.acn-vn-lista') && !(await visivel('.acn-vn-painel')));
  await p.evaluate(() => { document.querySelector('.acn-vn-itens').scrollTop = 400; });
  await p.evaluate(() => document.querySelector('[data-id="A1850.2612"]').click()); await espera(150);
  confere('celular: o item ocupa a tela', !(await visivel('.acn-vn-lista')) && await visivel('.acn-vn-detalhe'));
  confere('celular: o foco vai para o detalhe', await p.evaluate(() => document.activeElement.classList.contains('acn-vn-detalhe')));
  await p.focus('#v-obs'); await p.keyboard.type('algo'); await p.evaluate(() => document.querySelector('.acn-vn-voltar').click()); await espera(150);
  confere('celular: voltar com algo digitado pergunta', !!(await p.$('.acn-dialogo-saida')));
  await p.evaluate(() => [...document.querySelectorAll('.acn-dialogo button')].find(b => b.textContent === 'Fechar sem salvar').click()); await espera(200);
  confere('celular: volta à lista na mesma altura e com o foco no item', await visivel('.acn-vn-lista') && await p.evaluate(() => document.querySelector('.acn-vn-itens').scrollTop === 400 && document.activeElement.dataset.id === 'A1850.2612'), await p.evaluate(() => [document.querySelector('.acn-vn-itens').scrollTop, document.activeElement.className]));
  confere('celular: sem erro na página', !p.falhas.length, p.falhas);
}

async function quadroEGrupos(browser) {
  const p = await pagina(browser, 'notebook', '?grupos#lista');
  const grupo = () => p.evaluate(() => [...document.querySelectorAll('.acn-vn-grupo')].map(g => [g.textContent.trim(), g.getAttribute('aria-expanded')]));
  const g = await grupo();
  confere('grupos na ordem, com a contagem e o recolhido', g.length === 3 && g[0][0].startsWith('Atrasadas · ') && g[0][1] === 'true' && g[2][1] === 'false', g);
  await p.evaluate(() => document.querySelectorAll('.acn-vn-grupo')[2].click()); await espera(100);
  confere('o grupo recolhido abre e a soma é a fila inteira', await p.$$eval('.acn-vn-item', l => l.length) === 24);

  const q = await pagina(browser, 'notebook', '#quadro');
  const coluna = i => q.$eval(`[data-coluna="${i}"] header em`, e => +e.textContent);
  const antes = [await coluna(0), await coluna(1)];
  await q.evaluate(() => {
    const c = document.querySelector('[data-coluna="0"] .acn-vn-kc'), d = document.querySelector('[data-coluna="1"]'), dt = new DataTransfer();
    const manda = (e, t) => e.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: dt }));
    manda(c, 'dragstart'); manda(d, 'dragover');
  }); await espera(60);
  await q.evaluate(() => document.querySelector('[data-coluna="1"]').dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer: new DataTransfer() }))); await espera(100);
  confere('arrastar muda o cartão de coluna', await coluna(0) === antes[0] - 1 && await coluna(1) === antes[1] + 1, antes);
  await q.click('.acn-vn-kc-canto button'); await espera(120);
  confere('o menu do cartão abre e não abre o cartão', !!(await q.$('.acn-menu')) && !(await q.$('.acn-vn-janela')));
  await q.evaluate(() => document.querySelector('.acn-menu-item').click()); await espera(100);
  confere('escolher no menu não abre o cartão', !(await q.$('.acn-vn-janela')));
  await q.click('.acn-vn-kc-canto input'); await espera(100);
  confere('marcar a caixinha não abre o cartão', !(await q.$('.acn-vn-janela')) && await q.$eval('.acn-vn-kc-canto input', e => e.checked));
  await q.click('.acn-vn-kc > b'); await espera(120);
  confere('clicar no cartão abre', !!(await q.$('.acn-vn-janela')));
  await q.click('.acn-vn-janela .acn-fechar'); await espera(120);
  confere('o X fecha', !(await q.$('.acn-vn-janela')));
  await q.click('button.acn-vn-kc-codigo'); await espera(120);
  confere('o código abre pelo teclado e pelo clique, uma janela só', (await q.$$('.acn-vn-janela')).length === 1);
  confere('quadro: sem erro na página', !p.falhas.length && !q.falhas.length, [p.falhas, q.falhas]);
}

// contraste de todo texto à vista contra o fundo que ele realmente tem
const CONTRASTE = () => {
  const ler = c => { const m = c.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] ?? 1]; };
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const fundo = el => { const cs = []; for (let x = el; x; x = x.parentElement) { const c = ler(getComputedStyle(x).backgroundColor); if (c[3]) cs.push(c); if (c[3] >= .99) break; } return cs.reverse().reduce((b, c) => [0, 1, 2].map(i => c[i] * c[3] + b[i] * (1 - c[3])), [255, 255, 255]); };
  const ruins = new Map(), w = document.createTreeWalker(document.querySelector('.acn-vn'), NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    const el = n.parentElement, r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    if (!n.nodeValue.trim() || !r.width || cs.visibility !== 'visible' || el.closest('title, :disabled')) continue;
    const a = lum(ler(cs.color)), b = lum(fundo(el)), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    if (k < 4.5) ruins.set(`${el.className || el.tagName} "${n.nodeValue.trim().slice(0, 24)}"`, +k.toFixed(2));
  }
  return [...ruins];
};
async function layout(browser, perfil) {
  for (const escuro of [false, true]) {
   const p = await pagina(browser, perfil, (escuro ? '?escuro' : '') + '#lista');   // uma página por tema; as cenas trocam pelo endereço
   for (const cena of ['lista', 'detalhe', 'quadro', 'janela', 'pagina']) {
    if (cena === 'detalhe') await p.evaluate(() => document.querySelector('.acn-vn-item-abrir').click());
    else await p.evaluate(c => { location.hash = c; }, cena);
    confere(`${perfil} ${cena}: é a cena certa na tela`, await p.evaluate(c => !!document.querySelector('.acn-vn-janela') === (c === 'janela') && !!document.querySelector({ lista: '.acn-vn-ld', detalhe: '.acn-vn-detalhe', quadro: '.acn-vn-quadro', janela: '.acn-vn-janela', pagina: '.acn-vn-rola' }[c]), cena));
    await espera(escuro ? 350 : 150);   // no escuro, o guarda de contraste roda 60 ms depois da troca
    const nome = `${perfil} ${cena}${escuro ? ' escuro' : ''}`, toque = PERFIS[perfil][2];
    const a = await p.evaluate(o => window.__auditar(o), { toque });
    const altos = (a.issues || []).filter(i => i.gravidade === 'alta' || i.sev === 'alta');
    confere(nome + ': auditoria sem achado alto', !altos.length, altos.slice(0, 4));
    const c = await p.evaluate(CONTRASTE);
    confere(nome + ': contraste 4,5 ou mais', !c.length, c.slice(0, 8));
    if (toque) {
      const p40 = await p.evaluate(() => [...document.querySelectorAll('.acn-vn button')].filter(b => { const r = b.getBoundingClientRect(); return r.width && getComputedStyle(b).visibility === 'visible' && (r.height < 39.5 || (r.width < 39.5)) && !b.closest('.acn-vn-visao'); }).map(b => `${b.className} "${b.textContent.trim().slice(0, 20)}" ${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)}`));
      confere(nome + ': alvo de toque de 40 px', !p40.length, [...new Set(p40)].slice(0, 6));
    }
    confere(nome + ': a página não rola para o lado', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('.acn-main').scrollWidth <= document.querySelector('.acn-main').clientWidth));
    if (FOTOS) await p.screenshot({ path: path.join(FOTOS, nome.replace(/ /g, '_') + '.jpg'), type: 'jpeg', quality: 80 });
   }
   confere(perfil + (escuro ? ' escuro' : '') + ': sem erro na página', !p.falhas.length, p.falhas);
   await p.browserContext().close();
  }
}

(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--no-sandbox'] });
  const so = process.env.SO, falhou = nome => e => erros.push(`${nome} parou: ${String(e.stack || e).slice(0, 400)}`);
  try {
    await (await pagina(browser, 'notebook', '#lista')).browserContext().close();   // o servidor compila a vitrine uma vez, antes das páginas em paralelo
    if (so !== 'layout') await Promise.all([[comportamento, 'comportamento'], [duas, 'duas'], [estreito, 'estreito'], [quadroEGrupos, 'quadro']].map(([f, n]) => f(browser).catch(falhou(n))));
    if (so !== 'comportamento') { const fila = Object.keys(PERFIS); await Promise.all([1, 2, 3].map(async () => { for (let x; (x = fila.shift());) await layout(browser, x).catch(falhou(x)); })); }
  } finally { await browser.close(); }
  for (const e of erros) console.log('ERRO ' + e);
  console.log(`${certos} conferências certas, ${erros.length} erradas`);
  process.exit(erros.length ? 1 : 0);
})();
