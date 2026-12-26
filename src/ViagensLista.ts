// ─────────────────────────────────────────────────────────────────────────────
// VIAGENS — o que o cartão, a Lista e a Tabela dizem de cada viagem (25/12/2026, etapa 14 do visual novo). Só regra, sem tela nem banco; teste em
// src/__tests__/regras/viagens_lista.test.ts. O caminho da viagem (colunas, passos e o que falta) continua em ViagemFluxo.ts.
// ─────────────────────────────────────────────────────────────────────────────
import { COLUNAS_VIAGEM, diasNaColuna, diasParaSair, saidaAtrasada, saidaPertoComFalta, statusDaViagem, type FamiliaSelo, type StatusViagem } from './ViagemFluxo';
import { nomeCurto } from './ViagemRota';
import type { EntradaDoHistorico } from './ViagemFluxo';
import type { GrupoVn, TomVn } from './VisualNovoRegras';
import type { Parada, Viagem } from './ViagemTipos';

const TOM_DA_FAMILIA: Record<FamiliaSelo, TomVn> = { ok: 'bom', atencao: 'atencao', erro: 'neutro', info: 'info', marca: 'info', neutro: 'neutro' };
/** O tom da etapa. A não aprovada fica neutra: já foi decidida e não pede ação (vermelho é só alerta). */
export const tomDaEtapa = (st: StatusViagem): TomVn => TOM_DA_FAMILIA[COLUNAS_VIAGEM.find(c => c.id === st)?.familia ?? 'neutro'];

export const resumoRoteiro = (v: Viagem): string =>
  [v.origem?.texto, ...(v.paradas || []).map((p: Parada) => p.texto)].filter(Boolean).map(nomeCurto).join(' → ') + (v.ida_e_volta && v.origem ? ' → volta' : '');

/** O recado do dia da saída: atrasada (vermelho), hoje ou amanhã (âmbar) ou em N dias. Viagem que já saiu não leva recado. */
export function recadoDaSaida(v: Viagem, hoje: string): { texto: string; atraso: boolean; tom: TomVn } | null {
  if (JA_SAIU.includes(statusDaViagem(v))) return null;
  const d = diasParaSair(v, hoje);
  if (d === null) return null;
  if (saidaAtrasada(v, hoje)) return { texto: `Saída atrasada há ${-d} dia(s)`, atraso: true, tom: 'ruim' };
  return { texto: d === 0 ? 'Sai hoje' : d === 1 ? 'Sai amanhã' : `Sai em ${d} dias`, atraso: false, tom: d <= 1 ? 'atencao' : 'prazo' };
}
const JA_SAIU: StatusViagem[] = ['andamento', 'finalizada', 'nao_aprovada'];

export const motivoDaRecusa = (v: Viagem): string | null =>
  statusDaViagem(v) === 'nao_aprovada' ? [...(v.historico || []) as EntradaDoHistorico[]].reverse().find(h => h.para === 'nao_aprovada')?.motivo || null : null;

/** Os dias parada na etapa, só a partir de 3 e só na viagem que ainda anda; 0 = não diz nada. */
export function diasParada(v: Viagem): number {
  if (['finalizada', 'nao_aprovada'].includes(statusDaViagem(v))) return 0;
  const d = diasNaColuna(v);
  return d >= 3 ? d : 0;
}

/** Sai em até 2 dias e ainda falta parte: o texto do selo vermelho e a lista inteira para a dica. `travas` = a reserva do carro para uso interno. */
export function faltaParaSair(v: Viagem, hoje: string, travas: string[]): { texto: string; falta: string[] } | null {
  const a = saidaPertoComFalta(v, hoje, travas);
  return a && { texto: 'Falta para sair: ' + a.falta.map(f => f.split(' (')[0]).join(', '), falta: a.falta };
}

/** A cor da borda do cartão: o que pede ação primeiro. */
export function tomDaViagem(v: Viagem, hoje: string, travas: string[]): TomVn {
  const recado = recadoDaSaida(v, hoje);
  if (faltaParaSair(v, hoje, travas) || recado?.atraso) return 'ruim';
  return recado?.tom === 'atencao' ? 'atencao' : 'neutro';
}

export const FILTROS_DE_SAIDA = [
  { id: 'todas', rotulo: 'Todas as datas' }, { id: 'atrasadas', rotulo: 'Saída atrasada' }, { id: 'semana', rotulo: 'Saem em 7 dias' }, { id: 'sem_data', rotulo: 'Sem data' },
];
export function passaNaSaida(v: Viagem, saida: string, hoje: string): boolean {
  if (saida === 'todas') return true;
  if (saida === 'sem_data') return !v.data_saida;
  if (saida === 'atrasadas') return saidaAtrasada(v, hoje);
  const d = diasParaSair(v, hoje);
  return d !== null && d >= 0 && d <= 7 && !JA_SAIU.includes(statusDaViagem(v));
}

/** Os grupos da Lista são as colunas do quadro. O que já terminou começa recolhido, menos quando a pessoa está procurando. */
export const gruposDaLista = (procurando: boolean): GrupoVn[] =>
  COLUNAS_VIAGEM.map(c => ({ id: c.id, rotulo: c.rotulo, fechado: !procurando && ['finalizada', 'nao_aprovada'].includes(c.id) }));
