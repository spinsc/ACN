// Defeitos plantados da 13b (15/12/2026): troca UMA cor de token do escuro por vez no design.css, roda teste_escuro_tokens.cjs e confere que o teste PEGA (sai com erro).
// Restaura o arquivo no fim, aconteça o que acontecer. Precisa do servidor de desenvolvimento de pé (o vite recarrega o CSS sozinho).
//   BASE=http://localhost:5173/ACN/ SEM_BANCO=1 NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/plantar_defeitos_escuro_tokens.cjs
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const arq = path.join(__dirname, '..', '..', 'src', 'design.css');
const original = fs.readFileSync(arq, 'utf8');
const DEFEITOS = [
  ['verde do escuro de volta ao antigo (#3fb56a)', '  --acn-ok: #4cc276;', '  --acn-ok: #3fb56a;'],
  ['vermelho do escuro de volta ao antigo (#f06a5f)', '  --acn-bad: #f47a70;', '  --acn-bad: #f06a5f;'],
  ['azul do escuro de volta ao antigo (#6b9be6)', '  --acn-info: #79a6ec;', '  --acn-info: #6b9be6;'],
  ['letra do evento do Calendário branca também no escuro', '  --acn-on-f: #0f172a;', '  --acn-on-f: #ffffff;'],
  ['roxo do escuro igual ao do claro', '  --acn-violet: #a78bfa;', '  --acn-violet: #7c3aed;'],
  ['link da análise com o azul escrito à mão', '.acn-ats-link { color: var(--acn-info);', '.acn-ats-link { color: #2563eb;'],
  ['setor da pendência com o roxo escrito à mão', '.acn-pnd-setor { font-weight: 800; color: var(--acn-violet); }', '.acn-pnd-setor { font-weight: 800; color: #7c3aed; }'],
  ['evento do Calendário com a letra branca escrita à mão', 'background: var(--acn-f); color: var(--acn-on-f); font-size: 11px; line-height: 1.45;', 'background: var(--acn-f); color: #fff; font-size: 11px; line-height: 1.45;'],
];
let pegos = 0;
try {
  for (const [nome, de, para] of DEFEITOS) {
    if (original.split(de).length !== 2) { console.log('ERRO   o trecho não aparece uma vez só: ' + nome); continue; }
    fs.writeFileSync(arq, original.replace(de, () => para));
    await_(1200);
    const r = spawnSync(process.execPath, [path.join(__dirname, 'teste_escuro_tokens.cjs')], { env: process.env, encoding: 'utf8', timeout: 170000 });
    const pegou = r.status !== 0;
    if (pegou) pegos++;
    console.log((pegou ? 'pego   ' : 'ESCAPOU ') + nome);
  }
} finally { fs.writeFileSync(arq, original); }
console.log(`\n${pegos} de ${DEFEITOS.length} defeitos pegos`);
process.exit(pegos === DEFEITOS.length ? 0 : 1);
function await_(ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); }
