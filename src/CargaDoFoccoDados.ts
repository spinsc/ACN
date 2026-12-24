// Leitura e gravação da carga das contas do Focco (24/12/2026; regras em CargaDoFocco.ts, banco em supabase/sql/financeiro_carga_focco.sql).
// Só as funções do banco gravam: `financeiro_carga_focco` (tudo ou nada; com `simular` só confere) e `financeiro_carga_focco_desfazer`.
// Leitura recusada devolve `erro`, nunca "nenhuma carga" nem "nada já existe".
import { bancoFinanceiro as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import { itensParaOBanco, lerConferencia, type Conferido, type LinhaDaCarga, type TipoDaCarga } from './CargaDoFocco';
import type { UsuarioLogado } from './UsuarioLogado';

type Pedido = { tipo: TipoDaCarga; empresa: string; arquivo: string; linhas: LinhaDaCarga[] };
const paraOBanco = (p: Pedido, simular: boolean) => JSON.parse(JSON.stringify({ tipo: p.tipo, empresa: p.empresa, arquivo: p.arquivo, simular, itens: itensParaOBanco(p.linhas) }));
/** Os códigos FC001 a FC032 já vêm em português do banco. */
const fraseDaRecusa = (error: { code?: string; message?: string }): string => (/^FC\d{3}$/.test(String(error.code || '')) ? String(error.message || '') : explicarErroDoBanco(error));

export async function conferirCarga(p: Pedido): Promise<{ conferido: Conferido | null; erro: string }> {
  const { data, error } = await supabase.rpc('financeiro_carga_focco', { p: paraOBanco(p, true) });
  if (error) return { conferido: null, erro: fraseDaRecusa(error) };
  const conferido = lerConferencia(data);
  return conferido ? { conferido, erro: '' } : { conferido: null, erro: 'O banco não respondeu o que era esperado.' };
}

export type ResultadoDaCarga = { ok: true; numero: string; criadas: number; repetidas: number } | { ok: false; erro: string };

export async function carregarContas(p: Pedido, usuario: UsuarioLogado): Promise<ResultadoDaCarga> {
  const { data, error } = await supabase.rpc('financeiro_carga_focco', { p: paraOBanco(p, false) });
  if (error) return { ok: false, erro: fraseDaRecusa(error) };
  const d = data as { ok?: unknown; id?: unknown; numero?: unknown; criadas?: unknown; repetidas?: unknown } | null;
  if (!d || d.ok !== true) return { ok: false, erro: 'O banco não confirmou a carga. Confira nas cargas anteriores antes de tentar de novo.' };
  logChange({ module: 'financeiro', entityType: 'financeiro_cargas', entityId: String(d.id), changeType: 'CREATE', user: usuario,
    newRow: { numero: d.numero, tipo: p.tipo, empresa: p.empresa, arquivo: p.arquivo, criadas: d.criadas, repetidas: d.repetidas } });
  return { ok: true, numero: String(d.numero), criadas: Number(d.criadas), repetidas: Number(d.repetidas) };
}

export type Carga = {
  id: string; numero: string; tipo: string; empresa: string; arquivo_nome: string | null; criadas: number; repetidas: number; criado_em: string; criado_por_nome: string | null;
  desfeita_em: string | null; desfeita_por_nome: string | null; desfeita_motivo: string | null; desfeitas: number | null;
};

export async function lerCargas(tipo: TipoDaCarga): Promise<{ cargas: Carga[]; erro: string }> {
  const { data, error } = await supabase.from('financeiro_cargas').select('*').eq('tipo', tipo).order('criado_em', { ascending: false }).limit(30);
  if (error) return { cargas: [], erro: explicarErroDoBanco(error) };
  return { cargas: (data || []) as Carga[], erro: '' };
}

export async function desfazerCarga(c: Pick<Carga, 'id' | 'numero'>, motivo: string, usuario: UsuarioLogado): Promise<{ ok: true; desfeitas: number; ficaram: number } | { ok: false; erro: string }> {
  const { data, error } = await supabase.rpc('financeiro_carga_focco_desfazer', { p_id: c.id, p_motivo: motivo });
  if (error) return { ok: false, erro: fraseDaRecusa(error) };
  const d = data as { ok?: unknown; desfeitas?: unknown; ficaram?: unknown } | null;
  if (!d || d.ok !== true) return { ok: false, erro: 'O banco não confirmou. Leia de novo para conferir.' };
  logChange({ module: 'financeiro', entityType: 'financeiro_cargas', entityId: c.id, changeType: 'UPDATE', user: usuario, oldRow: { numero: c.numero }, newRow: { numero: c.numero, desfeitas: d.desfeitas, motivo } });
  return { ok: true, desfeitas: Number(d.desfeitas), ficaram: Number(d.ficaram) };
}
