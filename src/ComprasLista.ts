// Compras no visual novo (etapa 10 do PLANO_VISUAL_NOVO.md, 25/12/2026): as regras puras do quadro, da lista e dos filtros. Nada de banco nem de React.
import { ETAPAS_DA_COMPRA } from './ComprasEtapas';
import { abertasDoPedido, dataCurta, dataMaisProxima, entregasDoPedido, estaAtrasada } from './ComprasEntregas';
import { COMPRA_ENCERRADA, ehPedidoDeFaltaDeOp, PRIORIDADE_OP_PARADA, prioridadeDoPedido } from './PedidoDaFaltaDaOp';
import type { GrupoVn, TomVn } from './VisualNovoRegras';
import type { PedidoCompra } from './PedidoCompraTipo';
import type { LinhaDeEntrega } from './ComprasTipos';

export const VISOES_DO_COMPRAS = [{ id: 'quadro', rotulo: 'Quadro' }, { id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }, { id: 'demandas', rotulo: 'Demandas e histórico' }] as const;
export const ehVisaoDoCompras = (v: string): boolean => VISOES_DO_COMPRAS.some(x => x.id === v);
const CHAVE = 'acn:compras-visao';   // a mesma de antes: quem tinha escolhido Kanban cai no Quadro, quem escolheu Tabela fica nela
/** A visão com que a pessoa ficou da última vez, neste navegador (demandas e histórico é consulta de passagem: não se lembra). */
export function visaoLembrada(): string {
  try { const v = localStorage.getItem(CHAVE); return v === 'lista' || v === 'tabela' ? v : 'quadro'; } catch { return 'quadro'; }
}
export function lembrarVisao(v: string): void {
  if (v === 'demandas' || !ehVisaoDoCompras(v)) return;
  try { localStorage.setItem(CHAVE, v); } catch { /* sem armazenamento: abre no quadro */ }
}

export const VISOES_DAS_ABAS = [{ id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }] as const;
export const ehVisaoDaAba = (v: string): boolean => VISOES_DAS_ABAS.some(x => x.id === v);
type AbaComVisao = 'fornecedores' | 'estoque';
export function visaoLembradaDaAba(aba: AbaComVisao): string {
  try { return localStorage.getItem(`acn:compras-${aba}`) === 'tabela' ? 'tabela' : 'lista'; } catch { return 'lista'; }
}
export function lembrarVisaoDaAba(aba: AbaComVisao, v: string): void {
  if (!ehVisaoDaAba(v)) return;
  try { localStorage.setItem(`acn:compras-${aba}`, v); } catch { /* sem armazenamento: abre na lista */ }
}

/** Compra feita com alguma entrega em aberto cuja data já passou. */
export const compraAtrasada = (p: PedidoCompra, linhas: LinhaDeEntrega[], hoje: string): boolean =>
  p.status_compra === 'Comprado' && entregasDoPedido(p, linhas).some(e => estaAtrasada(e, hoje));
/** Uma OP espera por esta compra: o pedido da falta de uma OP ou o que foi pedido com a prioridade "OP parada", enquanto não chegou. */
export const opEsperando = (p: PedidoCompra): boolean =>
  !COMPRA_ENCERRADA.includes(String(p.status_compra ?? '')) && (ehPedidoDeFaltaDeOp(p) || prioridadeDoPedido(p.observacoes_compra) === PRIORIDADE_OP_PARADA);

export const FOCOS_DO_COMPRAS = [{ id: 'todas', rotulo: 'Todas' }, { id: 'atrasadas', rotulo: 'Atrasadas' }, { id: 'op-parada', rotulo: 'OP parada' }] as const;
export const ehFocoDoCompras = (v: string): boolean => FOCOS_DO_COMPRAS.some(x => x.id === v);
export const passaNoFoco = (foco: string, p: PedidoCompra, linhas: LinhaDeEntrega[], hoje: string): boolean =>
  foco === 'atrasadas' ? compraAtrasada(p, linhas, hoje) : foco === 'op-parada' ? opEsperando(p) : true;

/** As etapas em grupos na Lista. Recebido e Descartada são histórico: vêm recolhidos, menos quando a pessoa filtrou só por eles. */
export const gruposDaLista = (filtro: string): GrupoVn[] => ETAPAS_DA_COMPRA.map(s => ({
  id: s, rotulo: s, tom: s === 'Aguardando Aprovação' || s === 'Devolvida' ? 'atencao' as const : undefined, fechado: !filtro && (s === 'Recebido' || s === 'Descartada'),
}));

/** O que mais importa no pedido, num selo só: o mesmo na lista, no quadro e no detalhe. */
export function seloDoPedido(p: PedidoCompra, linhas: LinhaDeEntrega[], hoje: string): { tom: TomVn; texto: string; titulo?: string } | null {
  if (compraAtrasada(p, linhas, hoje)) {
    const primeira = entregasDoPedido(p, linhas).filter(e => estaAtrasada(e, hoje)).map(e => String(e.data_prevista)).sort()[0];
    return { tom: 'ruim', texto: `Atrasada desde ${dataCurta(primeira)}`, titulo: 'A data de entrega já passou e o material não foi recebido' };
  }
  if (opEsperando(p)) return { tom: 'ruim', texto: 'OP parada', titulo: 'Uma OP está parada esperando esta compra' };
  if (p.status_compra === 'Comprado') {
    const proxima = dataMaisProxima(abertasDoPedido(entregasDoPedido(p, linhas)));
    const coleta = p.forma_recebimento === 'coleta' && !p.coletado_em;
    return proxima ? { tom: proxima === hoje ? 'atencao' : 'prazo', texto: `${coleta ? 'Coleta' : 'Chega'} ${proxima === hoje ? 'hoje' : dataCurta(proxima)}` } : { tom: 'neutro', texto: 'Sem data de entrega' };
  }
  return null;
}

/** A borda do cartão: vermelha só para o que pede ação já. */
export function tomDoPedido(p: PedidoCompra, linhas: LinhaDeEntrega[], hoje: string): TomVn {
  const s = seloDoPedido(p, linhas, hoje);
  if (s?.tom === 'ruim') return 'ruim';
  if (p.status_compra === 'Aguardando Aprovação' || p.status_compra === 'Devolvida' || s?.tom === 'atencao') return 'atencao';
  return p.status_compra === 'Recebido' ? 'bom' : 'neutro';
}
