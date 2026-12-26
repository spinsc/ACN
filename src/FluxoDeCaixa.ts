// Fluxo de caixa previsto (R4 das contas a receber, 24/12/2026; plano local MODULO_FISCAL/PLANO_CONTAS_A_RECEBER.md). Regras PURAS: só transformam o que o banco já leu.
// Decisões do Matheus Spinelli (24/12/2026):
//  • entram o que está LANÇADO (contas a pagar e a receber, faturas de cartão, notas de licitação) e o que é PREVISTO (pedidos de compra sem nota, contas fixas dos meses
//    seguintes, vendas sem nota, notas emitidas sem o XML e empenhos sem nota), sempre separados e com dois saldos;
//  • o que está lançado A PAGAR e já venceu (conta a pagar e fatura de cartão) sai HOJE, porque ainda precisa ser pago;
//  • o que venceu e não é isso (a receber, nota de licitação, previsão), ou a venda que passou da data de entrega, fica "fora do saldo", à parte, em vermelho;
//  • o saldo de partida é o mais novo entre o digitado e o do extrato, mais o que o sistema registrou na conta depois dele;
//  • a venda sem prazo cadastrado no cliente usa o prazo padrão (ajustável na tela);
//  • o custo da antecipação só aparece na tela (não vira despesa de centro de custo).
// Regra dos dois CNPJ: em "Todas" o que é entre ACN e DETECH fica fora (dos dois lados); com uma empresa escolhida, o que não diz a empresa vira pendência, nunca soma nela.
import { centavos, dataBR, textoDaParcela, type Titulo } from './ContasAPagar';
import { saldoEmCentavos, textoDaNota, type ContaReceber, type PrazoDoCliente } from './ContasAReceber';
import { desenhoDaPrevisao, type Previsao } from './PrevisaoDePagamento';
import { chaveDaFatura, nomeDoMes, parcelasDaCompra, type Cartao, type LancamentoDoCartao, type TituloDaFatura } from './CartoesRegras';
import type { ContaFixa } from './ContasAPagarAvulso';
import { valorSemFrete } from './FreteCobrado';
import { baseOplDe } from './BaseDoLote';
import { TODAS_AS_EMPRESAS, type FiltroDeEmpresa } from './Empresas';

export const INICIO_DO_FLUXO = '2026-12-01';
export const PRAZO_PADRAO_DE_PARTIDA = 30;
/** Saldo informado há mais dias que isto pede atualização (aviso vermelho). */
export const DIAS_PARA_O_SALDO_FICAR_VELHO = 3;

// ── O que o banco responde (financeiro_fluxo_ler) ──────────────────────────────────────────
export type ContaDoFluxo = { id: string; empresa: string; apelido: string; ativo: boolean };
export type SaldoInformado = { conta_id: string; dia: string; saldo: number; observacao: string | null; por: string | null };
export type SaldoDoExtrato = { conta_id: string; dia: string; saldo: number };
export type MovimentoDaConta = { conta_id: string; dia: string; valor: number };
export type NotaDeLicitacao = { id: string; empresa: string; numero: string; emissao: string; previsto: string | null; valor: number | null; numero_ne: string; instrumento_id: string; instrumento: string; orgao: string | null };
export type EmpenhoDoFluxo = { id: string; empresa: string; numero_ne: string; orgao: string | null; instrumento_id: string; instrumento: string; data_limite: string | null; falta: number | null; sem_preco: number; licitacao_com_op: boolean };
export type NotaDaOp = { num: number; servico: boolean; coberta: boolean };
export type OpDoFluxo = {
  id: string; opl: string; status_geral: string; fluxo_entrega: string | null; tipo_projeto: string | null; data_prevista_entrega: string | null; data_emissao_nf: string | null;
  empresa: string; cliente_nome: string; cliente_doc: string; entre_empresas: boolean; valor_total: number | null; valor_mao_de_obra: number | null; frete_cobrado: number | null; notas: NotaDaOp[];
};
export type FluxoLido = {
  hoje: string; inicio: string; prazoPadrao: number; prazoMudadoPor: string | null;
  contas: ContaDoFluxo[]; saldos: SaldoInformado[]; extratos: SaldoDoExtrato[]; movimentos: MovimentoDaConta[];
  notas_licitacao: NotaDeLicitacao[]; empenhos: EmpenhoDoFluxo[]; ops: OpDoFluxo[];
  /** 26/12/2026, "Ver saldos e extratos": falso = o banco não mandou saldo, extrato nem movimento de conta (ausente = o banco ainda não diz, vale como antes) */
  verSaldos?: boolean;
};

type Bruto = Record<string, unknown>;
const ehObjeto = (v: unknown): v is Bruto => !!v && typeof v === 'object' && !Array.isArray(v);
const texto = (v: unknown): string | null => (v == null || v === '' ? null : String(v));
const numero = (v: unknown): number | null => { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
const dia = (v: unknown): string | null => { const m = /^(\d{4}-\d{2}-\d{2})/.exec(String(v ?? '')); return m ? m[1] : null; };
const lista = <T>(v: unknown, ler: (x: Bruto) => T | null): T[] | null => {
  if (!Array.isArray(v)) return null;
  const saida: T[] = [];
  for (const x of v) { const y = ehObjeto(x) ? ler(x) : null; if (!y) return null; saida.push(y); }
  return saida;
};

/** A resposta inteira conferida. Fora do formato = nulo (a tela diz que não leu), nunca "nada a pagar nem a receber". */
export function lerFluxo(b: unknown): FluxoLido | null {
  if (!ehObjeto(b) || !dia(b.hoje) || !ehObjeto(b.config) || numero(b.config.prazo_padrao_dias) == null) return null;
  const contas = lista<ContaDoFluxo>(b.contas, c => (texto(c.id) ? { id: String(c.id), empresa: String(c.empresa ?? ''), apelido: String(c.apelido ?? ''), ativo: c.ativo !== false } : null));
  const saldos = lista<SaldoInformado>(b.saldos, s => (texto(s.conta_id) && dia(s.dia) && numero(s.saldo) != null
    ? { conta_id: String(s.conta_id), dia: dia(s.dia) as string, saldo: numero(s.saldo) as number, observacao: texto(s.observacao), por: texto(s.por) } : null));
  const extratos = lista<SaldoDoExtrato>(b.extratos, s => (texto(s.conta_id) && dia(s.dia) && numero(s.saldo) != null
    ? { conta_id: String(s.conta_id), dia: dia(s.dia) as string, saldo: numero(s.saldo) as number } : null));
  const movimentos = lista<MovimentoDaConta>(b.movimentos, m => (texto(m.conta_id) && dia(m.dia) && numero(m.valor) != null
    ? { conta_id: String(m.conta_id), dia: dia(m.dia) as string, valor: numero(m.valor) as number } : null));
  const notas = lista<NotaDeLicitacao>(b.notas_licitacao, n => (texto(n.id) && dia(n.emissao)
    ? { id: String(n.id), empresa: String(n.empresa ?? ''), numero: String(n.numero ?? ''), emissao: dia(n.emissao) as string, previsto: dia(n.previsto), valor: numero(n.valor),
        numero_ne: String(n.numero_ne ?? ''), instrumento_id: String(n.instrumento_id ?? ''), instrumento: String(n.instrumento ?? ''), orgao: texto(n.orgao) } : null));
  const empenhos = lista<EmpenhoDoFluxo>(b.empenhos, e => (texto(e.id)
    ? { id: String(e.id), empresa: String(e.empresa ?? ''), numero_ne: String(e.numero_ne ?? ''), orgao: texto(e.orgao), instrumento_id: String(e.instrumento_id ?? ''),
        instrumento: String(e.instrumento ?? ''), data_limite: dia(e.data_limite), falta: numero(e.falta), sem_preco: numero(e.sem_preco) ?? 0, licitacao_com_op: e.licitacao_com_op === true } : null));
  const ops = lista<OpDoFluxo>(b.ops, o => (texto(o.id) && texto(o.opl) && Array.isArray(o.notas)
    ? { id: String(o.id), opl: String(o.opl), status_geral: String(o.status_geral ?? ''), fluxo_entrega: texto(o.fluxo_entrega), tipo_projeto: texto(o.tipo_projeto),
        data_prevista_entrega: dia(o.data_prevista_entrega), data_emissao_nf: dia(o.data_emissao_nf), empresa: String(o.empresa ?? ''), cliente_nome: String(o.cliente_nome ?? ''),
        cliente_doc: String(o.cliente_doc ?? ''), entre_empresas: o.entre_empresas === true, valor_total: numero(o.valor_total), valor_mao_de_obra: numero(o.valor_mao_de_obra),
        frete_cobrado: numero(o.frete_cobrado), notas: o.notas.filter(ehObjeto).map(n => ({ num: numero(n.num) ?? 0, servico: n.servico === true, coberta: n.coberta === true })) } : null));
  if (!contas || !saldos || !extratos || !movimentos || !notas || !empenhos || !ops) return null;
  return { hoje: dia(b.hoje) as string, inicio: dia(b.inicio) || INICIO_DO_FLUXO, prazoPadrao: numero(b.config.prazo_padrao_dias) as number, prazoMudadoPor: texto(b.config.atualizado_por),
    contas, saldos, extratos, movimentos, notas_licitacao: notas, empenhos, ops, verSaldos: b.ver_saldos !== false };
}

// ── Datas (texto AAAA-MM-DD, nunca o fuso do computador) ──────────────────────────────────
const emUtc = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
export const somarDias = (d: string, n: number): string => new Date(emUtc(d) + n * 86400000).toISOString().slice(0, 10);
export const diasEntre = (de: string, ate: string): number => Math.round((emUtc(ate) - emUtc(de)) / 86400000);
const mesDe = (d: string) => d.slice(0, 7) + '-01';
const mesSeguinte = (m: string) => { const a = Number(m.slice(0, 4)), x = Number(m.slice(5, 7)); return x === 12 ? `${a + 1}-01-01` : `${a}-${String(x + 1).padStart(2, '0')}-01`; };
const ultimoDiaDoMes = (m: string) => somarDias(mesSeguinte(m), -1);
const diaDoMes = (m: string, d: number) => { const u = Number(ultimoDiaDoMes(m).slice(8, 10)); return `${m.slice(0, 8)}${String(Math.min(d, u)).padStart(2, '0')}`; };

// ── Os movimentos ─────────────────────────────────────────────────────────────────────────
export type Fonte = 'pagar' | 'cartao' | 'compras' | 'fixas' | 'receber' | 'licitacao' | 'ops' | 'sem_xml' | 'empenhos' | 'folha';
export const ROTULO_DA_FONTE: Record<Fonte, string> = {
  pagar: 'Conta a pagar', cartao: 'Cartão', compras: 'Pedido sem nota', fixas: 'Conta fixa', receber: 'Conta a receber', licitacao: 'Nota de licitação',
  ops: 'Venda sem nota', sem_xml: 'Nota sem XML', empenhos: 'Empenho sem nota', folha: 'Folha (CLT)',
};
export type Fora = 'vencido' | 'atrasado' | 'sem_data' | 'sem_empresa' | 'sem_valor' | 'tem_op';
export const ROTULO_DO_FORA: Record<Fora, string> = {
  vencido: 'Vencido e não baixado', atrasado: 'Entrega ou prazo já passou', sem_data: 'Sem data', sem_empresa: 'Sem empresa', sem_valor: 'Sem valor', tem_op: 'Já contado pela OP',
};
export type Atalho = { tipo: 'titulo'; numero: string } | { tipo: 'previsao' } | { tipo: 'receber' } | { tipo: 'cartoes' } | { tipo: 'fixas' } | { tipo: 'op'; opl: string } | { tipo: 'contrato'; id: string };
export type Movimento = {
  chave: string; fonte: Fonte; certeza: 'lancado' | 'previsto'; dia: string | null; centavos: number; empresa: string; entreEmpresas: boolean;
  nome: string; detalhe: string; fora: Fora | null; abrir: Atalho | null;
  /** Conta a pagar vencida que entra na conta de hoje: o vencimento de verdade. */
  vencidaEm?: string | null;
};

const foraPelaData = (d: string | null, hoje: string, quandoPassou: Fora = 'vencido'): Fora | null => (!d ? 'sem_data' : d < hoje ? quandoPassou : null);
/** O lançado a pagar: vencido sai hoje, e guarda o vencimento de verdade. */
const aPagar = (d: string | null, hoje: string): { dia: string | null; fora: Fora | null; vencidaEm: string | null } =>
  (!d ? { dia: null, fora: 'sem_data', vencidaEm: null } : d < hoje ? { dia: hoje, fora: null, vencidaEm: d } : { dia: d, fora: null, vencidaEm: null });

/** Contas a pagar em aberto: no dia programado ou, sem programação, no vencimento. A fatura fechada do cartão já é um título. */
export function movimentosDoPagar(titulos: readonly Titulo[], hoje: string): Movimento[] {
  return titulos.filter(t => t.situacao === 'aberto' && !t.antes_do_inicio).map(t => {
    const d = t.programado_para || t.vencimento;
    const marcas = [t.aprovado_em ? 'aprovado' : t.programado_para ? 'programado' : '', t.vencimento_a_confirmar ? 'vencimento a confirmar' : '', t.valor_a_confirmar ? 'valor a confirmar' : ''].filter(Boolean);
    return {
      chave: `pagar:${t.id}`, fonte: t.origem === 'cartao_fatura' ? 'cartao' as const : 'pagar' as const, certeza: 'lancado' as const, centavos: -centavos(t.valor), ...aPagar(d, hoje),
      empresa: t.empresa, entreEmpresas: t.entre_empresas, nome: t.credor_nome, detalhe: [`${t.numero} · ${textoDaParcela(t)}`, ...marcas].join(' · '),
      abrir: { tipo: 'titulo' as const, numero: t.numero },
    };
  });
}

/** Contas a receber em aberto (a antecipada já entrou no dia da antecipação e fica fora). */
export function movimentosDoReceber(contas: readonly ContaReceber[], hoje: string): Movimento[] {
  return contas.filter(t => t.situacao === 'aberto' && !t.antes_do_inicio && t.onde !== 'antecipado' && saldoEmCentavos(t) > 0).map(t => {
    const marcas = [t.vencimento_a_confirmar ? 'vencimento a confirmar' : '', t.valor_a_confirmar ? 'valor a confirmar' : '', t.orgao && !t.aceite_dia ? 'órgão sem aceite' : ''].filter(Boolean);
    return {
      chave: `receber:${t.id}`, fonte: 'receber' as const, certeza: 'lancado' as const, dia: t.vencimento, centavos: saldoEmCentavos(t), empresa: t.empresa,
      entreEmpresas: t.entre_empresas, nome: t.cliente_nome, detalhe: [`${t.numero} · ${textoDaNota(t)}`, ...marcas].join(' · '), fora: foraPelaData(t.vencimento, hoje), abrir: { tipo: 'receber' as const },
    };
  });
}

/** As faturas ainda abertas (a fechada já virou conta a pagar). A que venceria antes do início fica de fora. */
export function movimentosDosCartoes(lancamentos: readonly LancamentoDoCartao[], cartoes: readonly Cartao[], faturasFechadas: ReadonlyMap<string, TituloDaFatura>, hoje: string): Movimento[] {
  const porFatura = new Map<string, { cartao: Cartao; mes: string; vencimento: string; total: number; linhas: number; semValor: number }>();
  for (const l of lancamentos) {
    const c = cartoes.find(x => x.id === l.cartao_id);
    if (!c) continue;
    for (const p of l.faturas) {
      const chave = chaveDaFatura(c.id, p.fatura_mes);
      if (faturasFechadas.has(chave) || p.vencimento < INICIO_DO_FLUXO) continue;
      const f = porFatura.get(chave) || { cartao: c, mes: p.fatura_mes, vencimento: p.vencimento, total: 0, linhas: 0, semValor: 0 };
      const v = l.parcelas_valores[p.n - 1];
      if (v == null) f.semValor += 1; else f.total += centavos(v);
      f.linhas += 1;
      porFatura.set(chave, f);
    }
  }
  const saida: Movimento[] = [];
  for (const [chave, f] of porFatura) {
    if (f.total <= 0 && !f.semValor) continue;   // só estornos: o crédito fica no cartão
    saida.push({
      chave: `fatura:${chave}`, fonte: 'cartao', certeza: 'lancado', centavos: -f.total, empresa: f.cartao.empresa, entreEmpresas: false,
      nome: `Cartão ${f.cartao.apelido}`, detalhe: `Fatura de ${nomeDoMes(f.mes)} (ainda aberta) · ${f.linhas} lançamento${f.linhas === 1 ? '' : 's'}${f.semValor ? ` · ${f.semValor} sem valor` : ''}`,
      ...(f.semValor ? { dia: f.vencimento, fora: 'sem_valor' as const, vencidaEm: null } : aPagar(f.vencimento, hoje)), abrir: { tipo: 'cartoes' },
    });
  }
  return saida;
}

/** Os pedidos de compra ainda sem nota (a previsão que já existe nas contas a pagar); o dispensado sai. */
export function movimentosDasCompras(previsoes: readonly Previsao[], hoje: string): Movimento[] {
  const saida: Movimento[] = [];
  for (const p of previsoes) {
    if (p.dispensa) continue;
    const d = desenhoDaPrevisao(p);
    const base = { fonte: 'compras' as const, certeza: 'previsto' as const, empresa: p.empresa || '', entreEmpresas: false, nome: p.fornecedor, abrir: { tipo: 'previsao' as const } };
    const nome = p.numero_pedido || 'pedido sem número';
    if (d.semValor) { saida.push({ ...base, chave: `compra:${p.pedido_id}:${p.cotacao_id}`, dia: d.base, centavos: 0, detalhe: nome, fora: 'sem_valor' }); continue; }
    for (const x of d.parcelas) {
      if (!x.centavos) continue;
      saida.push({ ...base, chave: `compra:${p.pedido_id}:${p.cotacao_id}:${x.n}`, dia: x.dia, centavos: -x.centavos,
        detalhe: x.de > 1 ? `${nome} · parcela ${x.n} de ${x.de}` : nome, fora: foraPelaData(x.dia, hoje) });
    }
  }
  return saida;
}

/** As contas fixas dos meses seguintes (a do mês atual já é um título, ou a linha do cartão). Repete a conta do gerador do banco (financeiro_contas_fixas_gerar). */
export function movimentosDasContasFixas(
  contas: readonly ContaFixa[], titulos: readonly Titulo[], lancamentos: readonly LancamentoDoCartao[], cartoes: readonly Cartao[],
  faturasFechadas: ReadonlyMap<string, TituloDaFatura>, hoje: string, ate: string,
): Movimento[] {
  const saida: Movimento[] = [];
  const atual = mesDe(hoje);
  for (const c of contas.filter(x => x.ativo)) {
    const doTitulo = titulos.filter(t => t.conta_fixa_id === c.id);
    const confirmados = doTitulo.filter(t => t.situacao !== 'cancelado' && !t.valor_a_confirmar && t.competencia).sort((a, b) => String(b.competencia).localeCompare(String(a.competencia)));
    const valor = c.valor_muda ? (c.cartao_id ? c.ultimo_cartao?.valor ?? c.valor : confirmados[0]?.valor ?? c.valor) : c.valor;
    for (let m = atual; m <= mesDe(ate); m = mesSeguinte(m)) {
      if (c.inicio > m || (c.fim && c.fim < m)) continue;
      const cobranca = diaDoMes(m, c.dia_vencimento);
      if (cobranca < INICIO_DO_FLUXO) continue;
      const base = { fonte: 'fixas' as const, certeza: 'previsto' as const, entreEmpresas: false, nome: c.credor_nome || c.descricao, abrir: { tipo: 'fixas' as const } };
      const detalhe = `${c.numero} · ${c.descricao} · ${m.slice(5, 7)}/${m.slice(0, 4)}${c.valor_muda ? ' · valor muda' : ''}`;
      if (c.cartao_id) {
        const k = cartoes.find(x => x.id === c.cartao_id && x.ativo);
        if (!k || cobranca <= hoje || lancamentos.some(l => l.conta_fixa_id === c.id && mesDe(l.dia_compra) === m)) continue;
        const p = parcelasDaCompra(cobranca, k.dia_fechamento, k.dia_vencimento, 1)[0];
        if (!p || faturasFechadas.has(chaveDaFatura(k.id, p.fatura_mes))) continue;
        saida.push({ ...base, chave: `fixa:${c.id}:${m}`, dia: p.vencimento, centavos: -centavos(valor), empresa: k.empresa, detalhe: `${detalhe} · no cartão`, fora: foraPelaData(p.vencimento, hoje) });
      } else {
        if (m === atual || doTitulo.some(t => t.competencia && mesDe(t.competencia) === m)) continue;
        saida.push({ ...base, chave: `fixa:${c.id}:${m}`, dia: cobranca, centavos: -centavos(valor), empresa: c.empresa, detalhe, fora: foraPelaData(cobranca, hoje) });
      }
    }
  }
  return saida;
}

/** Notas de Contratos e Atas ainda não pagas e que não estão nas contas a receber. */
export function movimentosDaLicitacao(notas: readonly NotaDeLicitacao[], prazoPadrao: number, hoje: string): Movimento[] {
  return notas.map(n => {
    const d = n.previsto || somarDias(n.emissao, prazoPadrao);
    return {
      chave: `nota:${n.id}`, fonte: 'licitacao' as const, certeza: 'lancado' as const, dia: d, centavos: n.valor == null ? 0 : centavos(n.valor), empresa: n.empresa, entreEmpresas: false,
      nome: n.orgao || 'Órgão', detalhe: `Nota ${n.numero} · NE ${n.numero_ne}${n.previsto ? '' : ` · sem data prevista (${prazoPadrao} dias da emissão)`}`,
      fora: n.valor == null ? 'sem_valor' as const : foraPelaData(d, hoje), abrir: { tipo: 'contrato' as const, id: n.instrumento_id },
    };
  });
}

/** Quanto vale UMA unidade: o valor do lote vem repetido em cada OP e é dividido (a mesma regra da comissão); o frete é de cada unidade. */
export function valorDaUnidade(o: OpDoFluxo, divisor: Readonly<Record<string, number>>): number | null {
  const semFrete = valorSemFrete(o);
  if (semFrete == null) return null;
  const n = divisor[baseOplDe(o.opl)] || 1;
  return semFrete / n + Number(o.frete_cobrado || 0);
}

/** As vendas: sem nota (pela entrega + prazo) e com nota sem o XML (pela nota + prazo). Garantia não vira dinheiro. */
export function movimentosDasVendas(ops: readonly OpDoFluxo[], divisor: Readonly<Record<string, number>>, prazos: readonly PrazoDoCliente[], prazoPadrao: number, hoje: string): Movimento[] {
  const porDoc = new Map(prazos.map(p => [p.documento, p.prazo_dias]));
  const saida: Movimento[] = [];
  for (const o of ops) {
    if (o.status_geral === 'Cancelado' || o.tipo_projeto === 'Garantia') continue;
    const semNota = !o.data_emissao_nf && o.status_geral !== 'Faturado';
    const comNota = !!o.data_emissao_nf && o.data_emissao_nf >= INICIO_DO_FLUXO;
    if (!semNota && !comNota) continue;
    const faltam = o.notas.filter(n => !n.coberta).length;
    if (comNota && o.notas.length && !faltam) continue;
    const doCliente = porDoc.get(o.cliente_doc);
    const prazo = doCliente ?? prazoPadrao;
    const textoDoPrazo = `prazo de ${prazo} dias (${doCliente != null ? 'do cliente' : 'padrão'})`;
    let valor = valorDaUnidade(o, divisor);
    if (valor != null && comNota && o.notas.length) valor = (valor * faltam) / o.notas.length;
    const semValor = valor == null || valor <= 0;
    const base = semNota ? o.data_prevista_entrega : o.data_emissao_nf;
    const quando = base ? somarDias(base, prazo) : null;
    // sem nota, o que decide é a ENTREGA (passou = atrasada, mesmo que o prazo ainda não tenha vencido); com nota, o prazo de pagamento
    const fora: Fora | null = semValor ? 'sem_valor' : !base ? 'sem_data' : (semNota ? base < hoje : (quando as string) < hoje) ? 'atrasado' : null;
    saida.push({
      chave: `op:${o.id}`, fonte: semNota ? 'ops' : 'sem_xml', certeza: 'previsto', dia: fora === 'atrasado' ? base : quando, centavos: semValor ? 0 : centavos(valor as number), empresa: o.empresa,
      entreEmpresas: o.entre_empresas, nome: o.cliente_nome || 'Cliente', fora, abrir: { tipo: 'op', opl: o.opl },
      detalhe: semNota ? `OP ${o.opl} · entrega ${base ? dataBR(base) : 'sem data'} · ${textoDoPrazo}`
        : `OP ${o.opl} · nota de ${dataBR(base as string)}${o.notas.length ? ` (${o.notas.filter(n => !n.coberta).map(n => n.num).join(', ')})` : ''} · ${textoDoPrazo}`,
    });
  }
  return saida;
}

/** Os empenhos com saldo ainda sem nota: pela data limite de entrega + prazo. Licitação com OP já é contada pela OP. */
export function movimentosDosEmpenhos(empenhos: readonly EmpenhoDoFluxo[], prazoPadrao: number, hoje: string): Movimento[] {
  return empenhos.filter(e => e.falta == null || e.falta > 0).map(e => {
    const quando = e.data_limite ? somarDias(e.data_limite, prazoPadrao) : null;
    const semValor = e.falta == null;
    const fora: Fora | null = e.licitacao_com_op ? 'tem_op' : semValor ? 'sem_valor' : !e.data_limite ? 'sem_data' : e.data_limite < hoje ? 'atrasado' : null;
    return {
      chave: `empenho:${e.id}`, fonte: 'empenhos' as const, certeza: 'previsto' as const, dia: fora === 'atrasado' ? e.data_limite : quando, centavos: semValor ? 0 : centavos(e.falta as number), empresa: e.empresa,
      entreEmpresas: false, nome: e.orgao || 'Órgão', fora, abrir: { tipo: 'contrato' as const, id: e.instrumento_id },
      detalhe: `NE ${e.numero_ne} · ${e.instrumento} · entrega até ${e.data_limite ? dataBR(e.data_limite) : 'sem data'}${e.sem_preco ? ' · há item sem preço' : ''}`,
    };
  });
}

// ── A vista por empresa ───────────────────────────────────────────────────────────────────
export type Vista = { noSaldo: Movimento[]; fora: Movimento[]; entreEmpresas: Movimento[] };
/** Em "Todas", o que é entre as duas sai (dos dois lados). Com uma empresa, o que não diz empresa vira pendência, nunca soma nela. */
export function vistaDaEmpresa(movimentos: readonly Movimento[], filtro: FiltroDeEmpresa): Vista {
  const v: Vista = { noSaldo: [], fora: [], entreEmpresas: [] };
  for (const m of movimentos) {
    if (filtro === TODAS_AS_EMPRESAS) {
      if (m.entreEmpresas) v.entreEmpresas.push(m); else (m.fora ? v.fora : v.noSaldo).push(m);
      continue;
    }
    if (!m.empresa) { v.fora.push({ ...m, fora: 'sem_empresa' }); continue; }
    if (m.empresa !== filtro) continue;
    (m.fora ? v.fora : v.noSaldo).push(m);
  }
  return v;
}

// ── O saldo de partida ────────────────────────────────────────────────────────────────────
export type SaldoDaConta = { conta: ContaDoFluxo; origem: 'digitado' | 'extrato'; dia: string; informado: number; por: string | null; depois: number; centavos: number; velho: boolean };
export type Partida = { contas: SaldoDaConta[]; faltando: ContaDoFluxo[]; centavos: number | null };
/** Por conta: o mais NOVO entre o digitado e o extrato (no mesmo dia vale o digitado), mais o que o sistema registrou na conta depois desse dia. */
export function saldoDePartida(f: Pick<FluxoLido, 'contas' | 'saldos' | 'extratos' | 'movimentos' | 'hoje'>, filtro: FiltroDeEmpresa): Partida {
  const p: Partida = { contas: [], faltando: [], centavos: null };
  for (const conta of f.contas.filter(c => c.ativo && (filtro === TODAS_AS_EMPRESAS || c.empresa === filtro))) {
    const d = f.saldos.find(s => s.conta_id === conta.id);
    const e = f.extratos.find(s => s.conta_id === conta.id);
    const extrato = !!e && (!d || e.dia > d.dia);
    const base = extrato ? e : d;
    if (!base) { p.faltando.push(conta); continue; }
    const depois = f.movimentos.filter(m => m.conta_id === conta.id && m.dia > base.dia && m.dia <= f.hoje).reduce((s, m) => s + centavos(m.valor), 0);
    p.contas.push({ conta, origem: extrato ? 'extrato' : 'digitado', dia: base.dia, informado: centavos(base.saldo), por: extrato ? null : (d as SaldoInformado).por, depois,
      centavos: centavos(base.saldo) + depois, velho: diasEntre(base.dia, f.hoje) > DIAS_PARA_O_SALDO_FICAR_VELHO });
  }
  if (p.contas.length) p.centavos = p.contas.reduce((s, c) => s + c.centavos, 0);
  return p;
}

// ── Os períodos ───────────────────────────────────────────────────────────────────────────
export type Visao = 'dia' | 'semana' | 'mes';
export const VISOES: { id: Visao; rotulo: string }[] = [{ id: 'dia', rotulo: 'Por dia (30 dias)' }, { id: 'semana', rotulo: 'Por semana (13 semanas)' }, { id: 'mes', rotulo: 'Por mês (6 meses)' }];
export const visaoValida = (v: string): v is Visao => VISOES.some(x => x.id === v);
export type Periodo = { de: string; ate: string; rotulo: string };
const curto = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
export function periodos(visao: Visao, hoje: string): Periodo[] {
  if (visao === 'dia') return Array.from({ length: 31 }, (_, i) => { const d = somarDias(hoje, i); return { de: d, ate: d, rotulo: curto(d) }; });
  if (visao === 'semana') {
    const domingo = somarDias(hoje, (7 - new Date(emUtc(hoje)).getUTCDay()) % 7);
    const saida: Periodo[] = [{ de: hoje, ate: domingo, rotulo: `${curto(hoje)} a ${curto(domingo)}` }];
    for (let i = 1; i < 13; i++) { const de = somarDias(domingo, 7 * (i - 1) + 1), ate = somarDias(de, 6); saida.push({ de, ate, rotulo: `${curto(de)} a ${curto(ate)}` }); }
    return saida;
  }
  const nomes = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const saida: Periodo[] = [];
  for (let m = mesDe(hoje), i = 0; i < 6; i++, m = mesSeguinte(m)) saida.push({ de: i ? m : hoje, ate: ultimoDiaDoMes(m), rotulo: `${nomes[Number(m.slice(5, 7)) - 1]}/${m.slice(0, 4)}` });
  return saida;
}
/** Até onde a tela olha: o fim do maior período (6 meses), para as contas fixas futuras cobrirem qualquer visão. */
export const horizonte = (hoje: string): string => periodos('mes', hoje)[5].ate;

export type LinhaDoPeriodo = Periodo & {
  entradasLancadas: number; entradasPrevistas: number; saidasLancadas: number; saidasPrevistas: number;
  saldoLancado: number | null; saldoComPrevistas: number | null; movimentos: Movimento[];
};
export type Tabela = { linhas: LinhaDoPeriodo[]; depois: { entradas: number; saidas: number; qtd: number } };
export function tabelaDoFluxo(noSaldo: readonly Movimento[], partida: number | null, ps: readonly Periodo[]): Tabela {
  let lanc = partida, tudo = partida;
  const linhas = ps.map(p => {
    const doPeriodo = noSaldo.filter(m => m.dia && m.dia >= p.de && m.dia <= p.ate).sort((a, b) => String(a.dia).localeCompare(String(b.dia)) || a.centavos - b.centavos);
    const soma = (ok: (m: Movimento) => boolean) => doPeriodo.filter(ok).reduce((s, m) => s + m.centavos, 0);
    const l: LinhaDoPeriodo = {
      ...p, movimentos: doPeriodo,
      entradasLancadas: soma(m => m.centavos > 0 && m.certeza === 'lancado'), entradasPrevistas: soma(m => m.centavos > 0 && m.certeza === 'previsto'),
      saidasLancadas: soma(m => m.centavos < 0 && m.certeza === 'lancado'), saidasPrevistas: soma(m => m.centavos < 0 && m.certeza === 'previsto'),
      saldoLancado: null, saldoComPrevistas: null,
    };
    if (lanc != null) lanc += l.entradasLancadas + l.saidasLancadas;
    if (tudo != null) tudo += l.entradasLancadas + l.saidasLancadas + l.entradasPrevistas + l.saidasPrevistas;
    l.saldoLancado = lanc; l.saldoComPrevistas = tudo;
    return l;
  });
  const fim = ps.length ? ps[ps.length - 1].ate : '';
  const alem = noSaldo.filter(m => m.dia && m.dia > fim);
  return { linhas, depois: { entradas: alem.filter(m => m.centavos > 0).reduce((s, m) => s + m.centavos, 0), saidas: alem.filter(m => m.centavos < 0).reduce((s, m) => s + m.centavos, 0), qtd: alem.length } };
}

/** O primeiro dia em que o saldo fica negativo (olhando dia a dia, seja qual for a visão). Nulo = não fica, ou não há saldo de partida. */
export function primeiroDiaNegativo(noSaldo: readonly Movimento[], partida: number | null, hoje: string, ate: string, comPrevistas: boolean): { dia: string; saldo: number } | null {
  if (partida == null) return null;
  const porDia = new Map<string, number>();
  for (const m of noSaldo) if (m.dia && (comPrevistas || m.certeza === 'lancado')) porDia.set(m.dia, (porDia.get(m.dia) || 0) + m.centavos);
  let s = partida;
  for (let d = hoje; d <= ate; d = somarDias(d, 1)) { s += porDia.get(d) || 0; if (s < 0) return { dia: d, saldo: s }; }
  return null;
}

/** O que está fora do saldo, agrupado pelo motivo, com o total a pagar e a receber de cada grupo. */
export type GrupoFora = { fora: Fora; movimentos: Movimento[]; entradas: number; saidas: number };
const ORDEM_DO_FORA: Fora[] = ['vencido', 'atrasado', 'sem_data', 'sem_empresa', 'sem_valor', 'tem_op'];
export function gruposFora(fora: readonly Movimento[]): GrupoFora[] {
  return ORDEM_DO_FORA.map(f => {
    const ms = fora.filter(m => m.fora === f).sort((a, b) => String(a.dia || '').localeCompare(String(b.dia || '')) || a.nome.localeCompare(b.nome));
    return { fora: f, movimentos: ms, entradas: ms.filter(m => m.centavos > 0).reduce((s, m) => s + m.centavos, 0), saidas: ms.filter(m => m.centavos < 0).reduce((s, m) => s + m.centavos, 0) };
  }).filter(g => g.movimentos.length);
}

/** O custo das antecipações: o que o banco descontou, pelo dia da antecipação. */
export function custoDasAntecipacoes(contas: readonly ContaReceber[], hoje: string, filtro: FiltroDeEmpresa): { mes: number; ano: number } {
  let mes = 0, ano = 0;
  const desde = somarDias(hoje, -365);
  for (const t of contas) {
    if (t.onde !== 'antecipado' || t.situacao === 'cancelado' || !t.antecipado_em || t.antecipacao_taxa == null) continue;
    if (filtro !== TODAS_AS_EMPRESAS && t.empresa !== filtro) continue;
    if (mesDe(t.antecipado_em) === mesDe(hoje)) mes += centavos(t.antecipacao_taxa);
    if (t.antecipado_em > desde) ano += centavos(t.antecipacao_taxa);
  }
  return { mes, ano };
}

// ── O saldo digitado ──────────────────────────────────────────────────────────────────────
export function erroDoSaldo(contaId: string, dia_: string, valor: string, hoje: string): string {
  if (!contaId) return 'Escolha a conta bancária.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia_) || dia_ > hoje) return 'Informe o dia do saldo (até hoje).';
  if (String(valor).trim() === '' || !Number.isFinite(Number(valor))) return 'Informe o saldo (zero também vale).';
  return '';
}
export function erroDoPrazoPadrao(dias: string): string {
  const n = Number(dias);
  return String(dias).trim() !== '' && Number.isInteger(n) && n >= 0 && n <= 365 ? '' : 'Informe o prazo em dias, de 0 a 365.';
}

// ── A folha (CLT) na previsão (26/12/2026): o banco só manda o total por empresa e o dia, e só a quem tem o Financeiro, "Ver valores" e o RH ──
export type PagamentoDaFolha = { dia: string; empresa: string; total: number; pessoas: number; mes: string };
export type FolhaLida = { pode: true; diaUtil: number; encargos: number | null; mudadoPor: string | null; semSalario: number; pessoas: number; pagamentos: PagamentoDaFolha[] } | { pode: false };

/** Resposta fora do formato = nulo (a tela diz que não leu), nunca "sem folha". */
export function lerFolha(b: unknown): FolhaLida | null {
  if (!ehObjeto(b)) return null;
  if (b.pode === false) return { pode: false };
  if (b.pode !== true || !Array.isArray(b.pagamentos) || numero(b.dia_util) == null) return null;
  const pagamentos: PagamentoDaFolha[] = [];
  for (const x of b.pagamentos) {
    if (!ehObjeto(x) || !dia(x.dia) || numero(x.total) == null) return null;
    pagamentos.push({ dia: dia(x.dia) as string, empresa: String(x.empresa ?? ''), total: numero(x.total) as number, pessoas: numero(x.pessoas) ?? 0, mes: String(x.mes ?? '') });
  }
  return { pode: true, diaUtil: numero(b.dia_util) as number, encargos: numero(b.encargos_pct), mudadoPor: texto(b.atualizado_por), semSalario: numero(b.sem_salario) ?? 0, pessoas: numero(b.pessoas) ?? 0, pagamentos };
}

/** Uma saída prevista por empresa e por pagamento. A pessoa sem salário na ficha não entra (a tela avisa quantas). */
export function movimentosDaFolha(f: FolhaLida | null): Movimento[] {
  if (!f || !f.pode) return [];
  return f.pagamentos.filter(x => x.total > 0).map(x => ({
    chave: `folha:${x.dia}:${x.empresa || 'sem'}`, fonte: 'folha' as const, certeza: 'previsto' as const, dia: x.dia, centavos: -centavos(x.total), empresa: x.empresa, entreEmpresas: false,
    nome: 'Folha (CLT)', detalhe: `salários de ${x.mes.slice(5, 7)}/${x.mes.slice(0, 4)} · ${x.pessoas} pessoa(s)${f.encargos == null ? ' · sem encargos' : ` · com ${String(f.encargos).replace('.', ',')}% de encargos`}`,
    fora: null, abrir: null,
  }));
}
