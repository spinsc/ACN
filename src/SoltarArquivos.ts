// ─────────────────────────────────────────────────────────────────────────────
// SOLTAR ARQUIVOS EM QUALQUER CAMPO DE ANEXO (pedido do usuário em 09/12/2026: "em todos os lugares que se pode anexar arquivos,
// disponibilize a opção de arrastar arquivos, em vez de ter que procurar nas pastas").
//
// Como funciona: um ouvinte único no documento. Ao arrastar um arquivo por cima de qualquer bloco da tela, ele procura, subindo a partir do
// ponto, o bloco mais próximo que tem um campo de anexo (`<input type="file">`); esse bloco ganha uma moldura tracejada e, ao soltar, o arquivo entra
// NO CAMPO como se tivesse sido escolhido pelo seletor (mesmo evento `change`). Assim a validação de tipo e de tamanho, o envio, o
// "enviando…" e as mensagens de cada tela continuam sendo os da própria tela: nenhuma tela foi mexida e as telas novas já nascem com isto.
//
// - Telas que já tratam o soltar por conta própria (anexos da OP e do CRM, tarefa, Início, as telas do Fiscal) chamam `preventDefault`
//   antes de o evento chegar aqui; nelas este ouvinte não faz nada.
// - Mais de um campo no mesmo bloco: o arquivo vai para o campo que aceita o tipo dele (ver `distribuir`); campo marcado `data-soltar="pular"` fica
//   de fora e `data-soltar="principal"` desempata campos iguais.
// - Arrastar arquivo para um lugar sem campo NÃO abre o arquivo no navegador (que tiraria a pessoa do sistema): a moldura não aparece e a dica diz que ali não dá.
// - Só arrasta de arquivo: o arrastar dos cartões dos quadros (kanban) não tem "Files" e passa sem ser tocado.
// - Funciona onde há mouse; no celular não existe arrastar arquivo e o seletor segue como sempre.
// ─────────────────────────────────────────────────────────────────────────────
import { distribuir, fraseDosRecusados } from './SoltarArquivosRegras';
import { mostrarAviso } from './Feedback';

// Onde a subida para: a casca da tela e a raiz. Uma janela (fundo escuro ou caixa de diálogo) é a última a ser olhada: o que está atrás dela não vale.
const FRONTEIRA = '.acn-main, #root, body, html';
const JANELA = '.modal-overlay, .acn-opl-overlay, [role="dialog"], [aria-modal="true"]';

const CLASSE_SOBRE = 'acn-soltar-sobre';
const CLASSE_RELATIVO = 'acn-soltar-relativo';

function temArquivos(e: DragEvent): boolean {
  return Array.from(e.dataTransfer?.types || []).includes('Files');
}

function camposDo(bloco: Element): HTMLInputElement[] {
  return Array.from(bloco.querySelectorAll<HTMLInputElement>('input[type="file"]')).filter(i => i.dataset.soltar !== 'pular');
}

/** O bloco mais próximo do ponto que tem campo de anexo, com os campos dele. */
export function acharBloco(alvo: EventTarget | null): { bloco: Element; campos: HTMLInputElement[] } | null {
  let el: Element | null = alvo instanceof Element ? alvo : (alvo instanceof Node ? alvo.parentElement : null);
  // em cima do próprio campo (ou do rótulo que o envolve): é esse campo, e só ele, mesmo que haja outros por perto
  const proprio = el?.closest('input[type="file"]') as HTMLInputElement | null || el?.closest('label')?.querySelector<HTMLInputElement>('input[type="file"]') || null;
  if (proprio && proprio.dataset.soltar !== 'pular') return { bloco: proprio.closest('label') || proprio.parentElement || proprio, campos: [proprio] };
  while (el && !el.matches(FRONTEIRA)) {
    const campos = camposDo(el);
    if (campos.length) return { bloco: el, campos };
    if (el.matches(JANELA)) return null;
    el = el.parentElement;
  }
  return null;
}

let marcado: Element | null = null;
let dica: HTMLDivElement | null = null;
let relogio: ReturnType<typeof setTimeout> | undefined;

function limpar() {
  if (relogio) { clearTimeout(relogio); relogio = undefined; }
  if (marcado) { marcado.classList.remove(CLASSE_SOBRE, CLASSE_RELATIVO); marcado = null; }
  if (dica) { dica.remove(); dica = null; }
}

function mostrar(bloco: Element | null, texto: string, ok: boolean) {
  if (marcado !== bloco) {
    if (marcado) marcado.classList.remove(CLASSE_SOBRE, CLASSE_RELATIVO);
    marcado = bloco;
    if (bloco) {
      bloco.classList.add(CLASSE_SOBRE);
      if (getComputedStyle(bloco).position === 'static') bloco.classList.add(CLASSE_RELATIVO);
    }
  }
  if (!dica) {
    dica = document.createElement('div');
    dica.className = 'acn-soltar-dica';
    dica.setAttribute('role', 'status');
    document.body.appendChild(dica);
  }
  dica.classList.toggle('acn-soltar-dica-nao', !ok);
  // a dica fica junto do bloco (pela borda de cima, sem sair da tela); sem bloco, no pé da tela
  if (bloco) {
    const r = bloco.getBoundingClientRect();
    const topo = r.top >= 48 ? r.top - 40 : Math.max(8, r.top + 8);
    dica.style.top = Math.min(window.innerHeight - 48, topo) + 'px';
    dica.style.bottom = 'auto';
    dica.style.left = Math.max(130, Math.min(window.innerWidth - 130, r.left + r.width / 2)) + 'px';
  } else { dica.style.top = ''; dica.style.bottom = ''; dica.style.left = ''; }
  if (dica.textContent !== texto) dica.textContent = texto;
  // se o arrastar acabar fora do sistema (Esc, solta em outro programa), a moldura não fica presa
  if (relogio) clearTimeout(relogio);
  relogio = setTimeout(limpar, 1500);
}

function aoPassar(e: DragEvent) {
  if (!temArquivos(e)) return;
  if (e.defaultPrevented) { limpar(); return; } // a própria tela já trata este soltar
  e.preventDefault(); // sem isto o navegador abre o arquivo e a pessoa sai do sistema
  const achado = acharBloco(e.target);
  const livre = !!achado && achado.campos.some(c => !c.disabled);
  if (e.dataTransfer) e.dataTransfer.dropEffect = livre ? 'copy' : 'none';
  if (!achado) mostrar(null, 'Aqui não dá para anexar arquivo', false);
  else if (!livre) mostrar(achado.bloco, 'Aguarde o envio terminar para anexar outro arquivo', false);
  else mostrar(achado.bloco, 'Solte o arquivo para anexar', true);
}

function aoSair(e: DragEvent) {
  // saiu da janela do navegador (ou o arrastar foi cancelado)
  if (!e.relatedTarget) limpar();
}

function aoSoltar(e: DragEvent) {
  if (!temArquivos(e)) return;
  if (e.defaultPrevented) { limpar(); return; }
  e.preventDefault();
  limpar();
  const arquivos = Array.from(e.dataTransfer?.files || []);
  if (!arquivos.length) return;
  const achado = acharBloco(e.target);
  if (!achado) {
    mostrarAviso('Não foi possível anexar: aqui não há campo de anexo. Solte o arquivo sobre o campo de anexos da tela.', 'erro');
    return;
  }
  const { campos } = achado;
  const dist = distribuir(
    arquivos.map(a => ({ name: a.name, type: a.type, size: a.size })),
    campos.map(c => ({ accept: c.accept, multiple: c.multiple, desligado: c.disabled, principal: c.dataset.soltar === 'principal' })),
  );
  for (const entrega of dist.entregas) {
    const campo = campos[entrega.campo];
    try {
      const lote = new DataTransfer();
      entrega.arquivos.forEach(n => lote.items.add(arquivos[n]));
      campo.files = lote.files;
      // o mesmo evento do seletor: a tela lê `e.target.files` e segue o caminho de sempre
      campo.dispatchEvent(new Event('change', { bubbles: true }));
    } catch {
      mostrarAviso('Não foi possível anexar pelo arrastar neste navegador. Use o botão de anexar.', 'erro');
      return;
    }
  }
  if (dist.recusados.length) mostrarAviso(fraseDosRecusados(dist.recusados), 'erro');
}

export function iniciarSoltarArquivos() {
  document.addEventListener('dragenter', aoPassar);
  document.addEventListener('dragover', aoPassar);
  document.addEventListener('dragleave', aoSair);
  document.addEventListener('drop', aoSoltar);
  document.addEventListener('dragend', limpar);
}
