// Comercial no visual novo (etapa 15 do PLANO_VISUAL_NOVO.md, 26/12/2026): as regras puras da lista "OPs em aberto". Nada de banco nem de React.
// O que cada OP pede do Comercial é decidido em FilaDeOps.ts (o mesmo dos chips); aqui só se escolhe em que grupo ela aparece e o que a linha estreita diz.
import { FILA, pedeAcao, type OpDaFila } from './FilaDeOps';
import type { Opl } from './OpTipo';
import type { GrupoVn } from './VisualNovoRegras';

export const VISOES_DAS_OPS = [{ id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }] as const;
export const ehVisaoDasOps = (v: string): boolean => VISOES_DAS_OPS.some(x => x.id === v);
const CHAVE = 'acn:crm-ops-visao';
/** A visão com que a pessoa ficou da última vez, neste navegador. */
export function visaoLembrada(): string {
  try { return localStorage.getItem(CHAVE) === 'tabela' ? 'tabela' : 'lista'; } catch { return 'lista'; }
}
export function lembrarVisao(v: string): void {
  if (!ehVisaoDasOps(v)) return;
  try { localStorage.setItem(CHAVE, v); } catch { /* sem armazenamento: abre na lista */ }
}

const SEM_PASSO = 'andamento';
/** Um grupo por passo da fila, na ordem da urgência, e no fim as que seguem o caminho sem pedir nada. */
export const GRUPOS_DAS_OPS: GrupoVn[] = [
  ...FILA.map(f => ({ id: f.id as string, rotulo: f.rotulo, tom: f.id === 'devolvidas' || f.id === 'prometida' || f.id === 'almox' ? 'ruim' as const : f.id === 'pausadas' ? undefined : 'atencao' as const })),
  { id: SEM_PASSO, rotulo: 'Seguem o caminho' },
];

/** O grupo de uma OP ou de um lote: o do passo mais urgente entre as unidades. */
export function grupoDasOps(ops: readonly OpDaFila[], hoje: string): string {
  const ids = new Set(ops.flatMap(o => pedeAcao(o, hoje).slice(0, 1) as string[]));
  return FILA.find(f => ids.has(f.id))?.id ?? SEM_PASSO;
}

/** O nome do passo, para a linha quando a lista não está em grupos; nulo = não pede nada. */
export const passoDasOps = (ops: readonly OpDaFila[], hoje: string): string | null => FILA.find(f => f.id === grupoDasOps(ops, hoje))?.rotulo ?? null;

/** A entrega mais próxima do lote (sem data não conta). */
export const menorPrazo = (ops: readonly Opl[]): string | null =>
  ops.map(o => o.data_prevista_entrega).filter((d): d is string => !!d).sort()[0] ?? null;

/** A chave de uma linha: a OP pelo id, o lote pela base (assim abrir uma unidade não se confunde com abrir o lote). */
export const chaveDaOp = (id: unknown): string => `op:${id}`;
export const chaveDoLote = (base: string): string => `lote:${base}`;
