// Leitura e gravação do tipo da nota de entrada (08/12/2026; regras em FiscalTipo.ts, banco em supabase/sql/fiscal_entrada_tipos.sql).
// Leitura recusada devolve `erro` (nunca "nada classificado") e a única porta de gravação é `fiscal_entrada_classificar`.
import { bancoFiscal as supabase } from './banco';
import { lerPaginado } from './LerPaginado';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import type { Classificacao, ItemDiferente, OpComChassi } from './FiscalTipo';
import type { UsuarioLogado } from './UsuarioLogado';

const POR_CHAMADA = 100;

export type TiposGuardados = {
  classificacoes: Map<string, Classificacao>;
  cfops: Record<string, string[]>;
  chassis: Map<string, string[]>;
  ops: OpComChassi[];
  /** nome de cada empresa nossa → UF (o CFOP de entrada depende dela) */
  ufDaEmpresa: Record<string, string>;
  /** o que não foi lido; com `classificacoes` aqui, nada se afirma sobre o tipo */
  erros: Record<string, string>;
};

export async function lerTiposDasNotas(): Promise<TiposGuardados> {
  const r: TiposGuardados = { classificacoes: new Map(), cfops: {}, chassis: new Map(), ops: [], ufDaEmpresa: {}, erros: {} };
  const tenta = async <T,>(chave: string, fn: () => Promise<T>): Promise<T | null> => { try { return await fn(); } catch (e: unknown) { r.erros[chave] = explicarErroDoBanco(e as Error); return null; } };
  const [tipos, cfops, veiculos, emitentes] = await Promise.all([
    tenta('classificacoes', () => lerPaginado(() => supabase.from('fiscal_entradas_tipos').select('*').order('chave'))),
    tenta('cfops', async () => { const { data, error } = await supabase.rpc('fiscal_entradas_cfops'); if (error) throw error; return data as Record<string, string[]>; }),
    tenta('chassis', () => lerPaginado(() => supabase.from('fiscal_entradas_veiculos').select('chave, chassi').order('chave').order('chassi'))),
    tenta('empresas', async () => { const { data, error } = await supabase.from('fiscal_emitentes').select('codigo, uf'); if (error) throw error; return data || []; }),
  ]);
  for (const t of tipos || []) r.classificacoes.set(t.chave, { ...t, itens: (t.itens || {}) as Record<string, ItemDiferente> } as Classificacao);
  r.cfops = cfops || {};
  for (const v of veiculos || []) r.chassis.set(v.chave, [...(r.chassis.get(v.chave) || []), v.chassi]);
  for (const e of emitentes || []) if (e.uf) r.ufDaEmpresa[e.codigo] = e.uf;
  // as OPs só interessam quando há nota com chassi
  if (r.chassis.size) r.ops = (await tenta('ops', () => lerPaginado(() => supabase.from('oples').select('id, opl, chassi, status_geral').not('chassi', 'is', null).order('id')))) as OpComChassi[] || [];
  return r;
}

export type LinhaParaClassificar = {
  chave: string; tipo: string; detalhe: string | null; itens?: Record<string, ItemDiferente>; cfop_planilha?: string | null; origem: 'pessoa' | 'planilha';
  /** o `confirmado_em` que a tela leu (vazio quando não havia): quem não leu o de agora não grava por cima */
  antes?: string | null;
};

/** Grava em blocos; cada bloco é tudo ou nada. */
export async function classificarNotas(linhas: LinhaParaClassificar[], usuario: UsuarioLogado) {
  let gravadas = 0, ignoradas = 0;
  for (let i = 0; i < linhas.length; i += POR_CHAMADA) {
    const bloco = linhas.slice(i, i + POR_CHAMADA).map(l => ({ ...l, detalhe: l.tipo === 'uso_consumo' ? l.detalhe : null, itens: l.itens || {} }));
    const { data, error } = await supabase.rpc('fiscal_entrada_classificar', { p_linhas: bloco });
    if (error || !data) return { ok: false, erro: error ? explicarErroDoBanco(error) : 'O banco não confirmou a gravação.', gravadas, ignoradas };
    const d = data as { gravadas?: number; ignoradas?: number };
    gravadas += Number(d.gravadas) || 0; ignoradas += Number(d.ignoradas) || 0;
  }
  if (gravadas) logChange({ module: 'fiscal', entityType: 'fiscal_entradas_tipos', entityId: linhas.length === 1 ? linhas[0].chave : 'lote', changeType: 'UPDATE', newRow: linhas.length === 1 ? { tipo: linhas[0].tipo, detalhe: linhas[0].detalhe } : { notas: gravadas, origem: linhas[0].origem }, user: usuario });
  return { ok: true, erro: '', gravadas, ignoradas };
}

/** O nome de quem confirmou (só para a janela da nota). */
export async function lerNomeDaPessoa(id: string): Promise<string> {
  const { data } = await supabase.from('auth_usuarios').select('nome').eq('id', id).maybeSingle();
  return (data?.nome as string) || '';
}
