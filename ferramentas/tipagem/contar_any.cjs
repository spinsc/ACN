// Conta o `any` EXPLÍCITO do código (palavra `any` usada como tipo), arquivo por arquivo, lendo a árvore do TypeScript
// (não conta `any` em comentário nem em texto). É só um RELATÓRIO de andamento, não uma trava: o `any` explícito foi o
// atalho da etapa 4 (PLANO_TIPAGEM.md) e a etapa 5 o troca por tipo de verdade, aos poucos (30/11/2026: 9.146 no início).
//
// uso (da raiz do projeto):
//   node ferramentas/tipagem/contar_any.cjs            total e os 25 arquivos com mais `any`
//   node ferramentas/tipagem/contar_any.cjs --todos    todos os arquivos
//   node ferramentas/tipagem/contar_any.cjs --por-nome os nomes de variável/propriedade/parâmetro mais anotados com `any`
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const raiz = path.resolve(__dirname, '..', '..', 'src');
function listar(d) {
  return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory()
    ? (e.name === 'assets' ? [] : listar(path.join(d, e.name)))
    : [path.join(d, e.name)]);
}

const porArquivo = new Map();
const porNome = new Map();
for (const f of listar(raiz)) {
  if (!/\.(ts|tsx)$/.test(f) || /\.d\.ts$/.test(f)) continue;
  const texto = fs.readFileSync(f, 'utf8');
  const sf = ts.createSourceFile(f, texto, ts.ScriptTarget.ES2022, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  let n = 0;
  const visita = (no) => {
    if (no.kind === ts.SyntaxKind.AnyKeyword) {
      n++;
      // o nome a quem o `any` foi posto (parâmetro, variável, propriedade), para saber o que atacar primeiro
      const pai = no.parent;
      const nome = pai && pai.name && pai.name.getText ? pai.name.getText(sf) : null;
      const chave = nome && /^[A-Za-z_$][\w$]*$/.test(nome) ? nome : '(sem nome: Record, any[], Promise<any>…)';
      porNome.set(chave, (porNome.get(chave) || 0) + 1);
    }
    ts.forEachChild(no, visita);
  };
  visita(sf);
  if (n) porArquivo.set(path.relative(path.resolve(raiz, '..'), f).replace(/\\/g, '/'), n);
}

const total = [...porArquivo.values()].reduce((s, n) => s + n, 0);
if (process.argv.includes('--por-nome')) {
  [...porNome.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40).forEach(([nome, n]) => console.log(String(n).padStart(5), nome));
} else {
  const linhas = [...porArquivo.entries()].sort((a, b) => b[1] - a[1]);
  (process.argv.includes('--todos') ? linhas : linhas.slice(0, 25)).forEach(([a, n]) => console.log(String(n).padStart(5), a));
}
console.log(`\n${total} \`any\` explícito(s) em ${porArquivo.size} arquivo(s).`);
