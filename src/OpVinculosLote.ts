// ─────────────────────────────────────────────────────────────────────────────
// O DOSSIÊ DE TODAS AS UNIDADES DE UM LOTE COM UMA LEITURA POR TABELA (14/12/2026)
//
// Até aqui o Dossiê do lote montava o dossiê de cada unidade como se fosse uma OP sozinha: umas 20 a 25 consultas POR UNIDADE
// (num lote de 90 unidades, perto de 2.000 pedidos em poucos segundos; foi o que apareceu na checagem do banco em 14/12/2026).
// Aqui cada tabela é lida UMA vez para todas as unidades (filtro pela lista de ids ou de números) e as linhas são repartidas por OP.
// A montagem é a MESMA de `carregarDossie` (`montarOrigem`, `montarVinculos` e `montarDossie`, em OpVinculos.ts): a tela e o PDF não mudam.
//
// ATENÇÃO: consulta nova, filtro novo ou tabela nova em OpVinculos.ts precisa ser repetida aqui.
// Leitura recusada continua em `falhas` de cada OP que dependia dela: nunca vale como "nenhum".
// ─────────────────────────────────────────────────────────────────────────────
import { bancoOp as supabase } from './banco';
import { baseOplDe } from './BaseDoLote';
import { lerPaginado } from './LerPaginado';
import { anexarValoresDosPedidos } from './PedidoValores';
import { anexarValoresDasOps } from './OpValores';
import { anexarValoresDosFretes } from './FreteValores';
import {
  COLUNAS_CRM, COLUNAS_PEDIDO_LICITACAO, COLUNAS_LICITACAO, COLUNAS_FORMACAO,
  montarOrigem, montarVinculos, montarDossie, type Dossie,
} from './OpVinculos';
import type { Opl } from './OpTipo';
import type { Livre } from './LivreTipos';

/** Quantas OPs entram num pedido: os ids vão no endereço do pedido, que tem tamanho máximo. */
const OPS_POR_PEDIDO = 100;
/** Onde o filtro leva duas listas (ou um JSON por OP) o endereço cresce mais: bloco menor. */
const OPS_POR_PEDIDO_LONGO = 40;

type Alvo = { id: string; num: string; op: Opl };
type Lido = { de: (a: Alvo) => Livre[]; recusou: (a: Alvo) => boolean };

const txt = (v: unknown) => (v == null ? '' : String(v).trim());
const unicos = (lista: unknown[]) => [...new Set(lista.filter(Boolean).map(String))];
/** Valores dentro de um filtro `or(...)`: entre aspas, porque número de OP antigo tem espaço, parêntese e vírgula. */
const naLista = (valores: unknown[]) => valores.map((v) => `"${String(v ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`).join(',');
/** O mesmo teste do `ilike '%trecho%'` do banco (sem diferença de maiúscula; `%` e `_` valem como coringa, como no banco). */
const contem = (texto: unknown, trecho: string) => new RegExp(trecho.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.'), 'is').test(String(texto ?? ''));

/** Lê um bloco. O banco entrega no máximo 1.000 linhas por pedido: se vier cheio, o bloco é relido em páginas, com o desempate por id. */
async function lerBloco(montar: () => any): Promise<Livre[]> { // any-ok: o construtor de consulta tem um tipo diferente para cada tabela
  // sem ordem extra na primeira leitura: dentro de cada OP as linhas saem na mesma ordem de quando ela era lida sozinha
  const { data, error } = await montar().range(0, 999);
  if (error) throw error;
  if ((data || []).length < 1000) return data || [];
  return lerPaginado(() => montar().order('id'));
}

/** Uma leitura para várias OPs, em blocos; `pertence` diz de quem é cada linha. A OP cujo bloco o banco recusou fica marcada (`recusou`). */
async function porOp(
  alvos: Alvo[], porPedido: number,
  montar: (bloco: Alvo[]) => any, // any-ok: idem
  pertence: (linha: Livre, a: Alvo) => boolean,
): Promise<Lido> {
  const linhas = new Map<string, Livre[]>();
  const recusadas = new Set<string>();
  const blocos: Alvo[][] = [];
  for (let i = 0; i < alvos.length; i += porPedido) blocos.push(alvos.slice(i, i + porPedido));
  await Promise.all(blocos.map(async (bloco) => {
    try {
      const lidas = await lerBloco(() => montar(bloco));
      bloco.forEach((a) => linhas.set(a.id, lidas.filter((l) => pertence(l, a))));
    } catch { bloco.forEach((a) => recusadas.add(a.id)); }
  }));
  return { de: (a) => linhas.get(a.id) || [], recusou: (a) => recusadas.has(a.id) };
}

/** Recoloca o valor das compras ou dos fretes numa leitura só para o lote. Recusada, as linhas seguem como vieram e `recusou` fica verdadeiro. */
async function comValorEmLote(
  alvos: Alvo[], listas: Lido[],
  anexar: (linhas: Livre[]) => Promise<{ linhas: Livre[]; erro: string }>,
) {
  const todas = alvos.flatMap((a) => listas.flatMap((l) => l.de(a)));
  const r = await anexar(todas);
  const porId = new Map(r.linhas.map((l) => [String(l.id), l]));
  return { valorada: (l: Livre) => porId.get(String(l.id)) || l, recusou: !!r.erro };
}

/** "A1704.2610/05" → "A1704.2610" (o número do lote). */
export const baseDoLote = (opl: unknown) => baseOplDe(opl);

export type LoteDaBusca = { base: string; unidades: number | null };

/**
 * Os lotes que aparecem num resultado de busca, com as unidades de CADA UM contadas no banco (14/12/2026). Antes o botão "Dossiê do lote inteiro"
 * contava só o que a busca trouxe, e a busca para em 30: um lote de 90 aparecia como "(30 unidades)", e o lote com uma unidade só na lista nem ganhava botão.
 * Conta como o dossiê conta: o número do lote e os `número/NN`. Contagem recusada: `unidades` nulo (o botão sai sem número, nunca com número errado),
 * só para os lotes que a busca já mostrava com duas unidades ou mais.
 */
export async function lotesDaBusca(opcoes: { opl?: unknown }[]): Promise<LoteDaBusca[]> {
  const vistas = new Map<string, number>();
  opcoes.forEach((o) => { if (/\/\d+$/.test(txt(o.opl))) vistas.set(baseDoLote(o.opl), (vistas.get(baseDoLote(o.opl)) || 0) + 1); });
  const bases = [...vistas.keys()];
  if (!bases.length) return [];
  try {
    const filtro = bases.map((b) => `opl.eq.${naLista([b])},opl.like.${naLista([`${b}/%`])}`).join(',');
    const lidas: { opl?: unknown }[] = await lerPaginado(() => supabase.from('oples').select('opl').or(filtro).order('id'));
    const total = new Map<string, number>();
    lidas.forEach((o) => total.set(baseDoLote(o.opl), (total.get(baseDoLote(o.opl)) || 0) + 1));
    return bases.map((base) => ({ base, unidades: total.get(base) || 0 })).filter((l) => l.unidades > 1);
  } catch {
    return bases.filter((b) => vistas.get(b)! > 1).map((base) => ({ base, unidades: null }));
  }
}

/** O mesmo que `carregarDossie` para cada OP da lista, lendo cada tabela uma vez. `base` é o número do lote e `sufixadas` as OPs `base/…` (as "demais unidades"). */
export async function carregarDossiesDoLote(base: string, ops: Opl[], sufixadas: Livre[]): Promise<Dossie[]> {
  if (!ops.length) return [];
  const alvos: Alvo[] = ops.map((op) => ({ id: String(op.id), num: txt(op.opl), op }));
  const comNumero = alvos.filter((a) => a.num);
  const ids = (b: Alvo[]) => b.map((a) => a.id);
  const nums = (b: Alvo[]) => b.map((a) => a.num);
  const porId = (coluna: string) => (l: Livre, a: Alvo) => String(l[coluna] ?? '') === a.id;
  const porNumero = (coluna: string) => (l: Livre, a: Alvo) => String(l[coluna] ?? '') === a.num;

  // ── o que se acha direto pelo id ou pelo número das OPs ──
  const [
    valores, crm, pedidos, setoriais, setoriaisTexto, avulsasDiretas, avulsasLista, compras, comprasTexto, fretes, cqs, devs,
    tarefas, mencoes, ajustes, anexos, agendas, logs, acomps,
  ] = await Promise.all([
    anexarValoresDasOps(ops),
    porOp(alvos.filter((a) => a.op.crm_oportunidade_id), OPS_POR_PEDIDO,
      (b) => supabase.from('crm_oportunidades_basico').select(COLUNAS_CRM).in('id', unicos(b.map((a) => a.op.crm_oportunidade_id))),
      (l, a) => l.id === a.op.crm_oportunidade_id),
    porOp(alvos, OPS_POR_PEDIDO_LONGO,
      (b) => supabase.from('licitacao_pedidos').select(COLUNAS_PEDIDO_LICITACAO).or(`opl_id.in.(${ids(b)}),opl.in.(${naLista(nums(b))})`),
      (l, a) => porId('opl_id')(l, a) || porNumero('opl')(l, a)),
    porOp(alvos, OPS_POR_PEDIDO, (b) => supabase.from('demandas_setoriais').select('*').in('opl_id', ids(b)), porId('opl_id')),
    porOp(comNumero, OPS_POR_PEDIDO, (b) => supabase.from('demandas_setoriais').select('*').is('opl_id', null).in('numero_opl', nums(b)), porNumero('numero_opl')),
    porOp(alvos, OPS_POR_PEDIDO, (b) => supabase.from('demandas_avulsas').select('*').in('vinculo_id', ids(b)), porId('vinculo_id')),
    porOp(alvos, OPS_POR_PEDIDO_LONGO,
      (b) => supabase.from('demandas_avulsas').select('*').or(b.map((a) => `vinculos.cs.${JSON.stringify([{ id: a.id }])}`).join(',')),
      (l, a) => Array.isArray(l.vinculos) && l.vinculos.some((v: Livre) => v?.id === a.id)),
    porOp(alvos, OPS_POR_PEDIDO, (b) => supabase.from('pcp_pedidos_compra').select('*').in('vinculo_id', ids(b)), porId('vinculo_id')),
    porOp(comNumero, OPS_POR_PEDIDO, (b) => supabase.from('pcp_pedidos_compra').select('*').is('vinculo_id', null).in('opl', nums(b)), porNumero('opl')),
    porOp(alvos, OPS_POR_PEDIDO, (b) => supabase.from('pcp_fretes').select('*').in('vinculo_id', ids(b)), porId('vinculo_id')),
    porOp(alvos, OPS_POR_PEDIDO, (b) => supabase.from('cq_auditorias').select('*').in('opl_id', ids(b)), porId('opl_id')),
    porOp(alvos, OPS_POR_PEDIDO_LONGO,
      (b) => supabase.from('engenharia_desenvolvimento').select('*').or(`opl_id.in.(${ids(b)}),opl_ids.ov.{${ids(b)}}`),
      (l, a) => porId('opl_id')(l, a) || (Array.isArray(l.opl_ids) && l.opl_ids.includes(a.id))),
    porOp(alvos, OPS_POR_PEDIDO, (b) => supabase.from('engenharia_horas_tarefas').select('*').in('opl_id', ids(b)), porId('opl_id')),
    // o número de toda unidade começa pelo do lote: uma consulta só traz as tarefas que citam qualquer uma delas
    porOp(comNumero, comNumero.length || 1,
      () => supabase.from('engenharia_horas_tarefas').select('*').is('opl_id', null).ilike('titulo', `%${base}%`),
      (l, a) => contem(l.titulo, a.num)),
    porOp(comNumero, OPS_POR_PEDIDO, (b) => supabase.from('ajustes_trabalhos').select('*').in('opl', nums(b)), porNumero('opl')),
    porOp(alvos, OPS_POR_PEDIDO, (b) => supabase.from('opl_anexos').select('*').in('opl_id', ids(b)), porId('opl_id')),
    porOp(alvos, OPS_POR_PEDIDO, (b) => supabase.from('agendamentos_manutencao').select('*').in('opl_id', ids(b)), porId('opl_id')),
    porOp(alvos, OPS_POR_PEDIDO,
      (b) => supabase.from('logs_movimentacao_opl').select('*').in('opl_id', ids(b)).order('data_hora', { ascending: true }).order('criado_em', { ascending: true }).order('id', { ascending: true }),
      porId('opl_id')),
    porOp(alvos, OPS_POR_PEDIDO_LONGO,
      (b) => supabase.from('op_acompanhamentos').select('*')
        .or(`and(referencia_tipo.eq.op,referencia_id.in.(${naLista(b.map((a) => a.op.opl))})),and(referencia_tipo.eq.opl,referencia_id.in.(${ids(b)}))`)
        .order('criado_em', { ascending: true }),
      (l, a) => (l.referencia_tipo === 'op' && l.referencia_id === a.op.opl) || (l.referencia_tipo === 'opl' && l.referencia_id === a.id)),
  ]);

  // ── o que depende do card e do pedido lidos acima (licitação e formação de preços) ──
  const oportunidadeDe = (a: Alvo) => crm.de(a)[0] || null;
  const licitacaoIdDe = (a: Alvo): string | null => pedidos.de(a)[0]?.licitacao_id || oportunidadeDe(a)?.licitacao_processo_id || null;
  const processosDe = (a: Alvo) => unicos([oportunidadeDe(a)?.id, licitacaoIdDe(a)]);

  const [licitacoes, vinculosFormacao] = await Promise.all([
    porOp(alvos.filter((a) => licitacaoIdDe(a)), OPS_POR_PEDIDO,
      (b) => supabase.from('licitacoes_basico').select(COLUNAS_LICITACAO).in('id', unicos(b.map(licitacaoIdDe))),
      (l, a) => l.id === licitacaoIdDe(a)),
    porOp(alvos.filter((a) => processosDe(a).length), OPS_POR_PEDIDO_LONGO,
      (b) => supabase.from('cotacoes_precos_vinculos').select('cotacao_id,tipo,processo_id').in('processo_id', unicos(b.flatMap(processosDe))),
      (l, a) => processosDe(a).includes(String(l.processo_id))),
  ]);
  const formacaoIdsDe = (a: Alvo) => unicos(vinculosFormacao.de(a).map((v) => v.cotacao_id));
  const formacoes = await porOp(alvos.filter((a) => formacaoIdsDe(a).length), OPS_POR_PEDIDO,
    (b) => supabase.from('cotacoes_precos').select(COLUNAS_FORMACAO).in('id', unicos(b.flatMap(formacaoIdsDe))),
    (l, a) => formacaoIdsDe(a).includes(String(l.id)));

  // ── o dinheiro das compras e dos fretes, que mora em tabelas à parte ──
  const [valorDasCompras, valorDosFretes] = await Promise.all([
    comValorEmLote(alvos, [compras, comprasTexto], async (l) => { const r = await anexarValoresDosPedidos(l); return { linhas: r.pedidos, erro: r.erro }; }),
    comValorEmLote(alvos, [fretes], async (l) => { const r = await anexarValoresDosFretes(l); return { linhas: r.fretes, erro: r.erro }; }),
  ]);

  // ── um dossiê por OP ──
  return alvos.map((a, i) => {
    const falhas: string[] = [];
    if (valores.erro) falhas.push('valor da OP');
    const leituras: [Lido, string][] = [
      [crm, 'card do CRM'], [pedidos, 'pedido da licitação'], [licitacoes, 'licitação'], [vinculosFormacao, 'formação de preços'], [formacoes, 'formação de preços'],
      [setoriais, 'demandas dos setores'], [setoriaisTexto, 'demandas dos setores'], [avulsasDiretas, 'demandas gerais'], [avulsasLista, 'demandas gerais'],
      [compras, 'compras'], [comprasTexto, 'compras'], [fretes, 'fretes'], [cqs, 'controle de qualidade'], [devs, 'pedidos de desenvolvimento'],
      [tarefas, 'tarefas da Engenharia'], [mencoes, 'tarefas da Engenharia'], [ajustes, 'ajustes'], [anexos, 'anexos'], [agendas, 'agendamentos'],
      [logs, 'histórico'], [acomps, 'andamento da OP'],
    ];
    leituras.forEach(([leitura, rotulo]) => { if (leitura.recusou(a)) falhas.push(rotulo); });
    // o valor recusado só é dito na OP que tem compra ou frete (sem linha, não havia o que ler)
    if (valorDasCompras.recusou && (compras.de(a).length || comprasTexto.de(a).length)) falhas.push('valor das compras');
    if (valorDosFretes.recusou && fretes.de(a).length) falhas.push('valor dos fretes');

    const op = valores.ops[i] as Opl;
    const vinculos = montarVinculos({
      setoriais: setoriais.de(a), setoriaisTexto: setoriaisTexto.de(a), avulsasDiretas: avulsasDiretas.de(a), avulsasLista: avulsasLista.de(a),
      compras: compras.de(a).map(valorDasCompras.valorada), comprasTexto: comprasTexto.de(a).map(valorDasCompras.valorada),
      fretes: fretes.de(a).map(valorDosFretes.valorada), cqs: cqs.de(a), devs: devs.de(a), tarefas: tarefas.de(a), tarefasPorMencao: mencoes.de(a),
      ajustes: ajustes.de(a), anexos: anexos.de(a), agendas: agendas.de(a),
    });
    const prefixo = `${baseOplDe(a.num)}/`.toLowerCase();
    return montarDossie(op, {
      origem: montarOrigem(oportunidadeDe(a), pedidos.de(a)[0] || null, licitacoes.de(a)[0] || null, formacoes.de(a)),
      vinculos,
      logs: logs.de(a),
      acompanhamentos: acomps.de(a),
      irmas: sufixadas.filter((x) => String(x.opl || '').toLowerCase().startsWith(prefixo))
        .map((x) => ({ id: x.id, opl: x.opl, status_geral: x.status_geral, cliente_nome: x.cliente_nome })),
      falhas,
    }) as Dossie;
  });
}
