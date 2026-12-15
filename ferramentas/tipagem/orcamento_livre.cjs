// Trava do tipo `Livre` (pedido do usuário em 14/12/2026: "corrigir isso conforme formos mexendo nas telas").
//
// `Livre` é o registro de chave aberta (`[campo: string]: any`): fecha o `tsc` sem dizer o que é o dado, e um nome de
// coluna errado passa. A limpeza dos `any` explícitos deixou milhares deles. Trocar todos de uma vez não vale a pena;
// a regra é trocar o da parte que se mexe (ver CLAUDE.md, "Como escrever o código"). Esta trava garante que o número
// só BAIXA, arquivo por arquivo (`orcamento_livre.json`):
//   - arquivo com MAIS `Livre` que o orçamento  = falha;
//   - arquivo que NÃO está no orçamento          = orçamento zero: arquivo novo nasce sem `Livre`;
//   - arquivo com MENOS `Livre` que o orçamento  = falha pedindo para regravar (o orçamento tem de contar a verdade).
// O que é aberto de propósito leva `// livre-ok: <motivo>` na MESMA linha ou na linha de cima e não conta.
// Só conta o `Livre` de chave aberta com `any`: o `type Livre = Record<string, unknown>` declarado no próprio arquivo
// obriga a conferir antes de usar e fica de fora. `src/banco/` (gerado) também.
//
// uso (da raiz do projeto):
//   node ferramentas/tipagem/orcamento_livre.cjs                             confere
//   node ferramentas/tipagem/orcamento_livre.cjs --gravar                    regrava depois de baixar (recusa subir)
//   node ferramentas/tipagem/orcamento_livre.cjs --gravar --mudou-de-lugar   código que passou de um arquivo a outro:
//                                                                            aceita subir num arquivo se o TOTAL não subiu
//   node ferramentas/tipagem/orcamento_livre.cjs --lista                     os arquivos com mais `Livre`
const fs = require('fs');
const path = require('path');
const ts = require('typescript');
const { criarEscopo } = require('./escopo_git.cjs');

const raiz = path.resolve(__dirname, '..', '..');
const src = path.join(raiz, 'src');
const arquivoOrcamento = path.join(__dirname, 'orcamento_livre.json');
const args = process.argv.slice(2);
const escopo = criarEscopo(raiz);   // 15/12/2026: só o que o git enxerga (ver escopo_git.cjs)

function listar(d) {
  return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory()
    ? (e.name === 'assets' || e.name === 'banco' ? [] : listar(path.join(d, e.name)))
    : [path.join(d, e.name)]);
}

// Os nomes que valem como `Livre` neste arquivo (o próprio e um apelido de importação); nenhum se o arquivo
// declara o seu `Livre` de valores `unknown`.
function nomesAbertos(sf) {
  const nomes = new Set(['Livre']);
  for (const no of sf.statements) {
    if (ts.isTypeAliasDeclaration(no) && no.name.text === 'Livre' && /\bunknown\b/.test(no.type.getText(sf))) return new Set();
    const ligacoes = ts.isImportDeclaration(no) && no.importClause && no.importClause.namedBindings;
    if (ligacoes && ts.isNamedImports(ligacoes)) {
      for (const e of ligacoes.elements) if ((e.propertyName || e.name).text === 'Livre') nomes.add(e.name.text);
    }
  }
  return nomes;
}

const contagem = new Map();
for (const f of listar(src)) {
  if (!/\.(ts|tsx)$/.test(f) || /\.d\.ts$/.test(f)) continue;
  if (!escopo.noEscopo(path.relative(raiz, f))) continue;
  const texto = fs.readFileSync(f, 'utf8');
  const linhas = texto.split(/\r?\n/);
  const sf = ts.createSourceFile(f, texto, ts.ScriptTarget.ES2022, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const nomes = nomesAbertos(sf);
  let n = 0;
  const visita = (no) => {
    const nome = ts.isTypeReferenceNode(no) ? no.typeName
      : ts.isExpressionWithTypeArguments(no) ? no.expression : null;
    if (nome && ts.isIdentifier(nome) && nomes.has(nome.text)) {
      const { line } = sf.getLineAndCharacterOfPosition(no.getStart(sf));
      const justificado = /livre-ok/.test(linhas[line] || '') || /^\s*\/\/\s*livre-ok/.test(linhas[line - 1] || '');
      if (!justificado) n++;
    }
    ts.forEachChild(no, visita);
  };
  visita(sf);
  if (n) contagem.set(path.relative(raiz, f).replace(/\\/g, '/'), n);
}

const orcamento = fs.existsSync(arquivoOrcamento) ? JSON.parse(fs.readFileSync(arquivoOrcamento, 'utf8')) : {};
const soma = (valores) => [...valores].reduce((s, n) => s + n, 0);
const total = soma(contagem.values());

if (args.includes('--lista')) {
  [...contagem.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 40).forEach(([a, n]) => console.log(String(n).padStart(5), a));
  console.log(`\n${contagem.size} arquivo(s) com \`Livre\`, ${total} no total.`);
  process.exit(0);
}

const subiu = [], baixou = [];
for (const [arq, n] of contagem) {
  const b = orcamento[arq];
  if (b === undefined) subiu.push(`${arq}: ${n} \`Livre\` (arquivo novo tem de nascer sem \`Livre\`)`);
  else if (n > b) subiu.push(`${arq}: ${n} \`Livre\`, o orçamento é ${b}`);
}
for (const [arq, b] of Object.entries(orcamento)) {
  const n = contagem.get(arq) || 0;
  if (n < b) baixou.push(`${arq}: ${n} \`Livre\`, o orçamento ainda diz ${b}`);
}

if (args.includes('--gravar')) {
  const primeira = !fs.existsSync(arquivoOrcamento);
  const mudouDeLugar = args.includes('--mudou-de-lugar') && total <= soma(Object.values(orcamento));
  if (!primeira && subiu.length && !mudouDeLugar) {
    console.error('RECUSADO: o orçamento de `Livre` só baixa. Primeiro conserte:'); subiu.forEach((l) => console.error('  ' + l)); process.exit(1);
  }
  const novo = {};
  for (const arq of [...contagem.keys()].sort()) novo[arq] = contagem.get(arq);
  fs.writeFileSync(arquivoOrcamento, JSON.stringify(novo, null, 2) + '\n');
  console.log(`Orçamento de \`Livre\` gravado: ${Object.keys(novo).length} arquivo(s), ${total} no total.`);
  process.exit(0);
}

if (subiu.length) {
  console.error('FALHA: o tipo `Livre` subiu (o orçamento só baixa; arquivo novo nasce sem `Livre`):');
  subiu.forEach((l) => console.error('  ' + l));
  console.error('Dê o tipo do dado (o registro do banco, o tipo de domínio…). Se é aberto de propósito, escreva `// livre-ok: <motivo>` na mesma linha ou na de cima.');
  console.error('Se o código só mudou de arquivo: node ferramentas/tipagem/orcamento_livre.cjs --gravar --mudou-de-lugar');
  process.exit(1);
}
if (baixou.length) {
  console.error('FALHA: o `Livre` baixou e o orçamento não acompanhou (ele tem de contar a verdade). Rode: node ferramentas/tipagem/orcamento_livre.cjs --gravar');
  baixou.forEach((l) => console.error('  ' + l));
  process.exit(1);
}
console.log(`Orçamento de \`Livre\` conferido: ${contagem.size} arquivo(s) (${total} no total), nenhum acima do orçamento.`);
