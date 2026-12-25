// Trava do orçamento de tipos (PLANO_TIPAGEM.md, etapa 4, 27/11/2026; etapa 5 em 30/11/2026: agora também `strictNullChecks`).
//
// O `tsc` não tem "estrito só nestes arquivos". Então roda-se o `tsc` UMA vez com o tsconfig.estrito.json (o mesmo do app + `noImplicitAny`)
// e confere-se, ARQUIVO POR ARQUIVO, quantos erros de "tipo implícito" (TS7xxx: parâmetro sem tipo, desestruturação sem tipo, acesso por chave
// de texto...) ele tem contra o orçamento guardado em orcamento_erros.json:
//   - TODO erro de tipo do tsc conta no arquivo (esta trava substitui o typecheck: não precisa rodar os dois);
//   - arquivo com MAIS erros que o orçamento                     = falha (a dívida nunca sobe);
//   - arquivo que NÃO está no orçamento                          = orçamento zero: arquivo novo já nasce estrito;
//   - arquivo com MENOS erros que o orçamento                    = falha pedindo para regravar (o orçamento tem de contar a verdade, senão a dívida
//     poderia voltar ao número antigo sem ninguém ver).
//
// uso (da raiz do projeto):
//   node ferramentas/tipagem/orcamento_erros.cjs                 confere
//   node ferramentas/tipagem/orcamento_erros.cjs --gravar        regrava o orçamento com o estado atual; RECUSA se algum arquivo subiu ou se entrou arquivo novo com dívida
//   node ferramentas/tipagem/orcamento_erros.cjs --saida x.txt   usa a saída do `tsc` já guardada em x.txt (não roda o `tsc`; para repetir a conta sem esperar)
//   node ferramentas/tipagem/orcamento_erros.cjs --lista         mostra os arquivos com dívida, do menor para o maior, e o que cada código quer dizer
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { criarEscopo } = require('./escopo_git.cjs');

const raiz = path.resolve(__dirname, '..', '..');
const arquivoOrcamento = path.join(__dirname, 'orcamento_erros.json');
const args = process.argv.slice(2);
const escopo = criarEscopo(raiz);   // 15/12/2026: erro de arquivo que o git não enxerga (rascunho local ignorado) não conta; ver escopo_git.cjs
const pegar = (nome) => { const i = args.indexOf(nome); return i >= 0 ? args[i + 1] : null; };

function saidaDoTsc() {
  const guardada = pegar('--saida');
  if (guardada) return fs.readFileSync(guardada, 'utf8');
  // o TypeScript é procurado a partir da raiz PARA CIMA: numa cópia de trabalho (.claude/worktrees) ele está na pasta principal (14/12/2026: com o caminho fixo o tsc não rodava
  // ali e a conferência respondia "0 erros"; o erro só apareceu no servidor, depois do push)
  const tsc = path.join(path.dirname(require.resolve('typescript/package.json', { paths: [raiz] })), 'bin', 'tsc');
  // 25/12/2026: o tsc do projeto passou a gastar ~2,3 GB; o limite padrão do Node (~2,2 GB aqui) estourava conforme a máquina e a conferência parava com "o tsc não terminou"
  const r = spawnSync(process.execPath, ['--max-old-space-size=4096', tsc, '--noEmit', '-p', 'tsconfig.estrito.json', '--pretty', 'false'], { cwd: raiz, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.error) { console.error('Não consegui rodar o tsc:', r.error.message); process.exit(2); }
  const saida = (r.stdout || '') + (r.stderr || '');
  // o tsc que falha sem apontar linha de arquivo não pode valer como "sem erro"
  if (r.status !== 0 && !/\): error TS\d+:/.test(saida)) { console.error('FALHA: o tsc não terminou a conferência:\n' + saida.slice(0, 2000)); process.exit(2); }
  return saida;
}

// "src/Arquivo.tsx(12,5): error TS7006: ..." — as linhas seguintes de uma mensagem começam com espaço e não contam
const LINHA = /^([^\s(][^(]*)\((\d+),(\d+)\): error (TS\d+): (.*)$/;
const contagem = new Map();      // arquivo → erros de tipo implícito
const outros = [];               // erros de outro tipo (typecheck comum)
for (const l of saidaDoTsc().split(/\r?\n/)) {
  const m = LINHA.exec(l);
  if (!m) continue;
  const arq = m[1].replace(/\\/g, '/');
  if (!escopo.noEscopo(arq)) continue;
  // desde 30/11/2026 (etapa 5) o tsc roda com noImplicitAny E strictNullChecks e TODO erro conta no orçamento do arquivo (nenhum é "de outro tipo"):
  // a dívida de nulos (`useState(null)`, `x.prop` de algo que pode ser nulo) só baixa, e arquivo novo nasce com zero erro de qualquer tipo
  contagem.set(arq, (contagem.get(arq) || 0) + 1);
}

const orcamento = fs.existsSync(arquivoOrcamento) ? JSON.parse(fs.readFileSync(arquivoOrcamento, 'utf8')) : {};

if (args.includes('--lista')) {
  [...contagem.entries()].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])).forEach(([a, n]) => console.log(String(n).padStart(5), a));
  console.log(`\n${contagem.size} arquivo(s) com dívida, ${[...contagem.values()].reduce((s, n) => s + n, 0)} erro(s) no total.`);
  process.exit(0);
}

if (outros.length) {
  console.error('FALHA: o tsc achou ' + outros.length + ' erro(s) que não são de "tipo implícito" (é o typecheck de sempre; conserte antes):');
  outros.slice(0, 25).forEach(l => console.error('  ' + l.slice(0, 220)));
  if (outros.length > 25) console.error(`  … e mais ${outros.length - 25}.`);
  process.exit(1);
}

const subiu = [], novos = [], baixou = [];
for (const [arq, n] of contagem) {
  const b = orcamento[arq];
  if (b === undefined) novos.push(`${arq}: ${n} (não está no orçamento: arquivo novo tem de nascer sem dívida)`);
  else if (n > b) subiu.push(`${arq}: ${n} erro(s), o orçamento é ${b}`);
}
for (const [arq, b] of Object.entries(orcamento)) {
  const n = contagem.get(arq) || 0;
  if (n < b) baixou.push(`${arq}: ${n} erro(s), o orçamento ainda diz ${b}`);
}

if (args.includes('--gravar')) {
  // a primeira gravação (o arquivo do orçamento ainda não existe) fixa a linha de base; depois disso o orçamento só baixa
  const primeira = !fs.existsSync(arquivoOrcamento);
  if (!primeira && (subiu.length || novos.length)) {
    console.error('RECUSADO: o orçamento só baixa. Primeiro conserte:'); [...subiu, ...novos].forEach(l => console.error('  ' + l)); process.exit(1);
  }
  const novo = {};
  for (const arq of [...contagem.keys()].sort()) novo[arq] = contagem.get(arq);
  fs.writeFileSync(arquivoOrcamento, JSON.stringify(novo, null, 2) + '\n');
  const total = Object.values(novo).reduce((s, n) => s + n, 0);
  console.log(`Orçamento gravado: ${Object.keys(novo).length} arquivo(s) com dívida, ${total} erro(s) no total.`);
  process.exit(0);
}

if (subiu.length || novos.length) {
  console.error('FALHA: a dívida de tipo (implícito e nulos) subiu (o orçamento só baixa; arquivo novo nasce sem dívida):');
  [...subiu, ...novos].forEach(l => console.error('  ' + l));
  console.error('Dê tipo ao que o tsc aponta (rode com --lista para ver o quadro, ou `npx tsc --noEmit -p tsconfig.estrito.json` para ver cada linha).');
  process.exit(1);
}
if (baixou.length) {
  console.error('FALHA: a dívida baixou e o orçamento não acompanhou (ele tem de contar a verdade). Rode: node ferramentas/tipagem/orcamento_erros.cjs --gravar');
  baixou.forEach(l => console.error('  ' + l));
  process.exit(1);
}
const total = [...contagem.values()].reduce((s, n) => s + n, 0);
console.log(`Orçamento conferido: ${contagem.size} arquivo(s) com dívida de tipo (${total} erro(s)), nenhum acima do orçamento.`);
