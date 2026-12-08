// Mede o layout da aba Comercial (CRM) nos 7 tamanhos, com os dados inventados de crm_dados_inventados.cjs (nada vai ao banco).
// Uso: node crm_medir.cjs [perfis…]   ·   saída (fora do git): auditoria/crm/<SAIDA>/ — SAIDA=antes ou SAIDA=depois para comparar.
const fs = require('fs'), path = require('path');
const { abrir, PERFIS, BASE, espera, semTabela } = require('./crm_dados_inventados.cjs');
const SAIDA = path.join(__dirname, 'auditoria', 'crm', process.env.SAIDA || 'agora'); fs.mkdirSync(SAIDA, { recursive: true });
const ABAS = ['', 'agenda', 'recentes', 'relatorio', 'opls', 'faturamentos', 'demandas', 'contatos'];

// roda dentro da página: botão com conteúdo para fora, texto cortado (com ou sem reticências), controles da mesma linha com alturas/centros diferentes, rótulo de botão em 2 linhas
const EXTRAS = () => {
  const out = [];
  const raiz = (window.__janelasAbertas().slice(-1)[0]) || document.querySelector('.acn-main') || document.body;
  const vis = (e) => { const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const nome = (e) => (e.innerText || e.getAttribute('aria-label') || e.getAttribute('title') || e.getAttribute('placeholder') || e.value || '').replace(/\s+/g, ' ').trim().slice(0, 45);
  const cls = (e) => e.tagName.toLowerCase() + '.' + String(e.getAttribute('class') || '').split(/\s+/).filter(x => x.startsWith('acn-') || x.startsWith('sec') || x.startsWith('modal')).slice(0, 3).join('.');
  for (const b of raiz.querySelectorAll('button, a.acn-b, [role=tab], .acn-selo, .acn-tag')) {
    if (!vis(b)) continue;
    const br = b.getBoundingClientRect();
    let L = 1e9, T = 1e9, R = -1e9, B = -1e9, linhas = new Set();
    const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const n = w.currentNode; if (!n.nodeValue.trim()) continue; const g = document.createRange(); g.selectNodeContents(n); for (const r of g.getClientRects()) { if (r.width < 1) continue; L = Math.min(L, r.left); T = Math.min(T, r.top); R = Math.max(R, r.right); B = Math.max(B, r.bottom); linhas.add(Math.round(r.top / 6)); } }
    b.querySelectorAll('svg, img').forEach(s => { const r = s.getBoundingClientRect(); if (r.width) { L = Math.min(L, r.left); T = Math.min(T, r.top); R = Math.max(R, r.right); B = Math.max(B, r.bottom); } });
    if (R < 0) continue;
    const sobra = Math.max(br.left - L, R - br.right, br.top - T, B - br.bottom);
    const cortado = b.scrollWidth > b.clientWidth + 2 && getComputedStyle(b).overflowX !== 'visible';
    let filhoCortado = null;
    for (const f of b.querySelectorAll('span, em, strong')) if (f.scrollWidth > f.clientWidth + 2 && getComputedStyle(f).overflowX !== 'visible') filhoCortado = f;
    if (sobra > 2) out.push({ t: 'conteudo-fora-do-botao', onde: cls(b), txt: nome(b), px: Math.round(sobra), w: Math.round(br.width), h: Math.round(br.height) });
    if (cortado || filhoCortado) out.push({ t: 'botao-com-texto-cortado', onde: cls(b), txt: nome(b), w: Math.round(br.width) });
    if (linhas.size > 1 && b.tagName === 'BUTTON' && br.height < 80 && (b.innerText || '').length < 60) out.push({ t: 'rotulo-em-varias-linhas', onde: cls(b), txt: nome(b), linhas: linhas.size, w: Math.round(br.width), h: Math.round(br.height) });
  }
  const CTRL = 'button, input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]), select, a.acn-b, .acn-temp-barras';
  for (const p of raiz.querySelectorAll('*')) {
    const c = getComputedStyle(p);
    if (!(c.display.includes('flex') && c.flexDirection.startsWith('row'))) continue;
    const itens = [...p.children].map(f => f.matches(CTRL) ? f : (f.children.length === 1 && f.firstElementChild.matches(CTRL) ? f.firstElementChild : null)).filter(x => x && vis(x));
    if (itens.length < 2) continue;
    const linhas = [];
    for (const x of itens) { const r = x.getBoundingClientRect(); const l = linhas.find(l => r.top < l.B - 4 && r.bottom > l.T + 4); if (l) { l.its.push({ x, r }); l.T = Math.min(l.T, r.top); l.B = Math.max(l.B, r.bottom); } else linhas.push({ T: r.top, B: r.bottom, its: [{ x, r }] }); }
    for (const l of linhas) {
      if (l.its.length < 2) continue;
      const hs = l.its.map(i => i.r.height), cs = l.its.map(i => i.r.top + i.r.height / 2), ts = l.its.map(i => i.r.top);
      const dh = Math.max(...hs) - Math.min(...hs), dc = Math.max(...cs) - Math.min(...cs), dt = Math.max(...ts) - Math.min(...ts);
      if (dh > 3 || dc > 2.5) out.push({ t: 'linha-desalinhada', onde: cls(p), dh: Math.round(dh), dc: Math.round(dc), dt: Math.round(dt), itens: l.its.map(i => `${nome(i.x) || i.x.tagName.toLowerCase()} [${Math.round(i.r.width)}×${Math.round(i.r.height)}]`).slice(0, 8) });
    }
  }
  for (const e of raiz.querySelectorAll('*')) {
    if (!vis(e)) continue; const c = getComputedStyle(e);
    if (c.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1) out.push({ t: 'reticencias', onde: cls(e), txt: nome(e), faltam: e.scrollWidth - e.clientWidth });
  }
  const m = document.querySelector('.acn-main');
  return { out, main: m ? { cw: m.clientWidth, sw: m.scrollWidth, ch: m.clientHeight } : null };
};

(async () => {
  const quais = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PERFIS);
  for (const perfil of quais) {
    const p = PERFIS[perfil];
    const { browser, page, erros } = await abrir(p);
    const achados = [];
    const medir = async (tela, cheia = false) => {
      await espera(500);
      const a = await page.evaluate((o) => window.__auditar(o), { toque: !!p.toque });
      const e = await page.evaluate(EXTRAS);
      await page.screenshot({ path: path.join(SAIDA, `${perfil}__${tela}.jpg`), type: 'jpeg', quality: 70, fullPage: cheia });
      achados.push({ tela, main: e.main, auditoria: a.issues, extras: e.out });
    };
    const fecharAviso = () => page.evaluate(() => document.querySelectorAll('.acn-cta-banner-x').forEach(x => x.click())); const ir = async (aba, fechar = true) => { await page.goto('about:blank'); await page.goto(BASE + '#/crm' + (aba ? '/' + aba : ''), { waitUntil: 'networkidle2', timeout: 90000 }); await espera(2200); if (fechar) { await fecharAviso(); await espera(200); } };
    try {
      for (const aba of ABAS) {
        await ir(aba, !!aba);
        await medir(aba || 'kanban');
        if (!aba) { await fecharAviso(); await medir('kanban-sem-aviso', true); }
        // posições de referência da tela inicial: quanto da altura vai embora antes do quadro
        if (!aba) achados.push({ tela: 'alturas', v: await page.evaluate(() => Object.fromEntries(['.acn-crm-filtros', '.acn-crm-resumo', '.acn-crm-kanban', '.acn-kcol', '.acn-kcard'].map(s => { const el = document.querySelector(s); if (!el) return [s, null]; const r = el.getBoundingClientRect(); return [s, { topo: Math.round(r.top), alt: Math.round(r.height), larg: Math.round(r.width) }]; }))) });
        if (!aba) { await page.evaluate(() => { const q = document.querySelector('.acn-crm-kanban, .acn-kcol'); q && q.scrollIntoView(); }); await medir('kanban-rolado'); await page.evaluate(() => { const r = document.querySelector('.acn-crm-rolax'); if (r) r.scrollLeft = 1e5; }); await medir('kanban-fim-direita'); }
      }
      // janelas
      const clicarTexto = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('button')].find(x => (x.innerText || '').replace(/\s+/g, ' ').trim() === t && x.getBoundingClientRect().width); if (b) b.click(); return !!b; }, t);
      await ir('');
      if (await clicarTexto('Nova venda direta')) { await espera(900); await medir('janela-nova-venda'); }
      await ir('');
      if (await clicarTexto('Nova OP / OS')) { await espera(900); await medir('janela-nova-op'); }
      await ir('');
      await page.evaluate(() => document.querySelector('button[aria-label="Ações do cartão"]')?.click()); await medir('menu-do-cartao');
      await ir('');
      await page.evaluate(() => document.querySelector('.acn-crm-temp-btn')?.click()); await espera(500); await medir('janela-temperatura');
      await ir('');
      await page.evaluate(() => document.querySelector('.acn-crm-titulo[role=button]')?.click()); await espera(2000);
      await medir('card-aberto');
      // janela estreita: um lado por vez — passa para as abas antes de percorrê-las
      await page.evaluate(() => [...document.querySelectorAll('.acn-msp.estreita button')].find(b => b.innerText.trim() === 'Abas')?.click()); await espera(600);
      const abasCard = await page.evaluate(() => [...document.querySelectorAll('.acn-crm-ab-abas [role=tab]')].map(b => b.innerText.replace(/\s+/g, ' ').trim()));
      for (const t of abasCard) {
        await page.evaluate((t) => [...document.querySelectorAll('.acn-crm-ab-abas [role=tab]')].find(b => b.innerText.replace(/\s+/g, ' ').trim() === t)?.click(), t);
        await espera(1300);
        await medir('card-' + t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase());
      }
      achados.push({ tela: 'abas-do-card', v: abasCard });
    } catch (e) { achados.push({ tela: 'ERRO', v: String(e.stack || e).slice(0, 600) }); }
    fs.writeFileSync(path.join(SAIDA, `${perfil}.json`), JSON.stringify({ perfil, erros: [...new Set(erros)], semTabela: [...semTabela], achados }, null, 1));
    await browser.close();
    console.log(perfil, 'ok', achados.length, 'erros de página:', erros.length);
  }
})();
