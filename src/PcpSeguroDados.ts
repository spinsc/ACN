// O que a Onda 0 do plano do PCP (PLANO_PCP.md, 15/12/2026) grava no banco: a mudança de uma OP que só vale se ela ainda está onde a tela a mostrava, e o histórico que não falha calado.
// As regras (o que é "gravou", "mudou" e "erro", as frases) são puras e moram em PcpSeguro.ts, onde o teste as exercita.
import { bancoPcp as supabase } from './banco';
import type { Database } from './banco/tipos.pcp';
import { deveConferirEtapa } from './AlmoxarifadoSeguro';
import { explicarErroDoBanco } from './ErroDoBanco';
import { resultadoDaGravacao, type ResultadoDaGravacao } from './PcpSeguro';

export type MudancaDaOp = Database['public']['Tables']['oples']['Update'];
export type LinhaDoHistorico = Database['public']['Tables']['logs_movimentacao_opl']['Insert'];
export type RespostaDaGravacao = { resultado: ResultadoDaGravacao; erro: string };

/**
 * Atualiza a OP SÓ se a coluna `coluna` ainda vale `valorAntes` (a etapa que a tela mostrava; ou a situação da Serralheria) e confere a linha que o banco devolve.
 * `valorAntes` vazio ou desconhecido (a tela não leu a etapa) não impõe a conferência: nunca barrar por falta de dado.
 * Devolve `mudou` quando o banco aceitou mas nenhuma linha bateu (a OP foi movida, cancelada ou excluída por outra pessoa): nada foi gravado.
 */
export async function gravarSeAindaEstiver(
  opl: { id: string },
  coluna: 'status_geral' | 'serralheria_status',
  valorAntes: unknown,
  mudanca: MudancaDaOp,
): Promise<RespostaDaGravacao> {
  let consulta = supabase.from('oples').update(mudanca).eq('id', opl.id);
  if (deveConferirEtapa(valorAntes)) consulta = consulta.eq(coluna, valorAntes);
  const { data, error } = await consulta.select('id');
  return { resultado: resultadoDaGravacao(error, data), erro: error ? explicarErroDoBanco(error) : '' };
}

/** Grava as linhas do histórico da OP. Devolve o motivo se falhou (texto vazio = gravou): a OP já mudou, então a falha do histórico não desfaz nada, mas a pessoa precisa saber. */
export async function gravarHistoricoDaOp(linhas: LinhaDoHistorico[]): Promise<string> {
  if (!linhas.length) return '';
  const { error } = await supabase.from('logs_movimentacao_opl').insert(linhas);
  return error ? explicarErroDoBanco(error) : '';
}
