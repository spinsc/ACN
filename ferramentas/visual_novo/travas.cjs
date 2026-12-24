// Travas antes de publicar uma tela do visual novo. Só lê. Compara HEAD com origin/main (rode git fetch antes).
//   node ferramentas/visual_novo/travas.cjs               saída 0 = pode; 1 = NÃO publica; 6 = há diferença a explicar
//   node ferramentas/visual_novo/travas.cjs --explicadas  depois de cada diferença da lista estar explicada no inventário
const { execFileSync } = require('child_process');
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 256e6, stdio: ['ignore', 'pipe', 'inherit'] });
const linhas = t => t.split('\n').filter(Boolean);
const barra = [];

// 1. só commit deste plano (o git intitula a volta `Revert "…"` e a volta da volta `Reapply "…"`)
const DO_PLANO = /^((Revert|Reapply) ")*Visual novo/;
for (const t of linhas(git('log', '--no-merges', '--format=%s', 'origin/main..HEAD'))) if (!DO_PLANO.test(t)) barra.push(`commit de outra frente: ${t}`);
if (!linhas(git('log', '--format=%h', 'origin/main..HEAD')).length) barra.push('não há nada a publicar');
if (linhas(git('status', '--porcelain')).length) barra.push('há arquivo sem commit nesta pasta');
try { for (const l of linhas(git('grep', '-nE', '^(<{7}|>{7}) ', 'HEAD')).slice(0, 5)) barra.push(`marca de conflito: ${l}`); } catch (e) { if (e.status !== 1) throw e; }

// 2. arquivos em que o plano não mexe sozinho
const PROIBIDOS = /^(supabase\/functions\/|\.github\/|\.githooks\/|\.claude\/settings|ferramentas\/hooks\/|ferramentas\/tipagem\/.*\.cjs$|package(-lock)?\.json$|src\/utils\/permissoes\.ts$|src\/supabaseClient\.ts$)/;
const mudados = linhas(git('diff', '--name-status', '--no-renames', 'origin/main...HEAD')).map(l => l.split('\t'));
for (const [tipo, f] of mudados) {
  if (PROIBIDOS.test(f)) barra.push(`arquivo fora do alcance do plano: ${f}`);
  // a volta atrás de uma tela leva junto o teste que ela tinha criado
  if (tipo === 'D' && /(__tests__|\/teste_|\/plantar_)/.test(f)
    && linhas(git('log', '--no-merges', '--no-renames', '--diff-filter=D', '--format=%s', 'origin/main..HEAD', '--', f)).some(t => !t.startsWith('Revert '))) barra.push(`teste apagado: ${f}`);
  // repositório público: imagem só dos manuais, que têm dado inventado
  if (tipo !== 'D' && /\.(png|jpe?g|webp|gif|pdf)$/i.test(f) && !f.startsWith('public/manuais/')) barra.push(`imagem fora dos manuais: ${f}`);
}

// 3. consultas, gravações e permissões, antes e depois
const conta = rev => {
  const m = new Map();
  let t = ''; try { t = git('grep', '-hoE', String.raw`\.(from|rpc|invoke)\('[^']+'|\.(insert|update|upsert|delete)\(|\.eq\('(status|status_geral|atualizado_em)'|umaVez\(|\b(pode|tem|eh)[A-Z][A-Za-z]+\(`, rev, '--', 'src'); } catch (e) { if (e.status !== 1) throw e; }
  for (const l of linhas(t)) m.set(l, (m.get(l) || 0) + 1);
  return m;
};
const antes = conta('origin/main'), depois = conta('HEAD');
const dif = [...new Set([...antes.keys(), ...depois.keys()])].filter(k => (antes.get(k) || 0) !== (depois.get(k) || 0)).sort();

for (const b of barra) console.log('NÃO PUBLICA: ' + b);
if (dif.length) console.log('\nConsultas, gravações e permissões que mudaram de quantidade (cada uma explicada no inventário):');
for (const k of dif) console.log(`  ${k}  antes ${antes.get(k) || 0}, depois ${depois.get(k) || 0}`);
if (barra.length) process.exit(1);
if (dif.length && !process.argv.includes('--explicadas')) process.exit(6);
console.log('travas ok');
