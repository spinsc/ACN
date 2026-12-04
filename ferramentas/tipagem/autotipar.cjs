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

const POR_NOME = {
  servicos: ['ServicoDeTerceiro[]'], servico: ['ServicoDeTerceiro'], tipos: ['TipoDeServico[]'], tipo: ['TipoDeServico'],
  prestadores: ['PrestadorDeTerceiros[]'], prestador: ['PrestadorDeTerceiros'], ordem: ['OrdemDeServico'], ordens: ['OrdemDeServico[]'],
  opl: ['Opl', 'string'], op: ['Opl'], ops: ['Opl[]'], opls: ['Opl[]'],
  emitentes: ['FiscalEmitente[]'], emitente: ['FiscalEmitente'],
  funcionarios: ['Funcionario[]'], funcionario: ['Funcionario'],
  clientes: ['Cliente[]'], cliente: ['Cliente'], licitacao: ['Licitacao'], licitacoes: ['Licitacao[]'], formacao: ['Formacao'], formacoes: ['Formacao[]'], card: ['CardCrm'], cards: ['CardCrm[]'],
  pedido: ['PedidoCompra'], pedidos: ['PedidoCompra[]'],
  verValor: ['boolean'], verValores: ['boolean'], statusAtual: ['string'], setor: ['string'], hoje: ['string'], titulo: ['string'], rotulo: ['string'], status: ['string'], mes: ['string'], dia: ['string'], codigo: ['string'], nome: ['string'], descricao: ['string'], texto: ['string'], erro: ['string'], busca: ['string'],
  children: ['ReactNode'], style: ['CSSProperties'], className: ['string'],
  versao: ['number', 'string'], valor: ['string', 'number'], ativo: ['boolean'], pode: ['boolean'], podeEditar: ['boolean'], carregando: ['boolean'], salvando: ['boolean'],
  onClose: ['() => void'], onFechar: ['() => void'], aoFechar: ['() => void'], onSaved: ['() => void'], onMudou: ['() => void'], aoMudar: ['() => void'], aoSalvar: ['() => void'], onChange: ['(valor: string) => void'],
};
const MODULO_DO_TIPO = { ServicoDeTerceiro: 'TerceirosFluxo', MovimentoDoServico: 'TerceirosFluxo', TipoDeServico: 'TerceirosModelo', PrestadorDeTerceiros: 'TerceirosModelo', OrdemDeServico: 'TerceirosOrdens', Opl: 'OpTipo', FiscalEmitente: 'FiscalRegras', Funcionario: 'RhTipos', Cliente: 'DominioTipos', CardCrm: 'DominioTipos', Licitacao: 'DominioTipos', Formacao: 'DominioTipos', ItemCadastro: 'DominioTipos', PedidoCompra: 'PedidoCompraTipo', ReactNode: 'react', CSSProperties: 'react' };
const BARRA = String.fromCharCode(92);
(function carregarTiposDeDominio() {
  const arquivos = fs.readdirSync('src').filter((n) => /(Tipos?|Dominio)\.(ts|tsx)$/.test(n) || ['TerceirosFluxo.ts', 'TerceirosModelo.ts', 'TerceirosOrdens.ts', 'FiscalRegras.ts'].includes(n));
  const donos = new Map();
  for (const n of arquivos) {
    const txt = fs.readFileSync('src/' + n, 'utf8');
    for (const m of txt.matchAll(/export\s+(?:type|interface)\s+([A-Z]\w*)/g)) {
      const nome = m[1]; const modulo = n.replace(/\.(ts|tsx)$/, '');
      if (!donos.has(nome)) donos.set(nome, new Set()); donos.get(nome).add(modulo);
    }
  }
  for (const [nome, mods] of donos) if (mods.size === 1 && nome !== 'Livre' && !MODULO_DO_TIPO[nome]) MODULO_DO_TIPO[nome] = [...mods][0];
})();
function garantirImportsDeDominio(texto, f, nec) {
  const fp = path.resolve(f).split(BARRA).join('/');
  if (!nec) nec = new Set();
  for (const [nomeTipo, modulo] of Object.entries(MODULO_DO_TIPO)) {
    if (!nec.has(nomeTipo)) continue;
    if (!new RegExp(BARRA + 'b' + nomeTipo + BARRA + 'b').test(texto)) continue;
    if (new RegExp('import' + BARRA + 's+(type' + BARRA + 's+)?' + BARRA + '{[^}]*' + BARRA + 'b' + nomeTipo + BARRA + 'b[^}]*' + BARRA + '}' + BARRA + 's+from').test(texto)) continue;
    if (new RegExp('(interface|type|class|function|const|let|enum)' + BARRA + 's+' + nomeTipo + BARRA + 'b').test(texto)) continue;
    if (fp.endsWith('/src/' + modulo + '.ts') || fp.endsWith('/src/' + modulo + '.tsx')) continue;
    const eol0 = texto.includes('\r\n') ? '\r\n' : '\n';
    let caminho0;
    if (modulo === 'react') caminho0 = 'react';
    else { const rel0 = path.relative(path.dirname(f), path.resolve('src/' + modulo)).split(BARRA).join('/'); caminho0 = rel0.startsWith('.') ? rel0 : './' + rel0; }
    const sf0 = ts.createSourceFile(f, texto, ts.ScriptTarget.ES2022, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    let fim0 = -1; for (const st of sf0.statements) if (ts.isImportDeclaration(st)) fim0 = st.getEnd();
    const linha0 = 'import type { ' + nomeTipo + " } from '" + caminho0 + "';";
    texto = fim0 < 0 ? linha0 + eol0 + texto : texto.slice(0, fim0) + eol0 + linha0 + texto.slice(fim0);
  }
  return texto;
}
// ── inferência pelo uso: o que cada chamada (ou cada <Componente atributo={…}>) realmente passa ───────────────────────────
const LIB_PERMITIDA = new Set(['string', 'number', 'boolean', 'null', 'undefined', 'void', 'unknown', 'never', 'Livre', 'Array', 'Record', 'Set', 'Map', 'Date', 'Promise', 'File', 'Blob', 'Partial', 'Pick', 'Omit', 'ReactNode', 'HTMLElement', 'HTMLDivElement', 'HTMLInputElement', 'Error', 'Function', 'object', 'true', 'false']);
function noNaPosicao(sfX, pos) {
  let achado = null;
  (function v(n) { if (pos >= n.getStart(sfX) && pos < n.getEnd()) { achado = n; ts.forEachChild(n, v); } })(sfX);
  return achado;
}
function nomesPermitidosNoArquivo(texto) {
  const s = new Set(LIB_PERMITIDA);
  for (const k of Object.keys(MODULO_DO_TIPO)) s.add(k);
  for (const m of texto.matchAll(/import\s+(?:type\s+)?(?:(\w+)\s*,?\s*)?(?:\{([^}]*)\})?\s*from/g)) {
    if (m[1]) s.add(m[1]);
    if (m[2]) for (const x of m[2].split(',')) { const nm = x.trim().split(/\s+as\s+/).pop().replace(/^type\s+/, ''); if (nm) s.add(nm); }
  }
  for (const m of texto.matchAll(/(?:type|interface|class|enum)\s+(\w+)/g)) s.add(m[1]);
  return s;
}
function textoDoTipoValido(txt, texto) {
  if (!txt || txt.length > 110 || /\bany\b/.test(txt) || /import\(/.test(txt) || /\bnever\b/.test(txt)) return false;
  const perm = nomesPermitidosNoArquivo(texto);
  const semNomesDeParametro = txt.replace(/[A-Za-z_$][\w$]*\??(?=\s*:)/g, '');
  for (const id of semNomesDeParametro.match(/[A-Za-z_$][\w$]*/g) || []) { if (!perm.has(id)) return false; }
  return true;
}
// devolve { tipo, sempre } ou null. `achar` recebe o nó de uso (CallExpression ou JsxOpening/SelfClosing) e devolve a expressão passada, 'ausente' ou 'abortar'
const dbg = (n) => { if (process.env.DEPURAR) console.log("  inferencia nula no ponto", n); return null; };
function inferirDeUso(f, texto, posNome, achar) {
  const prog = ls.getProgram();
  const checker = prog.getTypeChecker();
  const refs = ls.getReferencesAtPosition(f, posNome) || [];
  const tipos = new Set(); let ausente = false; let usos = 0;
  for (const r of refs) {
    if (r.isDefinition) continue;
    const sfR = prog.getSourceFile(r.fileName.split(BARRA).join('/'));
    if (!sfR) return dbg(1);
    const n = noNaPosicao(sfR, r.textSpan.start);
    if (!n || !n.parent) return dbg(2);
    const par = n.parent;
    if (ts.isImportSpecifier(par) || ts.isImportClause(par) || ts.isExportSpecifier(par) || ts.isExportAssignment(par)) continue;
    if ((ts.isFunctionDeclaration(par) && par.name === n) || (ts.isVariableDeclaration(par) && par.name === n)) continue;
    let uso = null;
    if (ts.isCallExpression(par) && par.expression === n) uso = par;
    else if ((ts.isJsxOpeningElement(par) || ts.isJsxSelfClosingElement(par)) && par.tagName === n) uso = par;
    else if (ts.isJsxClosingElement(par)) continue;
    else { if (process.env.DEPURAR) console.log('  uso nao-chamada:', ts.SyntaxKind[par.kind], ts.SyntaxKind[n.kind], sfR.fileName.split('/').pop(), n.getText(sfR)); return dbg(3); }
    const r2 = achar(uso, checker);
    if (r2 === 'abortar') return dbg(4);
    usos++;
    if (r2 === 'ausente') { ausente = true; continue; }
    let t = checker.getTypeAtLocation(r2);
    if (t.flags & ts.TypeFlags.Any) return dbg(5);
    const base = checker.getBaseTypeOfLiteralType(t);
    const txt = checker.typeToString(base, undefined, ts.TypeFormatFlags.NoTruncation);
    for (const parte of txt.split(' | ')) tipos.add(parte);
  }
  if (!usos || !tipos.size) return dbg(6);
  const lista = [...tipos].filter((x) => x !== 'undefined');
  const temUndef = tipos.has('undefined');
  if (!lista.length) return dbg(7);
  let tipo = lista.join(' | ');
  if (lista.length > 1 && /=>/.test(tipo)) tipo = '(' + tipo + ')';
  if (lista.some((x) => x === 'boolean') && tipos.has('true')) { /* boolean já cobre */ }
  if (temUndef || ausente) tipo += ' | undefined';
  return { tipo, ausente: ausente || temUndef };
}
function donoDaFuncao(p, sfX) {
  const fn = p.parent; let pos = null;
  if (ts.isFunctionDeclaration(fn) && fn.name) pos = fn.name.getStart(sfX);
  else if ((ts.isArrowFunction(fn) || ts.isFunctionExpression(fn)) && fn.parent && ts.isVariableDeclaration(fn.parent) && ts.isIdentifier(fn.parent.name)) pos = fn.parent.name.getStart(sfX);
  if (pos === null) return null;
  return { pos, indice: fn.parameters.indexOf(p) };
}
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
        if (!p.dotDotDotToken && tipo === 'param') {
          const dono = donoDaFuncao(p, sf);
          if (dono) {
            const inf = inferirDeUso(f, texto, dono.pos, (uso) => { if (!ts.isCallExpression(uso)) return 'abortar'; const a = uso.arguments[dono.indice]; if (!a) return 'ausente'; if (ts.isSpreadElement(a)) return 'abortar'; return a; });
            if (inf && textoDoTipoValido(inf.tipo, texto)) {
              if (inf.ausente && !p.questionToken && !p.initializer) cands.push([{ s: p.name.getEnd(), e, t: '?: ' + inf.tipo }]);
              else cands.push(troca(inf.tipo));
            }
          }
        }
        if (!p.dotDotDotToken && p.parent && (ts.isArrowFunction(p.parent) || ts.isFunctionExpression(p.parent))) cands.push([{ s: (p.questionToken ? p.questionToken.getEnd() : p.name.getEnd()), e, t: '' }]);   // tira a anotação: o tipo vem do contexto
        if (p.dotDotDotToken) { cands.push(troca('unknown')); }
        else if (tipo === 'param-padrao') { cands.push(troca('Livre')); cands.push(troca('unknown')); }
        else { for (const c of (POR_NOME[p.name.getText(sf)] || [])) cands.push(troca(c)); for (const c of ['unknown', 'Livre', 'string', 'number', 'boolean', 'Livre | null | undefined', 'Livre | null', 'Livre | undefined', 'Livre[]', 'Livre[] | null | undefined', 'string | null | undefined', 'number | null | undefined', 'string | undefined', 'unknown[]']) cands.push(troca(c)); }
      } else if (p && ts.isIndexSignatureDeclaration(p)) {
        tipo = 'indice';   // chave aberta de propósito: nunca se troca
      } else if (p && ts.isArrayTypeNode(p)) {
        tipo = 'array';
        for (const c of ['Livre', 'string', 'number', 'unknown', 'Livre[]', 'string[]']) cands.push(troca(c));
        // `Livre[] | null` é o que mais falta em lista que nasce nula
      } else if (p && ts.isCallExpression(p) && p.typeArguments && p.typeArguments.includes(no)) {
        const nomeFn = p.expression.getText(sf);
        const arg = p.arguments[0];
        const ehNulo = arg && arg.kind === ts.SyntaxKind.NullKeyword;
        if (nomeFn === 'useRef') {
          tipo = 'useRef';
          if (ehNulo) { for (const c of ['HTMLDivElement', 'HTMLInputElement', 'HTMLTextAreaElement', 'HTMLSelectElement', 'HTMLButtonElement', 'HTMLElement', 'HTMLCanvasElement', 'HTMLFormElement', 'HTMLTableElement', 'HTMLImageElement', 'HTMLUListElement', 'HTMLLabelElement', 'HTMLSpanElement', 'HTMLVideoElement', 'ReturnType<typeof setTimeout>', 'number', 'Livre', 'unknown']) cands.push(troca(c)); }
          if (ehNulo) { const nulo = [{ s: arg.getStart(sf), e: arg.getEnd(), t: 'null!' }]; cands.push([{ s, e, t: 'ReturnType<typeof setTimeout>' }, ...nulo]); for (const c of ['HTMLDivElement', 'HTMLInputElement', 'HTMLElement', 'HTMLTextAreaElement', 'HTMLCanvasElement', 'HTMLSelectElement', 'HTMLButtonElement']) cands.push([{ s, e, t: c }, { reparar: true }]); cands.push([{ s, e, t: 'Livre' }, ...nulo]); cands.push([{ s, e, t: 'number' }, ...nulo]); }
          else if (arg && ts.isNumericLiteral(arg)) { cands.push(troca('number')); cands.push(troca('unknown')); }
          else if (arg && ts.isStringLiteral(arg)) { cands.push(troca('string')); cands.push(troca('unknown')); }
          else if (arg && (arg.kind === ts.SyntaxKind.TrueKeyword || arg.kind === ts.SyntaxKind.FalseKeyword)) { cands.push(troca('boolean')); }
          else { cands.push(troca('Livre')); cands.push(troca('unknown')); }
        } else if (nomeFn === 'useState' || nomeFn === 'React.useState') {
          tipo = 'useState';
          if (ehNulo) {
            cands.push([{ s, e, t: 'Livre | null' }]);
            cands.push([{ s, e, t: 'Livre | null' }, { reparar: true }]);
            cands.push([{ s, e, t: 'string | null' }]);
            cands.push([{ s, e, t: 'number | null' }]);
            cands.push([{ s, e, t: 'boolean | null' }]);
            cands.push([{ s, e, t: 'Livre[] | null' }]);
            cands.push([{ s, e, t: 'Livre[] | null' }, { reparar: true }]);
            cands.push([{ s, e, t: 'Livre' }, { s: arg.getStart(sf), e: arg.getEnd(), t: 'null!' }]);
          } else if (arg && ts.isStringLiteral(arg)) { cands.push(troca('string')); cands.push(troca('Livre')); }
          else if (arg && ts.isNumericLiteral(arg)) { cands.push(troca('number')); cands.push(troca('Livre')); }
          else if (arg && (arg.kind === ts.SyntaxKind.TrueKeyword || arg.kind === ts.SyntaxKind.FalseKeyword)) { cands.push(troca('boolean')); cands.push(troca('Livre')); }
          else if (arg && ts.isArrayLiteralExpression(arg)) { cands.push(troca('Livre[]')); cands.push(troca('string[]')); cands.push(troca('number[]')); }
          else if (!arg) { cands.push(troca('Livre | undefined')); cands.push(troca('string | undefined')); cands.push(troca('number | undefined')); }
          else { cands.push(troca('Livre')); cands.push(troca('unknown')); cands.push(troca('Livre | null')); cands.push(troca('string')); cands.push(troca('number')); }
          if (!ehNulo && arg) cands.push([{ s, e, t: 'Livre | null' }, { reparar: true }]);
        } else {
          tipo = 'generico-call';
          for (const c of ['Livre', 'unknown', 'string', 'number', 'Livre[]']) cands.push(troca(c));
        }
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
        if (ts.isVariableDeclaration(p) && p.initializer) cands.push([{ s: p.name.getEnd(), e, t: '' }]);   // tira a anotação: o tipo vem do valor inicial
        const nomeDaProp = p.name ? p.name.getText(sf) : '';
        if (ts.isPropertySignature(p) && p.parent && ts.isTypeLiteralNode(p.parent) && p.parent.parent && ts.isParameter(p.parent.parent) && p.name) {
          const dono2 = donoDaFuncao(p.parent.parent, sf);
          const nomeProp2 = p.name.getText(sf);
          if (dono2) {
            const inf2 = inferirDeUso(f, texto, dono2.pos, (uso) => {
              if (ts.isJsxOpeningElement(uso) || ts.isJsxSelfClosingElement(uso)) {
                const attrs = uso.attributes.properties;
                if (attrs.some((a) => !ts.isJsxAttribute(a))) return 'abortar';
                const at = attrs.find((a) => a.name.text === nomeProp2);
                if (!at) return 'ausente';
                if (!at.initializer) return 'abortar';
                if (ts.isStringLiteral(at.initializer)) return at.initializer;
                if (ts.isJsxExpression(at.initializer) && at.initializer.expression) return at.initializer.expression;
                return 'abortar';
              }
              if (ts.isCallExpression(uso)) {
                const arg = uso.arguments[dono2.indice];
                if (!arg || !ts.isObjectLiteralExpression(arg)) return 'abortar';
                if (arg.properties.some((x) => ts.isSpreadAssignment(x))) return 'abortar';
                const pr = arg.properties.find((x) => x.name && x.name.getText() === nomeProp2);
                if (!pr) return 'ausente';
                if (ts.isShorthandPropertyAssignment(pr)) return pr.name;
                if (ts.isPropertyAssignment(pr)) return pr.initializer;
                return 'abortar';
              }
              return 'abortar';
            });
            if (process.env.DEPURAR) console.log('prop', nomeProp2, JSON.stringify(inf2), inf2 && textoDoTipoValido(inf2.tipo, texto));
            if (inf2 && textoDoTipoValido(inf2.tipo, texto)) {
              if (p.questionToken && !inf2.ausente) cands.push([{ s: p.questionToken.getStart(sf), e, t: ': ' + inf2.tipo }]);
              cands.push(troca(inf2.tipo));
            }
          }
        }
        // a prop que o anotador mecânico fez opcional (`a?: any`) quase sempre é obrigatória de verdade: tira o `?` junto
        const tiraInterrogacao = (c) => [{ s: p.questionToken.getStart(sf), e, t: ': ' + c }];
        if (p.questionToken) {
          for (const c of (POR_NOME[nomeDaProp] || [])) cands.push(tiraInterrogacao(c));
          for (const c of ['Livre', 'Livre[]', 'string', 'number', 'boolean']) cands.push(tiraInterrogacao(c));
        }
        for (const c of (POR_NOME[nomeDaProp] || [])) cands.push(troca(c));
        for (const c of ['unknown', 'Livre', 'string', 'number', 'boolean', 'Livre | null', 'Livre[]', 'Livre[] | null', 'string | null', 'number | null', '() => void', '(valor: string) => void', '(valor: Livre) => void', 'unknown[]', 'string[]', 'number[]', 'Livre | null | undefined']) cands.push(troca(c));
      } else {
        cands.push(troca('Livre')); cands.push(troca('unknown')); cands.push(troca('string')); cands.push(troca('number'));
      }
      const nomeParam = (p && ts.isParameter(p) && p.name && ts.isIdentifier(p.name)) ? p.name.text : null;
      const iLivre = cands.findIndex((c) => c.length === 1 && c[0].t === 'Livre');
      sitios.push({ s, e, tipo, cands, nomeParam, iLivre, linha: sf.getLineAndCharacterOfPosition(s).line + 1 });
    }
    ts.forEachChild(no, visita);
  };
  visita(sf);
  return sitios;
}

function montar(original, sitios, escolha) {
  const edicoes = [];
  sitios.forEach((si, i) => { const c = escolha.get(i); if (c !== undefined && si.cands[c]) edicoes.push(...si.cands[c].filter((x) => !x.reparar)); });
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
function garantirImportLivre(texto, f, nec) {
  texto = garantirImportsDeDominio(texto, f, nec);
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
  const necessarios = (tent) => { const s = new Set(); for (const [i, c] of tent.entries()) { const cand = sitios[i].cands[c]; if (!cand) continue; for (const ed of cand) { if (ed.t) for (const m of ed.t.match(/[A-Za-z]+/g) || []) if (MODULO_DO_TIPO[m]) s.add(m); } } return s; };
  let melhor = null;
  const passa = (tentativa) => {
    const t = montar(original, sitios, tentativa);
    if (t === null) return false;
    const querReparo = [...tentativa.entries()].some(([i, c]) => sitios[i].cands[c] && sitios[i].cands[c].some((x) => x.reparar));
    let texto = garantirImportLivre(t, f, necessarios(tentativa));
    definir(f, texto);
    checks.n++;
    let es = erros(f);
    if (querReparo) {
      // o que nasce nulo e é lido sem conferir: põe "!" (só tipo, o JS não muda) onde o compilador reclama
      for (let rodada = 0; rodada < 6 && es.length > base; rodada++) {
        const pontos = new Set();
        for (const d of es) if ([18047, 2531, 18048, 2532].includes(d.code) && typeof d.start === 'number') pontos.add(d.start + d.length);
        if (!pontos.size) break;
        for (const pt of [...pontos].sort((a, b) => b - a)) texto = texto.slice(0, pt) + '!' + texto.slice(pt);
        definir(f, texto); checks.n++;
        es = erros(f);
      }
    }
    if (es.length > base) return false;
    for (const d of dependentes) if (erros(d).length > baseDep.get(d)) return false;
    melhor = texto;
    return true;
  };
  for (let i = 0; i < sitios.length; i++) {
    const si = sitios[i];
    if (si.tipo !== 'param' || !si.nomeParam || si.iLivre < 0) continue;
    const tx = garantirImportLivre(montar(original, sitios, new Map([[i, si.iLivre]])), f, new Set(['Livre']));
    definir(f, tx); checks.n++;
    const achados = new Map();
    for (const d of erros(f)) {
      if (typeof d.start !== 'number') continue;
      const msg = ts.flattenDiagnosticMessageText(d.messageText, String.fromCharCode(10));
      const m = /type 'Livre' is not assignable to (?:parameter of )?type '([^']+)'/.exec(msg);
      if (!m) continue;
      if (tx.slice(d.start, d.start + d.length) !== si.nomeParam) continue;
      achados.set(m[1], (achados.get(m[1]) || 0) + 1);
    }
    if (achados.size === 1) {
      const X = [...achados.keys()][0].replace(/ [|] undefined$/, '');
      if (textoDoTipoValido(X, tx)) si.cands.unshift([{ s: si.s, e: si.e, t: X }]);
    }
  }
  definir(f, original);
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
  let final = melhor !== null ? melhor : garantirImportLivre(montar(original, sitios, escolha), f, necessarios(escolha));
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
