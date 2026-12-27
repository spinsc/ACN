// O que as partes do RH dividem (saiu do RHTab.tsx em 26/12/2026, etapa 22 do visual novo): os tipos de lançamento de horas, as cores de cada situação e os formatos.
import type { Familia } from './Interface';

export const JORNADA_MIN = 527; // 8h47min por dia (8:00–17:47 com 1h almoço)

export const TIPOS_LANCAMENTO = [
  { v:'Hora Extra',          grupo:'Crédito' },
  { v:'Entrada Antecipada',  grupo:'Crédito' },
  { v:'Atraso',              grupo:'Débito' },
  { v:'Saída Antecipada',    grupo:'Débito' },
  { v:'Falta',               grupo:'Débito' },
  { v:'Declaração',          grupo:'Débito' },
  { v:'Atestado',            grupo:'Neutro' },
  { v:'Férias',              grupo:'Neutro' },
  { v:'Folga',               grupo:'Neutro' },
  { v:'Viagem',              grupo:'Neutro' },
];
export const TIPO_MAP = Object.fromEntries(TIPOS_LANCAMENTO.map(t => [t.v, t]));

export const SITUACOES_DE_PRESENCA = ['Ativo', 'Em Viagem', 'Folga', 'Férias', 'Afastado', 'Desligado'];
export const FAMILIA_PRESENCA: Record<string, Familia> = { 'Ativo': 'ok', 'Em Viagem': 'info', 'Folga': 'info', 'Férias': 'marca', 'Afastado': 'atencao', 'Desligado': 'neutro' };
export const FAMILIA_LANCAMENTO: Record<string, Familia> = {
  'Hora Extra': 'ok', 'Entrada Antecipada': 'ok', 'Atraso': 'atencao', 'Saída Antecipada': 'atencao', 'Falta': 'erro',
  'Declaração': 'atencao', 'Atestado': 'neutro', 'Férias': 'marca', 'Folga': 'info', 'Viagem': 'info',
};

// Efeito no banco de horas por tipo
export function sinalDoTipo(tipo: string): number {
  const t = TIPO_MAP[tipo];
  if (!t) return 0;
  if (t.grupo === 'Crédito') return 1;
  if (t.grupo === 'Débito')  return -1;
  return 0; // Neutro
}

export const fmtMin = (m: number) => {
  const abs = Math.abs(m);
  const h = Math.floor(abs / 60);
  const min = abs % 60;
  const sinal = m < 0 ? '-' : m > 0 ? '+' : '';
  return `${sinal}${h}h${String(min).padStart(2,'0')}`;
};

export const fmtDate = (d: string) => d ? new Date(d + 'T00:00:00').toLocaleDateString('pt-BR') : '—';
export const mesNome = (m: number) => ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'][m-1];
export const MESES = Array.from({ length: 12 }, (_, i) => i + 1);

/** Com que filtros a comissão que está na tela foi calculada. Mexer nos filtros depois não muda os valores, então quem manda no Aprovar é isto (27/12/2026). */
export type CalculoDaComissao = { mes: number; ano: number; dataDe: string; dataAte: string; modoPeriodo: 'mes' | 'intervalo'; modoFatura: 'faturada' | 'a_faturar'; filtroOrigem: 'todos' | 'adaptacao' };
/**
 * O valor que foi APROVADO, quando a conta de hoje dá outro (nota lançada depois, equipe corrigida). Nulo = não há aprovação ou o valor é o mesmo. O aprovado não se recalcula, então
 * quem mostra "Aprovado por Fulano" ao lado do valor de hoje tem de dizer os dois (27/12/2026).
 */
export const aprovadoComOutroValor = (aprovado: { total_comissao?: number | null } | null | undefined, hoje: number): number | null => {
  if (!aprovado || aprovado.total_comissao == null) return null;
  const valor = Number(aprovado.total_comissao);
  return Math.abs(valor - hoje) > 0.005 ? valor : null;
};
/** Por que a conta de hoje dá outro valor: o cadastro mudou de regra (o fechamento guarda a que valeu na aprovação) ou foi o que entrou no mês. */
export function porQueOValorMudou(aprovado: { percentual?: number | null; incide_em?: string | null }, hoje: { percentual: number; incideEm: string }): string {
  const regra = (percentual: unknown, incide: unknown) => `${Number(percentual) || 0}% sobre ${incide || 'Faturamento'}`;
  const antes = regra(aprovado.percentual, aprovado.incide_em), agora = regra(hoje.percentual, hoje.incideEm);
  return aprovado.percentual != null && antes !== agora ? `a regra no cadastro era ${antes} na aprovação e hoje é ${agora}` : 'alguma nota, OP, OS ou equipe mudou depois';
}
/** O mês em que o Aprovar grava: o do CÁLCULO, nunca o do filtro. Nulo = esse cálculo não se aprova (nada calculado, intervalo de datas ou valores estimados de "A Faturar"). */
export const mesQueSeAprova = (c: CalculoDaComissao | null): { mes: number; ano: number } | null => (c && c.modoPeriodo === 'mes' && c.modoFatura === 'faturada' ? { mes: c.mes, ano: c.ano } : null);
export const reais = (v: number | null | undefined) => v != null ? `R$ ${Number(v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}` : '—';
