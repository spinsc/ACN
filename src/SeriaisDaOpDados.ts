// A leitura dos seriais da carga, feita só quando a janela do frete ou da retirada é aberta (16/12/2026). O frete e a retirada apontam a OP (ou uma remessa
// parcial dela): os seriais da remessa moram em `op_remessas.itens` (só os dela) e os da OP em `oples.seriais_equipamentos`. A regra do que mostrar está em
// `SeriaisDaOpRegras.ts`.
import { bancoLogistica as supabase } from './banco';
import { seriaisDoFrete, textoDosItensDaRemessa, type SeriaisDoFrete } from './SeriaisDaOpRegras';

export type AlvoDosSeriais = { opl_id?: string | null; frete_id?: string | null; remessa_id?: string | null };

/** Leitura recusada devolve `erro`: nunca vira "sem serial", e a remessa que não foi lida nunca vira os seriais da OP inteira. */
export async function lerSeriaisDaCarga({ opl_id, frete_id, remessa_id }: AlvoDosSeriais): Promise<{ seriais: SeriaisDoFrete | null; erro: string | null }> {
  if (!opl_id) return { seriais: null, erro: null };
  const [op, remessa] = await Promise.all([
    supabase.from('oples').select('seriais_equipamentos').eq('id', opl_id).maybeSingle(),
    remessa_id ? supabase.from('op_remessas').select('itens').eq('id', remessa_id)
      : frete_id ? supabase.from('op_remessas').select('itens').eq('frete_id', frete_id).eq('cancelada', false)
        : Promise.resolve({ data: [] as { itens: unknown }[], error: null }),
  ]);
  const falha = op.error || remessa.error;
  if (falha) return { seriais: null, erro: falha.message };
  const linhas = remessa.data || [];
  const daRemessa = linhas.length ? linhas.map(r => textoDosItensDaRemessa(r.itens)).filter(Boolean).join('\n') : null;
  return { seriais: seriaisDoFrete(daRemessa, op.data?.seriais_equipamentos), erro: null };
}
