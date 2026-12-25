// Rascunho do inventário de funções de uma tela, tirado do código (e não de memória): o que se aciona, o que se vê e em que condição.
//   node ferramentas/visual_novo/inventario.cjs src/PCPTab.tsx [outro…] > VISUAL_NOVO/inventarios/3-pcp.md
// É o ponto de partida do passo 2 do ciclo: falta a pessoa que migra conferir linha por linha, escrever a função em português e preencher o destino.
// O que ele NÃO enxerga: função que mora em peça de outro arquivo (passe o arquivo dela também), regra dentro do handler e o que muda no celular só por CSS.
const fs = require('fs');
const { execFileSync } = require('child_process');
const ts = require('typescript');

const arquivos = process.argv.slice(2);
if (!arquivos.length) { console.error('diga os arquivos, ex.: src/PCPTab.tsx'); process.exit(1); }
const curto = (t, n = 110) => { const x = t.replace(/\s+/g, ' ').trim().replace(/\|/g, '\\|'); return x.length > n ? x.slice(0, n - 1) + '…' : x; };
const ACIONA = /^on(Click|DoubleClick|Drop|DragStart|DragOver|KeyDown|Paste|ContextMenu|Submit|TouchStart|PointerDown|Fechar|Close|Escolher|Abrir)$/;
const CAMPO = /^(input|select|textarea|Campo[A-Z]\w*|Select[A-Z]\w*|\w*(Editor|Select|Picker|Autocomplete|Input|Textarea))$/;
const AVISO = /^(Selo|Faixa|Tag|Aviso|Faixa\w*|Selo\w*)$/;
const TROCA = /^(Abas|Chips|ChipsMultiplos)$/;

function ler(arquivo) {
  const fonte = ts.createSourceFile(arquivo, fs.readFileSync(arquivo, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const linha = no => fonte.getLineAndCharacterOfPosition(no.getStart(fonte)).line + 1;
  const txt = no => no.getText(fonte);
  const achados = [];
  // em que condição isto aparece: os `&&` e os `? :` por cima dele, até a função em que está
  const condicao = no => {
    const c = [];
    for (let f = no, p = no.parent; p; f = p, p = p.parent) {
      if (ts.isBinaryExpression(p) && p.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken && p.right === f) c.unshift(txt(p.left));
      else if (ts.isConditionalExpression(p) && p.whenTrue === f) c.unshift(txt(p.condition));
      else if (ts.isConditionalExpression(p) && p.whenFalse === f) c.unshift('NÃO (' + txt(p.condition) + ')');
      else if (ts.isIfStatement(p) && p.thenStatement === f) c.unshift('se ' + txt(p.expression));
      else if (ts.isFunctionDeclaration(p)) break;
    }
    return c;
  };
  const poe = (tipo, nome, no, extra = []) => achados.push({ linha: linha(no), tipo, nome: curto(nome || '(sem texto)'), cond: curto([...condicao(no), ...extra].join(' E ') || 'sempre', 320) });
  const textoDe = no => {   // o texto que a pessoa lê dentro do elemento
    const t = [];
    const v = x => { if (ts.isJsxText(x)) t.push(x.text); else if ((ts.isStringLiteral(x) || ts.isNoSubstitutionTemplateLiteral(x)) && !ts.isJsxAttribute(x.parent)) t.push(x.text); else if (ts.isTemplateExpression(x)) t.push(txt(x)); else if (!ts.isJsxAttributes(x)) ts.forEachChild(x, v); };
    if (ts.isJsxElement(no)) no.children.forEach(v);
    return t.join(' ').replace(/\s+/g, ' ').trim();
  };
  const visitar = no => {
    if (ts.isJsxElement(no) || ts.isJsxSelfClosingElement(no)) {
      const abre = ts.isJsxElement(no) ? no.openingElement : no, tag = txt(abre.tagName);
      const attr = Object.fromEntries(abre.attributes.properties.filter(ts.isJsxAttribute).map(a => [a.name.getText(fonte), a.initializer ? txt(a.initializer) : 'true']));
      const nome = textoDe(no) || attr['aria-label'] || attr.title || attr.placeholder || attr.rotulo || attr.id || '';
      const trava = ['disabled', 'desativado', 'readOnly'].filter(k => attr[k]).map(k => `${k}=${attr[k]}`);
      const acoes = Object.keys(attr).filter(k => ACIONA.test(k));
      if (TROCA.test(tag)) poe('aba ou filtro', `${tag} ${attr.itens || ''}`, no);
      else if (/^MenuAcoes$/.test(tag)) poe('menu', attr.rotulo || 'menu ⋯', no);
      else if (CAMPO.test(tag)) poe('campo', `${tag} ${attr.placeholder || attr['aria-label'] || attr.id || attr.value || ''}`, no, trava);
      else if (acoes.length) poe(/drag|drop/i.test(acoes.join()) ? 'arrastar' : /^on(Fechar|Close)$/.test(acoes.join()) ? 'janela ou peça' : 'botão ou clique', `${tag}: ${nome} [${acoes.map(a => a + '=' + curto(attr[a], 60)).join(' ')}]`, no, trava);
      else if (tag === 'a' || tag === 'LinkDeArquivo') poe('link', nome || attr.href, no);
      else if (tag === 'th') poe('coluna', nome, no);
      else if (AVISO.test(tag)) poe('aviso ou selo', nome || txt(abre), no);
      else if (/modal-overlay|-ov\b|-fundo\b/.test(attr.className || '')) poe('janela', attr.className, no);
    } else if (ts.isObjectLiteralExpression(no)) {
      const p = Object.fromEntries(no.properties.filter(ts.isPropertyAssignment).map(x => [txt(x.name), txt(x.initializer)]));
      if (p.rotulo && (p.onClick || no.properties.some(x => x.name && txt(x.name) === 'onClick'))) poe('item de menu', p.rotulo, no, ['oculto', 'desativado'].filter(k => p[k]).map(k => `${k}=${p[k]}`));
    } else if (ts.isCallExpression(no)) {
      const q = txt(no.expression), a0 = no.arguments[0] ? txt(no.arguments[0]) : '';
      if (/addEventListener$/.test(q)) poe('chega de fora', a0, no);
      else if (/^(window\.)?print$|\.print$|baixarPlanilha|montarPlanilha|abrirJanelaDeImpressao|^imprimir/.test(q)) poe('impressão ou planilha', q, no);
      else if (/^(intervaloVisivel|setInterval)$/.test(q)) poe('atualização periódica', txt(no), no);
      else if (/^(useRegistroNoEndereco|useAbaNoEndereco|useFiltroNoEndereco|useEndereco\w*|irPara\w+|abrir\w+PeloEndereco|copiarLink\w*)$/.test(q)) poe('link e endereço', txt(no), no);
      else if (/^(confirmar|pedirTexto|escolher|confirmarRemocao|perguntarSaida)$/.test(q)) poe('pergunta', a0, no);
      else if (/^(alert|window\.alert|mostrarAviso)$/.test(q)) poe('mensagem', a0, no);
    } else if (ts.isPropertyAccessExpression(no) && txt(no.name) === '__acnDeepLink') poe('chega de fora', txt(no.parent), no);
    ts.forEachChild(no, visitar);
  };
  visitar(fonte);
  return achados;
}

let base = '?'; try { base = execFileSync('git', ['rev-parse', '--short', 'origin/main'], { encoding: 'utf8' }).trim(); } catch { /* fora do git */ }
console.log(`# Inventário\n\nFeito sobre \`origin/main\` ${base}. Rascunho de \`inventario.cjs\`: conferir linha por linha, dizer a função em português e preencher o destino.\n`);
for (const arquivo of arquivos) {
  const nome = arquivo.replace(/\\/g, '/'), achados = ler(nome);
  console.log(`## ${nome} (${achados.length})\n\n| tipo | função | arquivo:linha | condição em que aparece ou fica ligada | destino novo |\n|---|---|---|---|---|`);
  for (const a of achados) console.log(`| ${a.tipo} | ${a.nome} | ${nome.split('/').pop()}:${a.linha} | ${a.cond} |  |`);
  console.log('');
}
