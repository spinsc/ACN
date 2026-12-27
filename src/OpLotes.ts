// ─────────────────────────────────────────────────────────────────────────────
// VALOR DE OP DE LOTE — um lugar só que responde "quanto vale UM veículo desta OP"
//
// OP "mãe" com vários veículos (ex.: 1560.2608/01..16, 16 carros): cada veículo
// vira um registro em `oples` (opl = "BASE" ou "BASE/NN"), mas o valor_total e o
// valor_mao_de_obra lançados são os do LOTE inteiro, repetidos iguais em todos os
// registros — não o valor unitário. Quem soma esse valor para pagar comissão tem
// de dividir pelo número de veículos, senão paga o lote inteiro por veículo.
//
// Regra nascida na Comissão de Técnicos do RH (30/09/2026) e levada para o
// relatório de Comissão Comercial na Etapa 7.25 (01/10/2026, pedido do usuário):
// antes cada tela tinha (ou não tinha) a sua conta. Só divide quando TODOS os
// veículos do lote compartilham exatamente o mesmo valor (indício claro de
// lançamento único para o lote inteiro) — se já vierem com valores distintos por
// veículo, respeita como está.
// ─────────────────────────────────────────────────────────────────────────────
import { bancoOp as supabase } from './banco';
import { baseOplDe } from './BaseDoLote';
import { loteNasceuDoFluxoMisto } from './FluxoMisto';
import { lerTudo } from './LerPaginado';
import { anexarValoresDasOps, valorSemFrete } from './OpValores';
import type { Opl } from './OpTipo';
import type { Livre } from './LivreTipos';

/** "1560.2608/15" → "1560.2608": a base que une os veículos do mesmo lote. */
export { baseOplDe } from './BaseDoLote';   // 23/12/2026 (PLANO_PCP 7.2): a regra mora em BaseDoLote.ts, sem dependência nenhuma

/** Por base de OP, em quantos veículos o valor do lote deve ser dividido (só entram os lotes de fato). */
export function divisorPorBaseDeLote(todasOps: Livre[]): Record<string, number> {
  const gruposBase: Record<string, Livre[]> = {};
  (todasOps || []).forEach((o) => { (gruposBase[baseOplDe(o.opl)] ||= []).push(o); });
  const divisorPorBase: Record<string, number> = {};
  Object.entries(gruposBase).forEach(([base, itens]) => {
    if (itens.length <= 1) return;
    // 27/10/2026 (fluxo misto, M2): lote que nasceu do fluxo misto (parte adaptada, parte enviada) já guarda o valor de CADA unidade (a venda foi dividida na criação, e a M.O. só nas que produzem);
    // dividir de novo pelo nº de unidades, contando as de envio, pagaria comissão a menos. Lote antigo (inclusive o que mistura envio com unidades sem fluxo) continua como estava.
    if (loteNasceuDoFluxoMisto(itens)) return;
    const mdoVals = new Set(itens.map((i) => i.valor_mao_de_obra).filter((v) => v != null));
    // 10/12/2026: compara o valor SEM o frete cobrado (o frete é de cada unidade e somá-lo numa só fazia o lote deixar de ser reconhecido)
    const totVals = new Set(itens.map((i) => valorSemFrete(i)).filter((v) => v != null));
    if (mdoVals.size <= 1 && totVals.size <= 1) divisorPorBase[base] = itens.length;
  });
  return divisorPorBase;
}

/**
 * Lê a tabela inteira de OPs (só id/opl/valores) e devolve o divisor de cada lote. Leitura recusada LANÇA o erro: sem as OPs nenhum lote seria dividido, e cada carro
 * entraria na comissão com o valor do lote inteiro. Em blocos até o fim: passando de 1.000 OPs o banco cortaria, e o lote pela metade teria o divisor errado (27/12/2026).
 */
export async function lerDivisorPorBaseDeLote(): Promise<Record<string, number>> {
  const { data, error } = await lerTudo<{ id: string; opl: string | null; fluxo_entrega: string | null; tipo_projeto: string | null }>(() => supabase.from('oples')
    .select('id,opl,fluxo_entrega,tipo_projeto').order('id'));   // fluxo e tipo: para reconhecer o lote do fluxo misto
  if (error) throw new Error('Não foi possível ler as OPs para dividir o valor dos lotes: ' + error.message);
  // os valores moram em `oples_valores` (V2b, 24/11/2026); sem eles o divisor sairia errado, então a leitura recusada vira erro
  const r = await anexarValoresDasOps(data || []);
  if (r.erro) throw new Error('Não foi possível ler os valores das OPs: ' + r.erro);
  return divisorPorBaseDeLote(r.ops);
}
