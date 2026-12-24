// Leitura e gravação do borderô de antecipação (R3, 24/12/2026; regras em Borderos.ts, banco em supabase/sql/financeiro_receber_r3.sql).
// A ÚNICA porta de gravação é a função `financeiro_bordero_gravar`. Leitura recusada devolve `erro`, nunca "nenhum borderô".
import { bancoFinanceiro as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import { lerBorderos, type BorderosLidos } from './Borderos';
import { traduzirErroDoReceber } from './ContasAReceber';
import type { UsuarioLogado } from './UsuarioLogado';

export async function lerBorderosDoBanco(id?: string): Promise<{ lido: BorderosLidos | null; erro: string }> {
  const { data, error } = await supabase.rpc('financeiro_bordero_ler', id ? { p_id: id } : {});
  if (error) return { lido: null, erro: explicarErroDoBanco(error) };
  const lido = lerBorderos(data);
  return lido ? { lido, erro: '' } : { lido: null, erro: 'O banco não respondeu o que era esperado.' };
}

export type PedidoDoBordero = Record<string, unknown> & { acao: 'montar' | 'incluir' | 'tirar' | 'cancelar' | 'creditar' | 'desfazer' };
export type ResultadoDoBordero = { ok: true; id: string; numero: string } | { ok: false; erro: string; reler: boolean };

export async function gravarBordero(pedido: PedidoDoBordero, usuario: UsuarioLogado): Promise<ResultadoDoBordero> {
  const { data, error } = await supabase.rpc('financeiro_bordero_gravar', { p: JSON.parse(JSON.stringify(pedido)) });
  if (error) { const tr = traduzirErroDoReceber(error.code, error.message); return { ok: false, erro: tr.texto, reler: tr.reler }; }
  const d = data as { ok?: unknown; id?: unknown; numero?: unknown } | null;
  if (!d || d.ok !== true || typeof d.id !== 'string') return { ok: false, erro: 'O banco não confirmou a gravação. Leia de novo para conferir.', reler: true };
  logChange({ module: 'financeiro', entityType: 'financeiro_bordero', entityId: d.id, changeType: pedido.acao === 'montar' ? 'INSERT' : 'UPDATE', user: usuario, oldRow: null, newRow: { ...pedido, numero: d.numero } });
  return { ok: true, id: d.id, numero: String(d.numero ?? '') };
}
