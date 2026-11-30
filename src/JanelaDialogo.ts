// A janela grande de um registro (a licitação, por enquanto) como DIÁLOGO de verdade para o teclado e para o leitor de tela (L1 do PLANO_LICITACOES_CONTRATOS.md, 30/11/2026).
//
// O que a janela já tinha era só a aparência. Este gancho acrescenta o comportamento, sem mexer no desenho:
//  - o foco entra na janela ao abrir (a janela é o elemento focado, com o nome dela lido pelo leitor de tela) e VOLTA para quem o tinha ao fechar;
//  - Tab e Shift+Tab giram dentro da janela (o fundo da página não recebe foco enquanto ela está aberta);
//  - Esc pede para fechar, mas só quando a janela é a de cima: com um menu aberto, um aviso de confirmação ou outra janela por cima, o Esc é daquele.
// Quem usa passa a função que FECHA (que pode perguntar se há alteração por salvar) e põe `role="dialog" aria-modal tabIndex={-1}` e um nome na própria janela.
// Adotado caso a caso, de propósito: as outras janelas do sistema não foram tocadas (cada uma tem a sua regra de fechar).
import { useEffect, useRef, type RefObject } from 'react';

const FOCAVEIS = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

/** Há um menu ou uma lista aberta (o Esc é dela: fecha só ela)? */
function haListaAberta(): boolean {
  return !!document.querySelector('[aria-haspopup][aria-expanded="true"]');
}

/** Há outra janela ou aviso POR CIMA desta (dentro dela, ou aberto depois dela)? Aí o Esc e o Tab não são desta janela. */
function haJanelaPorCima(janela: HTMLElement): boolean {
  const outras = document.querySelectorAll<HTMLElement>('.modal-overlay, .acn-dialogo-fundo, [role="dialog"], [aria-modal="true"]');
  for (const el of Array.from(outras)) {
    if (el === janela || el.contains(janela)) continue;              // ela mesma e o fundo que a envolve
    if (janela.contains(el)) return true;                            // uma janela aberta de dentro dela (pedido de compra, nova OP…)
    if (janela.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) return true;   // aberta depois dela
  }
  return false;
}

function visivel(el: HTMLElement): boolean {
  return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
}

export function useJanelaDialogo(ref: RefObject<HTMLElement | null>, opcoes: { ativo?: boolean; aoPedirFechar: () => void }): void {
  const { ativo = true } = opcoes;
  const fecharRef = useRef(opcoes.aoPedirFechar);
  fecharRef.current = opcoes.aoPedirFechar;

  useEffect(() => {
    const janela = ref.current;
    if (!ativo || !janela) return;
    const anterior = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // o foco vai para a janela, a não ser que um campo dela já o tenha pedido (autoFocus)
    if (!janela.contains(document.activeElement)) janela.focus({ preventScroll: true });

    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (e.defaultPrevented || e.isComposing || haListaAberta() || haJanelaPorCima(janela)) return;
        e.preventDefault();
        fecharRef.current();
        return;
      }
      if (e.key !== 'Tab' || haJanelaPorCima(janela)) return;
      const focaveis = Array.from(janela.querySelectorAll<HTMLElement>(FOCAVEIS)).filter(visivel);
      if (!focaveis.length) { e.preventDefault(); janela.focus({ preventScroll: true }); return; }
      const primeiro = focaveis[0], ultimo = focaveis[focaveis.length - 1];
      const atual = document.activeElement;
      if (!(atual instanceof Node) || !janela.contains(atual) || atual === janela) {
        // o foco está fora da janela (ou na própria janela): volta para dentro
        e.preventDefault(); (e.shiftKey ? ultimo : primeiro).focus(); return;
      }
      if (e.shiftKey && atual === primeiro) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && atual === ultimo) { e.preventDefault(); primeiro.focus(); }
    };
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('keydown', tecla);
      // devolve o foco a quem o tinha, se ainda existe (fechar a janela não deixa o foco "cair" no começo da página)
      if (anterior && anterior.isConnected) anterior.focus({ preventScroll: true });
    };
  }, [ativo, ref]);
}
