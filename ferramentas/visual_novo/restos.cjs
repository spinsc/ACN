// O que ainda aparece no visual antigo: abre cada tela e cada aba (as do Rotas.ts) e lista todo texto à vista que não está dentro de `.acn-vn`.
//   SEM_BANCO=1 BASE=… NODE_PATH=… node ferramentas/visual_novo/restos.cjs [tela …]     saída 1 se sobrou algo
// Os dados voltam vazios: o que só aparece com um registro aberto é dos testes de cada tela.
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
// o Painel TV tem desenho próprio (visual-novo-tv.css), sem a classe `acn-vn`: quem o confere é o teste_painel_tv.cjs
const lista = require('./telas_do_sistema.cjs')(process.argv.slice(2));
const PARTES = Math.min(5, lista.length);
let vez = Promise.resolve();
const entrar = o => { const m = vez.then(() => abrir(o)); vez = m.catch(() => {}); return m; };

async function parte(minhas) {
  const t = await entrar({ largura: 1366, altura: 850, usuario: USUARIO_ADMIN, simular: () => null }), achados = [];
  try {
    for (const [i, x] of minhas.entries()) {
      if (i) await t.page.evaluate(h => { location.hash = h; }, '#/' + x);
      else { await t.page.goto(BASE + '#/' + x, { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page); }
      await espera(1300);
      const r = await t.page.evaluate(() => {
        const fora = {}, w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) {
          const n = w.currentNode, e = n.parentElement; if (!e || !n.textContent.trim() || /^(STYLE|SCRIPT|NOSCRIPT|OPTION)$/.test(e.tagName) || e.closest('.acn-vn')) continue;
          const c = e.getBoundingClientRect(), s = getComputedStyle(e); if (c.width < 2 || c.height < 2 || s.visibility === 'hidden' || s.opacity === '0') continue;
          const k = e.className && typeof e.className === 'string' ? e.className.split(' ')[0] : e.tagName + '<' + String(e.parentElement?.className || '').split(' ')[0];
          fora[k] = fora[k] || n.textContent.trim().slice(0, 40);
        }
        return { fora, vn: !!document.querySelector('.acn-main .acn-vn'), hash: location.hash };
      });
      achados.push({ x, ...r });
    }
  } finally { await t.browser.close(); }
  return achados;
}
(async () => {
  const r = (await Promise.all(Array.from({ length: PARTES }, (_, k) => parte(lista.filter((_, i) => i % PARTES === k))))).flat();
  let ruins = 0;
  for (const a of r.sort((p, q) => p.x.localeCompare(q.x))) {
    const f = Object.entries(a.fora), caiu = !a.hash.startsWith('#/' + a.x.split('/')[0]); if ((!f.length && a.vn || a.x === 'painel-tv') && !caiu) continue;
    ruins++; console.log(`${a.x} (${a.hash})${a.vn ? '' : ' SEM NADA NOVO'}${caiu ? ' ABRIU OUTRA TELA' : ''}: ${f.map(([k, v]) => `${k} "${v}"`).join(' · ')}`.slice(0, 500));
  }
  console.log(`${r.length} telas e abas, ${ruins} com algo no visual antigo`);
  process.exit(ruins ? 1 : 0);
})();
