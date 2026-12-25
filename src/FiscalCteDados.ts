// Leitura e gravação dos conhecimentos de frete (08/12/2026; regras puras em FiscalCte.ts, tabelas e função em supabase/sql/fiscal_ctes.sql).
// Mesmo padrão da nota de entrada: leitura recusada devolve `erro` (nunca "sem fretes") e a única porta de gravação é `fiscal_cte_guardar`.
import { bancoFiscal as supabase } from './banco';
import { lerPaginado } from './LerPaginado';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import { conferirCte, registroDoCte, type CteLido, type EmpresaDoCte } from './FiscalCte';
import { registroDoEvento } from './FiscalArquivo';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';
import type { Database } from './banco/tipos.fiscal';

export type CteDoBanco = Database['public']['Tables']['fiscal_ctes']['Row'];
export type ValoresDoCte = Database['public']['Tables']['fiscal_ctes_valores']['Row'];
export type EventoDoCte = Pick<Database['public']['Tables']['fiscal_ctes_eventos']['Row'], 'chave' | 'tp_evento' | 'sequencia' | 'data_dia' | 'texto' | 'cstat'>;

const FRETES_POR_CHAMADA = 30;
const EVENTOS_POR_CHAMADA = 40;

export type TotaisDosFretes = {
  novos: number; atualizados: number; repetidos: number; eventos_novos: number; eventos_repetidos: number; eventos_sem_cte: number;
  recusados: { chave: string; motivo: string }[]; barrados: number; semDado: number;
};

/** Guarda os fretes SEM bloqueio e os eventos deles. Cada chamada é tudo ou nada; repetir é seguro (o que já está guardado não é regravado). */
export async function guardarFretes(lote: { ctes: (CteLido & { xml?: string })[]; eventos: Livre[] }, empresas: EmpresaDoCte[], hoje: string, usuario: UsuarioLogado) {
  const totais: TotaisDosFretes = { novos: 0, atualizados: 0, repetidos: 0, eventos_novos: 0, eventos_repetidos: 0, eventos_sem_cte: 0, recusados: [], barrados: 0, semDado: 0 };
  const ctes: Livre[] = [];
  for (const c of lote.ctes) {
    const achados = conferirCte(c, empresas, hoje);
    if (achados.some(a => a.nivel === 'bloqueia')) { totais.barrados++; continue; }
    const r = registroDoCte(c, empresas, achados, c.xml || '');
    if (!r) totais.semDado++; else ctes.push(r);
  }
  const eventos: Livre[] = [];
  for (const e of lote.eventos) { const r = registroDoEvento(e as Parameters<typeof registroDoEvento>[0], e.xml || ''); if (!r || !r.xml) totais.semDado++; else eventos.push(r); }

  const chamadas: Livre[][][] = [];
  for (let i = 0; i < ctes.length; i += FRETES_POR_CHAMADA) chamadas.push([ctes.slice(i, i + FRETES_POR_CHAMADA), []]);
  // os eventos vão DEPOIS: o banco ignora o evento de um frete que ainda não está guardado
  for (let i = 0; i < eventos.length; i += EVENTOS_POR_CHAMADA) chamadas.push([[], eventos.slice(i, i + EVENTOS_POR_CHAMADA)]);
  let feitas = 0;
  for (const [pc, pe] of chamadas) {
    const { data, error } = await supabase.rpc('fiscal_cte_guardar', { p_ctes: pc, p_eventos: pe });
    if (error || !data) return { ok: false, erro: error ? explicarErroDoBanco(error) : 'O banco não confirmou a gravação.', totais, parcial: feitas > 0 };
    const d = data as Livre;
    for (const k of ['novos', 'atualizados', 'repetidos', 'eventos_novos', 'eventos_repetidos', 'eventos_sem_cte'] as const) totais[k] += Number(d[k]) || 0;
    if (Array.isArray(d.recusados)) totais.recusados.push(...d.recusados);
    feitas++;
  }
  if (totais.novos || totais.atualizados || totais.eventos_novos) {
    logChange({ module: 'fiscal', entityType: 'fiscal_ctes', entityId: 'importacao', changeType: 'CREATE', newRow: { novos: totais.novos, atualizados: totais.atualizados, repetidos: totais.repetidos, eventos_novos: totais.eventos_novos }, user: usuario });
  }
  return { ok: true, erro: '', totais, parcial: false };
}

/** Tudo o que a lista de fretes lê. Cada leitura que falha volta no seu campo de erro. */
export async function lerFretesGuardados(comValores: boolean) {
  const r: { ctes: CteDoBanco[]; eventos: EventoDoCte[]; valores: Map<string, ValoresDoCte>; erros: Record<string, string> } = { ctes: [], eventos: [], valores: new Map(), erros: {} };
  const tenta = async <T,>(chave: string, fn: () => Promise<T[]>) => { try { return await fn(); } catch (e: unknown) { r.erros[chave] = explicarErroDoBanco(e as Error); return null; } };
  const [ctes, eventos, valores] = await Promise.all([
    tenta('ctes', () => lerPaginado<CteDoBanco>(() => supabase.from('fiscal_ctes').select('*').order('emissao_dia', { ascending: false }).order('id'))),
    tenta('eventos', () => lerPaginado<EventoDoCte>(() => supabase.from('fiscal_ctes_eventos').select('chave, tp_evento, sequencia, data_dia, texto, cstat').order('id'))),
    comValores ? tenta('valores', () => lerPaginado<ValoresDoCte>(() => supabase.from('fiscal_ctes_valores').select('*').order('chave'))) : Promise.resolve([]),
  ]);
  r.ctes = ctes || []; r.eventos = eventos || [];
  for (const v of valores || []) r.valores.set(v.chave, v);
  return r;
}
export type FretesGuardados = Awaited<ReturnType<typeof lerFretesGuardados>>;
