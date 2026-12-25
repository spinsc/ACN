// ─────────────────────────────────────────────────────────────────────────────
// FECHAMENTO DO MÊS nas contas a pagar e a receber (25/12/2026, decisão do Matheus: "tudo com data no mês")
//
// É o MESMO fechamento dos centros de custo (CentroCustoFechamento.ts). Com o mês fechado, o banco recusa lançar, mudar, cancelar ou reabrir conta dele e recusa baixa,
// recebimento e estorno com data dentro dele (supabase/sql/financeiro_fechamento_do_mes.sql). Aqui fica só o que a tela mostra: de qual mês é a conta,
// se o mês está fechado e se a conta CHEGOU DEPOIS do fechamento (o XML atrasado entra sempre; a tela marca em vermelho).
// ─────────────────────────────────────────────────────────────────────────────
import { fechamentoVigente, mesDe, nomeDoMes, type Fechamento, type MesRef } from './CentroCustoFechamento';

/** O mês de uma conta a pagar: a competência; sem ela, o dia da nota; sem os dois, o vencimento. */
export const mesDoTituloAPagar = (t: { competencia?: string | null; emissao_dia?: string | null; vencimento?: string | null }): MesRef | null =>
  mesDe(t.competencia) || mesDe(t.emissao_dia) || mesDe(t.vencimento);
/** O mês de uma conta a receber: o dia da nota; sem ele, o vencimento. */
export const mesDaContaAReceber = (t: { emissao_dia?: string | null; vencimento?: string | null }): MesRef | null => mesDe(t.emissao_dia) || mesDe(t.vencimento);

export type NoFechamento = { ref: MesRef; fechamento: Fechamento; chegouDepois: boolean };

/** A conta é de um mês fechado? `null` se não é (ou não tem mês). `criadoEm` é o instante em que a conta nasceu no sistema. */
export function noMesFechado(ref: MesRef | null, criadoEm: string | null | undefined, lista: Fechamento[]): NoFechamento | null {
  const f = fechamentoVigente(lista, ref);
  if (!ref || !f) return null;
  const nasceu = criadoEm ? Date.parse(criadoEm) : NaN;
  const fechou = Date.parse(f.fechado_em);
  return { ref, fechamento: f, chegouDepois: Number.isFinite(nasceu) && Number.isFinite(fechou) && nasceu > fechou };
}

export const SELO_CHEGOU_DEPOIS = 'Chegou com o mês fechado';

/** A frase da janela da conta: o que o mês fechado trava e o que continua valendo. */
export function fraseDoMesFechado(n: NoFechamento, verbo: 'pagar' | 'receber'): string {
  const quem = n.fechamento.fechado_por_nome ? ` (fechado por ${n.fechamento.fechado_por_nome})` : '';
  const chegou = n.chegouDepois ? ' Esta conta chegou DEPOIS do fechamento: confira se o mês precisa ser reaberto.' : '';
  return `O mês de ${nomeDoMes(n.ref)} está fechado${quem}: esta conta não muda nem pode ser cancelada ou reaberta. ${verbo === 'pagar' ? 'Pagar' : 'Receber'} com data de um mês aberto continua valendo.${chegou} Só o Admin reabre, em Financeiro › Centros de custo › Fechamento do mês.`;
}
