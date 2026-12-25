// Estoque comparado: para cada item, o que há, o que está reservado, o que ainda vai chegar e se vai faltar. Regras puras (sem banco).
// Decisões do Matheus Spinelli em 25/12/2026: a mesma tela no Compras e no Almoxarifado; "vai chegar" conta só o pedido COMPRADO (o que ainda está em cotação ou aprovação aparece à
// parte, sem entrar na conta) e a fabricação em aberto ou pronta sem entrada; vermelho = no mínimo ou abaixo mesmo contando o que vai chegar (a mesma conta do botão "Conferir mínimos");
// entram os itens com controle e os sem controle que têm reserva, compra a caminho (comprada) ou fabricação, sempre como "sem saldo", nunca como zero. Item sem controle com pedido
// ainda não comprado não entra por isso (seriam uma centena de linhas sem número nenhum para mostrar).
import { necessidadeDeReposicao } from './PedidoDaOp';
import { recebidoPorPosicao, type Lote } from './RecebimentoLotes';

/** Os pedidos que ainda podem virar material (o resto está encerrado). */
export const COMPRA_QUE_NAO_CHEGA = ['Recebido', 'Concluído', 'Descartada', 'Cancelado'];
export const COMPRADO = 'Comprado';

export type ItemDoComparado = {
  id: string; codigo: string | null; nome: string; unidade: string | null; controla: boolean;
  saldo: number; minimo: number | null; ideal: number | null; semAcabamento: number; fabricacaoInterna: boolean;
};
export type ReservaLida = { item_id: string; quantidade: number; numero_opl: string | null };
export type LinhaLida = { indice: number; item_id: string | null; nome: string; quantidade: number; unidade: string | null };
export type EntregaLida = { itens: number[] | null; recebida: boolean; data_prevista: string | null; fornecedor: string };
export type PedidoLido = {
  id: string; numero: string; status: string; opl: string | null; vinculo_tipo: string | null; vinculo_id: string | null;
  fornecedor: string; linhas: LinhaLida[]; entregas: EntregaLida[];
};
/** O que já entrou de uma linha de pedido, na unidade da compra, e quantas unidades do estoque vale cada uma (tabela compras_entradas_estoque, a mais nova vale). */
export type EntradaLida = { pedido_id: string; indice: number; item_id: string | null; total_compra: number; fator: number; id: number };
export type FabricacaoLida = { item_id: string; quantidade: number; numero: string; setor: string; pronta: boolean };

export type Chegada = { item_id: string; quantidade: number; quando: string | null; atrasada: boolean; pedidoId: string; numero: string; fornecedor: string; unidadeCompra: string | null; conferirUnidade: boolean };
export type EmPedido = { item_id: string; quantidade: number; pedidoId: string; numero: string; status: string; opl: string | null };
export type SemLigacao = { pedidoId: string; numero: string; status: string; nome: string; quantidade: number };

export type Situacao = 'falta' | 'coberto' | 'ok' | 'sem_saldo';
export type LinhaDoComparado = {
  item: ItemDoComparado; reservado: number; disponivel: number | null; compra: number; fabricacao: number; emPedido: number; projetado: number | null; sugerido: number;
  situacao: Situacao; atrasada: boolean; proxima: string | null; reservas: ReservaLida[]; chegadas: Chegada[]; pedidos: EmPedido[]; fabricacoes: FabricacaoLida[];
};

const mil = (n: number) => Math.round((Number(n) || 0) * 1000);
const somar = (lista: number[]) => lista.reduce((s, n) => s + mil(n), 0) / 1000;
const unidadeNormal = (u: string | null | undefined) => String(u ?? '').trim().toLowerCase().replace(/\.$/, '').replace(/^(unidade|und|unid|pç|pc|peça|peca)s?$/, 'un');

/** O que ainda está reservado de uma linha: o reservado menos o que a separação já tirou do estoque (a mesma conta da view do "Conferir mínimos"). */
export const reservaEmAberto = (quantidade: number, consumida: number) => Math.max(0, mil(quantidade) - mil(consumida)) / 1000;

/** O item da linha: o que a linha diz ou, no pedido de reposição de um item só, o item do vínculo (os pedidos antigos não marcavam a linha). */
export function itemDaLinha(p: PedidoLido, l: LinhaLida): string | null {
  if (l.item_id) return l.item_id;
  return p.vinculo_tipo === 'estoque' && p.vinculo_id && p.linhas.length === 1 ? p.vinculo_id : null;
}

/** O último fator conhecido de cada item (a entrada mais nova em qualquer pedido). */
export function ultimoFatorPorItem(entradas: EntradaLida[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const e of [...entradas].sort((a, b) => a.id - b.id)) if (e.item_id && e.fator > 0) m.set(e.item_id, e.fator);
  return m;
}

/**
 * O que ainda vai chegar dos pedidos COMPRADOS, por linha: o comprado menos o que já veio (lote parcial ou entrada no estoque, o maior dos dois), nas unidades do estoque.
 * A linha cujas entregas já foram todas recebidas não conta. Item sem ligação com o cadastro não entra (vai para `semLigacao`).
 */
export function chegadasDosPedidos(pedidos: PedidoLido[], lotes: Lote[], entradas: EntradaLida[], unidadeDoItem: Map<string, string | null>, hoje: string): Chegada[] {
  const fatores = ultimoFatorPorItem(entradas);
  const saida: Chegada[] = [];
  for (const p of pedidos) {
    if (p.status !== COMPRADO) continue;
    const dosLotes = recebidoPorPosicao(lotes.filter(x => x.pedido_id === p.id && !x.encerrado_em));
    for (const l of p.linhas) {
      const item = itemDaLinha(p, l);
      if (!item) continue;
      const entregas = p.entregas.filter(e => !e.itens || e.itens.includes(l.indice));
      if (entregas.length && entregas.every(e => e.recebida)) continue;
      const entrada = entradas.filter(e => e.pedido_id === p.id && e.indice === l.indice).sort((a, b) => b.id - a.id)[0];
      const falta = Math.max(0, mil(l.quantidade) - Math.max(mil(dosLotes.get(l.indice) || 0), mil(entrada?.total_compra || 0))) / 1000;
      if (!falta) continue;
      const fator = entrada?.fator || fatores.get(item) || 1;
      const abertas = entregas.filter(e => !e.recebida);
      const datas = abertas.map(e => e.data_prevista).filter((d): d is string => !!d).sort();
      const quando = datas[0] || null;
      const uItem = unidadeNormal(unidadeDoItem.get(item)), uCompra = unidadeNormal(l.unidade);
      saida.push({
        item_id: item, quantidade: mil(falta * fator) / 1000, quando, atrasada: !!quando && quando < hoje, pedidoId: p.id, numero: p.numero,
        fornecedor: abertas[0]?.fornecedor || p.fornecedor, unidadeCompra: l.unidade,
        conferirUnidade: !entrada && !fatores.has(item) && !!uCompra && !!uItem && uCompra !== uItem,
      });
    }
  }
  return saida;
}

/** O que foi pedido e ainda não foi comprado (cotação, aprovação, devolvido): aparece, mas não conta. */
export function emPedidoDosPedidos(pedidos: PedidoLido[], entradas: EntradaLida[]): EmPedido[] {
  const fatores = ultimoFatorPorItem(entradas);
  const saida: EmPedido[] = [];
  for (const p of pedidos) {
    if (p.status === COMPRADO || COMPRA_QUE_NAO_CHEGA.includes(p.status)) continue;
    for (const l of p.linhas) {
      const item = itemDaLinha(p, l);
      if (item && l.quantidade > 0) saida.push({ item_id: item, quantidade: mil(l.quantidade * (fatores.get(item) || 1)) / 1000, pedidoId: p.id, numero: p.numero, status: p.status, opl: p.opl });
    }
  }
  return saida;
}

/** As linhas de pedidos em aberto que não dizem qual é o item do cadastro (não entram em conta nenhuma). */
export function linhasSemLigacao(pedidos: PedidoLido[]): SemLigacao[] {
  return pedidos.filter(p => !COMPRA_QUE_NAO_CHEGA.includes(p.status))
    .flatMap(p => p.linhas.filter(l => !itemDaLinha(p, l)).map(l => ({ pedidoId: p.id, numero: p.numero, status: p.status, nome: l.nome, quantidade: l.quantidade })));
}

export function montarLinha(item: ItemDoComparado, reservas: ReservaLida[], chegadas: Chegada[], pedidos: EmPedido[], fabricacoes: FabricacaoLida[]): LinhaDoComparado {
  const reservado = somar(reservas.map(r => r.quantidade));
  const compra = somar(chegadas.map(c => c.quantidade));
  const fabricacao = somar(fabricacoes.map(f => f.quantidade));
  const chegando = somar([compra, fabricacao]);
  const base = {
    item, reservado, compra, fabricacao, emPedido: somar(pedidos.map(p => p.quantidade)),
    atrasada: chegadas.some(c => c.atrasada), proxima: chegadas.map(c => c.quando).filter((d): d is string => !!d).sort()[0] || null,
    reservas, chegadas, pedidos, fabricacoes,
  };
  if (!item.controla) return { ...base, disponivel: null, projetado: null, sugerido: 0, situacao: 'sem_saldo' };
  const disponivel = somar([item.saldo, -reservado]);
  const projetado = somar([disponivel, chegando]);
  const limites = { reservado, minimo: item.minimo, ideal: item.ideal };
  const agora = necessidadeDeReposicao({ saldo: item.saldo, ...limites });
  const depois = necessidadeDeReposicao({ saldo: somar([item.saldo, chegando]), ...limites });
  const situacao: Situacao = depois.precisa ? 'falta' : agora.precisa ? 'coberto' : 'ok';
  return { ...base, disponivel, projetado, sugerido: depois.faltaOp + depois.reposicao, situacao };
}

const ORDEM: Record<Situacao, number> = { falta: 0, coberto: 1, ok: 2, sem_saldo: 3 };

/** As linhas da tela: os itens com controle e os sem controle que têm reserva, compra a caminho ou fabricação; primeiro o que vai faltar. */
export function montarComparado(itens: ItemDoComparado[], reservas: ReservaLida[], chegadas: Chegada[], pedidos: EmPedido[], fabricacoes: FabricacaoLida[]): LinhaDoComparado[] {
  const por = <T extends { item_id: string }>(lista: T[]) => lista.reduce((m, x) => m.set(x.item_id, [...(m.get(x.item_id) || []), x]), new Map<string, T[]>());
  const r = por(reservas), c = por(chegadas), p = por(pedidos), f = por(fabricacoes);
  return itens
    .filter(i => i.controla || r.has(i.id) || c.has(i.id) || f.has(i.id))
    .map(i => montarLinha(i, r.get(i.id) || [], c.get(i.id) || [], p.get(i.id) || [], f.get(i.id) || []))
    .sort((a, b) => ORDEM[a.situacao] - ORDEM[b.situacao] || b.sugerido - a.sugerido || a.item.nome.localeCompare(b.item.nome, 'pt-BR'));
}

export const FILTROS_DO_COMPARADO = ['todos', 'falta', 'coberto', 'chegando', 'sem_controle'] as const;
export type FiltroDoComparado = typeof FILTROS_DO_COMPARADO[number];
export const ROTULO_DO_FILTRO: Record<FiltroDoComparado, string> = { todos: 'Todos', falta: 'Vai faltar', coberto: 'Coberto pelo que chega', chegando: 'Com algo a chegar', sem_controle: 'Sem saldo controlado' };

export function passaNoFiltro(l: LinhaDoComparado, f: FiltroDoComparado): boolean {
  if (f === 'falta') return l.situacao === 'falta';
  if (f === 'coberto') return l.situacao === 'coberto';
  if (f === 'chegando') return l.compra > 0 || l.fabricacao > 0;
  if (f === 'sem_controle') return l.situacao === 'sem_saldo';
  return true;
}

export const contarFiltros = (linhas: LinhaDoComparado[]) => Object.fromEntries(FILTROS_DO_COMPARADO.map(f => [f, linhas.filter(l => passaNoFiltro(l, f)).length])) as Record<FiltroDoComparado, number>;

export function textoDaSituacao(l: LinhaDoComparado): string {
  if (l.situacao === 'falta') return l.sugerido > 0 ? `Vai faltar: pedir ${String(l.sugerido).replace('.', ',')}` : 'Vai faltar';
  if (l.situacao === 'coberto') return 'Coberto pelo que chega';
  if (l.situacao === 'sem_saldo') return 'Sem saldo controlado';
  return 'Em dia';
}
