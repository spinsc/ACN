// ─────────────────────────────────────────────────────────────────────────────
// CLICAR FORA FECHA A JANELA — as regras puras (pedido do usuário em 14/12/2026). O ouvinte está em JanelaFecharFora.ts.
//
// Decisões do usuário: clicar fora fecha TODA janela do sistema. Se algo foi digitado ou mudado, o sistema pergunta antes: "Salvar e fechar" ou
// "Fechar sem salvar". Nas janelas de AÇÃO (Confirmar compra, Faturar, Enviar ao Fiscal, Aprovar, Excluir…), que não têm um salvar, a pergunta só
// oferece "Continuar na janela" e "Fechar sem salvar": um clique fora nunca executa uma ação.
//
// Janela nova não precisa de nada: o fechar é o X do cabeçalho ou o "Cancelar"/"Fechar" do rodapé, e o salvar é o botão do rodapé que começa com
// Salvar, Gravar, Criar ou Cadastrar. Quando não for assim, marque o botão: data-acn-fechar ou data-acn-salvar. Botão que muda o formulário sem
// digitar (e não é Tirar/Remover nem tem aria-pressed) leva data-acn-altera. Filtro ou troca de visão dentro de uma janela leva data-acn-nao-suja.
// Botão de salvar que grava só um bloco (e não a janela) leva data-acn-parte.
// Janela que não pode ser fechada pelo clique fora (um "Entendi" que grava, uma pendência obrigatória) leva data-acn-nao-fecha no fundo.
// Conferir as janelas: node ferramentas/teste_enderecos/auditar_janelas_clique_fora.mjs
// ─────────────────────────────────────────────────────────────────────────────

/** Os fundos (ou caixas) das janelas. Janela nova com classe própria entra aqui e na lista do responsivo.css que esconde o 📌 e o 💬. */
export const SELETOR_DE_JANELA = '.modal-overlay, .acn-opl-overlay, .acn-crm-ab-fundo, .acn-nop-ov, .acn-chat-ov, .acn-ctt-ov, .acn-cit-fundo, .acn-nfc-fundo, .acn-cp-fundo, .acn-dav-nova-1, .acn-dav-det-1, .acn-gav, .acn-flx-gaveta, .acn-kb-lateral';
/** Gavetas: o fundo escuro é um elemento à parte dentro da caixa. */
export const SELETOR_DE_FUNDO_SEPARADO = '.acn-gav-fundo, .acn-flx-gaveta-fundo, .acn-kb-lateral-fundo';
/** O detalhe ao lado da lista (visual novo, R15 do PLANO_VISUAL_NOVO.md): guarda o que mudou como uma janela, mas não é janela: clicar no fundo dele não fecha nada.
 *  Quem pergunta é quem troca de item, de aba ou de tela, por `podeSairDoDetalhe` (JanelaFecharFora.ts). */
export const SELETOR_DE_DETALHE = '.acn-vn-detalhe';
export const SELETOR_DE_CABECALHO = '.acn-modal-cab, .modal-header, [class*="-cab"]';
export const SELETOR_DE_RODAPE = '.acn-modal-rodape, .modal-footer, [class*="rodape"], [class*="-acoes"], [class*="-botoes"]';
/** Uma linha de lista ou de tabela: o "Cancelar" ou o "Salvar" ali é daquela linha, nunca da janela. */
export const SELETOR_DE_LINHA = 'tr, li, .acn-acoes-linha';

/** O texto de um botão sem acento, sem ícone ou emoji na frente e em minúsculas. Os símbolos ✕ e × sobrevivem (são o "fechar"). */
export function rotuloLimpo(texto: string): string {
  return String(texto || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/^[^a-z0-9✕×]+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function ehRotuloDeGravar(texto: string): boolean {
  const r = rotuloLimpo(texto);
  return /^(salvar|gravar|criar|cadastrar)\b/.test(r) && !/\bsem (salvar|gravar)\b/.test(r);
}

export function ehRotuloDeFechar(texto: string): boolean {
  return /^(cancelar|fechar|depois|agora nao|pular|✕|×)$/.test(rotuloLimpo(texto));
}

/** O botão próprio de um bloco da janela ("Salvar Nota", "Registrar"): o salvar principal não grava o que está naquele bloco. */
export function ehRotuloDeParte(texto: string): boolean {
  return /^(salvar|gravar|registrar|anotar|enviar|lancar)\b/.test(rotuloLimpo(texto));
}

/** Gravação em andamento: "Salvando…", "Gravando...", "Enviando…". */
export function ehRotuloOcupado(texto: string): boolean {
  return /(ando|endo|indo)\s*(\.\.\.|…)/i.test(String(texto || ''));
}

/** Tirar uma linha ou um anexo de uma lista que ainda vai ser salva ("Excluir" e "Apagar" costumam gravar na hora, por isso não entram). */
export function ehRotuloDeTirar(texto: string): boolean {
  return /^(tirar|remover)\b/.test(rotuloLimpo(texto));
}

/** Campo de busca ou de filtro: digitar nele não muda o registro. */
export function ehCampoDeBusca(c: { tipo?: string | null; papel?: string | null; dica?: string | null; rotulo?: string | null }): boolean {
  if (c.tipo === 'search' || c.papel === 'combobox' || c.papel === 'searchbox') return true;
  const busca = /^(buscar|busca|pesquisar|filtrar|procurar)\b/;
  return busca.test(rotuloLimpo(c.dica || '')) || busca.test(rotuloLimpo(c.rotulo || ''));
}

export type BotaoDaJanela = {
  texto: string;
  /** aria-label ou title */
  nome: string;
  marcaFechar: boolean;
  marcaSalvar: boolean;
  /** grava só um bloco da janela (data-acn-parte): nunca é o salvar da janela */
  marcaParte: boolean;
  /** tem a classe do "x" que fecha (acn-fechar) */
  classeFechar: boolean;
  noCabecalho: boolean;
  noRodape: boolean;
  /** está dentro de uma linha de lista ou tabela */
  emLinha: boolean;
  primario: boolean;
  desligado: boolean;
};

/** O botão que fecha a janela (índice na lista), ou -1. */
export function escolherBotaoDeFechar(botoes: BotaoDaJanela[]): number {
  const livre = (b: BotaoDaJanela) => !b.desligado;
  const testes: ((b: BotaoDaJanela) => boolean)[] = [
    b => b.marcaFechar,
    b => !b.emLinha && b.noCabecalho && (b.classeFechar || rotuloLimpo(b.nome) === 'fechar' || ehRotuloDeFechar(b.texto)),
    b => !b.emLinha && b.noRodape && ehRotuloDeFechar(b.texto),
  ];
  for (const t of testes) {
    const i = botoes.findIndex(b => livre(b) && t(b));
    if (i >= 0) return i;
  }
  return -1;
}

/** O botão que salva a janela (índice na lista), ou -1 quando não há um salvar claro (janela de ação, ou vários sem um principal). Pode voltar desligado. */
export function escolherBotaoDeGravar(botoes: BotaoDaJanela[]): number {
  const indices = botoes.map((_, i) => i).filter(i => !botoes[i].marcaParte);
  let candidatos = indices.filter(i => botoes[i].marcaSalvar);
  if (!candidatos.length) candidatos = indices.filter(i => botoes[i].noRodape && !botoes[i].emLinha && ehRotuloDeGravar(botoes[i].texto));
  if (candidatos.length <= 1) return candidatos.length ? candidatos[0] : -1;
  const principais = candidatos.filter(i => botoes[i].primario);
  return principais.length === 1 ? principais[0] : -1;
}
