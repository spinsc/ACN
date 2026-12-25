// Indicadores do Comercial (Onda 7.4 do PLANO_COMERCIAL.md; decisões D45 a D48 do Matheus em 25/12/2026): das propostas enviadas, quantas viraram venda; quantos dias um card
// fica em cada etapa; e quantos dias a OP pronta espera o Comercial liberar ao Fiscal. A entrega na data prometida fica para quando houver dados. Só contas, nada se grava.
import { categoriaDoMotivo, MOTIVO_POR_ENGANO } from './MotivosDePerda';
import { emAberto } from './FocoDoQuadro';
import { ETAPAS_DA_LIBERACAO } from './VendasEsperando';

// para onde a OP vai quando o Comercial libera; sair da espera para outro lugar (voltar à produção, por exemplo) não é liberação
const DEPOIS_DE_LIBERADA = ['Aguarda Emissao NF', 'Faturado e Disponivel para Entrega', 'Faturado'];
const naEspera = (s: string | null | undefined): boolean => ETAPAS_DA_LIBERACAO.includes(String(s || ''));   // o nome antigo da etapa é a mesma espera
// menos que isto numa etapa é o card lançado e movido na hora, não um tempo de espera
const PASSAGEM_MINIMA = 1 / 24;

export interface TrocaDeEtapa { oportunidade_id: string; estagio_anterior: string | null; estagio_novo: string | null; criado_em: string | null }
export interface EtapaDoIndicador { id: string; nome: string; tipo?: string | null; ordem?: number | null }
export interface CardDoIndicador { id: string; estagio_id?: string | null; criado_em?: string | null; motivo_perda?: string | null; motivo_desistencia?: string | null }
export interface MovimentoDaOp { opl_id: string; status_anterior: string | null; status_novo: string | null; data_hora: string | null }
export interface OpDaEspera { status_geral?: string | null; responsavel_comercial?: string | null; vendedor?: string | null }

const DIA = 86400000;
const tempo = (v: string | null | undefined): number => (v ? new Date(v).getTime() : NaN);
const doPeriodo = (t: number, agora: number, dias: number) => !Number.isNaN(t) && (dias <= 0 || t >= agora - dias * DIA);
const nomeDe = (v: unknown) => String(v ?? '').trim().toLowerCase();
const umaCasa = (n: number) => Math.round(n * 10) / 10;

/** A mediana (metade leva até isto). Lista vazia = null. */
export function mediana(valores: readonly number[]): number | null {
  if (!valores.length) return null;
  const v = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(v.length / 2);
  return umaCasa(v.length % 2 ? v[meio] : (v[meio - 1] + v[meio]) / 2);
}
/** 9 em cada 10 levam até isto. */
export function noventa(valores: readonly number[]): number | null {
  if (!valores.length) return null;
  const v = [...valores].sort((a, b) => a - b);
  return umaCasa(v[Math.ceil(v.length * 0.9) - 1]);
}

export interface Conversao { enviadas: number; vendas: number; perdidas: number; abertas: number; taxa: number | null }

/**
 * Das propostas enviadas no período: o card que entrou ou saiu de "Enviado" (ou de "Aguardando empenho", que vem depois), ou está numa delas, e onde ele está hoje. A data é a
 * primeira vez que o histórico o mostra ali. O "lançado por engano" não conta. A taxa é vendas sobre vendas mais perdas: a proposta ainda aberta não entra na conta.
 */
export function conversaoDasPropostas(cards: readonly CardDoIndicador[], etapas: readonly EtapaDoIndicador[], trocas: readonly TrocaDeEtapa[], agora: number, dias: number): Conversao {
  const depoisDaProposta = (tipo: unknown) => tipo === 'enviado' || tipo === 'aguardando_empenho';
  const nomesDeEnvio = new Set(etapas.filter(e => depoisDaProposta(e.tipo)).map(e => nomeDe(e.nome)));
  const enviadaEm = new Map<string, number>();
  for (const t of trocas) {
    const quando = tempo(t.criado_em);
    // vale a entrada e a saída: a venda ganha cuja entrada é de antes do histórico (ou que nasceu em "Enviado") só tem a saída registrada
    if ((!nomesDeEnvio.has(nomeDe(t.estagio_novo)) && !nomesDeEnvio.has(nomeDe(t.estagio_anterior))) || Number.isNaN(quando)) continue;
    const antes = enviadaEm.get(t.oportunidade_id);
    if (antes === undefined || quando < antes) enviadaEm.set(t.oportunidade_id, quando);
  }
  const r: Conversao = { enviadas: 0, vendas: 0, perdidas: 0, abertas: 0, taxa: null };
  for (const c of cards) {
    const etapa = etapas.find(e => e.id === c.estagio_id);
    if (!etapa) continue;   // card preso em etapa de outro funil
    const quando = enviadaEm.get(c.id) ?? (depoisDaProposta(etapa.tipo) ? tempo(c.criado_em) : NaN);
    if (!doPeriodo(quando, agora, dias)) continue;
    const tipo = String(etapa.tipo || '');
    if (tipo === 'perdido' || tipo === 'desistencia') {
      if (categoriaDoMotivo(tipo === 'desistencia' ? c.motivo_desistencia : c.motivo_perda) === MOTIVO_POR_ENGANO) continue;
      r.perdidas++;
    } else if (tipo === 'ganho' || tipo === 'faturado') r.vendas++;
    else r.abertas++;
    r.enviadas++;
  }
  r.taxa = r.vendas + r.perdidas ? Math.round((r.vendas / (r.vendas + r.perdidas)) * 100) : null;
  return r;
}

export interface TempoNaEtapa { id: string; etapa: string; saidas: number; dias: number | null; naHora: number }

/**
 * Quantos dias o card ficou em cada etapa em aberto, contando só as passagens que já TERMINARAM no período. A primeira passagem de um card conta da criação dele, desde que o
 * card tenha nascido depois do começo do histórico (antes disso não se sabe por onde andou). Passagem de menos de 1 hora (lançado e movido na hora) fica fora, contada à parte.
 */
export function diasPorEtapa(cards: readonly CardDoIndicador[], etapas: readonly EtapaDoIndicador[], trocas: readonly TrocaDeEtapa[], agora: number, dias: number): TempoNaEtapa[] {
  const validas = trocas.filter(t => t.estagio_anterior && t.estagio_novo && nomeDe(t.estagio_anterior) !== nomeDe(t.estagio_novo) && !Number.isNaN(tempo(t.criado_em)));
  const comeco = validas.reduce((m, t) => Math.min(m, tempo(t.criado_em)), Infinity);
  const porCard = new Map<string, TrocaDeEtapa[]>();
  for (const t of validas) porCard.set(t.oportunidade_id, [...(porCard.get(t.oportunidade_id) || []), t]);
  const amostras = new Map<string, number[]>();
  const naHora = new Map<string, number>();
  for (const c of cards) {
    const lista = [...(porCard.get(c.id) || [])].sort((a, b) => tempo(a.criado_em) - tempo(b.criado_em));
    let entrou = tempo(c.criado_em) >= comeco ? tempo(c.criado_em) : NaN;
    for (const t of lista) {
      const saiu = tempo(t.criado_em);
      if (!Number.isNaN(entrou) && doPeriodo(saiu, agora, dias)) {
        const chave = nomeDe(t.estagio_anterior), ficou = (saiu - entrou) / DIA;
        if (ficou < PASSAGEM_MINIMA) naHora.set(chave, (naHora.get(chave) || 0) + 1);
        else amostras.set(chave, [...(amostras.get(chave) || []), ficou]);
      }
      entrou = saiu;
    }
  }
  return etapas.filter(e => emAberto(e.tipo)).sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))
    .map(e => { const v = amostras.get(nomeDe(e.nome)) || []; return { id: e.id, etapa: e.nome, saidas: v.length, dias: mediana(v), naHora: naHora.get(nomeDe(e.nome)) || 0 }; });
}

export interface Espera { saidas: number; mediana: number | null; noventa: number | null; esperando: number; maisAntiga: number | null }

/**
 * A OP pronta esperando o Comercial liberar ao Fiscal: cada entrada na etapa (no período) até a liberação (ir ao Fiscal ou ao faturado). Sem saída e ainda na etapa = esperando
 * agora (todas, não só as do período). `responsavel` vazio = todos (responsável ou vendedor da OP); OP que não foi lida (excluída) fica de fora.
 */
export function esperaDaLiberacao(movimentos: readonly MovimentoDaOp[], ops: ReadonlyMap<string, OpDaEspera>, agora: number, dias: number, responsavel: string): Espera {
  const porOp = new Map<string, MovimentoDaOp[]>();
  for (const m of movimentos) porOp.set(m.opl_id, [...(porOp.get(m.opl_id) || []), m]);
  const levou: number[] = [];
  const esperando: number[] = [];
  for (const [id, lista] of porOp) {
    const op = ops.get(id);
    if (!op || (responsavel && op.responsavel_comercial !== responsavel && op.vendedor !== responsavel)) continue;
    let entrou = NaN;
    for (const m of [...lista].sort((a, b) => tempo(a.data_hora) - tempo(b.data_hora))) {
      const quando = tempo(m.data_hora);
      if (Number.isNaN(quando)) continue;
      if (naEspera(m.status_novo) && !naEspera(m.status_anterior)) entrou = quando;
      else if (naEspera(m.status_anterior) && !naEspera(m.status_novo) && !Number.isNaN(entrou)) {
        if (doPeriodo(entrou, agora, dias) && DEPOIS_DE_LIBERADA.includes(String(m.status_novo))) levou.push((quando - entrou) / DIA);
        entrou = NaN;
      }
    }
    if (!Number.isNaN(entrou) && naEspera(op.status_geral)) esperando.push((agora - entrou) / DIA);
  }
  return { saidas: levou.length, mediana: mediana(levou), noventa: noventa(levou), esperando: esperando.length, maisAntiga: esperando.length ? Math.floor(Math.max(...esperando)) : null };
}
