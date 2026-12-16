// Sinal de falta de ESTOQUE na linha da fila (Onda 2 do Almoxarifado, item 2.4, 15/12/2026): antes de começar a separar, a linha já diz se o estoque cobre a lista de material da OP — só para
// o item que está sob controle de estoque. Hoje o almoxarife só descobre a falta ao apertar "KITING 100%", e a trava do kit é a mesma conta. Regras puras (sem banco); a leitura em lote está em SinalDeEstoqueDados.ts.
// Decisões: (1) conta o saldo FÍSICO, como a trava do kit (Estoque.tsx, `faltaDeEstoqueNoKit`): na prateleira vale quem chega primeiro, a reserva das outras OPs não entra; (2) desconta o que a OP já
// baixou (o kit reaberto já tirou material da prateleira); (3) só a OP na etapa de separar e com a lista liberada — Venda para Envio e Telecom não baixam estoque por aqui; (4) é SINAL, não trava:
// o botão do kit continua com as regras de sempre. Limite conhecido: duas OPs que disputam o mesmo saldo não se enxergam (a que fechar primeiro leva; a outra vira falta).
// PCP 4.6 (16/12/2026): o mesmo sinal na triagem ("Em Espera PCP" com lista), mas sobre o saldo LIVRE (fora o reservado às OPs já liberadas), que é o que o kiting usa para pedir (a leitura faz a conta).
import { agruparItensIguais } from './ItensAgrupados';

export type ItemControlado = { id: string; codigo?: string | null; nome?: string | null; unidade?: string | null; estoque_atual?: unknown; controla_estoque?: boolean | null };
export type OpParaOSinal = { id?: unknown; opl?: unknown; status_geral?: unknown; tipo_projeto?: unknown; bom_itens?: unknown };
export type FaltaNoEstoque = { item_id: string; codigo: string; nome: string; unidade: string; precisa: number; saldo: number; falta: number };

const ETAPA_DA_SEPARACAO = 'Aguardando Almox';
export type EtapaDoSinal = 'Aguardando Almox' | 'Em Espera PCP';
const TIPO_VENDA_ENVIO = 'Venda para Envio';

const num = (v: unknown): number => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const arred = (n: number): number => Math.round(n * 10000) / 10000;

/** Quais OPs da fila entram na conta (a etapa de separar, com a lista de material, fora a Venda para Envio). */
export function entraNoSinalDeEstoque(o: OpParaOSinal | null | undefined, doTelecom: boolean, etapa: EtapaDoSinal = ETAPA_DA_SEPARACAO): boolean {
  if (!o || doTelecom) return false;
  if (o.status_geral !== etapa) return false;
  if (o.tipo_projeto === TIPO_VENDA_ENVIO) return false;
  return Array.isArray(o.bom_itens) && o.bom_itens.length > 0;
}

/** Os cadastros que a leitura precisa buscar: os itens da lista de material das OPs que entram na conta. */
export function itensQueAsOpsPedem(ops: readonly OpParaOSinal[], doTelecom: boolean, etapa: EtapaDoSinal = ETAPA_DA_SEPARACAO): string[] {
  const ids = new Set<string>();
  for (const o of ops) {
    if (!entraNoSinalDeEstoque(o, doTelecom, etapa)) continue;
    for (const l of o.bom_itens as { item_id?: unknown }[]) if (l?.item_id) ids.add(String(l.item_id));
  }
  return [...ids];
}

/**
 * O que o estoque não cobre nesta OP, item a item (a lista de material junta os itens iguais, como na separação). `saldos` traz só os itens lidos; item que não veio, ou sem controle de estoque,
 * nunca acusa falta. `jaBaixado` é o que a OP já tirou da prateleira (kit reaberto).
 */
export function faltasDaOp(o: OpParaOSinal | null | undefined, itens: ReadonlyMap<string, ItemControlado>, jaBaixado: ReadonlyMap<string, number>, doTelecom = false, etapa: EtapaDoSinal = ETAPA_DA_SEPARACAO): FaltaNoEstoque[] {
  if (!entraNoSinalDeEstoque(o, doTelecom, etapa)) return [];
  const faltas: FaltaNoEstoque[] = [];
  for (const l of agruparItensIguais(o!.bom_itens as never)) {
    const id = l?.item_id ? String(l.item_id) : '';
    const item = id ? itens.get(id) : undefined;
    if (!item || !item.controla_estoque) continue;
    const precisa = arred(num(l.quantidade) - (jaBaixado.get(id) || 0));
    const saldo = arred(num(item.estoque_atual));
    if (precisa > saldo + 1e-9) faltas.push({ item_id: id, codigo: String(item.codigo ?? ''), nome: String(item.nome ?? l.nome ?? ''), unidade: String(item.unidade ?? l.unidade ?? ''), precisa, saldo, falta: arred(precisa - saldo) });
  }
  return faltas;
}

/** O mapa pronto para a tela: OP → o que falta. Só entram as OPs com falta. */
export function sinaisDeEstoque(ops: readonly OpParaOSinal[], itens: ReadonlyMap<string, ItemControlado>, baixadoPorOp: ReadonlyMap<string, ReadonlyMap<string, number>>, doTelecom = false, etapa: EtapaDoSinal = ETAPA_DA_SEPARACAO): Map<string, FaltaNoEstoque[]> {
  const mapa = new Map<string, FaltaNoEstoque[]>();
  for (const o of ops) {
    const f = faltasDaOp(o, itens, baixadoPorOp.get(String(o.id)) || new Map(), doTelecom, etapa);
    if (f.length) mapa.set(String(o.id), f);
  }
  return mapa;
}

const fmt = (n: number): string => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ','));

/** O selo da linha ("Estoque não cobre: 2 itens") e o texto que aparece ao passar o mouse. */
export function resumoDoSinalDeEstoque(f: readonly FaltaNoEstoque[], etapa: EtapaDoSinal = ETAPA_DA_SEPARACAO): { texto: string; title: string } {
  const noPcp = etapa === 'Em Espera PCP';
  const texto = f.length === 1 ? `Estoque não cobre: ${f[0].nome}` : `Estoque não cobre ${f.length} itens`;
  const linhas = f.map((x) => `${x.nome}${x.codigo ? ` (cód ${x.codigo})` : ''}: precisa de ${fmt(x.precisa)}${x.unidade ? ' ' + x.unidade : ''}, há ${fmt(x.saldo)}${x.unidade ? ' ' + x.unidade : ''}${noPcp ? ' livre' : ''} — faltam ${fmt(x.falta)}`);
  return { texto, title: `O estoque não cobre a lista de material desta OP:\n${linhas.join('\n')}\n\n${noPcp ? 'Conta o que está livre (fora o reservado a outras OPs). É só um aviso: ao liberar o kiting, o sistema pede o que faltar.' : 'É só um aviso: confira na separação.'}` };
}
