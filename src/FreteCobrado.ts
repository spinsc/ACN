// ─────────────────────────────────────────────────────────────────────────────
// O FRETE COBRADO DO CLIENTE NO VALOR DA OP (pedido do Matheus Spinelli em 09/12/2026) — regras puras, sem banco
//
// Na abertura da OP o Comercial responde, em toda OP que termina em envio (CIF ou FOB: "o Comercial decide"), se o frete que a Logística vai cotar
// SOMA ao valor cobrado do cliente. Se sim, o frete cobrado é a cotação + o percentual da Administração (30% de partida), e ENTRA no valor total da OP
// (os relatórios de faturamento contam o frete; a COMISSÃO não: correção do Matheus em 10/12/2026, a base de toda comissão é `valorSemFrete`, OpValores.ts). Quem soma é o banco, por gatilho, quando a Logística escolhe a cotação
// (supabase/sql/op_frete_cobrado.sql: op_frete_recalcular), e a conta aqui é a MESMA — mexeu lá, mexa cá.
// O valor da venda é o valor total menos o frete cobrado. Depois que a nota sai, nada muda (`valorCongelado`).
// ─────────────────────────────────────────────────────────────────────────────
import { fluxoEfetivo, terminaEmEnvio } from './FluxoEntrega.ts';

/** Chave da configuração em `configuracoes_sistema` e o percentual de partida (o mesmo do banco, `frete_markup_pct_atual`). */
export const CHAVE_PERCENTUAL_DO_FRETE = 'frete_markup_pct';
export const PERCENTUAL_DO_FRETE_PADRAO = 30;

/** O percentual guardado; texto ilegível vale o padrão (mesma conta do banco: até 3 dígitos e 2 casas, vírgula ou ponto). */
export function lerPercentualDoFrete(texto: unknown): number {
  const t = String(texto ?? '').trim();
  if (!/^\d{1,3}([.,]\d{1,2})?$/.test(t)) return PERCENTUAL_DO_FRETE_PADRAO;
  return Number(t.replace(',', '.'));
}

/** Conferência do campo da Administração. Devolve a frase do erro ou '' se o valor serve. */
export function erroDoPercentualDoFrete(texto: string): string {
  const t = String(texto ?? '').trim();
  if (!t) return 'Informe o percentual (0 a 999).';
  if (!/^\d{1,3}([.,]\d{1,2})?$/.test(t)) return 'O percentual precisa ser um número de 0 a 999, com até 2 casas depois da vírgula.';
  return '';
}

/** "30%" ou "12,5%". */
export const textoDoPercentual = (p: number): string => `${Number(p).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

/** A OP tem frete (termina em envio), então a pergunta "somar o frete?" vale para ela. CIF e FOB: quem decide é o Comercial. */
export function opPedeRespostaDoFrete(tipoProjeto: string | null | undefined, fluxo: string | null | undefined): boolean {
  return terminaEmEnvio(fluxoEfetivo(tipoProjeto, fluxo));
}

/** Arredonda em centavos (a mesma conta de `round(x, 2)` do banco). */
export const emCentavos = (v: number): number => Math.round((Number(v) || 0) * 100) / 100;

/** Frete cobrado = cotação × (1 + percentual). */
export function freteCobradoDe(cotado: number, pct: number): number {
  return emCentavos((Number(cotado) || 0) * (1 + (Number(pct) || 0) / 100));
}

/** A nota já saiu (ou a OP fechou): o valor não muda mais pelo frete nem pelo resumo. Mesma regra do banco (`op_valor_congelado`). */
export function valorCongelado(op: { numero_nf?: unknown; numero_nf_servico?: unknown; data_emissao_nf?: unknown; status_geral?: unknown; excluida_em?: unknown } | null | undefined): boolean {
  if (!op) return false;
  const tem = (v: unknown) => String(v ?? '').trim() !== '';
  return tem(op.numero_nf) || tem(op.numero_nf_servico) || !!op.data_emissao_nf
    || ['Faturado', 'Faturado e Disponivel para Entrega', 'Cancelado'].includes(String(op.status_geral ?? ''))
    || !!op.excluida_em;
}

export type LinhaDeValores = {
  valor_total?: number | string | null; frete_cotado?: number | string | null; frete_markup_pct?: number | string | null;
  frete_cobrado?: number | string | null; atualizado_em?: string | null;
};

export type ComposicaoDoValor = {
  /** Valor total da OP (o que se fatura), nulo se nunca informado. */
  total: number | null;
  /** Total − frete cobrado; nulo se o total é nulo. */
  venda: number | null;
  /** Soma das cotações de frete de saída; nulo se nenhum frete foi cotado. */
  freteCotado: number | null;
  /** Percentual usado (congelado na primeira soma); nulo se o frete ainda não somou. */
  percentual: number | null;
  /** Parte do total que é frete cobrado (0 se não soma). */
  freteCobrado: number;
  /** Carimbo da linha (para a correção conferir que ninguém mudou antes). */
  carimbo: string | null;
};

const numOuNulo = (v: unknown): number | null => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

/** Monta a composição a partir da linha de `oples_valores` (ou de nenhuma: OP sem valor). */
export function composicaoDoValor(l: LinhaDeValores | null | undefined): ComposicaoDoValor {
  const total = numOuNulo(l?.valor_total);
  const freteCobrado = numOuNulo(l?.frete_cobrado) ?? 0;
  return {
    total,
    venda: total == null ? null : emCentavos(total - freteCobrado),
    freteCotado: numOuNulo(l?.frete_cotado),
    percentual: numOuNulo(l?.frete_markup_pct),
    freteCobrado,
    carimbo: l?.atualizado_em ?? null,
  };
}

/** Frase da resposta do Comercial, para o resumo e para quem não vê valores. */
export function textoDaRespostaDoFrete(somar: boolean | null | undefined, pct: number): string {
  if (somar === true) return `Sim: o frete cotado + ${textoDoPercentual(pct)} entra no valor cobrado do cliente`;
  if (somar === false) return 'Não: o frete não entra no valor cobrado do cliente';
  return 'Ninguém respondeu se o frete soma ao valor cobrado';
}

/**
 * Situação do frete para o resumo do Liberar Fiscal. `erro` = a frase vermelha; '' = nada a avisar.
 * Só quem soma o frete precisa da cotação; sem cotação o total que o Fiscal vê ainda não leva o frete.
 */
export function avisoDoFrete(somar: boolean | null | undefined, c: ComposicaoDoValor, fretesAbertos: number): string {
  if (somar !== true) return '';
  if (c.freteCotado == null) return 'O frete ainda não foi cotado pela Logística: o valor total ainda NÃO leva o frete. Ele entra sozinho quando a cotação for escolhida (até a nota ser emitida).';
  if (fretesAbertos > 0) return `${fretesAbertos === 1 ? 'Um frete desta OP ainda está' : `${fretesAbertos} fretes desta OP ainda estão`} em cotação: o frete cobrado pode mudar até a nota ser emitida.`;
  return '';
}

/** Conferência do que se digitou no resumo (valores em número, já lidos). Devolve a frase do erro ou ''. */
export function erroDosValores(venda: number | null, frete: number | null, somar: boolean | null | undefined): string {
  if (venda == null || !Number.isFinite(venda) || venda < 0) return 'Informe o valor da venda (zero ou mais).';
  if (frete == null || !Number.isFinite(frete) || frete < 0) return 'Informe o frete cobrado (zero ou mais).';
  if (somar !== true && frete > 0) return 'O frete cobrado só entra no valor da OP quando a resposta é "somar o frete".';
  return '';
}

/**
 * O valor da OP SEM o frete cobrado do cliente: é a base de TODA comissão (vendedor e técnico que incide sobre o faturamento) e a conta
 * que reconhece o lote. Decidido pelo Matheus em 10/12/2026: o frete cotado + percentual soma no valor total cobrado (nota, relatórios de
 * faturamento), mas é repasse, não venda nem serviço, e não entra em comissão. Sem valor total = nulo (nunca zero).
 */
export function valorSemFrete(o: { valor_total?: unknown; frete_cobrado?: unknown } | null | undefined): number | null {
  if (!o || o.valor_total == null || o.valor_total === '') return null;
  const total = Number(o.valor_total);
  if (!Number.isFinite(total)) return null;
  const frete = Number(o.frete_cobrado || 0);
  return Math.round((total - (Number.isFinite(frete) ? frete : 0)) * 100) / 100;
}
