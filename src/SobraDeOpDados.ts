// Leitura e gravação da sobra de OP cancelada ou devolvida (5.11): só pelas funções do banco (supabase/sql/estoque_sobra_de_op.sql). Leitura que falha devolve `erro`.
import { bancoAlmoxarifado as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { lerSobras, type Devolucao, type OpComSobra } from './SobraDeOp';
import type { UsuarioLogado } from './UsuarioLogado';

export async function lerSobrasDeOp(): Promise<{ ops: OpComSobra[]; erro: string }> {
  const { data, error } = await supabase.rpc('estoque_sobras_de_op');
  if (error) return { ops: [], erro: explicarErroDoBanco(error) };
  return lerSobras(data);
}

export type ResultadoDaSobra = { ok: boolean; erro?: string; reler?: boolean };

/** `linhas` vazia = nada voltou (fica guardado com a OP, ou foi usado). */
export async function decidirSobra(oplId: string, linhas: Devolucao['linhas'], currentUser?: UsuarioLogado | null): Promise<ResultadoDaSobra> {
  const { data, error } = await supabase.rpc('estoque_sobra_decidir', {
    p_opl_id: oplId, p_devolver: linhas, p_por: currentUser?.email, p_por_nome: currentUser?.nome,
  });
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  const r = (data || {}) as { ok?: boolean; erro?: string; reler?: boolean };
  if (r.ok !== true) return { ok: false, erro: r.erro || 'O banco não confirmou a gravação.', reler: r.reler === true };
  return { ok: true };
}
