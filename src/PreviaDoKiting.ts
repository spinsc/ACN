// PCP 5.2 (D11 do Matheus, 16/12/2026): a prévia do que o LIBERAR KITING vai pedir sozinho, mostrada ANTES de liberar. É a MESMA conta que o Estoque.tsx faz depois de liberar
// (`reservarParaOp` → `pedirOQueFaltou` → `garantirRequisicaoReposicao`, com as travas `reposicaoEmAberto` e `quantidadeJaPedidaParaOps`), só que sem gravar nada.
// Mudou a regra lá, mudar aqui (o teste teste_previa_do_kiting_regras.mjs confere os casos).
import { necessidadeDeReposicao, quantidadeDoPedidoDaOp } from './PedidoDaOp';

type Qtd = number | string | null | undefined;
/** `setor`: preenchido só no item que a fábrica faz (quem repõe é o setor, não o Compras) */
export type ItemDaPrevia = { id: string; nome: string; setor: string | null; controla: boolean; doisEstados: boolean };
export type EstoqueDaPrevia = { item_id: string; estoque_atual: Qtd; reservado: Qtd; estoque_minimo: Qtd; estoque_ideal: Qtd };
export type OpDaPrevia = { id: string; opl: string; linhas: { item_id: string; quantidade: number }[]; jaReservados: string[]; carroOuPrazo: boolean };
/** as três listas só com o que ainda está ABERTO (a leitura filtra os encerrados) */
export type CompraAberta = { numero_pedido: string | null; vinculo_tipo: string | null; vinculo_id: string | null; opl: string | null; itens: unknown };
export type FabricacaoAberta = { numero_demanda: string | null; setor_destino: string | null; item_id: string | null; opl_id: string | null; quantidade: Qtd; tipo_solicitacao: string | null };
export type DemandaAMao = { titulo: string | null; setor: string | null; vinculos: unknown; itens: unknown };
export type AbertosDaPrevia = { compras: CompraAberta[]; fabricacoes: FabricacaoAberta[]; aMao: DemandaAMao[] };

export type PedidoPrevisto = { para: 'op' | 'prateleira' | 'servico'; opl: string | null; item_id: string; item: string; quantidade: number; setor: string | null; parada: boolean };
export type JaPedido = { opl: string | null; item_id: string; item: string; referencia: string };
export type Previa = { pedidos: PedidoPrevisto[]; jaPedidos: JaPedido[]; abertos: AbertosDaPrevia };

const num = (v: unknown) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
type Parte = { item_id?: unknown; quantidade?: unknown; tipo?: unknown; id?: unknown };
const lista = (v: unknown): Parte[] => (Array.isArray(v) ? v as Parte[] : []);
const temItem = (itens: unknown, itemId: string) => lista(itens).some(i => String(i?.item_id ?? '') === itemId);
const temOp = (vinculos: unknown, opId: string) => lista(vinculos).some(v => v?.tipo === 'op' && String(v?.id ?? '') === opId);

/** O pedido ou a demanda que já está aberto deste item para esta OP (espelho de `reposicaoEmAberto(item, op)`). */
export function emAbertoParaOp(abertos: AbertosDaPrevia, itemId: string, op: { id: string; opl: string }): string | null {
  const compra = abertos.compras.find(c => c.vinculo_tipo === 'estoque' && c.vinculo_id === itemId && c.opl === op.opl)
    ?? abertos.compras.find(c => c.vinculo_tipo === 'op' && c.vinculo_id === op.id && temItem(c.itens, itemId));
  if (compra) return compra.numero_pedido || 'compra aberta';
  const aMao = abertos.aMao.find(d => temOp(d.vinculos, op.id) && temItem(d.itens, itemId));
  if (aMao) return aMao.titulo || aMao.setor || 'demanda aberta';
  const fab = abertos.fabricacoes.find(f => f.item_id === itemId && f.opl_id === op.id);
  return fab ? fab.numero_demanda || fab.setor_destino || 'fabricação aberta' : null;
}

/** O que já repõe a prateleira deste item (espelho de `reposicaoEmAberto(item)` sem OP). */
export function emAbertoDaPrateleira(abertos: AbertosDaPrevia, itemId: string): string | null {
  const compra = abertos.compras.find(c => c.vinculo_tipo === 'estoque' && c.vinculo_id === itemId && !c.opl);
  if (compra) return compra.numero_pedido || 'compra aberta';
  const fab = abertos.fabricacoes.find(f => f.item_id === itemId && !f.opl_id);
  return fab ? fab.numero_demanda || fab.setor_destino || 'fabricação aberta' : null;
}

/** Quanto deste item já está pedido por causa de falta de OP (espelho de `quantidadeJaPedidaParaOps`). */
export function jaPedidoParaOps(abertos: AbertosDaPrevia, itemId: string): number {
  const soma = (itens: Parte[]) => itens.reduce((t, i) => t + num(i?.quantidade), 0);
  const fab = abertos.fabricacoes.filter(f => f.item_id === itemId && f.tipo_solicitacao === 'falta_op').reduce((t, f) => t + num(f.quantidade), 0);
  const doEstoque = abertos.compras.filter(c => c.vinculo_tipo === 'estoque' && c.vinculo_id === itemId && c.opl != null).reduce((t, c) => t + soma(lista(c.itens)), 0);
  const dasOps = abertos.compras.filter(c => c.vinculo_tipo === 'op').reduce((t, c) => t + soma(lista(c.itens).filter(i => String(i?.item_id ?? '') === itemId)), 0);
  return fab + doEstoque + dasOps;
}

/** O que o sistema vai pedir ao liberar estas OPs, na ordem em que elas são liberadas (o lote reserva e pede uma unidade de cada vez). */
export function planejarPrevia({ ops, itens, estoque, abertos }: { ops: OpDaPrevia[]; itens: ItemDaPrevia[]; estoque: EstoqueDaPrevia[]; abertos: AbertosDaPrevia }): Previa {
  const cadastro = new Map(itens.map(i => [i.id, i]));
  const prateleiraDe = new Map(estoque.map(e => [e.item_id, e]));
  const reservado = new Map(estoque.map(e => [e.item_id, num(e.reservado)]));
  const planejadoParaOps = new Map<string, number>();
  const jaViuPrateleira = new Set<string>();
  const pedidos: PedidoPrevisto[] = [];
  const jaPedidos: JaPedido[] = [];

  for (const op of ops) {
    // só o que a OP ainda não reservou (o que já reservou não gera pedido de novo)
    const novas = op.linhas.filter(l => cadastro.get(l.item_id)?.controla && !op.jaReservados.includes(l.item_id));
    for (const l of novas) reservado.set(l.item_id, num(reservado.get(l.item_id)) + l.quantidade);
    for (const l of novas) {
      const item = cadastro.get(l.item_id)!;
      const e = prateleiraDe.get(l.item_id);
      if (!e) continue;
      const n = necessidadeDeReposicao({ saldo: e.estoque_atual, reservado: reservado.get(l.item_id), minimo: e.estoque_minimo, ideal: e.estoque_ideal });
      if (!n.precisa) continue;
      const base = { item_id: l.item_id, item: item.nome, setor: item.setor };
      if (item.doisEstados) {
        if (!jaViuPrateleira.has(l.item_id)) pedidos.push({ ...base, para: 'servico', opl: null, quantidade: Math.max(1, Math.ceil(n.faltaOp || n.reposicao)), parada: false });
        jaViuPrateleira.add(l.item_id);
        continue;
      }
      if (n.faltaOp > 0) {
        const quantidade = quantidadeDoPedidoDaOp({ faltaTotal: n.faltaOp, jaPedido: jaPedidoParaOps(abertos, l.item_id) + num(planejadoParaOps.get(l.item_id)), necessidadeDaOp: l.quantidade });
        if (quantidade > 0) {
          const aberto = emAbertoParaOp(abertos, l.item_id, op);
          if (aberto) jaPedidos.push({ opl: op.opl, item_id: l.item_id, item: item.nome, referencia: aberto });
          else {
            const q = Math.max(1, Math.ceil(quantidade));
            planejadoParaOps.set(l.item_id, num(planejadoParaOps.get(l.item_id)) + q);
            // "OP parada" é prioridade do pedido de COMPRA (a fabricação interna vira demanda ao setor, que já diz "falta para a OP")
            pedidos.push({ ...base, para: 'op', opl: op.opl, quantidade: q, parada: !item.setor && op.carroOuPrazo });
          }
        }
      }
      if (n.reposicao > 0 && !jaViuPrateleira.has(l.item_id)) {
        jaViuPrateleira.add(l.item_id);
        const aberto = emAbertoDaPrateleira(abertos, l.item_id);
        if (aberto) jaPedidos.push({ opl: null, item_id: l.item_id, item: item.nome, referencia: aberto });
        else pedidos.push({ ...base, para: 'prateleira', opl: null, quantidade: Math.max(1, Math.ceil(n.reposicao)), parada: false });
      }
    }
  }
  return { pedidos, jaPedidos, abertos };
}

export type LinhaDaPrevia = { para: PedidoPrevisto['para']; item_id: string; item: string; setor: string | null; parada: boolean; quantidade: number; pedidos: number; opls: string[] };

/** As unidades de um lote pedem o mesmo item: uma linha por item, somada, dizendo as OPs. */
export function agruparPrevia(pedidos: PedidoPrevisto[]): LinhaDaPrevia[] {
  const linhas = new Map<string, LinhaDaPrevia>();
  for (const p of pedidos) {
    const chave = `${p.para}|${p.item_id}|${p.parada}`;
    const g = linhas.get(chave) ?? { para: p.para, item_id: p.item_id, item: p.item, setor: p.setor, parada: p.parada, quantidade: 0, pedidos: 0, opls: [] };
    g.quantidade += p.quantidade;
    g.pedidos += 1;
    if (p.opl) g.opls.push(p.opl);
    linhas.set(chave, g);
  }
  return [...linhas.values()];
}

/** Para a lista do que é fabricado aqui: já há demanda aberta deste item para alguma destas OPs? (quem marcar de novo abre em dobro) */
export function demandaAbertaDoItem(previa: Previa, itemId: string, opIds: string[]): string | null {
  const aMao = previa.abertos.aMao.find(d => temItem(d.itens, itemId) && opIds.some(id => temOp(d.vinculos, id)));
  if (aMao) return aMao.titulo || aMao.setor || 'demanda aberta';
  const fab = previa.abertos.fabricacoes.find(f => f.item_id === itemId && !!f.opl_id && opIds.includes(f.opl_id));
  return fab ? fab.numero_demanda || fab.setor_destino || 'fabricação aberta' : null;
}

/** O sistema vai pedir este item sozinho para uma destas OPs (não precisa marcar para fabricar). */
export const vaiSerPedidoSozinho = (previa: Previa, itemId: string): boolean => previa.pedidos.some(p => p.item_id === itemId && p.para === 'op');
