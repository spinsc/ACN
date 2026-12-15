// Leitura e gravação do frete cobrado somado ao valor da OP (pedido do Matheus Spinelli em 09/12/2026; regras em FreteCobrado.ts, banco em
// supabase/sql/op_frete_cobrado.sql). Leitura recusada devolve `erro`, nunca "sem frete" nem "valor zero".
import { useEffect, useState } from 'react';
import { bancoGeral as supabase, bancoLogistica, bancoAdmin } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { CHAVE_PERCENTUAL_DO_FRETE, PERCENTUAL_DO_FRETE_PADRAO, lerPercentualDoFrete, composicaoDoValor, type ComposicaoDoValor } from './FreteCobrado';

/** O percentual atual da Administração. Leitura recusada vale o padrão e diz o erro (a tela só usa o número para explicar, quem soma é o banco). */
export async function lerPercentualDoFreteAtual(): Promise<{ pct: number; erro: string }> {
  const { data, error } = await bancoAdmin.from('configuracoes_sistema').select('valor').eq('chave', CHAVE_PERCENTUAL_DO_FRETE).maybeSingle();
  if (error) return { pct: PERCENTUAL_DO_FRETE_PADRAO, erro: explicarErroDoBanco(error) };
  return { pct: lerPercentualDoFrete(data?.valor), erro: '' };
}

/** O percentual para os textos de tela ("cotação + 30%"). */
export function usePercentualDoFrete(): number {
  const [pct, setPct] = useState(PERCENTUAL_DO_FRETE_PADRAO);
  useEffect(() => { let vivo = true; lerPercentualDoFreteAtual().then(r => { if (vivo) setPct(r.pct); }); return () => { vivo = false; }; }, []);
  return pct;
}

/** A composição do valor (venda, frete cotado, percentual, frete cobrado, total) de cada OP. Quem não vê valores recebe o mapa vazio (o banco não entrega). */
export async function lerComposicaoDosValores(ids: string[]): Promise<{ mapa: Map<string, ComposicaoDoValor>; erro: string }> {
  const unicos = [...new Set((ids || []).filter(Boolean).map(String))];
  const mapa = new Map<string, ComposicaoDoValor>();
  for (let i = 0; i < unicos.length; i += 150) {
    const { data, error } = await supabase.from('oples_valores')
      .select('op_id,valor_total,frete_cotado,frete_markup_pct,frete_cobrado,atualizado_em').in('op_id', unicos.slice(i, i + 150));
    if (error) return { mapa, erro: explicarErroDoBanco(error) };
    for (const l of data || []) mapa.set(String(l.op_id), composicaoDoValor(l));
  }
  return { mapa, erro: '' };
}

/** Os fretes de saída de cada OP, sem valores (todos leem): quantos existem e quantos ainda não escolheram a cotação. */
export async function lerFretesDasOps(ids: string[]): Promise<{ mapa: Map<string, { total: number; abertos: number; transportadoras: string[] }>; erro: string }> {
  const unicos = [...new Set((ids || []).filter(Boolean).map(String))];
  const mapa = new Map<string, { total: number; abertos: number; transportadoras: string[] }>();
  for (let i = 0; i < unicos.length; i += 150) {
    const { data, error } = await bancoLogistica.from('pcp_fretes').select('vinculo_id,status,direcao,transportadora')
      .in('vinculo_tipo', ['op_os', 'opl']).in('vinculo_id', unicos.slice(i, i + 150));
    if (error) return { mapa, erro: explicarErroDoBanco(error) };
    for (const f of data || []) {
      if ((f.direcao || 'outbound') !== 'outbound' || f.status === 'Cancelado' || !f.vinculo_id) continue;
      const m = mapa.get(String(f.vinculo_id)) || { total: 0, abertos: 0, transportadoras: [] };
      m.total++;
      if (f.status === 'Cotação') m.abertos++;
      if (f.transportadora && !m.transportadoras.includes(f.transportadora)) m.transportadoras.push(f.transportadora);
      mapa.set(String(f.vinculo_id), m);
    }
  }
  return { mapa, erro: '' };
}

/** Correção do resumo do Liberar Fiscal (só quem vê valores): venda, frete cobrado e a resposta "somar o frete". Devolve o carimbo novo, ou o erro em português. */
export async function gravarValoresDoFaturamento(op: string, venda: number, freteCobrado: number, somar: boolean, carimbo: string | null): Promise<{ carimbo: string | null; erro: string; reler: boolean }> {
  const { data, error } = await supabase.rpc('op_valores_faturamento_gravar', { p_op: op, p_venda: venda, p_frete_cobrado: freteCobrado, p_somar_frete: somar, p_carimbo: carimbo as string });   // a função aceita NULL aqui; o gerador de tipos escreve `timestamptz` sem default como `string`
  if (error) return { carimbo: null, erro: error.message ? `${explicarErroDoBanco(error)}` : 'O banco não respondeu.', reler: error.code === 'LF006' };
  return { carimbo: data ?? null, erro: '', reler: false };
}
