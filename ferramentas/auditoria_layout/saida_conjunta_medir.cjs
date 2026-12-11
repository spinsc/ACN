// Mede o layout da SAÍDA CONJUNTA (11/12/2026) em celular, tablet e computador, com os dados inventados de
// ../teste_enderecos/saida_conjunta_dados.cjs (OPs, fretes e grupos de mentira; toda gravação bloqueada).
// A auditoria geral (auditoria_layout.cjs) só vê os dados reais, e hoje não há grupo nenhum no banco: por isso esta medição à parte.
//
// Uso:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node saida_conjunta_medir.cjs [perfis…]
// Perfis: celular, celular-pequeno, tablet, tablet-paisagem, desktop-meia-tela (sem argumento: os quatro primeiros).
// Saída (fora do git): auditoria/saida_conjunta/<SAIDA ou "agora">/<perfil>__<cena>.jpg e <perfil>.json com os achados da auditoria
// e os extras de crm_medir.cjs (conteúdo fora do botão, texto cortado, linha desalinhada, rótulo em várias linhas).
const fs = require('fs'), path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('../teste_enderecos/lib_enderecos.cjs');
const dados = require('../teste_enderecos/saida_conjunta_dados.cjs');

const PERFIS = {
  celular: { largura: 390, altura: 844, toque: true },
  'celular-pequeno': { largura: 360, altura: 740, toque: true },
  tablet: { largura: 820, altura: 1180, toque: true },
  'tablet-paisagem': { largura: 1180, altura: 820, toque: true },
  'desktop-meia-tela': { largura: 960, altura: 900, toque: false },
};
const SAIDA = path.join(__dirname, 'auditoria', 'saida_conjunta', process.env.SAIDA || 'agora');
fs.mkdirSync(SAIDA, { recursive: true });

// as medições extras moram em crm_medir.cjs (que roda sozinho ao ser carregado): pego o texto da função e a uso aqui
const fonteCrm = fs.readFileSync(path.join(__dirname, 'crm_medir.cjs'), 'utf8').replace(/\r\n/g, '\n');
const i0 = fonteCrm.indexOf('const EXTRAS = () => {');
const i1 = fonteCrm.indexOf('\n};\n', i0);
if (i0 < 0 || i1 < 0) { console.error('não achei a função EXTRAS em crm_medir.cjs'); process.exit(2); }
const EXTRAS = eval('(' + fonteCrm.slice(i0 + 'const EXTRAS = '.length, i1 + 2) + ')');
const DOM = fs.readFileSync(path.join(__dirname, 'auditoria_dom.js'), 'utf8');

const clicarTexto = (page, escopo, texto) => page.evaluate((e, t) => {
  const b = [...document.querySelectorAll(e + ' button, ' + e + ' [role=menuitem]')].find(x => x.getBoundingClientRect().width && x.innerText.replace(/\s+/g, ' ').trim().toUpperCase().includes(t.toUpperCase()) && !x.disabled);
  if (b) b.click(); return !!b;
}, escopo, texto);

(async () => {
  const quais = process.argv.slice(2).length ? process.argv.slice(2) : ['celular', 'celular-pequeno', 'tablet', 'tablet-paisagem'];
  for (const perfil of quais) {
    const P = PERFIS[perfil]; if (!P) { console.error('perfil?', perfil); continue; }
    const achados = [];
    const erros = new Set();
    const cena = async (nome, conteudo) => {
      const t = await abrir({ largura: P.largura, altura: P.altura, toque: P.toque, simular: dados.simular, escritaSimulada: dados.escritaSimulada });
      const { page, browser } = t;
      page.on('pageerror', e => erros.add(String(e.message || e).slice(0, 200)));
      await page.evaluateOnNewDocument(DOM);
      const medir = async (rotulo, cheia = false) => {
        await espera(600);
        const a = await page.evaluate((o) => window.__auditar(o), { toque: P.toque });
        const e = await page.evaluate(EXTRAS);
        await page.screenshot({ path: path.join(SAIDA, `${perfil}__${nome}__${rotulo}.jpg`), type: 'jpeg', quality: 72, fullPage: cheia });
        achados.push({ cena: nome, parte: rotulo, main: e.main, auditoria: a.issues, extras: e.out });
      };
      try { await conteudo(page, medir, t); } catch (err) { achados.push({ cena: nome, erro: String(err.stack || err).slice(0, 500) }); }
      await browser.close();
    };

    // 1) Logística › Fretes: os grupos abertos acima do quadro e a coluna "Pronto para sair"
    await cena('logistica', async (page, medir) => {
      await page.goto(BASE + '#/logistica/fretes', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
      await page.waitForSelector('[data-teste="saidas-conjuntas"]', { timeout: 40000 }); await espera(1500);
      await medir('tela', true);
      // o quadro rola para o lado no celular: leva até a coluna "Pronto para sair" e mede de novo
      await page.evaluate(() => { document.querySelector('.acn-fre-col[data-coluna="pronto"]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); });
      await medir('coluna-pronto');
    });

    // 2) janela da OP: a janela de pedir (duas OPs marcadas) e a faixa da OP que já está num grupo, com a janela do grupo
    await cena('janela-da-op', async (page, medir) => {
      await page.goto(BASE + '#/op/A9926.2612', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
      await page.waitForSelector('.acn-opl[role="dialog"] button[aria-label="Mais ações da OP"]', { timeout: 40000 }); await espera(1200);
      await page.evaluate(() => document.querySelector('.acn-opl[role="dialog"] button[aria-label="Mais ações da OP"]').click());
      await page.waitForSelector('.acn-menu [role="menuitem"]', { timeout: 8000 });
      await medir('menu-da-op');
      const abriu = await clicarTexto(page, '.acn-menu', 'Sair no mesmo dia com outras OPs');
      if (!abriu) throw new Error('não achei "Sair no mesmo dia com outras OPs" no menu');
      await page.waitForSelector('[data-teste="janela-saida-conjunta"] [data-candidata]', { timeout: 15000 }); await espera(600);
      await medir('pedir-1-op');
      await page.evaluate(() => document.querySelector('[data-teste="janela-saida-conjunta"] [data-candidata="A9927.2612"] input')?.click()); await espera(500);
      await medir('pedir-2-ops');
      await page.evaluate(() => { const c = document.querySelector('[data-teste="janela-saida-conjunta"] .acn-modal-corpo'); if (c) c.scrollTop = c.scrollHeight; });
      await medir('pedir-rolado');
    });
    await cena('op-no-grupo', async (page, medir) => {
      await page.goto(BASE + '#/op/A9924.2612', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
      await page.waitForSelector('[data-teste="faixa-saida-conjunta"]', { timeout: 40000 }); await espera(900);
      await medir('faixa');
      await page.evaluate(() => [...document.querySelectorAll('[data-teste="faixa-saida-conjunta"] button')].find(b => b.innerText.includes('Ver a saída conjunta'))?.click());
      await page.waitForSelector('[data-teste="janela-saida-conjunta"]', { timeout: 15000 }); await espera(900);
      await medir('janela-do-grupo');
      await page.evaluate(() => { const c = document.querySelector('[data-teste="janela-saida-conjunta"] .acn-modal-corpo'); if (c) c.scrollTop = c.scrollHeight; });
      await medir('janela-do-grupo-rolada');
    });

    // 3) Almoxarifado: a fila com a OP que espera o grupo e a janela de embalar da FOB do grupo
    await cena('almoxarifado', async (page, medir) => {
      dados.estado.opsDoAlmox = [dados.OP_D, dados.OP_E, dados.OP_B];
      await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4500);
      await medir('fila', true);
      const abriu = await page.evaluate(() => { const tr = [...document.querySelectorAll('tr')].find(x => x.innerText.includes('A9924.2612')); const b = tr && [...tr.querySelectorAll('button')].find(x => x.innerText.includes('EMBALAR')); if (b) b.click(); return !!b; });
      if (!abriu) throw new Error('não achei o EMBALAR da A9924.2612');
      await page.waitForSelector('.acn-alm-emb', { timeout: 20000 }); await espera(900);
      await medir('embalar');
      await page.evaluate(() => { const c = document.querySelector('.acn-alm-emb .acn-modal-corpo') || document.querySelector('.acn-alm-emb'); if (c) c.scrollTop = c.scrollHeight; });
      await medir('embalar-rolado');
      dados.estado.opsDoAlmox = [];
    });

    fs.writeFileSync(path.join(SAIDA, `${perfil}.json`), JSON.stringify({ perfil, erros: [...erros], achados }, null, 1));
    const altas = achados.flatMap(a => (a.auditoria || []).filter(i => i.sev === 'alta'));
    const extras = achados.reduce((n, a) => n + (a.extras || []).length, 0);
    console.log(perfil, 'partes:', achados.length, '· "alta":', altas.length, '· extras:', extras, '· erros de página:', erros.size, '· erros de cena:', achados.filter(a => a.erro).length);
  }
})().catch(e => { console.error('ERRO GERAL', e); process.exit(2); });
