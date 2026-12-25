// Leitura do estoque comparado. Se qualquer parte não vier, nada é montado: uma leitura recusada deixaria o disponível folgado ou a falta escondida.
import { bancoAlmoxarifado, bancoDemandas, bancoLogistica } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { hojeISO } from './Interface';
import { ehFabricacaoInterna, lerFabricacoesAguardandoCredito } from './Estoque';
import { lerTudo } from './LerPaginado';
import { entregasDoPedido, itensComPosicao, lerEntregas } from './ComprasEntregas';
import { lerLotes } from './RecebimentoLotesDados';
import type { PedidoCompra } from './PedidoCompraTipo';
import {
  COMPRA_QUE_NAO_CHEGA, COMPRADO, chegadasDosPedidos, emPedidoDosPedidos, itemDaLinha, linhasSemLigacao, montarComparado, reservaEmAberto,
  type EntradaLida, type FabricacaoLida, type ItemDoComparado, type LinhaDoComparado, type PedidoLido, type ReservaLida, type SemLigacao,
} from './EstoqueComparado';

export type ComparadoLido = { linhas: LinhaDoComparado[]; semLigacao: SemLigacao[] };

const FABRICACAO_ENCERRADA = '("Concluido","Concluída","Cancelada")';
const COLUNAS_DO_ITEM = 'id,codigo,nome,unidade,ativo,controla_estoque,origem_producao,setor_fabricante,estoque_atual,estoque_minimo,estoque_ideal,tem_inacabado,estoque_inacabado';
type Paginavel<T> = { range: (de: number, ate: number) => PromiseLike<{ data: T[] | null; error: unknown }> };
const num = (v: unknown) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const texto = (v: unknown) => String(v ?? '').trim();
const emBlocos = <T,>(lista: T[], n = 80) => Array.from({ length: Math.ceil(lista.length / n) }, (_, i) => lista.slice(i * n, i * n + n));

type ItemBruto = { id: string; codigo?: string | null; nome?: string | null; unidade?: string | null; ativo?: boolean | null; controla_estoque?: boolean | null; estoque_atual?: unknown; estoque_minimo?: unknown;
  estoque_ideal?: unknown; tem_inacabado?: boolean | null; estoque_inacabado?: unknown; origem_producao?: string | null; setor_fabricante?: string | null };

const paraItem = (i: ItemBruto, controla: boolean): ItemDoComparado => ({
  id: String(i.id), codigo: i.codigo || null, nome: texto(i.nome) || 'item sem nome', unidade: i.unidade || null, controla,
  saldo: num(i.estoque_atual), minimo: i.estoque_minimo == null ? null : num(i.estoque_minimo), ideal: i.estoque_ideal == null ? null : num(i.estoque_ideal),
  semAcabamento: i.tem_inacabado ? num(i.estoque_inacabado) : 0, fabricacaoInterna: ehFabricacaoInterna(i as Parameters<typeof ehFabricacaoInterna>[0]),
});

/** As linhas do pedido (com a posição de cada uma) e as suas entregas. */
function pedidoLido(p: PedidoCompra, linhasDeEntrega: Parameters<typeof entregasDoPedido>[1]): PedidoLido {
  const linhas = itensComPosicao(p).map(i => ({
    indice: Number(i.indice), item_id: texto(i.item_id) || null, nome: texto(i.nome), quantidade: num(i.quantidade_comprada ?? i.quantidade), unidade: texto(i.unidade) || null,
  }));
  return {
    id: String(p.id), numero: texto(p.numero_pedido) || texto(p.numero_oc) || 'pedido sem número', status: texto(p.status_compra), opl: p.opl || null,
    vinculo_tipo: p.vinculo_tipo || null, vinculo_id: p.vinculo_id || null, fornecedor: texto(p.fornecedor) || 'Fornecedor não informado', linhas,
    entregas: entregasDoPedido(p, linhasDeEntrega).map(e => ({ itens: e.itens, recebida: e.situacao === 'recebida', data_prevista: e.data_prevista, fornecedor: e.fornecedor })),
  };
}

export async function lerEstoqueComparado(): Promise<{ lido?: ComparadoLido; erro?: string }> {
  const falhou = (oQue: string, erro: unknown) => ({ erro: `${oQue}: ${typeof erro === 'string' ? erro : explicarErroDoBanco(erro as Parameters<typeof explicarErroDoBanco>[0])}` });
  // em blocos de 1.000: com a contagem de 2027 todos os itens passam a ter controle
  const controlados = await lerTudo<ItemBruto>(() => bancoAlmoxarifado.from('cadastro_itens').select(COLUNAS_DO_ITEM).eq('controla_estoque', true).order('nome').order('id') as unknown as Paginavel<ItemBruto>);
  if (controlados.error) return falhou('não foi possível ler os itens do estoque', controlados.error.message);
  const doEstoque = controlados.data || [];

  type Reserva = { item_id: string; quantidade: unknown; quantidade_consumida: unknown; numero_opl: string | null };
  const reservasR = await lerTudo<Reserva>(() => bancoAlmoxarifado.from('estoque_reservas').select('item_id,quantidade,quantidade_consumida,numero_opl').eq('situacao', 'reservada').order('id') as unknown as Paginavel<Reserva>);
  if (reservasR.error) return falhou('não foi possível ler as reservas', reservasR.error.message);
  const reservas: ReservaLida[] = (reservasR.data || []).map(r => ({ item_id: String(r.item_id), quantidade: reservaEmAberto(num(r.quantidade), num(r.quantidade_consumida)), numero_opl: r.numero_opl || null })).filter(r => r.quantidade > 0);

  const pedidosR = await lerTudo<PedidoCompra>(() => bancoAlmoxarifado.from('pcp_pedidos_compra')
    .select('id,numero_pedido,numero_oc,status_compra,opl,vinculo_tipo,vinculo_id,fornecedor,itens,vencedoras,vencedora_id,data_prevista_recebimento,quantidade,quantidade_comprada,tem_divergencia,numero_nf,data_recebimento_real,quantidade_recebida,alerta_entrega_mencionado_em')
    .not('status_compra', 'in', `(${COMPRA_QUE_NAO_CHEGA.map(s => `"${s}"`).join(',')})`).order('id') as unknown as Paginavel<PedidoCompra>);
  if (pedidosR.error) return falhou('não foi possível ler os pedidos de compra', pedidosR.error.message);
  const brutos = pedidosR.data || [];
  const comprados = brutos.filter(p => p.status_compra === COMPRADO).map(p => String(p.id));
  const entregas = await lerEntregas(comprados);
  if (entregas.erro) return falhou('não foi possível ler as entregas dos pedidos', entregas.erro);
  const lotes = await lerLotes(comprados);
  if (lotes.erro) return falhou('não foi possível ler os recebimentos parciais', lotes.erro);
  const pedidos = brutos.map(p => pedidoLido(p, entregas.linhas));

  const idsDosPedidos = [...new Set(pedidos.flatMap(p => p.linhas.map(l => itemDaLinha(p, l))).filter((x): x is string => !!x))];
  const entradas = new Map<number, EntradaLida>();
  const lerEntradas = async (coluna: 'pedido_id' | 'item_id', ids: string[]) => {
    for (const bloco of emBlocos(ids)) {
      const r = await lerTudo<{ id: unknown; pedido_id: unknown; indice: unknown; item_id: unknown; total_compra: unknown; fator: unknown }>(() => bancoLogistica.from('compras_entradas_estoque').select('id,pedido_id,indice,item_id,total_compra,fator').in(coluna, bloco).order('id') as unknown as Paginavel<{ id: unknown; pedido_id: unknown; indice: unknown; item_id: unknown; total_compra: unknown; fator: unknown }>);
      if (r.error) return r.error.message;
      for (const e of r.data || []) entradas.set(Number(e.id), { id: Number(e.id), pedido_id: String(e.pedido_id), indice: Number(e.indice), item_id: e.item_id ? String(e.item_id) : null, total_compra: num(e.total_compra), fator: num(e.fator) || 1 });
    }
    return null;
  };
  const erroDasEntradas = await lerEntradas('pedido_id', comprados) || await lerEntradas('item_id', idsDosPedidos);
  if (erroDasEntradas) return falhou('não foi possível ler o que já entrou dos pedidos', erroDasEntradas);

  // fabricação: a que o setor ainda faz, a pronta que espera a entrada e a pedida à mão pelo PCP (só de item fabricado aqui)
  type Aberta = { item_id: unknown; quantidade: unknown; numero_demanda: string | null; setor_destino: string | null };
  const abertasR = await lerTudo<Aberta>(() => bancoAlmoxarifado.from('demandas_setoriais').select('item_id,quantidade,numero_demanda,setor_destino').not('item_id', 'is', null).not('status', 'in', FABRICACAO_ENCERRADA).order('id') as unknown as Paginavel<Aberta>);
  if (abertasR.error) return falhou('não foi possível ler as fabricações em aberto', abertasR.error.message);
  const prontas = await lerFabricacoesAguardandoCredito();
  if (prontas.erro) return falhou('não foi possível ler as peças prontas sem entrada', prontas.erro);
  const aMaoR = await lerTudo<{ titulo: string | null; setor: string | null; itens: unknown }>(() => bancoDemandas.from('demandas_avulsas').select('titulo,setor,itens').not('status', 'in', FABRICACAO_ENCERRADA).order('id') as unknown as Paginavel<{ titulo: string | null; setor: string | null; itens: unknown }>);
  if (aMaoR.error) return falhou('não foi possível ler as demandas de fabricação', aMaoR.error.message);
  const fabricacoes: FabricacaoLida[] = [
    ...(abertasR.data || []).map(d => ({ item_id: String(d.item_id), quantidade: num(d.quantidade), numero: d.numero_demanda || 'demanda', setor: d.setor_destino || '—', pronta: false })),
    ...prontas.fila.map(d => ({ item_id: String(d.item_id), quantidade: num(d.quantidade_produzida) || num(d.quantidade), numero: d.numero_demanda || 'demanda', setor: d.setor_destino || '—', pronta: true })),
  ];
  const aMao = (aMaoR.data || []).flatMap(d => (Array.isArray(d.itens) ? d.itens as { item_id?: string; quantidade?: unknown }[] : [])
    .filter(i => !!i?.item_id).map(i => ({ item_id: String(i.item_id), quantidade: num(i.quantidade), numero: texto(d.titulo) || 'demanda', setor: texto(d.setor) || '—', pronta: false })));

  const idsCitados = [...new Set([...reservas.map(r => r.item_id), ...idsDosPedidos, ...fabricacoes.map(f => f.item_id), ...aMao.map(f => f.item_id)])];
  const jaTem = new Set(doEstoque.map(i => String(i.id)));
  const outros: ItemBruto[] = [];
  for (const bloco of emBlocos(idsCitados.filter(id => !jaTem.has(id)))) {
    const r = await bancoAlmoxarifado.from('cadastro_itens').select(COLUNAS_DO_ITEM).in('id', bloco);
    if (r.error) return falhou('não foi possível ler o cadastro dos itens', r.error);
    outros.push(...((r.data || []) as unknown as ItemBruto[]));
  }

  const citados = new Set(idsCitados);
  const itens = [
    ...doEstoque.filter(i => i.ativo !== false || citados.has(String(i.id))).map(i => paraItem(i, true)),
    ...outros.map(i => paraItem(i, !!i.controla_estoque)),
  ];
  const porId = new Map(itens.map(i => [i.id, i]));
  fabricacoes.push(...aMao.filter(f => porId.get(f.item_id)?.fabricacaoInterna));

  const unidades = new Map(itens.map(i => [i.id, i.unidade]));
  const linhas = montarComparado(itens, reservas, chegadasDosPedidos(pedidos, lotes.lotes, [...entradas.values()], unidades, hojeISO()), emPedidoDosPedidos(pedidos, [...entradas.values()]), fabricacoes);
  return { lido: { linhas, semLigacao: linhasSemLigacao(pedidos) } };
}
