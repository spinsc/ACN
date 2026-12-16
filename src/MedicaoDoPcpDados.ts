// PCP 6.2: lê as horas dos dois trechos (ver MedicaoDoPcp.ts). Leitura recusada lança o erro: quem mostra decide como dizer, nunca "sem medições".
import { bancoGeral as supabase } from './banco';
import { lerPaginado } from './LerPaginado';
import { desdeDoIndicadorDoPcp, medianaDasHoras, type ChaveDoTrecho, type MedidaDoTrecho } from './MedicaoDoPcp';

export async function lerIndicadorDoPcp(): Promise<Record<ChaveDoTrecho, MedidaDoTrecho>> {
  const desde = desdeDoIndicadorDoPcp();
  const [kiting, producao] = await Promise.all([
    lerPaginado<{ pcp_horas_ate_kiting: number | null }>(() => supabase.from('oples').select('pcp_horas_ate_kiting').gte('pcp_kiting_em', desde).not('pcp_horas_ate_kiting', 'is', null).order('id')),
    lerPaginado<{ pcp_horas_ate_producao: number | null }>(() => supabase.from('oples').select('pcp_horas_ate_producao').gte('pcp_producao_em', desde).not('pcp_horas_ate_producao', 'is', null).order('id')),
  ]);
  return { pcp_kiting: medianaDasHoras(kiting.map((l) => l.pcp_horas_ate_kiting)), pcp_producao: medianaDasHoras(producao.map((l) => l.pcp_horas_ate_producao)) };
}
