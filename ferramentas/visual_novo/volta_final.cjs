// A última volta (etapa 31): abre cada tela e aba em celular ou tablet, no claro ou no escuro, e mede contraste, letra, alvo, corte e rolagem (medir.cjs),
// mais o que o 📌 e o 💬 ainda cobrem depois de rolar até o fim.
//   SEM_BANCO=1 BASE=… NODE_PATH=… node ferramentas/visual_novo/volta_final.cjs [celular|celularpeq|tablet|notebook] [claro|escuro] [tela …]   FOTOS=<pasta fora do repositório>   CSS=<regra estragada de propósito, para provar que a medição a pega>
const path = require('path');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs'), { medir } = require('./medir.cjs');
const TAM = { celular: [390, 844, true], celularpeq: [360, 740, true], tablet: [820, 1180, true], notebook: [1366, 768, false] };
const [tam = 'celular', tema = 'claro', ...so] = process.argv.slice(2), [largura, altura, toque] = TAM[tam], FOTOS = process.env.FOTOS;
const lista = require('./telas_do_sistema.cjs')(so);
const PARTES = Math.min(5, lista.length);
let vez = Promise.resolve(); const entrar = o => { const m = vez.then(() => abrir(o)); vez = m.catch(() => {}); return m; };
const cobertos = p => p.evaluate(() => {
  for (const e of document.querySelectorAll('.acn-main, .acn-main *')) { if (e.scrollHeight > e.clientHeight + 1) e.scrollTop = 1e6; if (e.scrollWidth > e.clientWidth + 1) e.scrollLeft = 1e6; }
  const bolas = [...document.querySelectorAll('.acn-chat-raiz, .aviso-widget')].map(b => b.getBoundingClientRect()).filter(r => r.width);
  return [...document.querySelectorAll('.acn-main :is(button, select, input, a[href])')].filter(e => {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; const x = r.left + r.width / 2, y = r.top + r.height / 2;
    return bolas.some(b => x > b.left && x < b.right && y > b.top && y < b.bottom);
  }).map(e => `coberto pelo chat ou pelo pino, mesmo no fim da rolagem «${(e.innerText || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 34)}»`);
});
// botão ou campo escondido por uma caixa que corta e não rola, ou que rola mas é menor que o próprio botão: existe, mas ninguém alcança
const cortados = p => p.evaluate(() => [...document.querySelectorAll('.acn-main :is(button, select, input:not([type=file]), a[href]), .acn-header button')].filter(e => {
  const r = e.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden') return false; let l = r.left, d = r.right;
  for (let x = e.parentElement; x && !x.matches('.acn-main'); x = x.parentElement) { const o = getComputedStyle(x).overflowX; if (/auto|scroll/.test(o)) return d - l < r.width * .8 || x.clientWidth < Math.min(r.width, innerWidth) * .8; if (/hidden|clip/.test(o)) { const c = x.getBoundingClientRect(); l = Math.max(l, c.left); d = Math.min(d, c.right); } }
  return d - l < r.width * .8;
}).map(e => `escondido pela caixa em que está «${(e.innerText || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 34)}»`));
async function parte(minhas) {
  const t = await entrar({ largura, altura, toque, usuario: USUARIO_ADMIN, simular: () => null }), p = t.page, r = [];
  try {
    for (const [i, x] of minhas.entries()) {
      if (i) await p.evaluate(h => { location.hash = h; }, '#/' + x);
      else { await p.goto(BASE + '#/' + x, { waitUntil: 'domcontentloaded' }); await esperarSistema(p); if (process.env.CSS) await p.addStyleTag({ content: process.env.CSS }); if (tema === 'escuro') await p.evaluate(() => document.body.classList.add('dark')); }
      await espera(1100); await p.waitForFunction(() => ![...document.querySelectorAll('.acn-main [data-acn-carregando]')].some(e => e.getClientRects().length), { timeout: 5000 }).catch(() => {});
      const ruins = [...await medir(p, 'body .acn-vn'), ...new Set(await cortados(p))]; if (FOTOS) await p.screenshot({ path: path.join(FOTOS, `${tam}-${tema}-${x.replace('/', '_')}.png`) });
      r.push({ x, ruins: [...(await p.evaluate(t => location.hash.startsWith('#/' + t), x.split('/')[0]) ? [] : ['abriu outra tela']), ...ruins, ...new Set(await cobertos(p))] });
    }
  } finally { await t.browser.close(); }
  return r;
}
(async () => {
  const r = (await Promise.all(Array.from({ length: PARTES }, (_, k) => parte(lista.filter((_, i) => i % PARTES === k))))).flat(), por = new Map();
  for (const a of r) for (const m of a.ruins) por.set(m, [...(por.get(m) || []), a.x]);
  for (const [m, onde] of [...por].sort((a, b) => b[1].length - a[1].length)) console.log(`${onde.length}× ${m}: ${onde.slice(0, 4).join(', ')}`);
  console.log(`${tam} ${tema}: ${r.length} telas e abas, ${r.filter(a => a.ruins.length).length} com algo a acertar`);
  process.exit(por.size ? 1 : 0);
})();
