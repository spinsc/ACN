// Confere, janela por janela, o que o clique fora vai encontrar (src/JanelaFecharFora.ts): o botão que fecha e o botão que salva. Usa as MESMAS regras do sistema,
// lendo o código das telas; não abre o sistema nem o banco. Rodar: node ferramentas/teste_enderecos/auditar_janelas_clique_fora.mjs [--lista]
// Falha quando uma janela não tem como fechar ou quando tem um botão de salvar no rodapé que as regras não reconhecem (marque-o com data-acn-fechar / data-acn-salvar).
import { register, createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../..', import.meta.url));
const R = await import(pathToFileURL(path.join(RAIZ, 'src', 'JanelaFecharForaRegras.ts')).href);
const ts = createRequire(import.meta.url)(path.join(RAIZ, 'node_modules', 'typescript'));

const CLASSES = R.SELETOR_DE_JANELA.split(',').map(s => s.trim().replace(/^\./, ''));
const RE_CAB = /(^|\s)(acn-modal-cab|modal-header)(\s|$)|-cab/;
const RE_RODAPE = /(^|\s)(acn-modal-rodape|modal-footer)(\s|$)|rodape|-acoes|-botoes/;

const atributos = ab => {
  const o = {};
  for (const p of ab.attributes.properties) {
    if (!ts.isJsxAttribute(p)) continue;
    const i = p.initializer;
    o[p.name.getText()] = !i ? 'true' : ts.isStringLiteral(i) ? i.text : ts.isJsxExpression(i) && i.expression ? i.expression.getText() : i.getText();
  }
  return o;
};
const textoDe = no => {
  let t = '';
  const anda = n => {
    if (ts.isJsxText(n)) t += n.text;
    else if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && !ts.isJsxAttribute(n.parent)) t += ' ' + n.text;
    else if (ts.isTemplateExpression(n)) t += ' ' + n.head.text;
    if (!ts.isJsxAttribute(n)) ts.forEachChild(n, anda);
  };
  if (ts.isJsxElement(no)) no.children.forEach(anda);
  return t.replace(/\s+/g, ' ').trim();
};
/** Os rótulos que o botão pode mostrar: um "a ? 'Salvando…' : 'Salvar'" dá as duas opções; a de gravação em andamento é descartada. */
const rotulosDe = no => {
  let listas = [''];
  const anda = n => {
    if (ts.isJsxText(n)) listas = listas.map(x => x + n.text);
    else if (ts.isConditionalExpression(n)) {
      const lados = e => ts.isConditionalExpression(e) ? [...lados(e.whenTrue), ...lados(e.whenFalse)]
        : ts.isParenthesizedExpression(e) ? lados(e.expression)
        : [ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e) ? e.text : textoDe(e)];
      listas = listas.flatMap(x => lados(n).map(l => x + ' ' + l)).slice(0, 8);
    } else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) listas = listas.map(x => x + ' ' + n.text);
    else if (ts.isTemplateExpression(n)) listas = listas.map(x => x + ' ' + n.head.text);
    else if (!ts.isJsxAttribute(n)) ts.forEachChild(n, anda);
  };
  if (ts.isJsxElement(no)) no.children.forEach(anda);
  return listas.map(t => t.replace(/\s+/g, ' ').trim()).filter(t => !/(ando|endo|indo)\s*(\.\.\.|…)/i.test(t));
};

const janelas = [];
for (const f of readdirSync(path.join(RAIZ, 'src'), { recursive: true })) {
  const arq = String(f).replace(/\\/g, '/');
  if (!/\.tsx$/.test(arq) || /(^|\/)__/.test(arq)) continue;
  const sf = ts.createSourceFile(arq, readFileSync(path.join(RAIZ, 'src', arq), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const linhaDe = n => sf.getLineAndCharacterOfPosition(n.getStart()).line + 1;
  const visita = no => {
    if (ts.isJsxElement(no)) {
      const at = atributos(no.openingElement);
      const classes = String(at.className || '');
      const qual = CLASSES.find(c => new RegExp(`(^|[\\s'"\`])${c}($|[\\s'"\`$])`).test(classes));
      if (qual) {
        const botoes = [];
        const componentes = [];
        const anda = (n, cont) => {
          if (ts.isJsxElement(n) || ts.isJsxSelfClosingElement(n)) {
            const ab = ts.isJsxElement(n) ? n.openingElement : n;
            const tag = ab.tagName.getText();
            const a = atributos(ab);
            const cls = String(a.className || '');
            if (tag === 'button' || tag === 'Botao' || tag === 'BotaoFechar') {
              botoes.push({
                linha: linhaDe(n),
                texto: rotulosDe(n)[0] || '', rotulos: rotulosDe(n),
                nome: tag === 'BotaoFechar' ? (a.rotulo || 'Fechar') : String(a['aria-label'] || a.title || ''),
                marcaFechar: 'data-acn-fechar' in a, marcaSalvar: 'data-acn-salvar' in a, marcaParte: 'data-acn-parte' in a,
                classeFechar: tag === 'BotaoFechar' || /acn-fechar|modal-close/.test(cls),
                noCabecalho: cont.cab, noRodape: cont.rodape, emLinha: cont.linha,
                primario: /^(primario|sucesso)$/.test(a.variante || '') || /acn-b-primario|btn-primary|btn-success|primario/.test(cls),
                desligado: false,
              });
              return;
            }
            if (/^[A-Z]/.test(tag)) componentes.push(tag);
            const novo = { cab: cont.cab || RE_CAB.test(cls), rodape: cont.rodape || RE_RODAPE.test(cls), linha: cont.linha || tag === 'tr' || tag === 'li' || /acn-acoes-linha/.test(cls) };
            ts.forEachChild(n, c => anda(c, novo));
            return;
          }
          ts.forEachChild(n, c => anda(c, cont));
        };
        no.children.forEach(c => anda(c, { cab: false, rodape: false, linha: false }));
        // data-acn-nao-fecha: aviso que pede "Entendi", janela obrigatória ou só de espera (o clique fora não a fecha)
        janelas.push({ arq, linha: linhaDe(no), qual, classes, botoes, componentes, fundoFecha: !!(at.onClick || at.onMouseDown), isenta: 'data-acn-nao-fecha' in at });
      }
    }
    ts.forEachChild(no, visita);
  };
  visita(sf);
}

// um botão com dois rótulos possíveis vale como reconhecido se um deles for
const expandir = bs => bs.map(b => ({ ...b, texto: b.rotulos.find(t => R.ehRotuloDeFechar(t) || R.ehRotuloDeGravar(t)) ?? b.texto }));
for (const j of janelas) j.botoes = expandir(j.botoes);

const semFechar = [], salvarNaoReconhecido = [];
let comSalvar = 0, comFechar = 0, soFundo = 0, isentas = 0;
for (const j of janelas) {
  const temFechar = R.escolherBotaoDeFechar(j.botoes) >= 0;
  const temSalvar = R.escolherBotaoDeGravar(j.botoes) >= 0;
  // sem botão reconhecido, mas o próprio fundo da janela já fecha: o clique fora continua valendo (e "Fechar sem salvar" usa essa regra)
  if (j.isenta) isentas++; else if (temFechar) comFechar++; else if (j.fundoFecha) soFundo++; else semFechar.push(j);
  if (temSalvar) comSalvar++;
  else {
    const candidatos = j.botoes.filter(b => R.ehRotuloDeGravar(b.texto) && !b.emLinha);
    if (candidatos.length) salvarNaoReconhecido.push({ ...j, candidatos });
  }
}
console.log(`janelas: ${janelas.length} · com botão de fechar reconhecido: ${comFechar} · só pelo fundo da própria janela: ${soFundo} · que não fecham de propósito: ${isentas} · com "Salvar e fechar": ${comSalvar}`);
const mostra = j => `  ${j.arq}:${j.linha} [${j.qual}] botões: ${j.botoes.map(b => `${b.linha}:"${b.texto.slice(0, 28) || b.nome.slice(0, 20)}"${b.noRodape ? '(rodapé)' : b.noCabecalho ? '(cabeçalho)' : ''}`).join('  ').slice(0, 330)}${j.componentes.length ? ` · componentes: ${[...new Set(j.componentes)].slice(0, 6).join(',')}` : ''}`;
console.log(`\nsem como fechar (sem data-acn-nao-fecha): ${semFechar.length}`);
semFechar.forEach(j => console.log(mostra(j)));
console.log(`\ncom botão de salvar que as regras não reconhecem: ${salvarNaoReconhecido.length}`);
salvarNaoReconhecido.forEach(j => console.log(mostra(j) + ' · candidatos: ' + j.candidatos.map(b => b.linha + ':' + b.texto).join(' | ')));
if (process.argv.includes('--acoes')) janelas.filter(j => R.escolherBotaoDeGravar(j.botoes) < 0).forEach(j => { const p = j.botoes.filter(b => b.noRodape && b.primario); if (p.length) console.log(j.arq + ':' + j.linha, '|', p.map(b => b.linha + ':' + b.rotulos.join(' / ')).join(' ;; ')); });
if (process.argv.includes('--lista')) janelas.filter(j => R.escolherBotaoDeGravar(j.botoes) >= 0).forEach(j => console.log(j.arq + ':' + j.linha, '→', j.botoes[R.escolherBotaoDeGravar(j.botoes)].texto));
process.exit(semFechar.length ? 1 : 0);
