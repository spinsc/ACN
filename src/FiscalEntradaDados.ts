// Leitura e gravação da entrada de notas contra a empresa (03/12/2026, E1; regras puras em FiscalEntrada.ts, tabelas e função em supabase/sql/fiscal_entradas.sql).
// Padrão do sistema: leitura recusada devolve `erro` (nunca "sem notas") e a gravação só vale pelo que o banco confirma. A única porta de gravação é `fiscal_entrada_guardar`.
import { bancoFiscal as supabase } from './banco';
import { lerPaginado } from './LerPaginado';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import { conferirEntrada, registroDaEntrada, type EmpresaNossa, type NotaDeEntrada } from './FiscalEntrada';
import { registroDoEvento } from './FiscalArquivo';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';

const NOTAS_POR_CHAMADA = 20;        // ~25 KB de XML cada: meio megabyte por chamada
const EVENTOS_POR_CHAMADA = 40;

export type TotaisDaEntrada = {
  novas: number; atualizadas: number; repetidas: number; eventos_novos: number; eventos_repetidos: number; eventos_sem_nota: number;
  /** E2: notas novas que entraram ligadas a um fornecedor que uma pessoa já tinha confirmado */
  ligadas_auto: number;
  /** notas que o banco recusou (destinatário que não é nosso, chave inválida) */
  recusadas: { chave: string; motivo: string }[];
  /** notas que a conferência barrou e que por isso nem foram enviadas */
  barradas: number;
  /** arquivos sem o dado mínimo para guardar */
  semDado: number;
};

/**
 * Guarda o que foi lido: as notas SEM bloqueio e os eventos. A nota com bloqueio (chave errada, não é nossa, não autorizada) não é enviada: a tela já a mostrou. Cada chamada é tudo ou nada;
 * o lote vai em várias e, se uma falhar, as anteriores ficam guardadas (rodar de novo é seguro: o que já estava guardado não é regravado).
 */
export async function guardarEntradas(lote: { notas: (NotaDeEntrada & { xml?: string })[]; eventos: Livre[] }, empresas: EmpresaNossa[], hoje: string, usuario: UsuarioLogado, aoProgredir?: (feitos: number, total: number) => void) {
  const totais: TotaisDaEntrada = { novas: 0, atualizadas: 0, repetidas: 0, eventos_novos: 0, eventos_repetidos: 0, eventos_sem_nota: 0, ligadas_auto: 0, recusadas: [], barradas: 0, semDado: 0 };
  const notas: Livre[] = [];
  for (const n of lote.notas) {
    const achados = conferirEntrada(n, empresas, hoje);
    if (achados.some(a => a.nivel === 'bloqueia')) { totais.barradas++; continue; }
    const r = registroDaEntrada(n, empresas, achados, n.xml || '');
    if (!r) totais.semDado++; else notas.push(r);
  }
  const eventos: Livre[] = [];
  for (const e of lote.eventos) { const r = registroDoEvento(e as Parameters<typeof registroDoEvento>[0], e.xml || ''); if (!r || !r.xml) totais.semDado++; else eventos.push(r); }

  const chamadas: Livre[][] = [];
  for (let i = 0; i < notas.length; i += NOTAS_POR_CHAMADA) chamadas.push([notas.slice(i, i + NOTAS_POR_CHAMADA), []]);
  // os eventos vão DEPOIS das notas: o banco ignora o evento de uma nota que ainda não está guardada
  for (let i = 0; i < eventos.length; i += EVENTOS_POR_CHAMADA) chamadas.push([[], eventos.slice(i, i + EVENTOS_POR_CHAMADA)]);
  let feitas = 0;
  for (const [pn, pe] of chamadas) {
    const { data, error } = await supabase.rpc('fiscal_entrada_guardar', { p_notas: pn, p_eventos: pe });
    if (error || !data) return { ok: false, erro: error ? explicarErroDoBanco(error) : 'O banco não confirmou a gravação.', totais, parcial: feitas > 0 };
    const d = data as Livre;
    for (const k of ['novas', 'atualizadas', 'repetidas', 'eventos_novos', 'eventos_repetidos', 'eventos_sem_nota', 'ligadas_auto'] as const) totais[k] += Number(d[k]) || 0;
    if (Array.isArray(d.recusadas)) totais.recusadas.push(...d.recusadas);
    feitas++;
    aoProgredir?.(feitas, chamadas.length);
  }
  if (totais.novas || totais.atualizadas || totais.eventos_novos) {
    logChange({ module: 'fiscal', entityType: 'fiscal_entradas', entityId: 'importacao', changeType: 'CREATE', newRow: { novas: totais.novas, atualizadas: totais.atualizadas, repetidas: totais.repetidas, eventos_novos: totais.eventos_novos }, user: usuario });
  }
  return { ok: true, erro: '', totais, parcial: false };
}

/** Tudo o que a lista "Entrada de notas" lê. Cada leitura que falha volta no seu campo de erro (nunca vira "sem notas"). `comValores` só se a pessoa pode vê-los. */
export async function lerEntradasGuardadas(comValores: boolean) {
  const r: { notas: Livre[]; eventos: Livre[]; valores: Map<string, number | null>; erros: Record<string, string> } = { notas: [], eventos: [], valores: new Map(), erros: {} };
  const tenta = async (chave: string, fn: () => Promise<Livre[]>) => { try { return await fn(); } catch (e: unknown) { r.erros[chave] = explicarErroDoBanco(e as Error); return null; } };
  const [notas, eventos, valores] = await Promise.all([
    tenta('notas', () => lerPaginado(() => supabase.from('fiscal_entradas').select('*').order('emissao_dia', { ascending: false }).order('id'))),
    tenta('eventos', () => lerPaginado(() => supabase.from('fiscal_entradas_eventos').select('chave, tp_evento, sequencia, data_dia, texto, cstat').order('id'))),
    comValores ? tenta('valores', () => lerPaginado(() => supabase.from('fiscal_entradas_valores').select('chave, valor_nf').order('chave'))) : Promise.resolve([]),
  ]);
  r.notas = notas || []; r.eventos = eventos || [];
  for (const v of valores || []) r.valores.set(v.chave, v.valor_nf == null ? null : Number(v.valor_nf));
  return r;
}

/** Os itens, as parcelas e os eventos de UMA nota (para a janela dela). Cada parte que falha volta no seu erro. */
export async function lerDetalheDaEntrada(chave: string, comValores: boolean) {
  const r: { itens: Livre[]; precos: Map<number, Livre>; parcelas: Livre[]; totais: Livre | null; eventos: Livre[]; erros: Record<string, string> } = { itens: [], precos: new Map(), parcelas: [], totais: null, eventos: [], erros: {} };
  const erro = (k: string, e: { message?: string } | null) => { if (e) r.erros[k] = explicarErroDoBanco(e as Error); };
  const [it, pv, pa, to, ev] = await Promise.all([
    supabase.from('fiscal_entradas_itens').select('*').eq('chave', chave).order('n'),
    comValores ? supabase.from('fiscal_entradas_itens_valores').select('*').eq('chave', chave).order('n') : Promise.resolve({ data: [], error: null }),
    comValores ? supabase.from('fiscal_entradas_parcelas').select('*').eq('chave', chave).order('n') : Promise.resolve({ data: [], error: null }),
    comValores ? supabase.from('fiscal_entradas_valores').select('*').eq('chave', chave).maybeSingle() : Promise.resolve({ data: null, error: null }),
    supabase.from('fiscal_entradas_eventos').select('tp_evento, sequencia, data_dia, texto, cstat').eq('chave', chave).order('importado_em'),
  ]);
  erro('itens', it.error); erro('precos', pv.error); erro('parcelas', pa.error); erro('totais', to.error); erro('eventos', ev.error);
  r.itens = it.data || []; r.parcelas = pa.data || []; r.totais = to.data || null; r.eventos = ev.data || [];
  for (const p of (pv.data || []) as Livre[]) r.precos.set(p.n, p);
  return r;
}

/** O XML guardado de uma nota (ou de um evento, pela `ref`). Só quem lê E vê valores o recebe. */
export async function lerXmlDaEntrada(ref: string) {
  const { data, error } = await supabase.from('fiscal_entradas_arquivos').select('xml').eq('ref', ref).maybeSingle();
  if (error) return { xml: '', erro: explicarErroDoBanco(error) };
  if (!data) return { xml: '', erro: 'O XML desta nota não está guardado (ou você não tem permissão para lê-lo).' };
  return { xml: data.xml as string, erro: '' };
}
