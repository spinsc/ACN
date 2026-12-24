// A leitura das vendas que esperam o Comercial liberar ao Fiscal (Onda 2 do PLANO_COMERCIAL.md): só as OPs nessa etapa (poucas dezenas) e desde quando estão nela.
// Regras em VendasEsperando.ts. Leitura recusada devolve `erro`, nunca "nenhuma venda". Sem consulta periódica: quem chama lê quando abre.
import { bancoGeral as supabase } from './banco';
import { desdeQuandoEmLote } from './EtapasOp';
import { ehFeriadoDoRelogio } from './utils/horasUteis';
import { carregarFeriadosDoRelogio } from './FeriadosDoRelogio';
import { ETAPAS_DA_LIBERACAO, ehMinhaVenda, veTodasAsVendas, resumirVendas, type OpDaVenda, type ResumoDasVendas } from './VendasEsperando';
import type { UsuarioLogado } from './UsuarioLogado';

export type LeituraDasVendas = { resumo: ResumoDasVendas; todas: boolean; erro: string };
const NADA: ResumoDasVendas = { vendas: 0, ops: 0, dias: null };

export async function lerVendasEsperando(usuario: UsuarioLogado): Promise<LeituraDasVendas> {
  const todas = veTodasAsVendas(usuario);
  const { data, error } = await supabase.from('oples')
    .select('id,opl,crm_oportunidade_id,responsavel_comercial,responsavel_comercial_pessoa_id,vendedor,vendedor_pessoa_id,criado_por,criado_por_nome,criado_por_nome_pessoa_id')
    .in('status_geral', ETAPAS_DA_LIBERACAO);
  if (error) return { resumo: NADA, todas, erro: error.message };
  const ops = ((data || []) as unknown as OpDaVenda[]).filter(o => todas || ehMinhaVenda(usuario, o));
  if (!ops.length) return { resumo: NADA, todas, erro: '' };
  await carregarFeriadosDoRelogio();   // senão a idade sai inflada logo que o sistema abre
  const desde = await desdeQuandoEmLote(ops.map(o => o.id));   // sem a data a idade fica de fora da frase, não vira zero
  return { resumo: resumirVendas(ops, desde, new Date(), ehFeriadoDoRelogio), todas, erro: '' };
}
