// Comercial, Onda 5 (PLANO_COMERCIAL 5.1 a 5.3; decisões D29 a D32 do Matheus, 25/12/2026): a lista "OPs em aberto" vira fila de trabalho. Cada chip é o que pede ação do Comercial
// e o número dele é o número de linhas que a lista mostra ao clicar.
// Puro, sem banco: src/__tests__/regras/fila_de_ops.test.ts.
import { ETAPAS_DA_LIBERACAO, ehMinhaVenda, veTodasAsVendas, type OpDaVenda } from './VendasEsperando';
import { situacaoDaPrometida, diaDe, OP_ENCERRADA, type OpComPrometida } from './DataPrometida';
import type { UsuarioLogado } from './UsuarioLogado';

export type OpDaFila = OpDaVenda & OpComPrometida & { data_emissao_nf?: string | null; almox_motivo_espera?: string | null };

export type ChaveDaFila = 'devolvidas' | 'prometida' | 'almox' | 'liberar' | 'entrega' | 'pausadas';

/** Na ordem de urgência: é a ordem dos chips e a ordem "Urgência" da lista. */
export const FILA: readonly { id: ChaveDaFila; rotulo: string }[] = [
  { id: 'devolvidas', rotulo: 'Devolvidas' },
  { id: 'prometida', rotulo: 'Passou da prometida' },
  { id: 'almox', rotulo: 'Almoxarifado esperando' },
  { id: 'liberar', rotulo: 'Liberar ao Fiscal' },
  { id: 'entrega', rotulo: 'Confirmar entrega' },
  { id: 'pausadas', rotulo: 'Pausadas' },
];
export const ehChaveDaFila = (v: string): v is ChaveDaFila => FILA.some(f => f.id === v);

/** D29: a entrega só vira pendência do Comercial quando a nota tem mais de 7 dias (corridos). */
export const DIAS_PARA_COBRAR_ENTREGA = 7;
/** Onde o motivo "esperando o Comercial" vale: enquanto a OP está na separação. Depois ela já andou. */
export const ETAPAS_DO_ALMOX = ['Aguardando Almox', 'Aguardando Embalagem'];
const ENTREGA = 'Faturado e Disponivel para Entrega';

const diasEntre = (de: string, ate: string): number => Math.round((Date.parse(`${ate}T12:00:00Z`) - Date.parse(`${de}T12:00:00Z`)) / 86_400_000);

export const esperaDoComercial = (op: OpDaFila): boolean => op.almox_motivo_espera === 'comercial' && ETAPAS_DO_ALMOX.includes(String(op.status_geral || ''));

/** O que a OP pede do Comercial hoje (na ordem da urgência). Lista vazia = segue o caminho sem precisar de ninguém. */
export function pedeAcao(op: OpDaFila, hoje: string): ChaveDaFila[] {
  const etapa = String(op.status_geral || '');
  if (OP_ENCERRADA.includes(etapa)) return [];
  const prometida = situacaoDaPrometida(op, hoje);
  const venceu = prometida.tipo !== 'sem' && prometida.risco === 'vencida';
  // Pausada não anda: reenviar, liberar e confirmar entrega esperam a retomada. A data prometida que passou continua sendo problema.
  if (op.pausa_comercial_em) return venceu ? ['prometida', 'pausadas'] : ['pausadas'];
  const saida: ChaveDaFila[] = [];
  if (etapa === 'Devolvida Comercial') saida.push('devolvidas');
  if (venceu) saida.push('prometida');
  if (esperaDoComercial(op)) saida.push('almox');
  if (ETAPAS_DA_LIBERACAO.includes(etapa)) saida.push('liberar');
  if (etapa === ENTREGA) {
    const nota = diaDe(op.data_emissao_nf);
    if (!nota || diasEntre(nota, hoje) > DIAS_PARA_COBRAR_ENTREGA) saida.push('entrega');   // sem o dia da nota não se sabe há quanto espera: entra
  }
  return saida;
}

export const passaNaFila = (op: OpDaFila, chave: string, hoje: string): boolean => !ehChaveDaFila(chave) || pedeAcao(op, hoje).includes(chave);

export function contarFila(ops: readonly OpDaFila[], hoje: string): Record<ChaveDaFila, number> {
  const n: Record<ChaveDaFila, number> = { devolvidas: 0, prometida: 0, almox: 0, liberar: 0, entrega: 0, pausadas: 0 };
  ops.forEach(o => pedeAcao(o, hoje).forEach(c => { n[c] += 1; }));
  return n;
}

/** 0 = mais urgente; `FILA.length` = não pede ação. */
export function urgencia(op: OpDaFila, hoje: string): number {
  const primeiro = pedeAcao(op, hoje)[0];
  return primeiro ? FILA.findIndex(f => f.id === primeiro) : FILA.length;
}

/** Quem pede ação primeiro, pela urgência e, no empate, pela parada há mais tempo (sem data vai para o fim). Quem não pede ação fica na ordem que veio (entrada mais recente). */
export function ordenarPorUrgencia<T extends OpDaFila>(ops: readonly T[], hoje: string, desde: (op: T) => string | null | undefined): T[] {
  const chave = new Map(ops.map(o => [o, urgencia(o, hoje)]));
  const tempo = (o: T) => { const t = desde(o) ? Date.parse(desde(o) as string) : NaN; return Number.isNaN(t) ? Infinity : t; };
  return [...ops].sort((a, b) => {
    const ua = chave.get(a)!, ub = chave.get(b)!;
    if (ua !== ub) return ua - ub;
    return ua === FILA.length ? 0 : tempo(a) - tempo(b) || 0;   // Infinity - Infinity é NaN: vale como empate
  });
}

export type EscolhaDeQuem = 'auto' | 'minhas' | 'todas';
export const ehEscolhaDeQuem = (v: string): boolean => v === 'auto' || v === 'minhas' || v === 'todas';

/** D31: sem escolha, gerentes e Admin veem todas; quem tem OP como responsável ou vendedor abre só nas suas; quem não tem nenhuma vê todas. */
export function quemMostrar(escolha: string, usuario: UsuarioLogado, ops: readonly OpDaFila[]): 'minhas' | 'todas' {
  if (escolha === 'minhas' || escolha === 'todas') return escolha;
  if (veTodasAsVendas(usuario)) return 'todas';
  return ops.some(o => ehMinhaVenda(usuario, o)) ? 'minhas' : 'todas';
}

/** 5.2: o que a linha do lote precisa dizer sem abrir: quantas unidades pedem cada coisa e o menor prazo (a data prometida; sem ela, a previsão). */
export function resumoDoLote(irmaos: readonly OpDaFila[], hoje: string): { contagem: Record<ChaveDaFila, number>; menorPrazo: string | null } {
  const prazos = irmaos.filter(o => !OP_ENCERRADA.includes(String(o.status_geral || '')))
    .map(o => diaDe(o.data_prometida) || diaDe(o.data_prevista_entrega)).filter((d): d is string => !!d).sort();
  return { contagem: contarFila(irmaos, hoje), menorPrazo: prazos[0] || null };
}

/** O aviso ao PCP do reenvio em lote (5.2): um só, com as OPs e o que ele tinha apontado (junto quando é o mesmo motivo). */
export function textoDoReenvioEmLote(lista: readonly { opl: string; motivo: string }[]): string {
  if (!lista.length) return '';
  const cabeca = lista.length === 1 ? `OP ${lista[0].opl} reenviada ao PCP pelo Comercial, corrigida.` : `${lista.length} OPs reenviadas ao PCP pelo Comercial, corrigidas: ${lista.map(x => x.opl).join(', ')}.`;
  const motivos = new Set(lista.map(x => x.motivo));
  return `${cabeca} O que o PCP tinha apontado: ${motivos.size === 1 ? lista[0].motivo : lista.map(x => `${x.opl}: ${x.motivo}`).join('; ')}`;
}

/** 5.4: o aviso ao Comercial quando o Almoxarifado (ou o Telecom) marca que o kit espera por ele. Uma menção por vendedor, na primeira OP. */
export function textoDaEsperaDoComercial(opls: readonly string[], detalhe: string, setor: string): string {
  const quais = opls.length === 1 ? `OP ${opls[0]} parada` : `${opls.length} OPs paradas (${opls.join(', ')})`;
  return `${quais} no ${setor} esperando o Comercial ou o cliente${detalhe.trim() ? `: ${detalhe.trim()}` : ''}. Veja na lista "OPs em aberto".`;
}
