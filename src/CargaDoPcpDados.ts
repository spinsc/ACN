// PCP 6.4: lê as OPs que chegaram ao PCP ou saíram dele nas últimas semanas (a conta está em CargaDoPcp.ts). Só leitura.
// Leitura recusada LANÇA o erro: quem mostra diz "não foi possível ler", nunca "0 OPs chegaram" (a carga zerada pareceria folga).
import { bancoGeral as supabase } from './banco';
import { lerPaginado } from './LerPaginado';
import type { OpDaCarga } from './CargaDoPcp';

type LinhaDaCarga = { id: string; opl: string | null; tipo_projeto: string | null; quantidade: number | null; data_chegada_pcp: string | null; pcp_kiting_em: string | null; pcp_producao_em: string | null };

/** `primeiroDia` é o começo da primeira semana mostrada (AAAA-MM-DD, horário de Brasília). Traz um dia a mais antes, porque o corte de Brasília cai em hora diferente da de Londres. */
export async function lerCargaDoPcp(primeiroDia: string): Promise<OpDaCarga[]> {
  const desde = new Date(Date.parse(`${primeiroDia}T00:00:00-03:00`) - 86400000);
  if (Number.isNaN(desde.getTime())) throw new Error('O primeiro dia da carga não é uma data.');
  const marco = desde.toISOString();
  const linhas = await lerPaginado<LinhaDaCarga>(() => supabase.from('oples')
    .select('id,opl,tipo_projeto,quantidade,data_chegada_pcp,pcp_kiting_em,pcp_producao_em')
    .or(`data_chegada_pcp.gte.${marco},pcp_kiting_em.gte.${marco},pcp_producao_em.gte.${marco}`)
    .order('id'));
  return linhas.map((l) => ({ id: l.id, opl: l.opl, tipo_projeto: l.tipo_projeto, quantidade: l.quantidade, data_chegada_pcp: l.data_chegada_pcp, pcp_kiting_em: l.pcp_kiting_em, pcp_producao_em: l.pcp_producao_em }));
}
