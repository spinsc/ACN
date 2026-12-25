// Leitura e gravação da ligação CT-e × frete (só pelas funções do banco).
import { bancoFiscal as supabase } from './banco';
import { lerLeituraDoFrete, type LeituraDoFrete } from './FreteCte';

export type LidoDoFrete = { lido: LeituraDoFrete | null; erro: string };

export async function lerLigacoesDeFrete(): Promise<LidoDoFrete> {
  const { data, error } = await supabase.rpc('fiscal_cte_fretes_ler');
  if (error) return { lido: null, erro: error.message };
  const lido = lerLeituraDoFrete(data);
  return lido ? { lido, erro: '' } : { lido: null, erro: 'o banco não respondeu o que era esperado' };
}

export type PedidoDaLigacao = { acao: 'ligar'; chave: string; frete_id: string } | { acao: 'desligar'; chave: string; motivo: string };

export async function gravarLigacaoDeFrete(p: PedidoDaLigacao): Promise<{ ok: boolean; erro: string }> {
  const { data, error } = await supabase.rpc('fiscal_cte_frete_gravar', { p });
  if (error) return { ok: false, erro: error.message };
  return (data as { ok?: boolean } | null)?.ok ? { ok: true, erro: '' } : { ok: false, erro: 'O banco não confirmou a gravação.' };
}
