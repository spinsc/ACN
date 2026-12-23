// Passagem de etapa só vale se o registro ainda está onde a tela o mostrava (23/12/2026). Uma janela que ficou aberta não traz de volta
// a OS cancelada nem a OP que outra pessoa já levou adiante. Devolve `{ error }` no formato do banco, para a tela tratar como sempre.
import { bancoSac } from './banco';
import type { Database } from './banco/tipos.sac';
import { gravarSeAindaEstiver, type MudancaDaOp } from './PcpSeguroDados';

type MudancaDaOs = Database['public']['Tables']['sac_ordens_servico']['Update'];
export type Recusa = { message: string; code?: string } | null;

export const fraseDaOsQueMudou = (numero: string | null | undefined) =>
  `Não foi possível gravar: a OS ${numero || ''} mudou de etapa ou foi cancelada desde que esta tela foi aberta. Nada foi gravado. Feche a janela e atualize a tela.`;

export const fraseDaOpQueMudou = (numero: string | null | undefined) =>
  `Não foi possível gravar: a OP ${numero || ''} mudou de etapa desde que esta tela foi aberta (ou foi cancelada, pausada ou excluída). Nada foi gravado. Feche a janela e atualize a tela.`;

export async function gravarOSSeNaEtapa(os: { id: string; status?: string | null; numero_os?: string | null }, mudanca: MudancaDaOs): Promise<{ error: Recusa }> {
  let consulta = bancoSac.from('sac_ordens_servico').update(mudanca).eq('id', os.id);
  if (os.status) consulta = consulta.eq('status', os.status);
  const { data, error } = await consulta.select('id');
  if (error) return { error };
  return { error: data?.length ? null : { message: fraseDaOsQueMudou(os.numero_os), code: 'ACN_MUDOU' } };
}

export async function gravarOPSeNaEtapa(opl: { id: string; opl?: string | null; status_geral?: string | null }, mudanca: MudancaDaOp): Promise<{ error: Recusa }> {
  const r = await gravarSeAindaEstiver(opl, 'status_geral', opl.status_geral, mudanca);
  if (r.resultado === 'gravou') return { error: null };
  return { error: { message: r.resultado === 'mudou' ? fraseDaOpQueMudou(opl.opl) : r.erro, code: r.resultado === 'mudou' ? 'ACN_MUDOU' : undefined } };
}
