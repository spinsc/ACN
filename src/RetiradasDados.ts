// Coleta combinada e carga retirada (Onda 4 do Almoxarifado, item 4.6, 15/12/2026): leitura e gravação. As regras estão em Retiradas.ts.
// Só as funções do banco `op_retirada_combinar`, `op_retirada_registrar` e `op_retirada_cancelar` gravam (tudo ou nada); a tabela só se lê. Leitura recusada devolve `erro`: nunca "nenhuma retirada".
import { bancoLogistica as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { lerPaginado } from './LerPaginado';
import {
  CODIGOS_QUE_PEDEM_RELER, JANELA_DAS_RETIRADAS_DIAS, lerRetiradas, payloadDeCombinar,
} from './Retiradas';
import type { FormDaCombinacao, FreteDaRetirada, OpDaRetirada, RetiradaLida, AlvoDaRetirada } from './Retiradas';

export type RetiradasLidas = { retiradas: RetiradaLida[]; ops: Map<string, OpDaRetirada>; erro: string; erroOps: string };

const COLUNAS_DA_OP = 'id, opl, cliente_nome, numero_nf, frete_responsavel, status_geral, destino_cidade, destino_uf';
const TAMANHO_DO_BLOCO = 100;

/** A frase do banco já vem em português nos erros RT000 a RT015: não leva o "(se repetir, avise a TI)" do tradutor genérico. */
const frase = (erro: unknown): string => {
  const e = erro as { code?: unknown; message?: unknown } | null;
  return String(e?.code ?? '').startsWith('RT') ? String(e?.message ?? '') : explicarErroDoBanco(erro);
};

/**
 * Lê as retiradas vivas (as aguardando todas, as já retiradas só da janela de 60 dias) e, de uma vez, as OPs que elas citam mais as dos fretes de saída em andamento
 * (é pela OP que se sabe o cliente e se ela já tem nota fiscal). A leitura das OPs falhar não derruba a lista: `erroOps` avisa e o "sem NF" não é afirmado.
 */
export async function lerRetiradasEOps(fretes: FreteDaRetirada[]): Promise<RetiradasLidas> {
  const desde = new Date(Date.now() - JANELA_DAS_RETIRADAS_DIAS * 86400000).toISOString();
  let dados: unknown;
  try {
    dados = await lerPaginado(() => supabase.from('op_retiradas').select('*').is('cancelada_em', null).or(`retirada_em.is.null,retirada_em.gte.${desde}`).order('criado_em', { ascending: false }).order('id'));
  } catch (e) {
    return { retiradas: [], ops: new Map(), erro: frase(e), erroOps: '' };
  }
  const lidas = lerRetiradas(dados);
  if (lidas.erro) return { retiradas: [], ops: new Map(), erro: lidas.erro, erroOps: '' };
  const ids = new Set<string>(lidas.retiradas.map(r => r.opl_id));
  for (const f of fretes) if (String(f.direcao) === 'outbound' && f.vinculo_id && ['Em Trânsito', 'Pronto para Sair'].includes(String(f.status))) ids.add(String(f.vinculo_id));
  const ops = new Map<string, OpDaRetirada>();
  let erroOps = '';
  const lista = [...ids];
  for (let i = 0; i < lista.length && !erroOps; i += TAMANHO_DO_BLOCO) {
    const { data, error } = await supabase.from('oples').select(COLUNAS_DA_OP).in('id', lista.slice(i, i + TAMANHO_DO_BLOCO));
    if (error) { erroOps = frase(error); break; }
    for (const o of (data || []) as unknown as OpDaRetirada[]) ops.set(String(o.id), o);
  }
  return { retiradas: lidas.retiradas, ops: erroOps ? new Map() : ops, erro: '', erroOps };
}

export type ResultadoDaRetirada = {
  ok: boolean; erro: string; codigo: string;
  /** O banco recusou porque a tela está desatualizada: quem chama relê a lista. */
  reler: boolean;
  retirada: RetiradaLida | null; avisos: string[];
};

const FALHA = (erro: unknown): ResultadoDaRetirada => {
  const codigo = String((erro as { code?: unknown } | null)?.code ?? '');
  return { ok: false, erro: frase(erro), codigo, reler: CODIGOS_QUE_PEDEM_RELER.includes(codigo), retirada: null, avisos: [] };
};
const sucesso = (dados: unknown): ResultadoDaRetirada => {
  const d = (dados && typeof dados === 'object' ? dados : {}) as Record<string, unknown>;
  // o registrar devolve { retirada, avisos }; o combinar e o cancelar devolvem a linha
  const linha = (d.retirada && typeof d.retirada === 'object' ? d.retirada : d) as Record<string, unknown>;
  const lida = lerRetiradas([linha]);
  return { ok: true, erro: '', codigo: '', reler: false, retirada: lida.retiradas[0] ?? null, avisos: Array.isArray(d.avisos) ? d.avisos.map(String) : [] };
};

// O parâmetro das três funções é um jsonb montado em tempo de execução (Retiradas.ts monta só as chaves que valem), por isso o `as never`: o tipo gerado do banco o chama de Json.
export async function combinarRetirada(payload: Record<string, unknown>): Promise<ResultadoDaRetirada> {
  const { data, error } = await supabase.rpc('op_retirada_combinar', { p: payload as never });
  return error ? FALHA(error) : sucesso(data);
}
export async function registrarRetirada(payload: Record<string, unknown>): Promise<ResultadoDaRetirada> {
  const { data, error } = await supabase.rpc('op_retirada_registrar', { p: payload as never });
  return error ? FALHA(error) : sucesso(data);
}
export async function cancelarRetirada(id: string, motivo: string): Promise<ResultadoDaRetirada> {
  const { data, error } = await supabase.rpc('op_retirada_cancelar', { p_id: id, p_motivo: motivo });
  return error ? FALHA(error) : sucesso(data);
}

/**
 * A embalagem do FOB acabou de ser gravada: abre a linha "aguardando retirada" da OP (ou da remessa), já com o dia e quem retira se a pessoa digitou. Nunca lança erro: quem chama já gravou a
 * embalagem, então uma falha aqui vira um aviso e nunca desfaz nada. Devolve a frase do problema, ou vazio.
 */
export async function abrirRetiradaDoFob(alvo: AlvoDaRetirada, c: Partial<FormDaCombinacao>): Promise<string> {
  try {
    const r = await combinarRetirada(payloadDeCombinar(alvo, c, 'so-preenchidos'));
    return r.ok ? '' : r.erro;
  } catch (e) {
    return frase(e);
  }
}
