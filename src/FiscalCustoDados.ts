// Leitura do histórico de custo das notas de entrada (09/12/2026, E5; regras em FiscalCusto.ts, banco em supabase/sql/fiscal_custo_das_entradas.sql). SÓ LÊ: nada daqui grava.
// Leitura recusada devolve `erro` (nunca "sem entradas"), e a resposta que não vem no formato esperado também é erro.
import { bancoFiscal as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import type { LinhaDeCusto } from './FiscalCusto';

export type CustoLido = { linhas: LinhaDeCusto[]; podeLer: boolean; verValores: boolean; erro: string };

/** As entradas ligadas aos itens pedidos (até 200 por chamada). `porItem` > 0 traz só as N mais novas de cada item em cada empresa. */
export async function lerCustoDosItens(itemIds: string[], porItem = 0): Promise<CustoLido> {
  const vazio = { linhas: [] as LinhaDeCusto[], podeLer: false, verValores: false };
  const ids = [...new Set((itemIds || []).filter(Boolean))];
  if (!ids.length) return { ...vazio, erro: '' };
  const { data, error } = await supabase.rpc('fiscal_custo_das_entradas', { p_item_ids: ids, p_por_item: porItem });
  if (error) return { ...vazio, erro: explicarErroDoBanco(error) };
  const d = data as { pode_ler?: unknown; ver_valores?: unknown; linhas?: unknown } | null;
  if (!d || typeof d.pode_ler !== 'boolean' || typeof d.ver_valores !== 'boolean' || !Array.isArray(d.linhas)) return { ...vazio, erro: 'O banco não respondeu o que era esperado.' };
  return { linhas: d.linhas as LinhaDeCusto[], podeLer: d.pode_ler, verValores: d.ver_valores, erro: '' };
}
