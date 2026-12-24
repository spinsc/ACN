// Fechamento do mês de um prestador (24/12/2026; pedido do Matheus: o prestador da pintura manda UMA nota com o mês inteiro). Regras puras: nada aqui fala com o banco.
// Decidido com o Matheus: quando o total da nota difere da soma dos serviços, "corrigir antes": a diferença aparece em vermelho e o pagamento só é pedido quando os
// valores batem. O pedido em si é o de sempre (a janela "Pedir pagamento"); o banco soma de novo os valores finais gravados.
// O serviço conta no mês em que foi dado como realizado (a mesma regra do Relatório do mês).
import { estaAPagar, reaisDoServico, type ServicoDeTerceiro } from './TerceirosFluxo';

/** O banco aceita no máximo 100 serviços num pedido de pagamento. */
export const MAXIMO_NO_FECHAMENTO = 100;

export const mesDoServico = (s: Pick<ServicoDeTerceiro, 'data_realizada'>): string => String(s.data_realizada || '').slice(0, 7);
const cents = (v: unknown): number => Math.round(Number(v || 0) * 100);
export const rotuloDoMes = (m: string): string => {
  const nomes = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  return /^\d{4}-\d{2}$/.test(m) ? `${nomes[Number(m.slice(5, 7)) - 1] || m.slice(5, 7)} de ${m.slice(0, 4)}` : 'sem data';
};

/** O que há para fechar: os realizados com valor, sem pedido de pagamento e com prestador. */
export const aFechar = (servicos: readonly ServicoDeTerceiro[]): ServicoDeTerceiro[] => servicos.filter(s => estaAPagar(s) && !!s.prestador_id);

/** Os meses que têm o que fechar, do mais novo para o mais antigo. */
export const mesesComPendencia = (servicos: readonly ServicoDeTerceiro[]): string[] =>
  [...new Set(aFechar(servicos).map(mesDoServico).filter(Boolean))].sort().reverse();

export type PrestadorNoFechamento = { id: string; servicos: number; centavos: number };
/** Os prestadores com serviço a fechar no mês (ou em meses anteriores a ele), com a soma só do mês. */
export function prestadoresDoMes(servicos: readonly ServicoDeTerceiro[], mes: string): PrestadorNoFechamento[] {
  const mapa = new Map<string, PrestadorNoFechamento>();
  for (const s of aFechar(servicos)) {
    if (mesDoServico(s) > mes) continue;
    const p = mapa.get(s.prestador_id as string) || { id: s.prestador_id as string, servicos: 0, centavos: 0 };
    if (mesDoServico(s) === mes) { p.servicos += 1; p.centavos += cents(s.valor_final); }
    mapa.set(p.id, p);
  }
  return [...mapa.values()].sort((a, b) => b.centavos - a.centavos);
}

const emOrdem = (a: ServicoDeTerceiro, b: ServicoDeTerceiro) => String(a.data_realizada).localeCompare(String(b.data_realizada)) || a.numero.localeCompare(b.numero);

/** Os serviços do prestador: os do mês (vêm marcados) e os de meses anteriores ainda sem pedido (vêm desmarcados, para quem a nota cobre também). */
export function servicosDoFechamento(servicos: readonly ServicoDeTerceiro[], prestadorId: string, mes: string): { doMes: ServicoDeTerceiro[]; anteriores: ServicoDeTerceiro[] } {
  const meus = aFechar(servicos).filter(s => s.prestador_id === prestadorId);
  return { doMes: meus.filter(s => mesDoServico(s) === mes).sort(emOrdem), anteriores: meus.filter(s => mesDoServico(s) < mes).sort(emOrdem) };
}

export type Conta = { somaCentavos: number; notaCentavos: number | null; diferencaCentavos: number | null };
/** A soma dos marcados contra o total da nota (positivo = a nota cobra mais do que os serviços). */
export function contaDoFechamento(marcados: readonly ServicoDeTerceiro[], totalDaNota: number | null): Conta {
  const somaCentavos = marcados.reduce((t, s) => t + cents(s.valor_final), 0);
  const notaCentavos = totalDaNota == null || !Number.isFinite(totalDaNota) ? null : Math.round(totalDaNota * 100);
  return { somaCentavos, notaCentavos, diferencaCentavos: notaCentavos == null ? null : notaCentavos - somaCentavos };
}
const reais = (c: number): string => reaisDoServico(c / 100);
export const textoDaDiferenca = (c: number): string =>
  `A nota cobra ${reais(Math.abs(c))} a ${c > 0 ? 'mais' : 'menos'} do que os serviços marcados. Corrija o valor final do serviço que está errado (ou marque o que falta) antes de pedir o pagamento.`;

/** O que impede de pedir o pagamento ('' = pode). */
export function erroDoFechamento(marcados: readonly ServicoDeTerceiro[], numeroDaNota: string, totalDaNota: number | null): string {
  if (!marcados.length) return 'Marque os serviços que a nota cobre.';
  if (marcados.length > MAXIMO_NO_FECHAMENTO) return `São ${marcados.length} serviços: um pedido leva no máximo ${MAXIMO_NO_FECHAMENTO}. Peça em duas notas.`;
  if (!String(numeroDaNota || '').trim()) return 'Informe o número da nota.';
  if (String(numeroDaNota).trim().length > 40) return 'O número da nota passou de 40 letras: confira.';
  const c = contaDoFechamento(marcados, totalDaNota);
  if (c.notaCentavos == null || c.notaCentavos <= 0) return 'Informe o total da nota.';
  return c.diferencaCentavos ? textoDaDiferenca(c.diferencaCentavos) : '';
}
