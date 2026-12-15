// Atalho "/" para ir à busca da fila (Onda 4 do Almoxarifado, item 4.2, 15/12/2026). Regra pura, testada em teste_atalho_da_busca_regras.mjs.
// Quem trabalha com a mão num leitor de código de barras ou na prateleira quer chegar à busca sem pegar o mouse. A barra "/" (a mesma de muitos sistemas) leva o cursor à busca,
// mas NUNCA quando atrapalharia: se a pessoa está digitando num campo (a barra faz parte do texto), se há janela aberta (a busca está por trás dela) ou com Ctrl, Alt ou Cmd (são outros atalhos).

export type TeclaDoAtalho = {
  key: string;
  ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean;
  defaultPrevented?: boolean;
  /** a etiqueta do elemento onde a tecla foi apertada (`input`, `textarea`, `select`, `button`…), em qualquer caixa */
  alvoTag?: string;
  /** o elemento aceita texto digitado (campo de texto, área de texto, `contenteditable`) */
  alvoEditavel?: boolean;
  /** há uma janela aberta por cima da tela (a busca ficaria escondida) */
  janelaAberta?: boolean;
};

const TAGS_QUE_DIGITAM = ['INPUT', 'TEXTAREA', 'SELECT'];

/** A tecla deve levar o cursor à busca da fila? */
export function deveFocarABusca(t: TeclaDoAtalho): boolean {
  if (t.key !== '/') return false;
  if (t.ctrlKey || t.metaKey || t.altKey) return false;
  if (t.defaultPrevented) return false;
  if (t.janelaAberta) return false;
  if (t.alvoEditavel) return false;
  if (TAGS_QUE_DIGITAM.includes(String(t.alvoTag || '').toUpperCase())) return false;
  return true;
}
