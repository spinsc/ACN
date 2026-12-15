// Onda 0 do plano do PCP (PLANO_PCP.md, 15/12/2026): proteger o trabalho e as OPs, sem mudar o desenho da tela. É o mesmo cuidado que a Onda 0 do Almoxarifado teve (AlmoxarifadoSeguro.ts).
// Regras puras (sem banco, sem React), para o teste das regras exercitar cada uma e os defeitos plantados provarem que ele as pega. A tela (`PCPTab.tsx`, `ConfigurarOp.tsx`)
// só chama estas funções; o que mexe no banco está em `PcpSeguroDados.ts`. A trava de "uma ação por vez" e a frase da OP que mudou são as do Almoxarifado, importadas de lá.
import { FRASE_OP_MUDOU } from './AlmoxarifadoSeguro';

type Livre = Record<string, unknown>;

// ── As etapas que a tela do PCP lê (a triagem e as OPs que voltam para ela) ─────────────────────────────────────────────────────────────────────────────
export const ETAPAS_DA_TRIAGEM = ['Em Espera PCP', 'Aguardando Almox', 'Kit OK - Aguardando PCP', 'Devolvida PCP', 'Retrabalho'] as const;
export const ETAPA_KIT_PRONTO = 'Kit OK - Aguardando PCP';
export const ETAPA_NA_FILA_DO_ALMOX = 'Aguardando Almox';
export const ETAPA_DA_TRIAGEM_NOVA = 'Em Espera PCP';
export const KIT_COM_PENDENCIA = 'Liberado com Pendencia';

// ── 0.1 Gravar só vale se a OP ainda está onde a tela a mostrava ──────────────────────────────────────────────────────────────────────────────────────
// O banco responde "ok, 0 linhas" a um UPDATE que não achou a linha (OP que outra pessoa já moveu, cancelou ou excluiu): sem olhar a linha devolvida a tela dizia "liberada",
// reservava estoque e abria pedido para uma OP que não saiu do lugar.
export type ResultadoDaGravacao = 'gravou' | 'mudou' | 'erro';

/** `erro`: o banco recusou. `mudou`: o banco aceitou mas nenhuma linha bateu com a etapa de antes (nada foi gravado). `gravou`: pelo menos uma linha foi gravada. */
export function resultadoDaGravacao(erro: unknown, gravadas: unknown): ResultadoDaGravacao {
  if (erro) return 'erro';
  return Array.isArray(gravadas) && gravadas.length > 0 ? 'gravou' : 'mudou';
}

/** A frase vermelha de uma gravação que não valeu. `descricao` já diz o que se queria ("liberar a OP A1 para a Produção"). Contém "Não foi possível" de propósito: é isso que a deixa vermelha e parada (Feedback.tsx). */
export function fraseDaFalhaDeGravacao(resultado: ResultadoDaGravacao, numero: string, descricao: string, erro: string): string {
  if (resultado === 'mudou') return FRASE_OP_MUDOU(numero);
  return `Não foi possível ${descricao}: ${erro || 'o banco recusou a gravação'}`;
}

/** O recado de um lote que parou numa OP: diz até onde foi e que o resto ficou como estava. */
export function fraseDoLoteQueParou(numero: string, resultado: ResultadoDaGravacao, erro: string, feitas: number, oQueFez: string): string {
  const motivo = resultado === 'mudou' ? 'a OP mudou de etapa desde que a lista foi atualizada, ou foi cancelada, pausada ou excluída' : (erro || 'o banco recusou a gravação');
  return `Não foi possível concluir o lote: parou na OP ${numero} (${motivo}). ${feitas} unidade(s) ${oQueFez} e as demais continuam como estavam. A lista foi atualizada: confira e repita.`;
}

// ── 0.5 O que o PCP pode liberar, e quando ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
// a assinatura de índice é de propósito: a OP da tela (Opl) traz dezenas de colunas e, sem ela, o TypeScript recusa o tipo por "não ter nada em comum" com este
type OpDaTriagem = { status_geral?: string | null; status_almox?: string | null; [coluna: string]: unknown };

/**
 * Liberar para a Produção: o Almoxarifado fechou o kit ("Kit OK - Aguardando PCP") ou o fechou com pendência e a OP segue na fila dele ("Aguardando Almox").
 * Antes bastava `status_almox = 'Liberado com Pendencia'` em QUALQUER etapa: uma OP devolvida ao PCP (ou em retrabalho) que guardava a marca de antes ganhava o botão de liberar.
 * OP de envio nunca vai à produção (embala e envia).
 */
export function podeLiberarProducao(o: OpDaTriagem, ehEnvio: boolean): boolean {
  if (ehEnvio) return false;
  if (o.status_geral === ETAPA_KIT_PRONTO) return true;
  return o.status_geral === ETAPA_NA_FILA_DO_ALMOX && o.status_almox === KIT_COM_PENDENCIA;
}

/** OP de envio que o Almoxarifado devolveu como "Kit OK": segue para a embalagem. */
export const prontoParaEmbalagem = (o: OpDaTriagem, ehEnvio: boolean): boolean => ehEnvio && o.status_geral === ETAPA_KIT_PRONTO;

/** A linha pede ação do PCP: configurar e liberar o kiting, liberar a produção ou liberar a embalagem. */
export const precisaDoPcp = (o: OpDaTriagem, ehEnvio: boolean): boolean =>
  o.status_geral === ETAPA_DA_TRIAGEM_NOVA || podeLiberarProducao(o, ehEnvio) || prontoParaEmbalagem(o, ehEnvio);

// ── 0.3 Liberar o kiting: o que fica, o que vai ───────────────────────────────────────────────────────────────────────────────────────────────────────
export function restantesDoLote<T extends { id?: unknown }>(ops: T[], liberadas: T[]): T[] {
  const ids = new Set(liberadas.map(o => String(o.id)));
  return ops.filter(o => !ids.has(String(o.id)));
}

/**
 * O que a janela do kiting faz depois da tentativa: a demanda de fabricação só nasce para as unidades que SAÍRAM; a janela só fecha quando não sobra nada a fazer
 * (se nenhuma saiu, ou se o lote parou no meio por recusa do banco, ela fica aberta com o que falta, para repetir sem perder o que foi marcado).
 * `puladas` são as unidades que outra pessoa já tinha movido: nada foi gravado nelas e não há mais o que fazer com elas aqui, então não seguram a janela aberta.
 */
export function desfechoDoKiting<T extends { id?: unknown }>(ops: T[], liberadas: T[], puladas: T[] = []): { liberadas: T[]; restantes: T[]; fechar: boolean } {
  const restantes = restantesDoLote(restantesDoLote(ops, liberadas), puladas);
  return { liberadas, restantes, fechar: (liberadas.length > 0 || puladas.length > 0) && restantes.length === 0 };
}

// ── 0.2 A BOM da janela: o que foi digitado não se perde, e a soma não dobra sem avisar ───────────────────────────────────────────────────────────────────
/** Uma linha da BOM da janela Configurar OP: o item (do cadastro ou só o nome), o pai que ele instala, a quantidade e a descrição. O resto da linha é da tela (unidade, código, marcas). */
export type LinhaDaBom = { item_id?: string | null; pai_item_id?: string | null; nome?: string; descricao?: string; quantidade?: number | string; [coluna: string]: unknown };

export const chaveLinha = (l: Livre | null | undefined): string => `${l?.pai_item_id || ''}|${l?.item_id || `txt:${l?.nome}`}`;   // com o pai (BOM em árvore, 29/10/2026)
export const temConteudo = (l: Livre | null | undefined): boolean => !!(l?.item_id || String(l?.nome || '').trim());

/** Soma por item: a mesma peça em duas linhas vira uma só, com a quantidade somada (o que a janela da Engenharia já fazia). */
export function somarLinhas(atuais: Livre[], novas: Livre[], idsConjunto: string[] = []): Livre[] {
  const mapa = new Map<string, Livre>();
  [...(atuais || []).filter(l => temConteudo(l) && !idsConjunto.includes(String(l?.item_id))), ...novas].forEach(l => {
    const k = chaveLinha(l);
    const ja = mapa.get(k);
    if (ja) ja.quantidade = Number(ja.quantidade || 0) + Number(l.quantidade || 0);
    else mapa.set(k, { ...l });
  });
  return [...mapa.values()];
}

/** Quantas linhas das que vão entrar já estão na BOM da janela (mesmo item e mesmo pai): somar as dobraria. O Conjunto Elétrico (que não é separado) não conta. */
export function repetidasNaSoma(atuais: Livre[], novas: Livre[], idsConjunto: string[] = []): number {
  const jaTem = new Set((atuais || []).filter(l => temConteudo(l) && !idsConjunto.includes(String(l?.item_id))).map(chaveLinha));
  return new Set((novas || []).filter(l => temConteudo(l)).map(chaveLinha).filter(k => jaTem.has(k))).size;
}

/** O que importa de uma lista de BOM para saber se mudou: o item (com o pai), o nome, a descrição e a quantidade, na ordem. Linha vazia não conta. Aceita o que o banco devolve (qualquer coisa). */
export function retratoDasLinhas(linhas: unknown): string {
  const lista = Array.isArray(linhas) ? (linhas as Livre[]) : [];
  return JSON.stringify(lista.filter(l => l && typeof l === 'object' && temConteudo(l))
    .map(l => [chaveLinha(l), String(l.nome ?? '').trim(), String(l.descricao ?? '').trim(), Number(l.quantidade) || 0]));
}

/** O retrato da janela: a lista e a observação para o Almoxarifado. */
export const retratoDaBom = (linhas: unknown, obs: unknown): string => JSON.stringify({ l: retratoDasLinhas(linhas), o: String(obs ?? '').trim() });

/** Há trabalho a perder? Só depois de a BOM da janela estar pronta (a sugestão chega depois de a janela abrir e não é trabalho da pessoa). */
export const bomFoiMexida = (retratoDeQuandoAbriu: string | null | undefined, linhas: unknown, obs: unknown): boolean =>
  retratoDeQuandoAbriu != null && retratoDeQuandoAbriu !== retratoDaBom(linhas, obs);

/** A BOM que está no banco agora é diferente da que a janela viu quando abriu? Então outra pessoa mexeu: gravar a substituiria. */
export const bomMudouNoBanco = (retratoDeQuandoAbriu: string | null | undefined, bomDoBancoAgora: unknown): boolean =>
  retratoDeQuandoAbriu != null && retratoDeQuandoAbriu !== retratoDasLinhas(bomDoBancoAgora);

export function fraseBomMudou(numeros: string[]): string {
  const quais = numeros.length === 1 ? `da OP ${numeros[0]}` : `de ${numeros.length} OPs (${numeros.slice(0, 5).join(', ')}${numeros.length > 5 ? ', …' : ''})`;
  return `A BOM ${quais} foi alterada por outra pessoa depois que você abriu esta janela. Gravar agora SUBSTITUI o que está lá pela lista desta janela.\n\nGravar mesmo assim?`;
}

export const fraseBomNaoSalva = 'A BOM e as observações desta janela foram mexidas e ainda não foram salvas. Se fechar agora, o que foi feito se perde.\n\nFechar sem salvar?';

export function fraseSomaDobra(repetidas: number): string {
  return `A BOM desta janela já tem ${repetidas} linha(s) iguais às que vão entrar (mesmo item e mesmo pai). Somar ACRESCENTA as quantidades: essas linhas podem ficar em dobro.\n\nSomar mesmo assim?`;
}
