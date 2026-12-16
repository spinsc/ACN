// PCP 6.2 (D6 do Matheus, 16/12/2026): o indicador do PCP em dois trechos, mediana dos últimos 30 dias em horas úteis, como a do Almoxarifado. Quem mede é o banco (gatilho
// oples_medir_pcp, supabase/sql/pcp_medicao.sql): 1) da chegada ao PCP até liberar o kiting; 2) do kit pronto até liberar a produção ou a embalagem. A pausa do Comercial não conta.
// Regras puras; a leitura está em MedicaoDoPcpDados.ts.
import { mediana } from './AlmoxFila';

export const DIAS_DO_INDICADOR_DO_PCP = 30;

/** Metas e tolerâncias escolhidas pelo Matheus em 16/12/2026 (horas úteis). */
export const TRECHOS_DO_PCP = [
  { chave: 'pcp_kiting', campo: 'pcp_horas_ate_kiting', nome: 'PCP até o kiting', desc: 'Da chegada ao PCP até liberar o kiting: mediana dos últimos 30 dias (horas úteis)', meta: 8, tol: 24 },
  { chave: 'pcp_producao', campo: 'pcp_horas_ate_producao', nome: 'PCP kit à produção', desc: 'Do kit pronto até liberar a produção: mediana dos últimos 30 dias (horas úteis)', meta: 4, tol: 8 },
] as const;
export type ChaveDoTrecho = (typeof TRECHOS_DO_PCP)[number]['chave'];
export type MedidaDoTrecho = { mediana: number | null; n: number };

export const desdeDoIndicadorDoPcp = (agora: Date = new Date()): string => new Date(agora.getTime() - DIAS_DO_INDICADOR_DO_PCP * 86400000).toISOString();

/** A mediana das horas gravadas; OP liberada na hora (0 h) conta, linha sem número não. */
export function medianaDasHoras(valores: readonly (number | string | null | undefined)[]): MedidaDoTrecho {
  const horas = valores.flatMap((v) => (v === null || v === undefined || v === '' ? [] : [Number(v)])).filter(Number.isFinite);
  return { mediana: mediana(horas), n: horas.length };
}
