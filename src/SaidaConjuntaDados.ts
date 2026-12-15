// Leitura e gravação da saída conjunta de OPs de envio (11/12/2026). Regras em SaidaConjunta.ts; quem grava é o banco (funções op_saida_conjunta_*,
// supabase/sql/op_saida_conjunta.sql), tudo ou nada. Leitura recusada devolve `erro`, NUNCA "sem grupo": uma OP que parecesse livre sairia sozinha.
import { bancoLogistica as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { CODIGOS_QUE_PEDEM_RELER, lerCandidatas, lerSaidas, type CandidataDaSaida, type SaidaConjunta } from './SaidaConjunta';

type Erro = { code?: string; message?: string } | null;
export type ResultadoDaSaida<T> = { ok: boolean; dados: T | null; erro: string; reler: boolean };

/** A frase do erro: os erros da saída conjunta (SC…) já vêm em português do banco; o resto passa pelo tradutor de sempre. */
function fraseDoErro(e: Erro): string {
  if (!e) return '';
  if (String(e.code || '').startsWith('SC') && e.message) return e.message;
  return explicarErroDoBanco(e);
}

function resultado<T>(data: unknown, error: Erro): ResultadoDaSaida<T> {
  if (error) return { ok: false, dados: null, erro: fraseDoErro(error), reler: CODIGOS_QUE_PEDEM_RELER.includes(String(error.code || '')) };
  return { ok: true, dados: (data ?? null) as T | null, erro: '', reler: false };
}

/** Os grupos abertos (a faixa da Logística e as filas). */
export async function lerSaidasAbertas(): Promise<{ saidas: SaidaConjunta[]; erro: string }> {
  const { data, error } = await supabase.rpc('op_saidas_conjuntas_ler', {});
  if (error) return { saidas: [], erro: fraseDoErro(error) };
  return lerSaidas(data);
}

/** O grupo da OP: o aberto em que ela está, senão o mais recente por que ela passou (ou nenhum). */
export async function lerSaidaDaOp(opId: string): Promise<{ saida: SaidaConjunta | null; erro: string }> {
  const { data, error } = await supabase.rpc('op_saidas_conjuntas_ler', { p_op: opId });
  if (error) return { saida: null, erro: fraseDoErro(error) };
  const r = lerSaidas(data);
  return { saida: r.saidas[0] ?? null, erro: r.erro };
}

export async function lerSaidaPorId(id: string): Promise<{ saida: SaidaConjunta | null; erro: string }> {
  const { data, error } = await supabase.rpc('op_saidas_conjuntas_ler', { p_ids: [id] });
  if (error) return { saida: null, erro: fraseDoErro(error) };
  const r = lerSaidas(data);
  return { saida: r.saidas[0] ?? null, erro: r.erro };
}

/** As OPs que podem entrar num grupo agora (a conta de quem entra é do banco: op_saida_conjunta_motivo). */
export async function lerCandidatasDaSaida(): Promise<{ candidatas: CandidataDaSaida[]; erro: string }> {
  const { data, error } = await supabase.rpc('op_saida_conjunta_candidatas', {});
  if (error) return { candidatas: [], erro: fraseDoErro(error) };
  return lerCandidatas(data);
}

/** A OP está num grupo ABERTO? Lido na hora, antes de liberar o frete ou a OP. `erro` = não deu para saber (quem chama NÃO segue como se não estivesse). */
export async function grupoAbertoDaOp(opId: string | null | undefined): Promise<{ grupoId: string | null; numero: string | null; erro: string }> {
  if (!opId) return { grupoId: null, numero: null, erro: '' };
  const { data, error } = await supabase.from('oples').select('saida_conjunta_id').eq('id', opId).maybeSingle();
  if (error) return { grupoId: null, numero: null, erro: fraseDoErro(error) };
  const grupoId = data?.saida_conjunta_id ? String(data.saida_conjunta_id) : null;
  if (!grupoId) return { grupoId: null, numero: null, erro: '' };
  const { data: g, error: eg } = await supabase.rpc('op_saidas_conjuntas_ler', { p_ids: [grupoId] });
  if (eg) return { grupoId, numero: null, erro: '' };   // o grupo existe (a ligação diz); só o número não veio
  const r = lerSaidas(g);
  return { grupoId, numero: r.saidas[0]?.numero ?? null, erro: '' };
}

export async function criarSaidaConjunta(ops: string[], observacao: string): Promise<ResultadoDaSaida<{ id: string; numero: string }>> {
  const { data, error } = await supabase.rpc('op_saida_conjunta_criar', { p_ops: ops, p_observacao: (observacao.trim() || null) as string | undefined });
  return resultado(data, error);
}
export async function incluirNaSaidaConjunta(grupo: string, ops: string[]): Promise<ResultadoDaSaida<{ id: string; numero: string }>> {
  const { data, error } = await supabase.rpc('op_saida_conjunta_incluir', { p_grupo: grupo, p_ops: ops });
  return resultado(data, error);
}
export type ResultadoDeSoltar = { desfeito: boolean; liberadas: string[] };
export async function tirarDaSaidaConjunta(grupo: string, op: string, motivo: string): Promise<ResultadoDaSaida<ResultadoDeSoltar>> {
  const { data, error } = await supabase.rpc('op_saida_conjunta_tirar', { p_grupo: grupo, p_op: op, p_motivo: motivo.trim() });
  return resultado(data, error);
}
export async function desfazerSaidaConjunta(grupo: string, motivo: string): Promise<ResultadoDaSaida<ResultadoDeSoltar>> {
  const { data, error } = await supabase.rpc('op_saida_conjunta_desfazer', { p_grupo: grupo, p_motivo: motivo.trim() });
  return resultado(data, error);
}
export type ResultadoDaEmbalada = { numero: string; saiu: boolean; pendentes: string | null; liberadas: string[] };
/** A OP FOB do grupo foi embalada: fica esperando; se era a última de um grupo só de FOB, o grupo sai na hora. */
export async function marcarEmbaladaNaSaida(op: string): Promise<ResultadoDaSaida<ResultadoDaEmbalada>> {
  const { data, error } = await supabase.rpc('op_saida_conjunta_embalada', { p_op: op });
  return resultado(data, error);
}
export type ResultadoDoRegistro = { numero: string; liberadas: string[]; fretes: number };
/** A Logística registra a saída do grupo: todos os fretes saem no mesmo instante e as OPs seguem. */
export async function registrarSaidaDoGrupo(grupo: string): Promise<ResultadoDaSaida<ResultadoDoRegistro>> {
  const { data, error } = await supabase.rpc('op_saida_conjunta_registrar', { p_grupo: grupo });
  return resultado(data, error);
}
