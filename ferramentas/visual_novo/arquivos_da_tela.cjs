// Arquivos de uma tela, pelos imports (e não de memória): os que SÓ ela usa e os que outra tela também usa.
// A terceira lista são as peças de tela que só aparecem DENTRO das compartilhadas (janela aberta por uma peça comum).
// uso, da raiz: node ferramentas/visual_novo/arquivos_da_tela.cjs src/FinanceiroTab.tsx [outro principal…]
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const todos = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '--', 'src'], { encoding: 'utf8', maxBuffer: 64e6 }).split('\n')
  .filter(f => /\.(tsx?|css)$/.test(f) && !f.includes('__tests__') && fs.existsSync(f));
const existe = new Set(todos);
const usadoPor = new Map(todos.map(f => [f, new Set()]));
const usa = new Map();
for (const f of todos) {
  const t = fs.readFileSync(f, 'utf8');
  const alvos = new Set();
  for (const m of t.matchAll(/(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g)) {
    const base = path.posix.join(path.posix.dirname(f), m[1]);
    const alvo = [base, base + '.ts', base + '.tsx', base + '/index.ts'].find(x => existe.has(x));
    if (!alvo) continue;
    usadoPor.get(alvo).add(f);
    // o menu abre cada tela por import(): conta como uso, mas não faz a tela ser parte do menu
    if (!(f === 'src/DashboardTab.tsx' && m[0].includes('('))) alvos.add(alvo);
  }
  usa.set(f, alvos);
}

const pedidos = process.argv.slice(2).map(p => { const n = p.replace(/\\/g, '/'); return existe.has(n) ? n : existe.has('src/' + n) ? 'src/' + n : n; });
// de fora de src/ (index.html, portais, gerador dos manuais): não têm import a seguir, entram direto na lista
const raiz = pedidos.filter(p => !existe.has(p) && !p.startsWith('src/') && fs.existsSync(p) && fs.statSync(p).isFile());
const principais = pedidos.filter(p => !raiz.includes(p));
if (!pedidos.length) { console.log('diga o arquivo principal da tela, ex.: src/PCPTab.tsx'); process.exit(1); }
for (const p of principais) if (!existe.has(p)) { console.log(`arquivo não encontrado: ${p} (o que ainda vai ser criado fica fora da lista)`); process.exit(1); }

const dela = new Set(principais);
for (let mudou = true; mudou;) {
  mudou = false;
  for (const f of [...dela]) for (const g of usa.get(f)) if (!dela.has(g) && [...usadoPor.get(g)].every(x => dela.has(x))) { dela.add(g); mudou = true; }
}
const comuns = new Set([...dela].flatMap(f => [...usa.get(f)]).filter(g => !dela.has(g)));
console.log(`SÓ DESTA TELA (${dela.size + raiz.length}):`);
for (const f of [...raiz, ...dela].sort()) console.log('  ' + f);
console.log(`\nTAMBÉM USADOS FORA DELA (${comuns.size}):`);
for (const g of [...comuns].sort()) {
  const fora = [...usadoPor.get(g)].filter(x => !dela.has(x));
  console.log(`  ${g}  <- ${fora.slice(0, 4).join(', ')}${fora.length > 4 ? ` e mais ${fora.length - 4}` : ''}`);
}
const dentro = new Set();
for (const fila = [...comuns]; fila.length;) for (const g of usa.get(fila.pop())) if (!dela.has(g) && !comuns.has(g) && !dentro.has(g)) { dentro.add(g); fila.push(g); }
const telas = [...dentro].filter(g => g.endsWith('.tsx')).sort();
console.log(`\nDENTRO DAS COMPARTILHADAS (${telas.length}):`);
for (const g of telas) console.log('  ' + g);
