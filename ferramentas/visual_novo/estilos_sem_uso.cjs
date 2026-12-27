// Estilos `acn-*` que nenhuma tela usa: lista e, com --tirar, tira das folhas de `src/`.
//   node ferramentas/visual_novo/estilos_sem_uso.cjs [--tirar] [folha.css …]      sem folha = todas de src/
// Uma classe só é "sem uso" se o nome inteiro não aparece em nenhum .ts, .tsx, .js ou .html (nem em comentário) e se nenhum
// começo de nome montado na hora (`acn-x-${tipo}`, 'acn-x-' + tipo) a alcança. O final montado na hora (`${base}-x`) também vale como uso.
// Só sai o seletor que EXIGE a classe; a que está dentro de :not(), :is(), :where() ou :has() não conta.
const fs = require('fs'), path = require('path'), postcss = require('postcss');
const args = process.argv.slice(2), tirar = args.includes('--tirar');
const andar = (d, r = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) andar(p, r); else r.push(p); } return r; };
const codigo = [...andar('src'), ...andar('public'), 'index.html'].filter(f => /\.(tsx?|jsx?|cjs|mjs|html)$/.test(f) && !/__tests__/.test(f));
const usadas = new Set(), comecos = new Set(), finais = new Set();
for (const f of codigo) {
  const t = fs.readFileSync(f, 'utf8');
  for (const m of t.matchAll(/acn-[\w-]*/g)) {
    usadas.add(m[0]);
    const resto = t.slice(m.index + m[0].length, m.index + m[0].length + 200);
    if (m[0].endsWith('-')) { comecos.add(m[0]); continue; }
    // colado numa expressão: só não é começo se tudo que a expressão pode acrescentar começa por espaço ou é vazio
    const cola = /^\$\{([^{}]*)\}/.exec(resto) || /^['"`]\s*\+\s*(\([^()]*\)|[^;,\n]*)/.exec(resto);
    if (!cola) { if (/^\$\{/.test(resto)) comecos.add(m[0]); continue; }
    const textos = [...cola[1].matchAll(/(['"`])(.*?)\1/g)].map(x => x[2]);
    const condicional = /\?|&&|\|\|/.test(cola[1]);
    if (!(condicional && textos.length && textos.every(x => x === '' || /^\s/.test(x) || !/^[\w-]/.test(x) ))) comecos.add(m[0]);
  }
  for (const m of t.matchAll(/\}(-[\w-]+)/g)) finais.add(m[1]);
  for (const m of t.matchAll(/\+\s*['"`](-[\w-]+)/g)) finais.add(m[1]);
}
// `acn-${x}` ou 'acn-' + x podem virar qualquer nome: sem saber qual, nada se tira
if (codigo.some(f => /acn-(\$\{|['"`]\s*\+)/.test(fs.readFileSync(f, 'utf8')))) { console.error('há classe montada só com "acn-" + variável: confira antes'); process.exit(2); }
const pre = [...comecos].filter(x => x !== 'acn-'), fim = [...finais];
const semUso = c => !usadas.has(c) && !pre.some(p => c.startsWith(p)) && !fim.some(s => c.endsWith(s));
// as classes que o seletor exige: fora de qualquer parêntese
const exigidas = s => { let n = 0, r = ''; for (const c of s) { if (c === '(') n++; if (!n) r += c; if (c === ')') n--; } return [...r.replace(/\[[^\]]*\]/g, ' ').matchAll(/\.(acn-[\w-]+)/g)].map(m => m[1]); };
let folhas = args.filter(a => !a.startsWith('--')); if (!folhas.length) folhas = fs.readdirSync('src').filter(f => f.endsWith('.css')).map(f => 'src/' + f);
let regras = 0, seletores = 0; const mortas = new Set();
for (const f of folhas) {
  const antes = fs.readFileSync(f, 'utf8'), raiz = postcss.parse(antes), nl = antes.includes('\r\n') ? '\r\n' : '\n'; let aqui = 0;
  // comentário sai junto quando TODAS as regras entre ele e o próximo comentário saem
  const grupos = []; const juntar = c => { let g = null; c.each(n => { if (n.type === 'comment') { if (g && !g.regras.length) g.notas.push(n); else grupos.push(g = { notas: [n], regras: [] }); } else { if (g) g.regras.push(n); if (n.type === 'atrule' && n.nodes && !/keyframes|font-face/.test(n.name)) juntar(n); } }); };
  juntar(raiz);
  raiz.walkRules(r => {
    if (r.parent.type === 'atrule' && /keyframes/.test(r.parent.name)) return;
    const ficam = r.selectors.filter(s => { const m = exigidas(s).filter(semUso); m.forEach(c => mortas.add(c)); return !m.length; });
    if (ficam.length === r.selectors.length) return;
    aqui += r.selectors.length - ficam.length;
    if (ficam.length) { r.selector = ficam.join(r.selector.includes('\n') ? ',' + nl + ' '.repeat((r.raws.before.split('\n').pop() || '').length) : ', '); return; }
    regras++; const pai = r.parent; r.remove();
    for (let p = pai; p && p.type === 'atrule' && !p.nodes.some(n => n.type !== 'comment'); ) { const q = p.parent; p.remove(); p = q; }
  });
  seletores += aqui; if (!aqui) continue;
  for (const g of grupos) if (g.regras.length && g.regras.every(n => !n.parent)) g.notas.forEach(n => n.remove());
  const depois = raiz.toString();
  console.log(`${f}: ${aqui} seletores sem uso, ${antes.length} → ${depois.length} letras`);
  if (tirar) fs.writeFileSync(f, depois);
}
if (args.includes('--nomes')) console.log([...mortas].sort().join('\n'));
if (args.includes('--montadas')) console.log('começos:', [...comecos].sort().join(' '), '\nfinais:', fim.sort().join(' '));
console.log(`${mortas.size} classes sem uso, ${seletores} seletores, ${regras} regras inteiras${tirar ? ' (tirados)' : ''}`);
