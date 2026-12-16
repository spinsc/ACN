/**
 * A linha do histórico da OP gravada pela tela de separar e embalar (plano do Almoxarifado, 6.7, segunda fatia, 16/12/2026).
 *
 * A tela montava essa linha em mais de dez pontos, cada um com a sua cópia das colunas. Aqui ela é montada num lugar só;
 * o que dizer à pessoa quando a gravação falha continua com quem chamou, porque cada ponto tem a sua frase.
 */
import { bancoAlmoxarifado as supabase } from './banco';
import type { UsuarioLogado } from './UsuarioLogado';

export interface MovimentoDaOp {
  op: { id: string; opl: string; status_geral?: string | null };
  setor: string;
  evento: string;
  usuario: UsuarioLogado | null | undefined;
  /** A etapa depois da ação. Sem isto, a OP não mudou de etapa. */
  statusNovo?: string | null;
  /** O mesmo instante das outras gravações da ação; sem isto, agora. */
  agora?: string;
}

export function linhaDoHistorico({ op, setor, evento, usuario, statusNovo, agora }: MovimentoDaOp) {
  return {
    opl_id: op.id,
    numero_opl: op.opl,
    setor,
    evento,
    status_anterior: op.status_geral,
    status_novo: statusNovo === undefined ? op.status_geral : statusNovo,
    usuario_nome: usuario?.nome as string,
    data_hora: agora ?? new Date().toISOString(),
  };
}

export async function registrarMovimentoDaOp(movimento: MovimentoDaOp) {
  const { error } = await supabase.from('logs_movimentacao_opl').insert([linhaDoHistorico(movimento)]);
  return { error };
}
