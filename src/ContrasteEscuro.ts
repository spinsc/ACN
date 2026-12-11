// ─────────────────────────────────────────────────────────────────────────────
// GUARDA DE CONTRASTE DO MODO ESCURO
//
// As telas pintam fundos e letras com cores próprias (style inline) pensadas
// para o fundo claro. No modo escuro isso gera fundo claro com letra clara, ou
// letra escura sobre fundo escuro. Em vez de caçar cor por cor, aqui cada peça
// é MEDIDA como o navegador realmente a desenha:
//   1. fundo claro que sobrou no escuro → vira a mesma cor em versão escura
//      (mantém o tom: amarelo continua amarelado, vermelho avermelhado);
//   2. texto com contraste abaixo de 4,5:1 (3:1 para letra grande) contra o
//      fundo real → a letra ganha a mesma cor mais clara/escura até ficar legível.
// Só age com body.dark; ao voltar para o claro, tudo é desfeito.
//
// 11/12/2026 (a página travava em celular + escuro nas telas de tabela grande, ~10 mil peças): três defeitos aqui dentro.
//   a) O guarda se realimentava: o que ele mesmo escrevia (a limpeza das variáveis) voltava como "mudança da tela" e agendava outra rodada,
//      para sempre (~13 rodadas por segundo, em toda tela escura, até no computador). Agora o que ele grava é descartado ao fim da rodada
//      (`takeRecords`), e só mudança de verdade agenda trabalho.
//   b) Ler e escrever estilo peça a peça obrigava o navegador a refazer o cálculo de estilo a cada peça. Agora cada rodada faz tudo em blocos:
//      primeiro limpa, depois MEDE tudo, depois grava (poucos recálculos por rodada, em vez de um por peça).
//   c) A mesma subárvore era medida várias vezes (a tabela, o cartão que a contém e cada linha, quando todos chegavam juntos). Agora só vale
//      a raiz mais alta de cada grupo.
//   d) Medir com a animação de cor correndo dá um valor do MEIO do caminho (um botão que está escurecendo ainda parece claro). O laço sem fim do
//      item (a) escondia isso, porque remedia tudo 13 vezes por segundo até a animação acabar. Com uma rodada só, as raízes medidas ficam sem
//      transição durante a rodada (classe acn-medindo, design.css): a cor lida é a final, e a que o guarda grava também aparece de uma vez.
// (A causa que fazia cada escrita custar 170 ms no celular estava no CSS: ver o comentário em responsivo.css, "12e106".)
// ─────────────────────────────────────────────────────────────────────────────

type RGB = [number, number, number];

const FORA = 'img, svg, canvas, video, [data-acn-cor-livre]';
// o Painel TV tem fundos de propósito (cores das colunas): só a letra é corrigida lá
const FORA_FUNDO = '.acn-main-tv, ' + FORA;

function lerRGBA(c: string): [number, number, number, number] | null {
  const m = c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/);
  return m ? [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]] : null;
}
function luminancia([r, g, b]: RGB) {
  const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
const contraste = (a: RGB, b: RGB) => {
  const l1 = luminancia(a), l2 = luminancia(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};
function paraHsl([r, g, b]: RGB): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function deHsl(h: number, s: number, l: number): RGB {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}
const css = (c: RGB) => `rgb(${c[0]}, ${c[1]}, ${c[2]})`;

type Cor4 = [number, number, number, number];
// o fundo de UM elemento (cor e degradê), lido uma vez por rodada: a mesma linha, o mesmo corpo de tabela e o mesmo cartão são avós de centenas de células
type Camada = { grad: Cor4 | null; cor: Cor4 | null };
type Cache = { fundos: Map<Element, RGB>; camadas: Map<Element, Camada> };
const novoCache = (): Cache => ({ fundos: new Map(), camadas: new Map() });
function camadaDe(x: Element, cache: Cache): Camada {
  let k = cache.camadas.get(x);
  if (!k) {
    const cs = getComputedStyle(x);
    k = {
      cor: lerRGBA(cs.backgroundColor),
      grad: cs.backgroundImage && cs.backgroundImage.includes('gradient') ? lerRGBA(cs.backgroundImage) : null,
    };
    cache.camadas.set(x, k);
  }
  return k;
}

// Fundo que o elemento realmente mostra (compondo as camadas semitransparentes)
function fundoReal(el: Element | null, cache: Cache): RGB {
  const camadas: Cor4[] = [];
  let x: Element | null = el;
  let base: RGB = [15, 23, 42];
  while (x) {
    const salvo = cache.fundos.get(x);
    if (salvo) { base = salvo; break; }
    const k = camadaDe(x, cache);
    if (k.grad) { camadas.push(k.grad); if (k.grad[3] >= 0.95) break; }
    if (k.cor && k.cor[3] > 0) { camadas.push(k.cor); if (k.cor[3] >= 0.95) break; }
    x = x.parentElement;
  }
  let res: RGB = base;
  for (let i = camadas.length - 1; i >= 0; i--) {
    const [r, g, b, a] = camadas[i];
    res = [r * a + res[0] * (1 - a), g * a + res[1] * (1 - a), b * a + res[2] * (1 - a)];
  }
  if (el) cache.fundos.set(el, res);
  return res;
}

// 1) Fundo claro no escuro → versão escura do mesmo tom (só MEDE: devolve a cor nova ou null; quem grava é a rodada)
function fundoEscuroPara(el: HTMLElement): string | null {
  const cs = getComputedStyle(el);
  const c = lerRGBA(cs.backgroundColor);
  if (!c || c[3] < 0.6) return null;
  const rgb: RGB = [c[0], c[1], c[2]];
  if (luminancia(rgb) < 0.45) return null;
  if (el.closest(FORA_FUNDO)) return null;
  const r = el.getBoundingClientRect();
  // pontinhos, amostras de cor e barras finas mantêm a cor (é informação, não fundo)
  if (r.width < 22 || r.height < 12) return null;
  if (!el.textContent?.trim() && !el.querySelector('input, select, textarea, button')) {
    if (r.height < 14) return null;
  }
  const [h, s] = paraHsl(rgb);
  const escuro = s < 0.12 ? deHsl(217, 0.33, 0.17) : deHsl(h, Math.min(0.55, s * 0.6), 0.2);
  return css(escuro);
}

// 2) Texto sem contraste → mesma cor, clareada (ou escurecida) até ficar legível (só MEDE: devolve a cor nova ou null)
function textoNovoPara(el: HTMLElement, cache: Cache): string | null {
  const cs = getComputedStyle(el);
  if (cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.3) return null;
  const cor = lerRGBA(cs.color);
  if (!cor || cor[3] < 0.15) return null; // texto transparente de propósito (espaçadores)
  const fundo = fundoReal(el, cache);
  const fg: RGB = [cor[0] * cor[3] + fundo[0] * (1 - cor[3]), cor[1] * cor[3] + fundo[1] * (1 - cor[3]), cor[2] * cor[3] + fundo[2] * (1 - cor[3])];
  const grande = parseFloat(cs.fontSize) >= 18 || (parseFloat(cs.fontSize) >= 14 && +cs.fontWeight >= 700);
  const minimo = grande ? 3 : 4.5;
  if (contraste(fg, fundo) >= minimo) return null;
  if (el.closest(FORA)) return null;
  const [h, s, l] = paraHsl(fg);
  const fundoEscuro = luminancia(fundo) < 0.2;
  let novo: RGB | null = null;
  // procura a luminosidade mais próxima da original que passa no contraste (+ folga)
  for (let passo = 1; passo <= 20; passo++) {
    const nl = fundoEscuro ? Math.min(0.97, l + passo * 0.04) : Math.max(0.05, l - passo * 0.04);
    const cand = deHsl(h, Math.min(s, 0.85), nl);
    if (contraste(cand, fundo) >= minimo + 0.4) { novo = cand; break; }
  }
  if (!novo) novo = fundoEscuro ? [241, 245, 249] : [15, 23, 42];
  return css(novo);
}

function limparFundo(el: Element) {
  el.removeAttribute('data-acn-escuro-fundo'); (el as HTMLElement).style.removeProperty('--acn-escuro-fundo');
}
function limparTexto(el: Element) {
  el.removeAttribute('data-acn-escuro-texto'); (el as HTMLElement).style.removeProperty('--acn-escuro-texto');
}

function limparTudo() {
  document.querySelectorAll('[data-acn-escuro-fundo]').forEach(limparFundo);
  document.querySelectorAll('[data-acn-escuro-texto]').forEach(limparTexto);
}

const pendentes = new Set<Element>();
let agendado = 0;
let observador: MutationObserver | null = null;
const ligado = () => document.body.classList.contains('dark');

// Só vale a raiz mais alta de cada grupo: se a tabela, o cartão que a contém e cada linha chegam juntos, a subárvore é medida uma vez
function soAsRaizes(lista: Element[]): Element[] {
  const conjunto = new Set(lista);
  return lista.filter(r => {
    for (let p = r.parentElement; p; p = p.parentElement) if (conjunto.has(p)) return false;
    return true;
  });
}

function processar() {
  agendado = 0;
  if (!ligado()) { pendentes.clear(); return; }
  const raizes = soAsRaizes([...pendentes].filter(r => r.isConnected && r.nodeType === 1));
  pendentes.clear();
  if (!raizes.length) return;
  for (const raiz of raizes) raiz.classList.add('acn-medindo');
  try {
    medirEGravar(raizes);
    // fecha o cálculo de estilo ainda com a classe ligada: o que foi gravado vira o estado "de antes" e, ao tirar a classe, nada muda de valor (sem animação)
    void getComputedStyle(raizes[0]).color;
  } finally {
    for (const raiz of raizes) raiz.classList.remove('acn-medindo');
    // Tudo o que foi gravado acima (e a classe) volta ao observador como "mudança"; ela não é da tela e não pode agendar outra rodada (era o laço sem fim).
    // As mudanças da tela já foram entregues antes desta rodada começar (o observador roda ao fim de cada tarefa), então aqui só há as nossas.
    observador?.takeRecords();
  }
}

function medirEGravar(raizes: Element[]) {
  // ── fundos primeiro (o texto é medido já sobre o fundo corrigido) ──
  const todos: HTMLElement[] = [];
  for (const raiz of raizes) {
    todos.push(raiz as HTMLElement);
    raiz.querySelectorAll<HTMLElement>('*').forEach(el => todos.push(el));
  }
  // (1) limpa: a tela pode ter trocado a cor, então tudo é reavaliado do zero. Só escrita, nenhuma leitura de estilo no meio.
  for (const el of todos) if (el.hasAttribute('data-acn-escuro-fundo')) limparFundo(el);
  // (2) mede: só leitura
  const fundos: [HTMLElement, string][] = [];
  for (const el of todos) {
    const novo = fundoEscuroPara(el);
    if (novo) fundos.push([el, novo]);
  }
  // (3) grava: só escrita
  for (const [el, cor] of fundos) { el.setAttribute('data-acn-escuro-fundo', ''); el.style.setProperty('--acn-escuro-fundo', cor); }

  // ── textos: os elementos que têm texto próprio e os campos de formulário (o texto digitado não é nó de texto) ──
  const comTexto: HTMLElement[] = [];
  const vistos = new Set<Element>();
  for (const raiz of raizes) {
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    let n: Node | null;
    while ((n = w.nextNode())) {
      const el = n.parentElement;
      if (!el || vistos.has(el) || !n.nodeValue?.trim()) continue;
      vistos.add(el);
      comTexto.push(el);
    }
    raiz.querySelectorAll<HTMLElement>('input, select, textarea').forEach(el => { if (!vistos.has(el)) { vistos.add(el); comTexto.push(el); } });
  }
  for (const el of comTexto) if (el.hasAttribute('data-acn-escuro-texto')) limparTexto(el);
  const cache = novoCache();
  const textos: [HTMLElement, string][] = [];
  for (const el of comTexto) {
    const novo = textoNovoPara(el, cache);
    if (novo) textos.push([el, novo]);
  }
  for (const [el, cor] of textos) { el.setAttribute('data-acn-escuro-texto', ''); el.style.setProperty('--acn-escuro-texto', cor); }
}

function agendar(el: Element) {
  pendentes.add(el);
  if (!agendado) agendado = window.setTimeout(processar, 60);
}

export function iniciarContrasteEscuro() {
  if (typeof MutationObserver === 'undefined') return;
  const obs = new MutationObserver(lista => {
    if (!ligado()) return;
    for (const m of lista) {
      if (m.type === 'childList') {
        m.addedNodes.forEach(n => { if (n.nodeType === 1) agendar(n as Element); else if (n.parentElement) agendar(n.parentElement); });
      } else if (m.type === 'attributes') {
        // a própria peça mudou (cor, classe, desabilitada): ela e o que há dentro dela são medidos de novo
        agendar(m.target as Element);
      } else if (m.type === 'characterData' && m.target.parentElement) {
        agendar(m.target.parentElement);
      }
    }
  });
  observador = obs;
  const ligar = () => {
    obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'disabled'], characterData: true });
    // liga/desliga junto com o tema (só quando o escuro de fato mudou: a classe acn-medindo, posta no corpo durante uma rodada, também mexe na classe do corpo)
    let eraEscuro = ligado();
    new MutationObserver(() => {
      const agora = ligado();
      if (agora === eraEscuro) return;
      eraEscuro = agora;
      if (agora) agendar(document.body); else limparTudo();
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    if (ligado()) agendar(document.body);
  };
  if (document.body) ligar(); else document.addEventListener('DOMContentLoaded', ligar);
}
