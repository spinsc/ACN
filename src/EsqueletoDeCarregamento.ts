// "Carregando…" solto vira o esqueleto do conteúdo (o visual está em design.css, `[data-acn-carregando]`).
//
// Era a última função viva do TonsVisuais.ts, aposentado na 13a (03/12/2026): medido em 105 vistas, ele já não marcava botão, etiqueta, aba nem cartão
// (as telas passaram a usar as peças do guia), mas a troca do texto "Carregando…" pelo esqueleto aparece em ~419 lugares do código e a pessoa vê. Decisão do usuário
// em 03/12/2026: manter só isto. Trocar os 419 usos por uma peça do guia (`Carregando`) é uma fatia à parte; quando sair, este arquivo some.
// Só olha texto: nenhum clique, texto nem cor de botão ou etiqueta muda.

const FORA = '.acn-main-tv, .acn-sidebar, .acn-header, .acn-dialogo, .acn-avisos, [data-acn-cor-livre], svg';
const RE_CARREGANDO = /^[\s⏳⌛]*carregando(\s|\.|…|$)[^]{0,40}$/i;

function marcarCarregando(raiz: Element) {
  const alvos: Element[] = [];
  if (raiz.tagName === 'DIV' || raiz.tagName === 'TD' || raiz.tagName === 'P') alvos.push(raiz);
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  let n: Node | null;
  while ((n = w.nextNode())) {
    const v = n.nodeValue || '';
    if (v.length < 60 && /carregando/i.test(v) && n.parentElement) alvos.push(n.parentElement);
  }
  for (const el of alvos) {
    if (!/^(DIV|TD|P)$/.test(el.tagName) || el.closest(FORA)) continue;
    const eh = el.childElementCount === 0 && RE_CARREGANDO.test(el.textContent || '');
    if (eh && !el.hasAttribute('data-acn-carregando')) { el.setAttribute('data-acn-carregando', ''); el.setAttribute('aria-busy', 'true'); }
    else if (!eh && el.hasAttribute('data-acn-carregando')) { el.removeAttribute('data-acn-carregando'); el.removeAttribute('aria-busy'); }
  }
}

const pendentes = new Set<Element>();
let agendado = false;

function processar() {
  agendado = false;
  for (const raiz of pendentes) { if (raiz.isConnected) marcarCarregando(raiz); }
  pendentes.clear();
}

function agendar(el: Element) {
  pendentes.add(el);
  if (!agendado) { agendado = true; queueMicrotask(processar); }
}

export function iniciarEsqueletoDeCarregamento() {
  if (typeof MutationObserver === 'undefined') return;
  const obs = new MutationObserver(lista => {
    for (const m of lista) {
      if (m.type === 'childList') {
        m.addedNodes.forEach(n => { if (n.nodeType === 1) agendar(n as Element); });
        // o texto de um elemento mudou (ex.: "Carregando…" virou o conteúdo, ou o contrário)
        if (m.target.nodeType === 1 && ((m.target as Element).tagName === 'SPAN' || (m.target as Element).hasAttribute('data-acn-carregando'))) agendar(m.target as Element);
      } else if (m.type === 'characterData') {
        const p = m.target.parentElement;
        if (p && (p.tagName === 'SPAN' || p.hasAttribute('data-acn-carregando') || /carregando/i.test(m.target.nodeValue || ''))) agendar(p);
      }
    }
  });
  const ligar = () => {
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    agendar(document.body);
  };
  if (document.body) ligar(); else document.addEventListener('DOMContentLoaded', ligar);
}
