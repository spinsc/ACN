// ─────────────────────────────────────────────────────────────────────────────
// VOLTA DO CURSOR — depois de uma pergunta do sistema, a pessoa continua digitando de onde parou (pedido do Matheus em 28/12/2026).
//
// Vale para toda pergunta (confirmar, pedirTexto, escolher e perguntarSaida, Feedback.tsx), sem nada a fazer na tela. Eram três defeitos:
//  1. o foco voltava ao campo, mas a "seleção da página" era reposta por cima: o campo parecia ativo e a letra não entrava;
//  2. responder clicando fora da pergunta tirava o cursor de qualquer campo (o clique terminava depois da resposta);
//  3. quem clicava num botão (o ✕, uma aba) já tinha saído do campo quando a pergunta vinha, e o foco voltava só ao botão.
//
// No caso 3 o cursor só volta ao campo quando a resposta foi FICAR (Continuar, Cancelar, Voltar sem gravar, Esc): no "sim" a ação segue e quem manda é ela.
// Quem usa o teclado (Tab até o botão e Enter) continua no botão, busca não conta como digitação (devolver o cursor reabriria os resultados), e data também não:
// o navegador só devolve o cursor ao dia, e uma data pela metade ficaria errada.
// ─────────────────────────────────────────────────────────────────────────────
import { SELETOR_DE_JANELA, ehCampoDeBusca } from './JanelaFecharForaRegras';

type Caixa = HTMLInputElement | HTMLTextAreaElement;
/** O campo e o lugar do cursor nele quando a pessoa parou de digitar (`de`/`ate` nulos = campo que não diz, como o de número). */
type Campo = { el: HTMLElement; de: number | null; ate: number | null; selecao: Range[] };
export type Cursor = { foco: Element | null; selecao: Range[]; campo: Campo | null };

const BOTOES = ['button', 'submit', 'reset', 'image'];
const SEM_TEXTO = [...BOTOES, 'hidden', 'checkbox', 'radio', 'file', 'color', 'range', 'date', 'datetime-local', 'month', 'week', 'time'];
const ehCaixa = (el: Element | null): el is Caixa => el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && !SEM_TEXTO.includes(el.type));
const ehDeDigitar = (el: Element | null): el is HTMLElement => ehCaixa(el) || (el instanceof HTMLElement && el.isContentEditable);
/** Lista, caixinha, data, arquivo: quem estava nele escolheu estar nele, então é para ele que se volta. */
const ehOutroCampo = (el: Element | null) => el instanceof HTMLSelectElement || (el instanceof HTMLInputElement && SEM_TEXTO.includes(el.type) && !BOTOES.includes(el.type));

function selecaoDaPagina(): Range[] {
  const sel = window.getSelection();
  return sel ? Array.from({ length: sel.rangeCount }, (_, i) => sel.getRangeAt(i).cloneRange()) : [];
}
function reporSelecao(selecao: Range[]) {
  const sel = selecao.length ? window.getSelection() : null;
  if (!sel) return;
  sel.removeAllRanges();
  selecao.forEach(r => sel.addRange(r));
}

function fotografar(el: HTMLElement): Campo {
  if (!ehCaixa(el)) return { el, de: null, ate: null, selecao: selecaoDaPagina() };
  return { el, de: el.selectionStart, ate: el.selectionEnd, selecao: [] };
}

/** O campo em que se digitava quando o último clique tirou o cursor dele. */
let saiuDe: Campo | null = null;

function campoDoClique(): Campo | null {
  const el = document.activeElement;
  if (!ehDeDigitar(el) || (ehCaixa(el) && el.readOnly)) return null;
  if (ehCampoDeBusca({ tipo: el.getAttribute('type'), papel: el.getAttribute('role'), dica: el.getAttribute('placeholder'), rotulo: el.getAttribute('aria-label') })) return null;
  return fotografar(el);
}

/** O campo está na janela da frente, ou se abriu outra por cima dele? (Voltar do navegador com a Nova OP aberta sobre o card: a letra entraria no título, escondido.)
 *  Aviso no canto e menu ⋯ podem estar na frente do campo e não são janela: vale a primeira janela daquele ponto. */
function naJanelaDaFrente({ el }: Campo): boolean {
  const r = el.getBoundingClientRect(), dentro = (v: number, max: number) => Math.min(Math.max(v, 0), max - 1);
  const noPonto = document.elementsFromPoint(dentro(r.left + r.width / 2, window.innerWidth), dentro(r.top + r.height / 2, window.innerHeight));
  return (noPonto.map(e => e.closest(SELETOR_DE_JANELA)).find(Boolean) ?? null) === el.closest(SELETOR_DE_JANELA);
}

/** Quando uma pergunta abriu ou foi respondida pela última vez. */
let mudouEm = -Infinity;

/** Ligado uma vez, em main.tsx. O que acontece dentro da própria pergunta não conta, e o clique num item do menu ⋯ é continuação do clique no ⋯. */
export function iniciarVoltaDoCursor() {
  const naoConta = (e: Event) => e.target instanceof Element && !!e.target.closest('.acn-dialogo-fundo, [role="menu"]');
  // no aperto o cursor ainda está no campo: o navegador só o tira depois deste aviso
  document.addEventListener('mousedown', e => { if (!naoConta(e)) saiuDe = campoDoClique(); }, true);
  document.addEventListener('keydown', e => { if (!naoConta(e)) saiuDe = null; }, true);
  // Clique duplo: o segundo cairia no que acabou de aparecer. Na resposta, no que estava atrás (a lista de itens que reabre com o cursor trocaria o que foi digitado);
  // na abertura (clique duplo no ✕), no fundo da pergunta, que piscava e sumia. Decide-se no aperto e vale até a soltura.
  let barrando = false;
  const segundoClique = (e: MouseEvent) => {
    if (e.type === 'mousedown') barrando = performance.now() - mudouEm < 500;
    if (barrando && e.detail > 1) { e.preventDefault(); e.stopImmediatePropagation(); }
  };
  (['mousedown', 'mouseup', 'click', 'dblclick'] as const).forEach(tipo => window.addEventListener(tipo, segundoClique, true));
}

/** Na hora em que a pergunta aparece: guarda onde a pessoa estava. */
export function guardarCursor(): Cursor {
  mudouEm = performance.now();
  const foco = document.activeElement;
  return { foco, selecao: selecaoDaPagina(), campo: ehDeDigitar(foco) ? fotografar(foco) : !ehOutroCampo(foco) && saiuDe && naJanelaDaFrente(saiuDe) ? saiuDe : null };
}

function voltarAoCampo({ el, de, ate, selecao }: Campo): boolean {
  if (!el.isConnected) return false;
  el.focus({ preventScroll: true });
  if (document.activeElement !== el) return false;   // desligado ou escondido
  if (!ehCaixa(el)) reporSelecao(selecao);
  // o campo de dinheiro completa os centavos quando o cursor sai, e o navegador o deixaria no fim do texto
  else if (de !== null && ate !== null) el.setSelectionRange(de, ate);
  return true;
}

/** Na resposta. `ficou` = a pessoa preferiu ficar onde estava. */
export function devolverCursor(c: Cursor, ficou: boolean) {
  mudouEm = performance.now();
  try {
    if (c.campo && (c.campo.el === c.foco || ficou) && voltarAoCampo(c.campo)) return;
    if (c.foco instanceof HTMLElement && c.foco !== document.body && c.foco.isConnected) c.foco.focus({ preventScroll: true });
    // "Inserir link" e afins mexem no trecho selecionado do editor depois da resposta (o navegador leva o foco junto): só quando a ação segue
    if (!ficou) reporSelecao(c.selecao);
  } catch { /* o campo já saiu da tela */ }
}
