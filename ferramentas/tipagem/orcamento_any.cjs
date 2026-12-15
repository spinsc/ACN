// Trava do `any` explícito (PLANO_TIPAGEM.md, etapa 5, leva 18, 30/11/2026).
//
// O `any` é o atalho que fecha o `tsc` sem dizer o que é o dado. Ficaram milhares dele em props de componente e em
// objetos de formulário, e trocar cada um por tipo de domínio é decisão de quem conhece a tela. Para o número só poder
// BAIXAR (e ninguém acrescentar `any` novo sem querer), esta trava guarda, ARQUIVO POR ARQUIVO, quantos `any` explícitos
// existem (`orcamento_any.json`), do mesmo jeito que o orçamento de erros de tipo:
//   - arquivo com MAIS `any` que o orçamento  = falha (a contagem nunca sobe);
//   - arquivo que NÃO está no orçamento       = orçamento zero: arquivo novo nasce sem `any`;
//   - arquivo com MENOS `any` que o orçamento = falha pedindo para regravar (o orçamento tem de contar a verdade).
// O que é `any` de propósito (tabela escolhida em tempo de execução, objeto montado em tempo de execução, biblioteca sem tipo)
// leva o comentário `// any-ok: <motivo>` na MESMA linha ou na linha de cima e NÃO conta: o motivo fica escrito ao lado.
// Os arquivos gerados em `src/banco/` ficam de fora (as colunas jsonb viram `any` de propósito, ver `jsonComoAny`).
//
// uso (da raiz do projeto):
//   node ferramentas/tipagem/orcamento_any.cjs            confere
//   node ferramentas/tipagem/orcamento_any.cjs --gravar   regrava o orçamento com o estado atual; RECUSA se algum arquivo subiu ou se entrou arquivo novo com `any`
//   node ferramentas/tipagem/orcamento_any.cjs --lista    os arquivos com mais `any` (para escolher o próximo a tipar)
const fs = require('fs');
const path = require('path');
const ts = require('typescript');
const { criarEscopo } = require('./escopo_git.cjs');

const raiz = path.resolve(__dirname, '..', '..');
const src = path.join(raiz, 'src');
const arquivoOrcamento = path.join(__dirname, 'orcamento_any.json');
const args = process.argv.slice(2);
const escopo = criarEscopo(raiz);   // 15/12/2026: só o que o git enxerga (ver escopo_git.cjs)

function listar(d) {
  return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory()
    ? (e.name === 'assets' || e.name === 'banco' ? [] : listar(path.join(d, e.name)))
    : [path.join(d, e.name)]);
}

const contagem = new Map();
for (const f of listar(src)) {
  if (!/\.(ts|tsx)$/.test(f) || /\.d\.ts$/.test(f)) continue;
  if (!escopo.noEscopo(path.relative(raiz, f))) continue;
  const texto = fs.readFileSync(f, 'utf8');
  const linhas = texto.split(/\r?\n/);
  const sf = ts.createSourceFile(f, texto, ts.ScriptTarget.ES2022, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  let n = 0;
  const visita = (no) => {
    if (no.kind === ts.SyntaxKind.AnyKeyword) {
      const { line } = sf.getLineAndCharacterOfPosition(no.getStart(sf));
      const justificado = /any-ok/.test(linhas[line] || '') || /^\s*\/\/\s*any-ok/.test(linhas[line - 1] || '');
      if (!justificado) n++;
    }
    ts.forEachChild(no, visita);
  };
  visita(sf);
  if (n) contagem.set(path.relative(raiz, f).replace(/\\/g, '/'), n);
}

const orcamento = fs.existsSync(arquivoOrcamento) ? JSON.parse(fs.readFileSync(arquivoOrcamento, 'utf8')) : {};
const total = [...contagem.values()].reduce((s, n) => s + n, 0);

if (args.includes('--lista')) {
  [...contagem.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 40).forEach(([a, n]) => console.log(String(n).padStart(5), a));
  console.log(`\n${contagem.size} arquivo(s) com \`any\` explícito, ${total} no total.`);
  process.exit(0);
}

const subiu = [], novos = [], baixou = [];
for (const [arq, n] of contagem) {
  const b = orcamento[arq];
  if (b === undefined) novos.push(`${arq}: ${n} \`any\` (arquivo novo tem de nascer sem \`any\`)`);
  else if (n > b) subiu.push(`${arq}: ${n} \`any\`, o orçamento é ${b}`);
}
for (const [arq, b] of Object.entries(orcamento)) {
  const n = contagem.get(arq) || 0;
  if (n < b) baixou.push(`${arq}: ${n} \`any\`, o orçamento ainda diz ${b}`);
}

if (args.includes('--gravar')) {
  const primeira = !fs.existsSync(arquivoOrcamento);
  if (!primeira && (subiu.length || novos.length)) {
    console.error('RECUSADO: o orçamento de `any` só baixa. Primeiro conserte:'); [...subiu, ...novos].forEach((l) => console.error('  ' + l)); process.exit(1);
  }
  const novo = {};
  for (const arq of [...contagem.keys()].sort()) novo[arq] = contagem.get(arq);
  fs.writeFileSync(arquivoOrcamento, JSON.stringify(novo, null, 2) + '\n');
  console.log(`Orçamento de \`any\` gravado: ${Object.keys(novo).length} arquivo(s), ${total} no total.`);
  process.exit(0);
}

if (subiu.length || novos.length) {
  console.error('FALHA: o `any` explícito subiu (o orçamento só baixa; arquivo novo nasce sem `any`):');
  [...subiu, ...novos].forEach((l) => console.error('  ' + l));
  console.error('Dê o tipo do dado (o registro, `unknown` + conferência, `Record<string, unknown>`…). Se o `any` é de propósito, escreva `// any-ok: <motivo>` na mesma linha ou na de cima.');
  process.exit(1);
}
if (baixou.length) {
  console.error('FALHA: o `any` baixou e o orçamento não acompanhou (ele tem de contar a verdade). Rode: node ferramentas/tipagem/orcamento_any.cjs --gravar');
  baixou.forEach((l) => console.error('  ' + l));
  process.exit(1);
}
console.log(`Orçamento de \`any\` conferido: ${contagem.size} arquivo(s) com \`any\` explícito (${total} no total), nenhum acima do orçamento.`);
