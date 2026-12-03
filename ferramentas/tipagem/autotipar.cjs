// autotipar.cjs — troca `any` explícito por tipo, conferindo cada troca com o compilador (LanguageService em memória).
// uso (da raiz do projeto): node autotipar.cjs [--seco] [--sem-anyok] arquivo1.tsx arquivo2.ts ...
// Só mexe em anotação de tipo. Cada troca só fica se o arquivo (e quem o importa) não ganha erro de tipo.
const ts = require(process.cwd() + '/node_modules/typescript');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const SECO = args.includes('--seco');
const SEM_ANYOK = args.includes('--sem-anyok');
const alvos = args.filter((a) => !a.startsWith('--')).map((a) => path.resolve(a).replace(/\\/g, '/'));

const cfgPath = path.resolve('tsconfig.app.json');
const cfg = ts.getParsedCommandLineOfConfigFile(cfgPath, {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: (d) => { throw new Error(ts.flattenDiagnosticMessageText(d.messageText, '\n')); } });
const nomes = cfg.fileNames.map((f) => f.replace(/\\/g, '/'));
const versoes = new Map();
const sobrepostos = new Map(); // arquivo -> texto
const lerDisco = (f) => ts.sys.readFile(f);
const host = {
  getScriptFileNames: () => nomes,
  getScriptVersion: (f) => String(versoes.get(f.replace(/\\/g, '/')) || 0),
  getScriptSnapshot: (f) => {
    const k = f.replace(/\\/g, '/');
    const t = sobrepostos.has(k) ? sobrepostos.get(k) : lerDisco(f);
    return t === undefined ? undefined : ts.ScriptSnapshot.fromString(t);
  },
  getCurrentDirectory: () => process.cwd(),
  getCompilationSettings: () => cfg.options,
  getDefaultLibFileName: (o) => ts.getDefaultLibFilePath(o),
  fileExists: ts.sys.fileExists, readFile: ts.sys.readFile, readDirectory: ts.sys.readDirectory,
  directoryExists: ts.sys.directoryExists, getDirectories: ts.sys.getDirectories,
};
const ls = ts.createLanguageService(host, ts.createDocumentRegistry());
let contadorVersao = 1;
function definir(f, texto) { sobrepostos.set(f, texto); versoes.set(f, ++contadorVersao); }
function limpar(f) { sobrepostos.delete(f); versoes.set(f, ++contadorVersao); }

// quem importa quem (para conferir também os arquivos que dependem do alvo)
const importadores = new Map();
for (const f of nomes) {
  if (!/\/src\//.test(f)) continue;
  const t = lerDisco(f) || '';
  const re = /from\s+['"](\.[^'"]+)['"]|import\(\s*['"](\.[^'"]+)['"]\s*\)/g;
  let m;
  while ((m = re.exec(t))) {
    const rel = m[1] || m[2];
    const base = path.resolve(path.dirname(f), rel).replace(/\\/g, '/');
    for (const ext of ['.ts', '.tsx', '/index.ts', '/index.tsx']) {
      const cand = base + ext;
      if (nomes.includes(cand)) { if (!importadores.has(cand)) importadores.set(cand, new Set()); importadores.get(cand).add(f); }
    }
  }
}

function erros(f) {
  return [...ls.getSyntacticDiagnostics(f), ...ls.getSemanticDiagnostics(f)];
}
const t0 = Date.now();

function sitiosDoArquivo(f, texto) {
  const sf = ts.createSourceFile(f, texto, ts.ScriptTarget.ES2022, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const linhas = texto.split(/\r?\n/);
  const sitios = [];
  const justificado = (no) => {
    const { line } = sf.getLineAndCharacterOfPosition(no.getStart(sf));
    return /any-ok/.test(linhas[line] || '') || /^\s*\/\/\s*any-ok/.test(linhas[line - 1] || '');
  };
  const ehPadraoDeBinding = (n) => n && (ts.isObjectBindingPattern(n) || ts.isArrayBindingPattern(n));
  const visita = (no) => {
    if (no.kind === ts.SyntaxKind.AnyKeyword && !justificado(no)) {
      const s = no.getStart(sf), e = no.getEnd();
      const p = no.parent;
      const cands = []; // cada candidato = lista de edições [{s,e,t}]
      const troca = (t) => [{ s, e, t }];
      let tipo = 'solto';
      if (p && ts.isAsExpression(p) && p.type === no) {
        tipo = 'as';
        const ini = p.expression.getEnd();
        cands.push([{ s: ini, e, t: '' }]);            // tira o cast
        cands.push(troca('Livre'));
        cands.push(troca('unknown'));
      } else if (p && ts.isTypeAssertionExpression && ts.isTypeAssertionExpression(p)) {
        tipo = 'asang';
        cands.push(troca('unknown'));
      } else if (p && ts.isCatchClause(p.parent || p) && ts.isVariableDeclaration(p) && p.parent && ts.isCatchClause(p.parent)) {
        tipo = 'catch';
        cands.push(troca('unknown'));
      } else if (p && ts.isParameter(p) && p.type === no) {
        tipo = ehPadraoDeBinding(p.name) ? 'param-padrao' : 'param';
        if (p.dotDotDotToken) { cands.push(troca('unknown')); }
        else if (tipo === 'param-padrao') { cands.push(troca('Livre')); cands.push(troca('unknown')); }
        else { cands.push(troca('unknown')); cands.push(troca('Livre')); cands.push(troca('string')); cands.push(troca('number')); cands.push(troca('boolean')); }
      } else if (p && ts.isArrayTypeNode(p)) {
        tipo = 'array';
        cands.push(troca('Livre')); cands.push(troca('string')); cands.push(troca('number')); cands.push(troca('unknown'));
      } else if (p && ts.isTypeReferenceNode(p) && /^(useState|Array|Promise|Record|Set|Map|Partial|ReadonlyArray)$/.test(p.typeName.getText(sf))) {
        const nome = p.typeName.getText(sf);
        tipo = nome === 'useState' ? 'useState' : 'generico';
        // useState<any>(arg): olha o argumento inicial
        const chamada = p.parent && ts.isCallExpression(p.parent) ? p.parent : null;
        if (nome === 'useState' || (p.parent && ts.isCallExpression(p.parent))) {
          const call = ts.isCallExpression(p.parent) ? p.parent : null;
          tipo = 'useState';
          const arg = call && call.arguments[0];
          if (arg && arg.kind === ts.SyntaxKind.NullKeyword) {
            cands.push(troca('Livre | null'));
            cands.push([{ s, e, t: 'Livre' }, { s: arg.getStart(sf), e: arg.getEnd(), t: 'null!' }]);
          } else if (arg && ts.isStringLiteral(arg)) { cands.push(troca('string')); cands.push(troca('Livre')); }
          else if (arg && (ts.isNumericLiteral(arg))) { cands.push(troca('number')); cands.push(troca('Livre')); }
          else if (arg && (arg.kind === ts.SyntaxKind.TrueKeyword || arg.kind === ts.SyntaxKind.FalseKeyword)) { cands.push(troca('boolean')); cands.push(troca('Livre')); }
          else if (arg && ts.isArrayLiteralExpression(arg)) { cands.push(troca('Livre[]')); }
          else { cands.push(troca('Livre')); cands.push(troca('unknown')); }
        } else {
          cands.push(troca('Livre')); cands.push(troca('string')); cands.push(troca('number')); cands.push(troca('unknown'));
        }
      } else if (p && ts.isUnionTypeNode(p)) {
        tipo = 'uniao';
        cands.push(troca('Livre')); cands.push(troca('unknown'));
      } else if (p && (ts.isPropertySignature(p) || ts.isVariableDeclaration(p) || ts.isPropertyDeclaration(p)) && p.type === no) {
        tipo = 'propriedade';
        cands.push(troca('unknown')); cands.push(troca('Livre')); cands.push(troca('string')); cands.push(troca('number')); cands.push(troca('boolean'));
      } else {
        cands.push(troca('Livre')); cands.push(troca('unknown')); cands.push(troca('string')); cands.push(troca('number'));
      }
      sitios.push({ s, e, tipo, cands, linha: sf.getLineAndCharacterOfPosition(s).line + 1 });
    }
    ts.forEachChild(no, visita);
  };
  visita(sf);
  return sitios;
}

function montar(original, sitios, escolha) {
  const edicoes = [];
  sitios.forEach((si, i) => { const c = escolha.get(i); if (c !== undefined && si.cands[c]) edicoes.push(...si.cands[c]); });
  edicoes.sort((a, b) => b.s - a.s);
  let t = original;
  let ultimo = Infinity;
  for (const ed of edicoes) {
    if (ed.e > ultimo) return null; // sobreposição
    t = t.slice(0, ed.s) + ed.t + t.slice(ed.e);
    ultimo = ed.s;
  }
  return t;
}

const ehTipoSolto = (txt) => /\bLivre\b/.test(txt);
function garantirImportLivre(texto, f) {
  if (!/\bLivre\b/.test(texto)) return texto;
  // já existe `Livre` importado ou declarado?
  if (/import\s+(type\s+)?\{[^}]*\bLivre\b[^}]*\}\s+from/.test(texto)) return texto;
  if (/(interface|type|class)\s+Livre\b/.test(texto)) return texto;
  const eol = texto.includes('\r\n') ? '\r\n' : '\n';
  const rel = path.relative(path.dirname(f), path.resolve('src/LivreTipos')).replace(/\\/g, '/');
  const caminho = rel.startsWith('.') ? rel : './' + rel;
  const linha = `import type { Livre } from '${caminho}';`;
  // depois do último import de topo
  const sf = ts.createSourceFile(f, texto, ts.ScriptTarget.ES2022, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  let fim = -1;
  for (const st of sf.statements) if (ts.isImportDeclaration(st)) fim = st.getEnd();
  if (fim < 0) return linha + eol + texto;
  return texto.slice(0, fim) + eol + linha + texto.slice(fim);
}

function processar(f, comDep) {
  const original = lerDisco(f);
  const sitios = sitiosDoArquivo(f, original);
  if (!sitios.length) return { f, total: 0, trocados: 0, sobrou: 0, log: [] };
  const base = erros(f).length;
  const todosDep = [...(importadores.get(f) || [])];
  const dependentes = comDep ? todosDep : [];
  const baseDep = new Map(todosDep.map((d) => [d, erros(d).length]));
  const escolha = new Map(); // indice -> candidato aceito
  const checks = { n: 0 };
  const passa = (tentativa) => {
    const t = montar(original, sitios, tentativa);
    if (t === null) return false;
    definir(f, garantirImportLivre(t, f));
    checks.n++;
    if (erros(f).length > base) return false;
    for (const d of dependentes) if (erros(d).length > baseDep.get(d)) return false;
    return true;
  };
  const maxNivel = Math.max(...sitios.map((s) => s.cands.length));
  for (let nivel = 0; nivel < maxNivel; nivel++) {
    const pendentes = sitios.map((s, i) => i).filter((i) => !escolha.has(i) && sitios[i].cands.length > nivel);
    const aceitar = (grupo) => {
      if (!grupo.length) return;
      const tent = new Map(escolha); grupo.forEach((i) => tent.set(i, nivel));
      if (passa(tent)) { grupo.forEach((i) => escolha.set(i, nivel)); return; }
      if (grupo.length === 1) return;
      const meio = grupo.length >> 1;
      aceitar(grupo.slice(0, meio)); aceitar(grupo.slice(meio));
    };
    aceitar(pendentes);
  }
  // resultado final
  let final = montar(original, sitios, escolha);
  final = garantirImportLivre(final, f);
  definir(f, final);
  const ok = erros(f).length <= base && todosDep.every((d) => erros(d).length <= baseDep.get(d));
  if (!ok) { definir(f, original); return { f, total: sitios.length, trocados: 0, sobrou: sitios.length, log: ['ERRO: resultado final não fechou, voltei ao original'] }; }
  const sobrou = sitios.filter((_, i) => !escolha.has(i));
  return { f, total: sitios.length, trocados: escolha.size, sobrou: sobrou.length, restantes: sobrou, final, original, checks: checks.n };
}

const relat = [];
for (const f of alvos) {
  const t1 = Date.now();
  let r;
  try { r = processar(f, false); if (r.log && r.log.length && (importadores.get(f) || new Set()).size) { console.log('  refazendo com conferência dos importadores: ' + path.basename(f)); limpar(f); r = processar(f, true); } } catch (e) { console.log('FALHA em ' + f + ': ' + e.message); limpar(f); continue; }
  console.log(`${path.relative(process.cwd(), f)}: ${r.total} any, ${r.trocados} trocados, ${r.sobrou} sobraram (${r.checks || 0} conferências, ${((Date.now() - t1) / 1000).toFixed(1)} s)`);
  if (r.restantes) for (const s of r.restantes.slice(0, 80)) console.log(`    sobrou linha ${s.linha} [${s.tipo}]`);
  if (!SECO && r.final) fs.writeFileSync(f, r.final);
  relat.push(r);
  // deixa o arquivo na versão final para os próximos
  if (!SECO && r.final) { sobrepostos.delete(f); versoes.set(f, ++contadorVersao); }
}
console.log(`pronto em ${((Date.now() - t0) / 1000).toFixed(0)} s: ${relat.reduce((s, r) => s + r.trocados, 0)} trocados de ${relat.reduce((s, r) => s + r.total, 0)}`);
