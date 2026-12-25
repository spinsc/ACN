// PCP 5.2: a leitura da prévia do kiting (ver PreviaDoKiting.ts). Só lê; as listas grandes vão em blocos (o banco corta em 1.000 linhas e o endereço da consulta tem limite).
import { bancoAlmoxarifado as supabase, bancoDemandas } from './banco';
import { lerPorIds, lerTudo } from './LerPaginado';
import { COMPRA_ENCERRADA, temCarroOuPrazo } from './PedidoDaFaltaDaOp';
import { planejarPrevia, type ItemDaPrevia, type OpDaPrevia, type Previa } from './PreviaDoKiting';

const FABRICACAO_ENCERRADA = ['Concluido', 'Concluída', 'Cancelada'];
const foraDe = (status: string[]) => `(${status.map(s => `"${s}"`).join(',')})`;
type LinhaDaBom = { item_id?: string | null; quantidade?: unknown };

/** `null` = nada a mostrar (a lista de material não tem item controlado nem fabricado aqui). Leitura recusada devolve `erro`, nunca "nada vai ser pedido". */
export async function lerPreviaDoKiting(opIds: string[]): Promise<Previa | { erro: string } | null> {
  const ops = await lerPorIds(opIds, b => supabase.from('oples').select('id,opl,bom_itens,data_prevista_entrega,data_chegada_veiculo,veiculo_chegou_em').in('id', b).order('id'));
  if (ops.error) return { erro: ops.error.message };
  const bomDe = (o: { bom_itens: unknown }) => (Array.isArray(o.bom_itens) ? o.bom_itens as LinhaDaBom[] : []).filter(l => l?.item_id);
  const itemIds = [...new Set((ops.data || []).flatMap(o => bomDe(o).map(l => String(l.item_id))))];
  if (!itemIds.length) return null;

  const cad = await lerPorIds(itemIds, b => supabase.from('cadastro_itens').select('id,nome,controla_estoque,tem_inacabado,origem_producao,setor_fabricante').in('id', b).order('id'));
  if (cad.error) return { erro: cad.error.message };
  const itens: ItemDaPrevia[] = (cad.data || []).map(i => ({
    id: i.id, nome: i.nome, controla: !!i.controla_estoque, doisEstados: !!i.tem_inacabado,
    setor: String(i.origem_producao || '').trim() === 'interna' && String(i.setor_fabricante || '').trim() ? String(i.setor_fabricante).trim() : null,
  }));
  const controlados = itens.filter(i => i.controla).map(i => i.id);
  const feitosAqui = itens.filter(i => i.setor).map(i => i.id);
  if (!controlados.length && !feitosAqui.length) return null;

  const semItens = { data: [], error: null };
  const [estoque, reservas, compras, fabricacoes, aMao] = await Promise.all([
    controlados.length ? lerPorIds(controlados, b => supabase.from('vw_estoque_disponivel').select('item_id,estoque_atual,reservado,estoque_minimo,estoque_ideal').in('item_id', b).order('item_id')) : semItens,
    controlados.length ? lerPorIds(opIds, b => supabase.from('estoque_reservas').select('opl_id,item_id').in('opl_id', b).eq('situacao', 'reservada').order('id')) : semItens,
    controlados.length ? lerPorIds([...controlados, ...opIds], b => supabase.from('pcp_pedidos_compra').select('numero_pedido,vinculo_tipo,vinculo_id,opl,itens')
      .in('vinculo_tipo', ['estoque', 'op']).in('vinculo_id', b).not('status_compra', 'in', foraDe(COMPRA_ENCERRADA)).order('id')) : semItens,
    lerPorIds([...new Set([...controlados, ...feitosAqui])], b => supabase.from('demandas_setoriais').select('numero_demanda,setor_destino,item_id,opl_id,quantidade,tipo_solicitacao')
      .in('item_id', b).not('status', 'in', foraDe(FABRICACAO_ENCERRADA)).order('id')),
    lerTudo(() => bancoDemandas.from('demandas_avulsas').select('titulo,setor,vinculos,itens').in('setor', ['Chicotes', 'Serralheria']).not('status', 'in', foraDe(FABRICACAO_ENCERRADA)).order('id')),
  ]);
  const recusada = [estoque, reservas, compras, fabricacoes, aMao].find(r => r.error);
  if (recusada?.error) return { erro: recusada.error.message };

  const reservadosDe = new Map<string, string[]>();
  for (const r of (reservas.data || []) as { opl_id: string; item_id: string }[]) reservadosDe.set(r.opl_id, [...(reservadosDe.get(r.opl_id) || []), r.item_id]);
  // a mesma ordem em que o lote é liberado; a mesma peça em duas linhas da lista é somada antes de reservar (como o Estoque faz)
  const porId = new Map((ops.data || []).map(o => [o.id, o]));
  const lidas: OpDaPrevia[] = opIds.flatMap(id => {
    const o = porId.get(id);
    if (!o) return [];
    const somado = new Map<string, number>();
    for (const l of bomDe(o)) somado.set(String(l.item_id), (somado.get(String(l.item_id)) || 0) + (Number(String(l.quantidade ?? '').replace(',', '.')) || 0));
    return [{ id: o.id, opl: String(o.opl || ''), linhas: [...somado].map(([item_id, quantidade]) => ({ item_id, quantidade })), jaReservados: reservadosDe.get(o.id) || [], carroOuPrazo: temCarroOuPrazo(o) }];
  });

  return planejarPrevia({
    ops: lidas, itens, estoque: (estoque.data || []) as { item_id: string; estoque_atual: number | null; reservado: number | null; estoque_minimo: number | null; estoque_ideal: number | null }[],
    abertos: { compras: compras.data || [], fabricacoes: fabricacoes.data || [], aMao: aMao.data || [] },
  });
}
