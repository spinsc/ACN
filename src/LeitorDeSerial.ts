// Leitor de código de barras nas janelas do Almoxarifado (Onda 1, item 1.8, 14/12/2026): o leitor termina a leitura com Enter, e o sistema não aproveitava.
// Enter num campo marcado com `data-enter` passa para o próximo campo do mesmo tipo dentro da mesma janela.
import type { KeyboardEvent } from 'react';

const CAMPOS = (tipo: string) => `input[data-enter="${tipo}"]:not([readonly]):not([disabled])`;

export function aoEnterNoCampo(e: KeyboardEvent<HTMLInputElement>): void {
  if (e.key !== 'Enter') return;
  const campo = e.currentTarget;
  const tipo = campo.getAttribute('data-enter');
  if (!tipo) return;
  e.preventDefault();
  const todos = [...(campo.closest('.modal-box') || document).querySelectorAll<HTMLInputElement>(CAMPOS(tipo))];
  const proximo = todos[todos.indexOf(campo) + 1];
  if (proximo) { proximo.focus(); proximo.select(); }
}

/** Ao abrir a janela, o cursor já vai para o primeiro serial vazio — só quando ele está à vista (não faz a janela pular para o fim). */
export function focarPrimeiroSerial(raiz: HTMLElement | null): void {
  if (!raiz) return;
  window.requestAnimationFrame(() => {
    const campo = [...raiz.querySelectorAll<HTMLInputElement>(CAMPOS('serial'))].find((c) => !c.value.trim());
    if (!campo) return;
    const r = campo.getBoundingClientRect();
    if (document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === campo) campo.focus({ preventScroll: true });
  });
}
