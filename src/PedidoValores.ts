// O dinheiro do pedido de compra e da demanda do Compras mora em tabelas à parte desde a onda V3 do "ver valores no banco"
// (decidido com o usuário em 24/11/2026; PLANO_VER_VALORES_NO_BANCO.md, seção 10). O banco só as entrega a quem tem a caixa "Ver valores" e ao Admin.
// O pedido guardava dinheiro em TRÊS lugares: a coluna `valor_compra`, a chave `valor` de cada item de `vencedoras` e a chave `valor_unitario` de cada item de `itens`.
// `anexarValoresDosPedidos` devolve o pedido com os três recolocados (ou sem eles, quando a pessoa não vê): o resto dessas listas (fornecedor, itens que cada vencedora cobre,
// quantidade comprada) não é dinheiro e nunca sai. Só mexe no que o pedido TEM na leitura: se a consulta não pediu `vencedoras`, nada é acrescentado.
// Leitura recusada devolve `erro` (nunca "sem valores"): quem calcula ou mostra dinheiro avisa em vez de contar com zero.
import { bancoGeral as supabase } from './banco';
import type { PedidoCompra } from './PedidoCompraTipo';
import type { Livre } from './LivreTipos';

/** Lê as linhas de valor dos pedidos. `ids` vazio com `todos` lê a tabela inteira (uma consulta só, para as listas completas). */
export async function lerValoresDosPedidos(ids: string[], todos = false) {
  const mapa = new Map<string, Livre>();
  const colunas = 'pedido_id,valor_compra,vencedoras_valores,itens_valores';
  if (todos) {
    const { data, error } = await supabase.from('pcp_pedidos_compra_valores').select(colunas).limit(5000);
    if (error) return { mapa, erro: error.message || 'sem resposta' };
    for (const l of data || []) mapa.set(String(l.pedido_id), l);
    return { mapa, erro: '' };
  }
  const unicos = [...new Set((ids || []).filter(Boolean).map(String))];
  for (let i = 0; i < unicos.length; i += 150) {
    const { data, error } = await supabase.from('pcp_pedidos_compra_valores').select(colunas).in('pedido_id', unicos.slice(i, i + 150));
    if (error) return { mapa, erro: error.message || 'sem resposta' };
    for (const l of data || []) mapa.set(String(l.pedido_id), l);
  }
  return { mapa, erro: '' };
}

/** Recoloca o dinheiro de UM pedido a partir da linha da tabela nova (`linha` pode ser indefinida: pessoa sem direito ou pedido sem valor). */
export function pedidoComValores<T extends Livre>(p: T, linha: Livre | null | undefined): T {
  if (!p) return p;
  const novo: Livre = { ...p };
  // Só enquanto as colunas antigas ainda existem (antes da V3d): diz se a lista de itens TINHA preço, para o editor de itens não gravar a lista sem eles (V3c, 24/11/2026)
  if (Array.isArray(p.itens)) novo._itens_com_preco = p.itens.some((it: Livre) => it && typeof it === 'object' && it.valor_unitario != null) || (Array.isArray(linha?.itens_valores) && linha.itens_valores.some((x: unknown) => x != null));
  if ('valor_compra' in p) novo.valor_compra = linha?.valor_compra ?? null;
  if (Array.isArray(p.vencedoras)) {
    const porCotacao = linha?.vencedoras_valores && typeof linha.vencedoras_valores === 'object' ? linha.vencedoras_valores : {};
    novo.vencedoras = p.vencedoras.map((v: Livre) => {
      if (!v || typeof v !== 'object') return v;
      const { valor, ...resto } = v;
      const guardado = v.cotacao_id != null ? porCotacao[String(v.cotacao_id)] : undefined;
      return guardado != null ? { ...resto, valor: guardado } : resto;
    });
  }
  if (Array.isArray(p.itens)) {
    const porPosicao = Array.isArray(linha?.itens_valores) ? linha.itens_valores : [];
    novo.itens = p.itens.map((it: Livre, i: number) => {
      if (!it || typeof it !== 'object') return it;
      const { valor_unitario, ...resto } = it;
      return porPosicao[i] != null ? { ...resto, valor_unitario: porPosicao[i] } : resto;
    });
  }
  return novo as T;
}

/** Devolve os pedidos com o dinheiro recolocado. `erro` diz se a leitura foi recusada; nesse caso os pedidos voltam como vieram. */
export async function anexarValoresDosPedidos<T extends Livre>(pedidos: T[], todos = false) {
  const lista = pedidos || [];
  if (!lista.length) return { pedidos: lista, erro: '' };
  const { mapa, erro } = await lerValoresDosPedidos(lista.map(p => p?.id), todos);
  if (erro) return { pedidos: lista, erro };
  return { pedidos: lista.map(p => (p?.id ? pedidoComValores(p, mapa.get(String(p.id))) : p)), erro: '' };
}

/** Quantas vencedoras do pedido estão sem valor (quem não vê valores recebe todas assim). Quem SOMA as vencedoras para gravar o total tem de parar se der mais que zero: o total sairia menor. */
export function vencedorasSemValor(p: Livre) {
  const l = Array.isArray(p?.vencedoras) ? p.vencedoras : [];
  return l.filter((v: Livre) => v && (v.valor == null || v.valor === '')).length;
}

export const AVISO_SEM_VALORES = 'Esta ação soma os valores das cotações escolhidas, e a sua conta não os vê (ou a leitura falhou). Peça a quem tem a permissão "Ver valores".';

/** O mesmo para UM pedido (ou nenhum). */
export async function anexarValoresDoPedido<T>(pedido: T) {
  if (!pedido) return { pedido, erro: '' };
  const r = await anexarValoresDosPedidos([pedido as T & Livre]);
  return { pedido: r.pedidos[0], erro: r.erro };
}

/** Demandas do Compras (`demandas_setoriais`): só a coluna `valor_compra`. */
export async function anexarValoresDasDemandas(demandas: Livre[]) {
  const lista = demandas || [];
  const ids = [...new Set(lista.map(d => d?.id).filter(Boolean).map(String))];
  if (!ids.length || !lista.some(d => d && 'valor_compra' in d)) return { demandas: lista, erro: '' };
  const mapa = new Map<string, Livre>();
  for (let i = 0; i < ids.length; i += 150) {
    const { data, error } = await supabase.from('demandas_setoriais_valores').select('demanda_id,valor_compra').in('demanda_id', ids.slice(i, i + 150));
    if (error) return { demandas: lista, erro: error.message || 'sem resposta' };
    for (const l of data || []) mapa.set(String(l.demanda_id), l);
  }
  return { demandas: lista.map(d => (d?.id && 'valor_compra' in d ? { ...d, valor_compra: mapa.get(String(d.id))?.valor_compra ?? null } : d)), erro: '' };
}
