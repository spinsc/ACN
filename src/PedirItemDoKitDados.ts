// A gravação do "Pedir este item" (Almoxarifado, plano 2.1, 16/12/2026; regras em PedirItemDoKit.ts). Confere de novo, na hora, se já não foi pedido; item fabricado aqui vira demanda para o setor,
// o resto vira requisição no Compras ligada à OP; o PCP e o Compras são avisados. Leitura recusada devolve `erro`: nunca vale como "ainda não foi pedido".
import { bancoAlmoxarifado, bancoCompras, bancoLogistica } from './banco';
import { criarRequisicaoCompra } from './ComprasFluxo';
import { abrirFabricacaoReposicao, ehFabricacaoInterna } from './Estoque';
import { avisarDaFalta } from './FaltaDeMaterialAviso';
import { dadosDoPedidoDoItem, pedidoAbertoDoItem, textoDoAvisoDoPedido, type DemandaDaOp, type LinhaDoKit, type PedidoDaOp } from './PedirItemDoKit';
import { explicarErroDoBanco } from './ErroDoBanco';
import { barradaPorPausa } from './PausaDaOp';
import type { ItemCadastro } from './DominioTipos';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

const COLUNAS_PEDIDO = 'numero_pedido,status_compra,vinculo_tipo,vinculo_id,opl,itens';

export type PedidosDoKit = { pedidos: PedidoDaOp[]; demandas: DemandaDaOp[]; erro: string };

/** Os pedidos ao Compras e as demandas de fabricação desta OP (os ligados à OP e os automáticos do estoque, ligados ao item com o número dela). */
export async function lerPedidosDoKit(op: Opl): Promise<PedidosDoKit> {
  const falhou = (m: string): PedidosDoKit => ({ pedidos: [], demandas: [], erro: m });
  const [daOp, doEstoque, demandas] = await Promise.all([
    bancoCompras.from('pcp_pedidos_compra').select(COLUNAS_PEDIDO).eq('vinculo_tipo', 'op').eq('vinculo_id', String(op.id)),
    bancoCompras.from('pcp_pedidos_compra').select(COLUNAS_PEDIDO).eq('vinculo_tipo', 'estoque').eq('opl', String(op.opl || '')),
    bancoLogistica.from('demandas_setoriais').select('item_id,numero_demanda,setor_destino,status').eq('opl_id', String(op.id)),
  ]);
  const erro = daOp.error || doEstoque.error || demandas.error;
  if (erro) return falhou(explicarErroDoBanco(erro));
  return { pedidos: [...(daOp.data || []), ...(doEstoque.data || [])], demandas: demandas.data || [], erro: '' };
}

/** O cadastro do item, só o que decide para onde o pedido vai. `item` nulo = linha sem cadastro (vai ao Compras). */
export async function lerItemDoPedido(itemId: unknown): Promise<{ item: ItemCadastro | null; erro: string }> {
  const id = String(itemId ?? '').trim();
  if (!id) return { item: null, erro: '' };
  const { data, error } = await bancoAlmoxarifado.from('cadastro_itens').select('id,codigo,nome,unidade,origem_producao,setor_fabricante').eq('id', id).maybeSingle();
  if (error) return { item: null, erro: explicarErroDoBanco(error) };
  return { item: (data as ItemCadastro | null) || null, erro: '' };
}

export type ResultadoDoPedido = { ok: boolean; erro?: string; jaPedido?: string; referencia?: string; setor?: string; avisoFalhou?: string; semAndamento?: string };

export async function pedirItemDoKit({ op, linha, quantidade, motivo, usuario }: { op: Opl; linha: LinhaDoKit; quantidade: number; motivo: string; usuario: UsuarioLogado }): Promise<ResultadoDoPedido> {
  // o kit não abre com a OP pausada, mas a pausa pode chegar com ele aberto (a regra do projeto: todo setor confere antes de agir)
  if (await barradaPorPausa([op])) return { ok: false, erro: 'A OP está pausada pelo Comercial (ou não foi possível conferir). Nada foi pedido.' };
  const { item, erro: erroItem } = await lerItemDoPedido(linha.item_id);
  if (erroItem) return { ok: false, erro: `Não consegui ler o item no cadastro (${erroItem}). Nada foi pedido.` };
  const lido = await lerPedidosDoKit(op);
  if (lido.erro) return { ok: false, erro: `Não consegui conferir se este item já foi pedido (${lido.erro}). Nada foi pedido, para não pedir em dobro.` };
  const ja = pedidoAbertoDoItem(linha, { pedidos: lido.pedidos, demandas: lido.demandas, opId: String(op.id), opl: String(op.opl || '') });
  if (ja) return { ok: false, jaPedido: ja };

  let referencia = '';
  let setor = '';
  if (item && ehFabricacaoInterna(item)) {
    const r = await abrirFabricacaoReposicao({ item, quantidade, op, currentUser: usuario, manual: { motivo: String(motivo).trim() } });
    if (r.erro) return { ok: false, erro: `Não foi possível abrir a demanda para o setor (${r.erro}).` };
    setor = String(item.setor_fabricante || '');
    referencia = String(r.referencia || setor);
  } else {
    const r = await criarRequisicaoCompra({ ...dadosDoPedidoDoItem({ op, linha, quantidade, motivo, quem: usuario?.nome || '' }), origemSetor: 'Almoxarifado', currentUser: usuario });
    if (r.erro) return { ok: false, erro: `Não foi possível abrir o pedido no Compras (${r.erro}).` };
    referencia = String(r.numero_pedido || '');
  }
  const aviso = await avisarDaFalta({ op, tipo: 'falta', texto: textoDoAvisoDoPedido({ linha, quantidade, motivo, referencia, setor }), setorOrigem: 'Almoxarifado', usuario });
  return { ok: true, referencia, ...(setor ? { setor } : {}), ...(aviso.erro ? { avisoFalhou: aviso.erro } : {}), ...(aviso.semHistorico ? { semAndamento: aviso.semHistorico } : {}) };
}
