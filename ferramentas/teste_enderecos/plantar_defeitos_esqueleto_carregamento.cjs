// Planta defeitos DE PROPÓSITO, um de cada vez, no que sobrou do TonsVisuais (13a, 03/12/2026) e confere que o teste os pega.
// Cada defeito troca um trecho do código (ou cria o arquivo antigo de volta), roda o teste e devolve tudo ao que era (mesmo se der erro no meio).
// NÃO rode junto de outro teste de navegador nem com o servidor de desenvolvimento em uso por outra tarefa: o servidor recarrega a cada defeito.
// Rodar com o servidor de desenvolvimento DESTA pasta de pé:  BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node plantar_defeitos_esqueleto_carregamento.cjs
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const RAIZ = path.join(__dirname, '..', '..');
const S = (p) => path.join(RAIZ, 'src', p);
const ESQ = S('EsqueletoDeCarregamento.ts'), CSS = S('design.css'), CSS_OP = S('visual-novo-op.css'), MAIN = S('main.tsx'), SHARED = S('AcnTabShared.tsx'), CONT = S('ContrasteEscuro.ts'), ANTIGO = S('TonsVisuais.ts');

const DEFEITOS = [
  ['o limite de 40 letras some (a frase longa vira esqueleto)', ESQ, '[^]{0,40}$/i', '[^]*$/i'],
  ['a área de fora some (o cabeçalho do sistema também vira esqueleto)', ESQ, "const FORA = '.acn-main-tv, .acn-sidebar, .acn-header, .acn-dialogo, .acn-avisos, [data-acn-cor-livre], svg';", "const FORA = '.acn-main-tv';"],
  ['elemento com filho também vira esqueleto', ESQ, 'el.childElementCount === 0 && RE_CARREGANDO', 'RE_CARREGANDO'],
  ['span também vira esqueleto', ESQ, 'if (!/^(DIV|TD|P)$/.test(el.tagName)', 'if (!/^(DIV|TD|P|SPAN)$/.test(el.tagName)'],
  ['o esqueleto deixa de pôr o aria-busy', ESQ, " el.setAttribute('aria-busy', 'true'); }", ' }'],
  ['o esqueleto não sai quando o texto muda (elemento trocado)', ESQ, "|| (m.target as Element).hasAttribute('data-acn-carregando'))) agendar(m.target as Element);", ")) agendar(m.target as Element);"],
  ['o esqueleto não sai quando o texto muda no mesmo nó (characterData)', ESQ, "m.type === 'characterData'", "m.type === 'characterDataX'"],
  ['o main.tsx não liga o esqueleto', MAIN, 'iniciarEsqueletoDeCarregamento(); //', '//'],
  ['o main.tsx volta a ligar o TonsVisuais', MAIN, 'iniciarEsqueletoDeCarregamento(); //', 'iniciarTonsVisuais(); //'],
  ['a letra do esqueleto deixa de ser transparente', CSS, '[data-acn-carregando] { position: relative; color: transparent !important;', '[data-acn-carregando] { position: relative; color: inherit !important;'],
  ['o esqueleto perde a altura reservada', CSS, 'min-height: 74px; font-size: 0 !important; }', 'min-height: 10px; font-size: 0 !important; }'],
  ['o design.css volta a ter regra de data-acn-tom', CSS, '[data-acn-familia=ok]      {', '[data-acn-tom=primario] { color: #fff; }\n[data-acn-familia=ok]      {'],
  ['o design.css volta a ter regra de data-acn-grupo', CSS, '[data-acn-familia=ok]      {', '[data-acn-grupo=abas] { color: #fff; }\n[data-acn-familia=ok]      {'],
  ['o design.css perde as famílias de cor do guia', CSS, '[data-acn-familia=ok]      {', '[data-acn-familia=okk]      {'],
  ['o design.css perde a classe do cabeçalho de quadro', CSS_OP, '.acn-dse-cab > h3::before', '.acn-dse-cab > h3::after'],
  ['o cabeçalho de Engenharia volta a pintar o fundo à mão', SHARED, "<header className=\"acn-dse-cab\" style={{ ['--acn-cab-cor' as string]: cor || '#1e293b' }}>", "<header className=\"acn-dse-cab\" style={{ background: cor || '#1e293b' }}>"],
  ['o ContrasteEscuro volta a observar as marcas antigas', CONT, "attributeFilter: ['style', 'class', 'disabled']", "attributeFilter: ['style', 'class', 'data-acn-tom', 'disabled']"],
  ['o esqueleto passa a observar atributo', ESQ, 'obs.observe(document.body, { childList: true, subtree: true, characterData: true });', 'obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true });'],
  ['o arquivo antigo TonsVisuais.ts volta a existir', ANTIGO, null, 'export function iniciarTonsVisuais() {}\n'],
];

let pegos = 0; const escaparam = [];
for (const [nome, arquivo, de, para] of DEFEITOS) {
  let original = null;
  try {
    if (de === null) { if (fs.existsSync(arquivo)) { console.log('INVÁLIDO  ' + nome + '  (o arquivo já existe)'); escaparam.push(nome + ' [inválido]'); continue; } fs.writeFileSync(arquivo, para); }
    else {
      original = fs.readFileSync(arquivo, 'utf8');
      let alvo = de, troca = para;
      if (!original.includes(alvo)) { alvo = de.replace(/\r\n/g, '\n'); troca = para.replace(/\r\n/g, '\n'); }
      if (!original.includes(alvo)) { console.log('INVÁLIDO  ' + nome + '  (o trecho não existe: ajuste o plantador)'); escaparam.push(nome + ' [inválido]'); continue; }
      fs.writeFileSync(arquivo, original.replace(alvo, () => troca));
    }
    // o servidor de desenvolvimento precisa recarregar o arquivo mexido antes do teste
    spawnSync('node', ['-e', 'setTimeout(()=>{},2500)']);
    const r = spawnSync('node', [path.join(__dirname, 'teste_esqueleto_carregamento.cjs')], { env: process.env, encoding: 'utf8', timeout: 240000 });
    const saida = (r.stdout || '') + (r.stderr || '');
    const falhou = r.status !== 0 || /FALHA/.test(saida);
    if (falhou) { pegos++; console.log('pego      ' + nome); } else { escaparam.push(nome); console.log('ESCAPOU   ' + nome); }
  } finally {
    if (de === null) { try { fs.unlinkSync(arquivo); } catch {} } else if (original !== null) fs.writeFileSync(arquivo, original);
  }
}
console.log(`\n${pegos} de ${DEFEITOS.length} pegos` + (escaparam.length ? '\nEscaparam: ' + escaparam.join(' | ') : ''));
process.exit(escaparam.length ? 1 : 0);
