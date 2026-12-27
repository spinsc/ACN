// Impressos (etapa 30): compara duas pastas geradas por `gerar.mjs`. NODE_PATH=C:/Users/comp/.acn-teste/node_modules node ferramentas/visual_novo/impressos/comparar.cjs <antes> <depois>
// Em cada papel: as mesmas palavras na mesma ordem, o mesmo número de folhas, e no de depois: nada passa da largura da folha, nada cortado em caixa fechada, letra de 9 px ou mais e contraste de 4,5 ou mais.
// Deixa em <depois>/folhas o PDF de cada um, para olhar.
const fs = require('fs'), path = require('path'), puppeteer = require('puppeteer-core');
const [A, B] = process.argv.slice(2).map(p => path.resolve(p)); const FOLHAS = path.join(B, 'folhas'); fs.mkdirSync(FOLHAS, { recursive: true });
let certas = 0, falhas = 0; const confere = (n, ok, d) => { ok ? certas++ : (falhas++, console.log('  FALHA', n, d === undefined ? '' : JSON.stringify(d).slice(0, 700))); };
const limpo = t => t.replace(/\s+/g, ' ').trim();
function difere(a, b) { let i = 0; while (i < a.length && a[i] === b[i]) i++; return [a.slice(Math.max(0, i - 40), i + 60), b.slice(Math.max(0, i - 40), i + 60)]; }
(async () => {
  const pdfjs = await import(require('url').pathToFileURL(path.resolve('node_modules/pdfjs-dist/legacy/build/pdf.mjs')).href);
  const lerPdf = async f => { const d = await pdfjs.getDocument({ data: new Uint8Array(fs.readFileSync(f)), verbosity: 0 }).promise; let t = ''; for (let i = 1; i <= d.numPages; i++) t += (await (await d.getPage(i)).getTextContent()).items.map(x => x.str).join(' ') + ' '; return { folhas: d.numPages, texto: t.replace(/\s+/g, '') }; };
  const nav = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const abrir = async (pasta, nome) => { const p = await nav.newPage(); await p.setViewport({ width: 794, height: 1123 }); await p.setRequestInterception(true); p.on('request', r => (/^(data|about|file):/.test(r.url()) ? r.continue() : r.abort())); await p.setContent(fs.readFileSync(path.join(pasta, nome), 'utf8').replace(/window\.print\(\)/g, '0'), { waitUntil: 'load' }); return p; };
  const nomes = fs.readdirSync(A).filter(f => /\.(html|pdf)$/.test(f)); confere('os mesmos papéis', nomes.join() === fs.readdirSync(B).filter(f => /\.(html|pdf)$/.test(f)).join());
  // quatro papéis por vez, cada um na sua página do navegador
  const fila = nomes.filter(x => fs.existsSync(path.join(B, x))); const um = async nome => {
    if (nome.endsWith('.pdf')) { const a = await lerPdf(path.join(A, nome)), b = await lerPdf(path.join(B, nome)); confere(nome + ': texto', a.texto === b.texto, difere(a.texto, b.texto)); confere(nome + ': folhas', a.folhas === b.folhas, [a.folhas, b.folhas]); fs.copyFileSync(path.join(B, nome), path.join(FOLHAS, nome)); return; }
    const r = [];
    for (const pasta of [A, B]) {
      const p = await abrir(pasta, nome); await p.emulateMediaType('print');
      const texto = limpo(await p.evaluate(() => { const f = n => [...n.childNodes].map(c => (c.nodeType === 3 ? c.data : /^(SCRIPT|STYLE)$/.test(c.tagName) ? '' : f(c))).join(' '); return document.title + ' ' + f(document.body); }));
      const saida = pasta === B ? path.join(FOLHAS, nome.replace('.html', '.pdf')) : path.join(FOLHAS, '_antes_' + nome + '.pdf');
      await p.pdf({ path: saida, preferCSSPageSize: true, format: 'A4', printBackground: true, margin: { top: '10mm', bottom: '10mm', left: '10mm', right: '10mm' } });
      const medidas = await p.evaluate(() => {
        const cor = c => { const m = /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/.exec(c); return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : [0, 0, 0, 0]; };
        const luz = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const fundo = e => { for (; e; e = e.parentElement) { const c = cor(getComputedStyle(e).backgroundColor); if (c[3] > 0.5) return c; } return [255, 255, 255, 1]; };
        const larg = document.documentElement.clientWidth, s = { largura: [], cortado: [], letra: [], contraste: [] };
        for (const e of document.body.querySelectorAll('*')) {
          if (/^(SCRIPT|STYLE|BR|IMG)$/.test(e.tagName)) continue; const c = getComputedStyle(e), q = e.getBoundingClientRect(), t = [...e.childNodes].filter(x => x.nodeType === 3).map(x => x.data).join('').trim();
          if (q.right > larg + 1 && q.width) s.largura.push(e.className + ':' + Math.round(q.right)); if (c.overflow === 'hidden' && e.scrollHeight > e.clientHeight + 1) s.cortado.push(e.className + ' ' + e.scrollHeight + '>' + e.clientHeight);
          if (!t) continue; if (parseFloat(c.fontSize) < 9) s.letra.push(t.slice(0, 30) + ' ' + c.fontSize);
          let f = fundo(e); const l1 = luz(cor(c.color)), l2 = luz(f), k = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); if (k < 4.5) s.contraste.push(t.slice(0, 30) + ' ' + k.toFixed(1));
        }
        for (const k in s) s[k] = [...new Set(s[k])].slice(0, 6); return s;
      });
      r.push({ texto, folhas: (await lerPdf(saida)).folhas, medidas }); await p.close();
    }
    const [a, b] = r; confere(nome + ': texto', a.texto === b.texto, difere(a.texto, b.texto)); confere(nome + ': folhas', b.folhas <= a.folhas, [a.folhas, b.folhas]);
    for (const k of ['largura', 'cortado']) confere(`${nome}: ${k}`, b.medidas[k].length <= a.medidas[k].length, { antes: a.medidas[k], depois: b.medidas[k] }); for (const k of ['letra', 'contraste']) confere(`${nome}: ${k}`, !b.medidas[k].length, b.medidas[k]); fs.rmSync(path.join(FOLHAS, '_antes_' + nome + '.pdf'), { force: true });
  };
  await Promise.all([0, 1, 2, 3].map(async () => { while (fila.length) await um(fila.shift()); }));
  await nav.close(); console.log(`${certas} certas, ${falhas} falhas em ${nomes.length} papéis`); process.exit(falhas ? 1 : 0);
})();
