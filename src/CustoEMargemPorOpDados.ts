// Leitura do custo e da margem por OP. Se qualquer parte não vier, nada é montado: um custo que faltasse faria a margem parecer maior.
import { bancoFinanceiro, bancoAlmoxarifado, bancoTerceiros, bancoLogistica, bancoViagens } from './banco';
import { lerTudo, lerPorIds } from './LerPaginado';
import { anexarValoresDasOps } from './OpValores';
import { anexarValoresDosFretes } from './FreteValores';
import { anexarValoresAosItens } from './CadastroItensValores';
import { divisorPorBaseDeLote } from './OpLotes';
import { valorDaUnidade } from './FluxoDeCaixa';
import { lerTitulosDoBanco } from './ContasAPagarDados';
import { carregarComprasDeOp } from './CentroCustoRelatorios';
import { normalizarComprasDeOp, agruparPorOp, TIPOS_VINCULO_DE_OP } from './CentroCustoPainel';
import { diaISO } from './Interface';
import {
  custoDoMaterial, materialPorOp, viagemPorOp, type CustoDoItem, type CustosDaOp, type MovimentoDeKit, type OpDaMargem,
} from './CustoEMargemPorOp';

export type MargemLida = { ops: OpDaMargem[]; custos: Map<string, Partial<CustosDaOp>> };
type ItemDaCompra = { item_id?: string | null };
type FreteComValor = { vinculo_id: string | null; valor_frete?: number | null };
type ItemComCusto = { id: string; ipi_pct: number | null; st_pct: number | null; moeda: string | null; custo_unit?: number | null };

const dia = (v: unknown): string | null => { const t = String(v ?? ''); return !t ? null : t.length === 10 ? t : diaISO(new Date(t)); };
const falhou = (oQue: string, e: unknown) => ({ erro: `não foi possível ler ${oQue} (${(e as { message?: string })?.message || String(e)})` });

export async function lerCustoEMargem(): Promise<{ lida?: MargemLida; erro?: string }> {
  const opsR = await lerTudo(() => bancoFinanceiro.from('oples').select('id,opl,cliente_nome,status_geral,tipo_projeto,fluxo_entrega,data_emissao_nf,tempo_producao_horas,valor_total').order('id'));
  if (opsR.error) return falhou('as ordens de produção', opsR.error);
  const comValor = await anexarValoresDasOps(opsR.data || []);
  if (comValor.erro) return falhou('os valores das ordens de produção', { message: comValor.erro });
  const divisor = divisorPorBaseDeLote(comValor.ops);
  const ops: OpDaMargem[] = comValor.ops.map(o => ({
    id: o.id, opl: o.opl, cliente_nome: o.cliente_nome ?? null, modelo: null, status_geral: o.status_geral ?? null, tipo_projeto: o.tipo_projeto ?? null,
    dia_nf: dia(o.data_emissao_nf), horas_producao: o.tempo_producao_horas == null ? null : Number(o.tempo_producao_horas),
    receita: valorDaUnidade(o as unknown as Parameters<typeof valorDaUnidade>[0], divisor),
  }));
  const custos = new Map<string, Partial<CustosDaOp>>();
  const some = (id: string, chave: keyof CustosDaOp, v: number) => { const c = custos.get(id) || {}; c[chave] = (c[chave] || 0) + v; custos.set(id, c); };

  // 1) compras ligadas à OP (a mesma conta da aba "Compras ligadas": realizado + comprometido) e os itens delas (para não contar duas vezes no material)
  let compras: Awaited<ReturnType<typeof carregarComprasDeOp>>;
  try { compras = await carregarComprasDeOp(); } catch (e) { return falhou('as compras ligadas a OP', e); }
  for (const g of agruparPorOp(normalizarComprasDeOp(compras))) some(g.opId, 'compras', g.total);
  const comprados = new Map<string, Set<string>>();
  try {
    const linhas = await lerTudo(() => bancoFinanceiro.from('pcp_pedidos_compra').select('id,vinculo_id,itens,status_compra').in('vinculo_tipo', TIPOS_VINCULO_DE_OP).not('vinculo_id', 'is', null).order('id'));
    if (linhas.error) return falhou('os itens das compras', linhas.error);
    for (const p of linhas.data || []) {
      if (p.status_compra === 'Descartada' || !p.vinculo_id || !Array.isArray(p.itens)) continue;
      const s = comprados.get(p.vinculo_id) || new Set<string>();
      for (const it of p.itens as ItemDaCompra[]) if (it?.item_id) s.add(it.item_id);
      comprados.set(p.vinculo_id, s);
    }
  } catch (e) { return falhou('os itens das compras', e); }

  // 2) material do kit que saiu do estoque, ao custo do cadastro
  const movs = await lerTudo(() => bancoAlmoxarifado.from('estoque_movimentos').select('vinculo_id,item_id,tipo,motivo,quantidade').eq('motivo', 'kiting').not('vinculo_id', 'is', null).order('id'));
  if (movs.error) return falhou('o material que saiu do estoque', movs.error);
  const porOp = materialPorOp((movs.data || []).map((m): MovimentoDeKit => ({ op_id: String(m.vinculo_id), item_id: m.item_id, tipo: m.tipo, motivo: m.motivo, quantidade: m.quantidade })));
  const itemIds = [...new Set([...porOp.values()].flatMap(m => [...m.keys()]))];
  const itensR = await lerPorIds(itemIds, bloco => bancoAlmoxarifado.from('cadastro_itens').select('id,ipi_pct,st_pct,moeda').in('id', bloco).order('id'));
  if (itensR.error) return falhou('o cadastro dos itens', itensR.error);
  const comCusto = await anexarValoresAosItens(itensR.data || []);
  if (comCusto.erro) return falhou('o custo dos itens', { message: comCusto.erro });
  const custoDosItens = new Map<string, CustoDoItem>((comCusto.itens as unknown as ItemComCusto[]).map(i => [i.id, { custo_unit: i.custo_unit ?? null, ipi_pct: i.ipi_pct ?? null, st_pct: i.st_pct ?? null, moeda: i.moeda ?? null }]));
  for (const [opId, itens] of porOp) {
    const r = custoDoMaterial(itens, custoDosItens, comprados.get(opId));
    if (r.centavos) some(opId, 'material', r.centavos / 100);
    if (r.semCusto) some(opId, 'semCusto', r.semCusto);
  }

  // 3) serviços de terceiros realizados
  const terc = await lerTudo(() => bancoTerceiros.from('terceiros_servicos').select('id,ligacao_id,valor_final').eq('ligacao_tipo', 'op').eq('status', 'realizado').order('id'));
  if (terc.error) return falhou('os serviços de terceiros', terc.error);
  for (const s of terc.data || []) if (s.ligacao_id && Number(s.valor_final) > 0) some(s.ligacao_id, 'terceiros', Number(s.valor_final));

  // 4) frete pago (cotado e escolhido)
  const fr = await lerTudo(() => bancoLogistica.from('pcp_fretes').select('id,vinculo_id,vinculo_tipo,status,valor_frete').in('vinculo_tipo', ['opl', 'op', 'op_os']).neq('status', 'Cancelado').order('id'));
  if (fr.error) return falhou('os fretes', fr.error);
  // a coluna antiga fica sempre vazia; a ajuda repõe o valor da tabela de valores, e só mexe no campo que a consulta pediu (por isso `valor_frete` vai no select)
  const frv = await anexarValoresDosFretes(fr.data || []);
  if (frv.erro) return falhou('os valores dos fretes', { message: frv.erro });
  for (const f of frv.fretes as unknown as FreteComValor[]) if (f.vinculo_id && Number(f.valor_frete) > 0) some(f.vinculo_id, 'frete', Number(f.valor_frete));

  // 5) custo real das viagens, dividido entre as OPs de cada uma
  const vg = await lerTudo(() => bancoViagens.from('viagens').select('id,op_ids,vinculos,custo_real,status').order('id'));
  if (vg.error) return falhou('as viagens', vg.error);
  for (const [opId, c] of viagemPorOp(vg.data || [])) some(opId, 'viagem', c / 100);

  // 6) contas sem nota "referentes à OP"
  const titulos = await lerTitulosDoBanco();
  if (!titulos.lidos) return falhou('as contas a pagar', { message: titulos.erro });
  for (const t of titulos.lidos.titulos) if (t.referente_tipo === 'op' && t.referente_id && t.situacao !== 'cancelado') some(t.referente_id, 'contas', Number(t.valor_pago ?? t.valor) || 0);

  return { lida: { ops, custos } };
}
