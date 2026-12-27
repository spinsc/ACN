// O que ainda aparece no visual antigo: abre cada tela e cada aba (as do Rotas.ts) e lista todo texto à vista que não está dentro de `.acn-vn`.
//   SEM_BANCO=1 BASE=… NODE_PATH=… node ferramentas/visual_novo/restos.cjs [tela …]     saída 1 se sobrou algo
// Os dados voltam vazios: o que só aparece com um registro aberto é dos testes de cada tela.
const fs = require('fs');
if (!process.env.SEM_BANCO) { console.error('rode com SEM_BANCO=1'); process.exit(2); }
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('../teste_enderecos/lib_enderecos.cjs');
const rotas = fs.readFileSync('src/Rotas.ts', 'utf8');
const quadro = rotas.slice(rotas.indexOf('ABAS_DAS_TELAS: Readonly'), rotas.indexOf('\n};', rotas.indexOf('ABAS_DAS_TELAS: Readonly')));
const abas = [...quadro.matchAll(/^ {2}(\w+): \{ padrao: '\w+', abas: \[([^\]]*)\]/gm)].map(m => [m[1], [...m[2].matchAll(/'(\w+)'/g)].map(x => x[1])]);
const soltas = ['inicio', 'dashboard', 'calendario', 'clientes', 'cadastro_itens', 'cadastro_produtos', 'manuais', 'vistorias', 'ajustes_projeto', 'terceiros', 'veiculos_nfc'];
const traco = s => s.replace(/_/g, '-');
let lista = [...soltas.filter(s => !abas.some(a => a[0] === s)), ...abas.flatMap(([t, l]) => l.map(a => `${t}/${a}`))].map(traco);
const so = process.argv.slice(2); if (so.length) lista = lista.filter(x => so.includes(x.split('/')[0]));
const PARTES = Math.min(3, lista.length);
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
    const f = Object.entries(a.fora); if (!f.length && a.vn) continue;
    ruins++; console.log(`${a.x} (${a.hash})${a.vn ? '' : ' SEM NADA NOVO'}: ${f.map(([k, v]) => `${k} "${v}"`).join(' · ')}`.slice(0, 500));
  }
  console.log(`${r.length} telas e abas, ${ruins} com algo no visual antigo`);
  process.exit(ruins ? 1 : 0);
})();
