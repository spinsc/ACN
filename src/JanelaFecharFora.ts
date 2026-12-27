// ─────────────────────────────────────────────────────────────────────────────
// CLICAR FORA FECHA A JANELA, perguntando antes quando há algo por salvar (pedido do usuário em 14/12/2026).
//
// Um ouvinte único no documento (como o ProtecaoDeFundo.ts e o SoltarArquivos.ts), em vez de 277 janelas mexidas uma a uma: toda janela, inclusive
// as novas, já nasce com isto. As regras estão em JanelaFecharForaRegras.ts.
//
// O que conta como "mudou": campo digitado ou alterado cujo valor é diferente do de antes (digitar e apagar de volta não conta), arquivo escolhido,
// assinatura desenhada, botão liga/desliga (aria-pressed), seleção das listas do sistema (SelectBusca, SelectMultiplo) e os botões que tiram linha.
// Campo de busca não conta.
//
// Fechar = clicar no botão de fechar da própria janela, para a regra dela (perguntas, limpezas) valer. "Fechar sem salvar" já é a confirmação:
// a janela não pergunta de novo. "Salvar e fechar" clica no Salvar da própria janela, então as conferências e os avisos são os de sempre; se o
// salvar não passar, a janela fica aberta.
// ─────────────────────────────────────────────────────────────────────────────
import { perguntarSaida, semPerguntarDeNovo, ouvirAvisos, type Tom } from './Feedback';
import {
  SELETOR_DE_JANELA, SELETOR_DE_DETALHE, SELETOR_DE_FUNDO_SEPARADO, SELETOR_DE_CABECALHO, SELETOR_DE_RODAPE, SELETOR_DE_LINHA,
  ehRotuloOcupado, ehRotuloDeTirar, ehRotuloDeParte, ehCampoDeBusca, escolherBotaoDeFechar, escolherBotaoDeGravar, type BotaoDaJanela,
} from './JanelaFecharForaRegras';

type Estado = {
  /** valor de cada campo (ou botão liga/desliga) antes de a pessoa mexer */
  originais: Map<Element, string>;
  mexidos: Set<Element>;
  /** listas do sistema (SelectBusca, SelectMultiplo): de que valor para qual */
  escolhas: Map<Element, { antes: string; agora: string }>;
  /** mudança que não se compara pelo valor (arquivo, assinatura, linha tirada, resultado escolhido) */
  estrutura: boolean;
  /** a pessoa digitou numa busca: o próximo clique num resultado escolhe algo */
  buscou: boolean;
  /** quando o botão principal de salvar foi clicado (um aviso verde logo depois zera a comparação) */
  salvouEm: number;
};

/** Onde se guarda "o que mudou": as janelas e o detalhe ao lado da lista. O mais próximo vale: janela aberta de dentro do detalhe conta só para ela. */
const SELETOR_COM_ESTADO = `${SELETOR_DE_JANELA}, ${SELETOR_DE_DETALHE}`;

const estados = new WeakMap<Element, Estado>();
const janelasComSalvar = new Set<HTMLElement>();

function estadoDe(janela: Element): Estado {
  let e = estados.get(janela);
  if (!e) { e = { originais: new Map(), mexidos: new Set(), escolhas: new Map(), estrutura: false, buscou: false, salvouEm: 0 }; estados.set(janela, e); }
  return e;
}

function janelaDe(alvo: EventTarget | null): HTMLElement | null {
  return alvo instanceof Element ? alvo.closest<HTMLElement>(SELETOR_COM_ESTADO) : null;
}

function valorDe(el: Element): string | null {
  if (el instanceof HTMLInputElement) return el.type === 'checkbox' || el.type === 'radio' ? String(el.checked) : el.value;
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return el.value;
  if (el instanceof HTMLElement && el.isContentEditable) return el.innerHTML;
  return el.getAttribute('aria-pressed') ?? el.getAttribute('aria-checked');
}

/** É um campo de formulário (e a janela não marcou para não contar)? */
function campoDeFormulario(el: EventTarget | null): el is HTMLElement {
  if (!(el instanceof HTMLElement) || el.closest('[data-acn-nao-suja]')) return false;
  if (el instanceof HTMLInputElement) return !['button', 'submit', 'reset', 'hidden'].includes(el.type);
  return el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || el.isContentEditable;
}

function ehBusca(el: HTMLElement): boolean {
  return ehCampoDeBusca({ tipo: el.getAttribute('type'), papel: el.getAttribute('role'), dica: el.getAttribute('placeholder'), rotulo: el.getAttribute('aria-label') });
}

/** Campo que conta para "há alteração": os de formulário, menos busca e filtro. */
function campoQueConta(el: EventTarget | null): el is HTMLElement {
  return campoDeFormulario(el) && !ehBusca(el);
}

function guardarAntes(el: EventTarget | null) {
  const janela = janelaDe(el);
  if (!janela || !campoQueConta(el)) return;
  const est = estadoDe(janela);
  if (!est.originais.has(el)) { const v = valorDe(el); if (v !== null) est.originais.set(el, v); }
}

function temAlteracao(janela: Element): boolean {
  // janela com lista e detalhe dentro: o que está por salvar no detalhe também é da janela
  for (const d of janela.querySelectorAll(SELETOR_DE_DETALHE)) if (temAlteracao(d)) return true;
  const est = estados.get(janela);
  if (!est) return false;
  if (est.estrutura) return true;
  for (const { antes, agora } of est.escolhas.values()) if (antes !== agora) return true;
  for (const el of est.mexidos) {
    if (!el.isConnected) return true;   // o campo saiu da tela (outra aba, outro passo): não dá para conferir, vale como mudado
    const antes = est.originais.get(el);
    if (antes === undefined || valorDe(el) !== antes) return true;
  }
  return false;
}

function zerar(janela: Element) {
  const est = estados.get(janela);
  if (est) { est.originais.clear(); est.mexidos.clear(); est.escolhas.clear(); est.estrutura = false; est.buscou = false; est.salvouEm = 0; }
  // o detalhe segurava o registro que a pessoa abriu enquanto havia algo por salvar: agora pode mostrar o de agora (ListaDetalhe)
  if (janela.matches(SELETOR_DE_DETALHE)) janela.dispatchEvent(new CustomEvent('acn:detalhe-limpo'));
}

// ── os botões da janela ──────────────────────────────────────────────────────
function descrever(b: HTMLButtonElement, janela: Element): BotaoDaJanela {
  const dentro = (sel: string) => { const x = b.closest(sel); return !!x && x !== janela && janela.contains(x); };
  return {
    texto: b.textContent || '',
    nome: b.getAttribute('aria-label') || b.title || '',
    marcaFechar: b.hasAttribute('data-acn-fechar'),
    marcaSalvar: b.hasAttribute('data-acn-salvar'),
    marcaParte: b.hasAttribute('data-acn-parte'),
    classeFechar: b.classList.contains('acn-fechar') || b.classList.contains('modal-close'),
    noCabecalho: dentro(SELETOR_DE_CABECALHO),
    noRodape: dentro(SELETOR_DE_RODAPE),
    emLinha: dentro(SELETOR_DE_LINHA),
    primario: /\b(acn-b-primario|acn-b-sucesso|btn-primary|btn-success|primario)\b/.test(b.className),
    desligado: b.disabled,
  };
}

function botoesDe(janela: Element): HTMLButtonElement[] {
  return Array.from(janela.querySelectorAll('button')).filter(b => b.closest(SELETOR_COM_ESTADO) === janela && b.getClientRects().length > 0);
}

function botaoDe(janela: Element, qual: 'fechar' | 'salvar'): HTMLButtonElement | null {
  const botoes = botoesDe(janela);
  const lista = botoes.map(b => descrever(b, janela));
  const i = qual === 'fechar' ? escolherBotaoDeFechar(lista) : escolherBotaoDeGravar(lista);
  return i >= 0 ? botoes[i] : null;
}

/** Algo mudado em um bloco que tem botão próprio de gravar (e não é o salvar da janela)? Devolve o rótulo desse botão. */
function parteComBotaoProprio(janela: Element, principal: HTMLButtonElement): string {
  const est = estados.get(janela);
  if (!est) return '';
  const outros = botoesDe(janela).filter(b => b !== principal && ehRotuloDeParte(b.textContent || ''));
  if (!outros.length) return '';
  for (const campo of est.mexidos) {
    if (!campo.isConnected || valorDe(campo) === est.originais.get(campo)) continue;
    for (let bloco = campo.parentElement; bloco && bloco !== janela && !bloco.contains(principal); bloco = bloco.parentElement) {
      const botao = outros.find(b => bloco.contains(b));
      if (botao) return (botao.textContent || '').trim();
    }
  }
  return '';
}

/** Há uma gravação em andamento? Aí o clique fora não faz nada. */
function ocupada(janela: Element): boolean {
  return !!janela.querySelector('[aria-busy="true"]') || botoesDe(janela).some(b => b.disabled && ehRotuloOcupado(b.textContent || ''));
}

/** Há uma lista ou um menu aberto? O primeiro clique fora fecha só a lista, não a janela. */
function haListaAberta(): boolean {
  return !!document.querySelector('.acn-selbusca-lista, .acn-selmulti-lista, .acn-menu, [aria-haspopup][aria-expanded="true"]');
}

// ── fechar, perguntar e salvar ───────────────────────────────────────────────
let liberado = false;      // o clique no fundo que nós mesmos mandamos passa direto
let perguntando = false;

function fechar(janela: HTMLElement, fundo: HTMLElement, semPerguntar: boolean) {
  const botao = botaoDe(janela, 'fechar');
  if (semPerguntar) zerar(janela);   // já respondido: o ✕ da própria janela não pergunta de novo (podeDescartarJanela)
  const clicar = () => {
    if (botao) { botao.click(); return; }
    // sem botão de fechar: vale a regra de clicar no fundo que a própria janela tiver
    liberado = true;
    try { fundo.click(); } finally { liberado = false; }
  };
  if (semPerguntar) semPerguntarDeNovo(clicar); else clicar();
}

/** Clica no Salvar da própria janela (ou detalhe) e espera o resultado: 'salvou' (aviso verde, e ela continua de pé), 'sumiu' (fechou sozinha) ou 'ficou'. */
function salvarPeloBotao(janela: HTMLElement, depois: (r: 'salvou' | 'sumiu' | 'ficou') => void) {
  const botao = botaoDe(janela, 'salvar');
  if (!botao || botao.disabled) { depois('ficou'); return; }
  let aviso: Tom | null = null;
  const parar = ouvirAvisos(t => { if (t !== 'info') aviso = t; });
  botao.click();
  const inicio = Date.now();
  const olhar = () => {
    const resposta = aviso as Tom | null;   // o ouvinte muda a variável por fora; o `as` impede o TypeScript de estreitar para null
    // fechou sozinha, ou o salvar não passou (a pessoa fica na janela com o aviso), ou demorou demais
    if (!janela.isConnected) { parar(); depois('sumiu'); return; }
    if (resposta === 'erro' || resposta === 'atencao' || Date.now() - inicio > 30000) { parar(); depois('ficou'); return; }
    // o aviso verde, ou a parte que grava sem aviso e deixa de ter o que salvar (uma observação que some da caixa ao gravar)
    if ((resposta === 'ok' || !temAlteracao(janela)) && !ocupada(janela)) { parar(); depois('salvou'); return; }
    setTimeout(olhar, 150);
  };
  setTimeout(olhar, 150);
}

function salvarEFechar(janela: HTMLElement, fundo: HTMLElement) {
  salvarPeloBotao(janela, r => {
    // salvou mas a janela continua de pé: fecha
    if (r === 'salvou') setTimeout(() => { if (janela.isConnected) fechar(janela, fundo, true); }, 400);
  });
}

async function perguntar(janela: HTMLElement, fundo: HTMLElement) {
  if (perguntando) return;
  perguntando = true;
  try {
    const salvar = botaoDe(janela, 'salvar');
    const parte = salvar ? parteComBotaoProprio(janela, salvar) : '';
    const resposta = await perguntarSaida({ podeSalvar: !!salvar && !parte, salvarDesligado: !!salvar?.disabled, parte });
    if (!janela.isConnected || resposta === 'continuar') return;
    if (resposta === 'descartar') fechar(janela, fundo, true);
    else salvarEFechar(janela, fundo);
  } finally { perguntando = false; }
}

// ── o detalhe ao lado da lista (visual novo, R15) ────────────────────────────
/** Os detalhes de um pedaço da tela (o de dentro primeiro). Sem `onde`, os da página: pode haver um na tela e outro na janela por cima dela. */
const detalhesEm = (onde?: Element | null) => Array.from((onde ?? document).querySelectorAll<HTMLElement>(SELETOR_DE_DETALHE)).reverse();

/** Há algo digitado e não salvo no detalhe aberto? (a releitura da lista usa isto para não trocar o registro debaixo de quem digita) */
export function detalheTemAlteracao(onde?: Element | null): boolean {
  return detalhesEm(onde).some(temAlteracao);
}

/** A tela mudou algo por um caminho que não é um campo (arquivo solto, pessoa acrescentada numa lista): conta como digitado. `de` = qualquer elemento de dentro do detalhe ou da janela. */
export function avisarAlteracao(de: Element | null, antes: string, agora: string) {
  de?.dispatchEvent(new CustomEvent('acn:alterado', { bubbles: true, detail: { antes, agora } }));
}

/** A tela gravou por um caminho que não é o botão Salvar (uma ação, um atalho): o que está no detalhe passa a ser o gravado. */
export function marcarDetalheGravado(onde?: Element | null) {
  detalhesEm(onde).forEach(zerar);
}

/** Um pedaço do detalhe (ou da janela) gravou sozinho: só ele deixa de contar como mudado. `bloco` = o pedaço gravado; os campos que saíram da tela depois da gravação também deixam
 *  de contar, mas o que está digitado em outro pedaço continua por salvar. */
export function marcarBlocoGravado(bloco: Element | null, tudoDentro = true) {
  const janela = janelaDe(bloco), est = janela && estados.get(janela);
  if (!bloco || !janela || !est) return;
  const gravado = (el: Element) => !el.isConnected || (tudoDentro && bloco.contains(el));
  est.mexidos.forEach(el => { if (gravado(el)) { est.mexidos.delete(el); est.originais.delete(el); } });
  est.escolhas.forEach((_, el) => { if (gravado(el)) est.escolhas.delete(el); });
  est.estrutura = false;
  if (!temAlteracao(janela) && janela.matches(SELETOR_DE_DETALHE)) janela.dispatchEvent(new CustomEvent('acn:detalhe-limpo'));
}

/** Salva o detalhe e diz se dá para sair. Se a pessoa voltar a mexer enquanto se espera a resposta, desiste de sair: ela é quem manda agora. */
function salvarDetalhe(detalhe: HTMLElement): Promise<boolean> {
  return new Promise(ok => {
    const desistir = () => terminar(false);
    const terminar = (pode: boolean) => { ['pointerdown', 'keydown'].forEach(t => document.removeEventListener(t, desistir, true)); ok(pode); };
    salvarPeloBotao(detalhe, r => terminar(r !== 'ficou'));
    ['pointerdown', 'keydown'].forEach(t => document.addEventListener(t, desistir, true));
  });
}

/** Pergunta antes de trocar de item, de aba ou de tela com algo por salvar no detalhe. `true` = pode sair. A mesma pergunta das janelas.
 *  `onde` = o pedaço da tela de que se está saindo (a lista, a janela); sem ele, a página inteira. */
export async function podeSairDoDetalhe(onde?: Element | null): Promise<boolean> {
  const detalhe = detalhesEm(onde).find(temAlteracao);
  if (!detalhe) return true;
  if (perguntando || ocupada(detalhe)) return false;   // já perguntando, ou gravando agora: fica onde está
  perguntando = true;
  try {
    const salvar = botaoDe(detalhe, 'salvar');
    const parte = salvar ? parteComBotaoProprio(detalhe, salvar) : '';
    const resposta = await perguntarSaida({ podeSalvar: !!salvar && !parte, salvarDesligado: !!salvar?.disabled, parte });
    if (resposta === 'continuar') return false;
    if (resposta === 'salvar' && detalhe.isConnected && !await salvarDetalhe(detalhe)) return false;
    zerar(detalhe);
  } finally { perguntando = false; }
  return podeSairDoDetalhe(onde);   // pode haver outro por salvar
}

/** ✕ e Cancelar que jogam fora o que foi digitado: a mesma pergunta do clique fora, sem "Salvar". `true` = pode fechar. `alvo` = o botão clicado. */
export async function podeDescartarJanela(alvo: Element | null): Promise<boolean> {
  const janela = janelaDe(alvo);
  if (!janela || !temAlteracao(janela)) return true;
  if (perguntando || ocupada(janela)) return false;
  perguntando = true;
  try {
    if (await perguntarSaida({ podeSalvar: false, salvarDesligado: false }) !== 'descartar') return false;
    zerar(janela);
    return true;
  } finally { perguntando = false; }
}

// ── os ouvintes ──────────────────────────────────────────────────────────────
let apertouEm: EventTarget | null = null;
let soltouEm: EventTarget | null = null;
let listaNoAperto = false;

/** Clique DENTRO de uma janela: botão que muda o formulário sem digitar, e o salvar principal. */
function aoClicarDentro(alvo: Element) {
  const janela = janelaDe(alvo);
  const botao = alvo.closest<HTMLElement>('button, [role="button"], [role="switch"], [role="radio"], [role="checkbox"]');
  if (!janela || !botao || botao.closest('[data-acn-nao-suja]')) return;
  const est = estadoDe(janela);
  if (botao.hasAttribute('aria-pressed') || botao.hasAttribute('aria-checked')) {
    // o grupo inteiro é guardado (antes de a tela responder): escolher outro e voltar ao primeiro não conta como mudança
    const grupo = botao.parentElement?.querySelectorAll('[aria-pressed], [aria-checked]') ?? [botao];
    grupo.forEach(b => { if (!est.originais.has(b)) est.originais.set(b, valorDe(b) ?? ''); est.mexidos.add(b); });
    return;
  }
  if (botao.hasAttribute('data-acn-altera')) est.estrutura = true;
  else if (!botao.closest(`${SELETOR_DE_CABECALHO}, ${SELETOR_DE_RODAPE}, [data-acn-imediato]`)
    && ehRotuloDeTirar(botao.getAttribute('aria-label') || botao.title || botao.textContent || '')) est.estrutura = true;
  if (botao instanceof HTMLButtonElement && botao === botaoDe(janela, 'salvar')) { est.salvouEm = Date.now(); janelasComSalvar.add(janela); }
}

function aoClicar(e: MouseEvent) {
  if (liberado || e.defaultPrevented) return;
  const alvo = e.target;
  if (!(alvo instanceof HTMLElement)) return;
  const separado = alvo.matches(SELETOR_DE_FUNDO_SEPARADO);
  const janela = separado || alvo.matches(SELETOR_DE_JANELA) ? janelaDe(alvo) : null;
  if (!janela) { aoClicarDentro(alvo); return; }
  if (janela.hasAttribute('data-acn-nao-fecha')) return;   // aviso que pede "Entendi", janela obrigatória ou só de espera

  const barrar = () => { e.stopPropagation(); e.preventDefault(); };
  if (soltouEm && soltouEm !== alvo) { barrar(); return; }                              // apertou fora e soltou dentro da janela
  if (e.clientX > alvo.getBoundingClientRect().left + alvo.clientWidth) return;          // barra de rolagem do fundo
  if (listaNoAperto || ocupada(janela)) { barrar(); return; }
  if (!temAlteracao(janela)) {
    const botao = botaoDe(janela, 'fechar');
    if (botao) { barrar(); botao.click(); }
    return;   // sem botão de fechar, segue a regra da própria janela (se ela tiver)
  }
  barrar();
  // lista e detalhe dentro da janela: o Salvar da janela não grava o detalhe, então ele é perguntado antes, à parte
  if (detalheTemAlteracao(janela)) {
    void podeSairDoDetalhe(janela).then(pode => {
      if (!pode || !janela.isConnected) return;
      if (temAlteracao(janela)) void perguntar(janela, alvo); else fechar(janela, alvo, false);
    });
    return;
  }
  void perguntar(janela, alvo);
}

export function iniciarJanelaFecharFora() {
  const no = (tipo: string, fn: (e: Event) => void) => document.addEventListener(tipo, fn, true);
  no('focusin', e => guardarAntes(e.target));
  no('keydown', e => guardarAntes(e.target));
  no('beforeinput', e => guardarAntes(e.target));
  no('pointerdown', e => {
    apertouEm = e.target; soltouEm = null; listaNoAperto = haListaAberta();
    guardarAntes(e.target);
    if (e.target instanceof Element) {
      guardarAntes(e.target.closest('label')?.control ?? null);
      const janela = janelaDe(e.target);
      if (janela && e.target instanceof HTMLCanvasElement) estadoDe(janela).estrutura = true;   // assinatura
      // buscou e clicou num resultado (a escolha não gera evento): a linha do resultado tem o cursor de clique. No aperto, porque a lista some ao escolher.
      if (janela && estados.get(janela)?.buscou && !e.target.closest(`input, textarea, select, [role="tab"], [data-acn-nao-suja], ${SELETOR_DE_CABECALHO}, ${SELETOR_DE_RODAPE}`)
        && getComputedStyle(e.target).cursor === 'pointer') estadoDe(janela).estrutura = true;
    }
  });
  no('pointerup', e => { soltouEm = apertouEm === null ? null : e.target; });
  const mudou = (e: Event) => {
    const el = e.target;
    const janela = janelaDe(el);
    if (!janela || !campoDeFormulario(el)) return;
    const est = estadoDe(janela);
    // a lista do SelectBusca (combobox) avisa sozinha quando o valor muda; as outras buscas, só pelo clique no resultado
    if (ehBusca(el)) { if (el.getAttribute('role') !== 'combobox') est.buscou = true; return; }
    // arquivo: a tela costuma limpar o campo depois de ler, então não dá para comparar pelo valor
    if (el instanceof HTMLInputElement && el.type === 'file') { if (el.files?.length) est.estrutura = true; return; }
    est.mexidos.add(el);
  };
  no('input', mudou);
  no('change', mudou);
  no('acn:alterado', e => {
    const janela = janelaDe(e.target);
    const d = (e as CustomEvent<{ antes: string; agora: string }>).detail;
    if (!janela || !(e.target instanceof Element) || e.target.closest('[data-acn-nao-suja]')) return;
    const est = estadoDe(janela);
    est.escolhas.set(e.target, { antes: est.escolhas.get(e.target)?.antes ?? d.antes, agora: d.agora });
  });
  document.addEventListener('click', aoClicar, true);
  // salvou pelo botão principal e veio o aviso verde: o que está na janela passa a ser o gravado
  ouvirAvisos(tom => {
    janelasComSalvar.forEach(janela => {
      const est = estados.get(janela);
      if (!janela.isConnected) { janelasComSalvar.delete(janela); return; }
      if (tom === 'ok' && est && est.salvouEm && Date.now() - est.salvouEm < 20000) zerar(janela);
    });
  });
}
