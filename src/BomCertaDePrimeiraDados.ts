// PCP 3.5: lê o que a conta da "BOM certa de primeira" precisa — as OPs que o PCP liberou ao kiting e as devoluções ao PCP — dos últimos N dias. Só leitura.
// Leitura recusada LANÇA o erro (quem mostra diz "não foi possível ler", nunca "100% certas" nem "0 OPs"); o que é só aviso (histórico antigo, lista cortada) volta em `aviso`.
import { bancoGeral as supabase } from './banco';
import { lerPaginado } from './LerPaginado';
import { lerDevolucoesAoPcp } from './DevolucoesDados';
import type { LinhaDeDevolucao } from './Devolucao';
import type { OpLiberada } from './BomCertaDePrimeira';

export type DadosDaBomCerta = { liberadas: OpLiberada[]; devolucoes: LinhaDeDevolucao[]; aviso: string };

type LinhaDaOp = { id: string; opl: string | null; veiculo_id: string | null; modelo: string | null; pcp_kiting_em: string | null };

/** `dias` conta de hoje para trás; a leitura traz um dia a mais de cada lado do período que a tela mostra (o horário de Brasília corta o dia diferente do UTC). */
export async function lerBomCertaDePrimeira(dias: number): Promise<DadosDaBomCerta> {
  const desde = new Date(Date.now() - (dias + 1) * 86400000).toISOString();
  const [ops, dev] = await Promise.all([
    lerPaginado<LinhaDaOp>(() => supabase.from('oples').select('id,opl,veiculo_id,modelo,pcp_kiting_em').gte('pcp_kiting_em', desde).not('pcp_kiting_em', 'is', null).order('id')),
    lerDevolucoesAoPcp(dias + 1),
  ]);
  if (dev.erro) throw new Error(dev.erro);
  const liberadas: OpLiberada[] = ops.filter((o) => o.pcp_kiting_em).map((o) => ({ opl_id: String(o.id), opl: o.opl, veiculo_id: o.veiculo_id, veiculo: o.modelo, liberada_em: String(o.pcp_kiting_em) }));
  return { liberadas, devolucoes: dev.linhas, aviso: dev.aviso };
}
