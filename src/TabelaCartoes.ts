// Tabelas no CELULAR (toque + tela até 639px): listas viram cartões
// "Rótulo: valor"; planilhas (muitos campos editáveis) rolam para o lado com a
// 1ª coluna fixa. O visual fica em responsivo.css (.acn-tab-cartoes /
// .acn-tab-planilha); aqui só se marca cada tabela e se copia o texto do
// cabeçalho para data-rotulo de cada célula.
//
// No computador isto não faz nada: sem aparelho de toque o observador nem liga.
// Não reescreve as tabelas das telas — funciona em todas, inclusive as novas.
//
// 11/12/2026 (a página travava em celular + modo escuro nas telas de tabela grande): duas mudanças aqui.
//  - Só se escreve o que muda de verdade. `classList.add` de uma classe que já existe e `classList.remove` de uma que não existe CONTAM como
//    mudança para quem observa a página (o guarda de contraste do modo escuro), então cada varredura, mesmo sem nada novo, mandava o guarda
//    remedir a tabela inteira.
//  - A varredura olha só as tabelas em que algo mudou, não todas as tabelas da página a cada nó que a tela acrescenta.

const CELULAR = '(hover: none) and (pointer: coarse) and (max-width: 639.98px)';

function textoCabecalho(th: Element): string {
  return (th.textContent || '').replace(/\s+/g, ' ').trim();
}

function rotulosDaTabela(tabela: HTMLTableElement): string[] | null {
  const linhaCab = tabela.tHead?.rows[tabela.tHead.rows.length - 1];
  if (!linhaCab) return null;
  const rotulos: string[] = [];
  for (const th of Array.from(linhaCab.cells)) {
    const n = Math.max(1, th.colSpan || 1);
    for (let i = 0; i < n; i++) rotulos.push(textoCabecalho(th));
  }
  return rotulos;
}

function ehPlanilha(tabela: HTMLTableElement): boolean {
  const corpo = tabela.tBodies[0];
  if (!corpo) return false;
  let celulas = 0, comCampo = 0;
  for (const tr of Array.from(corpo.rows).slice(0, 20)) {
    for (const td of Array.from(tr.cells)) {
      celulas++;
      if (td.querySelector('input:not([type=checkbox]):not([type=radio]), select, textarea')) comCampo++;
    }
  }
  return celulas > 0 && comCampo / celulas > 0.3;
}

// só escreve a classe quando ela ainda não está (ou ainda está) lá: escrita repetida é mudança falsa para quem observa a página
function por(el: Element, classe: string) { if (!el.classList.contains(classe)) el.classList.add(classe); }
function tirar(el: Element, classe: string) { if (el.classList.contains(classe)) el.classList.remove(classe); }

function marcarTabela(tabela: HTMLTableElement) {
  if (tabela.closest('.acn-main-tv')) return;
  // quadro que cuida do próprio layout no celular (comparativo de cotações, 08/12/2026: virar cartões desfaz a comparação lado a lado)
  if (tabela.classList.contains('acn-tab-livre')) return;
  const rotulos = rotulosDaTabela(tabela);
  // sem cabeçalho (tabelas "campo: valor") ou só 1-2 colunas: já cabem, ficam como estão
  if (!rotulos || rotulos.length < 3) return;
  if (ehPlanilha(tabela)) {
    por(tabela, 'acn-tab-planilha');
    tirar(tabela, 'acn-tab-cartoes');
    return;
  }
  por(tabela, 'acn-tab-cartoes');
  tirar(tabela, 'acn-tab-planilha');
  for (const corpo of Array.from(tabela.tBodies)) {
    for (const tr of Array.from(corpo.rows)) {
      let col = 0;
      const cells = Array.from(tr.cells);
      // linha de uma célula só ocupando a tabela toda (vazio, "carregando", grupo)
      if (cells.length === 1 && (cells[0].colSpan || 1) > 1) {
        por(tr, 'acn-linha-inteira');
        continue;
      }
      for (const td of cells) {
        const r = rotulos[col] || '';
        if (td.getAttribute('data-rotulo') !== r) td.setAttribute('data-rotulo', r);
        // só botões (o texto da célula é todo de botões/links de ação)
        const botoes = Array.from(td.querySelectorAll('button, a[role=button]'));
        const letras = (t: string) => t.replace(/[^\p{L}\p{N}]/gu, '').length;
        const soAcoes = botoes.length > 0 && letras(td.textContent || '') <= botoes.reduce((n, b) => n + letras(b.textContent || ''), 0);
        td.classList.toggle('acn-cel-acoes', /^a[cç](oes|ões|ao|ão)$/i.test(r) || (soAcoes && !r));
        col += Math.max(1, td.colSpan || 1);
      }
    }
  }
}

let agendado = 0;
const sujas = new Set<HTMLTableElement>();
function varrer() {
  agendado = 0;
  const lista = [...sujas];
  sujas.clear();
  for (const t of lista) if (t.isConnected) marcarTabela(t);
}
function agendar() {
  if (!agendado) agendado = requestAnimationFrame(varrer);
}
// a tabela da mudança (e as que a contêm): o alvo está dentro de uma tabela, ou o nó acrescentado é/traz tabelas
function juntarTabelas(lista: MutationRecord[]) {
  const dentroDe = (el: Element | null) => {
    for (let t = el?.closest('table') ?? null; t; t = t.parentElement?.closest('table') ?? null) sujas.add(t as HTMLTableElement);
  };
  for (const m of lista) {
    dentroDe(m.target.nodeType === 1 ? (m.target as Element) : m.target.parentElement);
    m.addedNodes.forEach(n => {
      if (n.nodeType !== 1) return;
      const e = n as Element;
      if (e.tagName === 'TABLE') sujas.add(e as HTMLTableElement);
      e.querySelectorAll('table').forEach(x => sujas.add(x as HTMLTableElement));
    });
  }
  if (sujas.size) agendar();
}

function desmarcarTudo() {
  document.querySelectorAll('table.acn-tab-cartoes, table.acn-tab-planilha').forEach(t => {
    t.classList.remove('acn-tab-cartoes', 'acn-tab-planilha');
  });
}

export function iniciarTabelasResponsivas() {
  if (typeof window === 'undefined' || !window.matchMedia) return;
  const mq = window.matchMedia(CELULAR);
  let obs: MutationObserver | null = null;
  const aplicar = () => {
    if (mq.matches && !obs) {
      obs = new MutationObserver(juntarTabelas);
      obs.observe(document.body, { childList: true, subtree: true });
      document.querySelectorAll('table').forEach(x => sujas.add(x as HTMLTableElement));
      agendar();
    } else if (!mq.matches && obs) {
      obs.disconnect(); obs = null;
      desmarcarTudo();
    }
  };
  aplicar();
  mq.addEventListener?.('change', aplicar);
}
