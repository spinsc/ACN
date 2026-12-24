// As regras PURAS do fluxo de caixa previsto (R4, 24/12/2026; plano local MODULO_FISCAL/PLANO_FLUXO_DE_CAIXA.md). Sem acesso ao banco: os testes rodam direto no Node.
// Decisões do Matheus Spinelli (janela, 24/12/2026): saldo de partida = o do último extrato ou o informado à mão, o mais novo; entram contas a pagar, a receber, fixas e, à parte,
// a previsão dos pedidos sem nota; a pagar vencida sai HOJE, a receber vencida fica à parte e não soma; vê o Financeiro com "Ver valores" e o Admin.
// Suposições minhas, a confirmar: fatura de cartão aberta entra no vencimento; a conta fixa dos meses que ainda não têm título entra como estimativa; a antecipada não entra
// (o dinheiro já está no saldo); com "Todas", o que é entre ACN e DETECH não soma.
import { centavos } from './ContasAPagar';
import type { Titulo } from './ContasAPagar';
import { saldoEmCentavos, type ContaReceber } from './ContasAReceber';
import { desenhoDaPrevisao, type Previsao } from './PrevisaoDePagamento';
import { chaveDaFatura, faturasDoMes, mesesComFatura, nomeDoCartao, parcelasDaCompra, type Cartao, type LancamentoDoCartao } from './CartoesRegras';
import { INICIO_DAS_CONTAS_AVULSAS, somarMeses, valorMensalDaConta, vencimentoNoMes, type ContaFixa } from './ContasAPagarAvulso';
import { codigoDaEmpresa, TODAS_AS_EMPRESAS, type FiltroDeEmpresa } from './Empresas';

export type OrigemDoMovimento = 'pagar' | 'receber' | 'pedido' | 'cartao' | 'fixa';
export const ROTULO_DA_ORIGEM: Record<OrigemDoMovimento, string> = {
  pagar: 'Conta a pagar', receber: 'Conta a receber', pedido: 'Pedido sem nota', cartao: 'Fatura aberta', fixa: 'Conta fixa (estimada)',
};
export type Movimento = {
  /** O dia em que entra no fluxo (a vencida a pagar entra hoje). Vazio = sem data. */
  dia: string;
  /** O vencimento de verdade, quando é diferente do dia do fluxo. */
  vencimento: string;
  centavos: number; sentido: 'entra' | 'sai'; origem: OrigemDoMovimento;
  chave: string; quem: string; descricao: string; empresa: string; entreEmpresas: boolean; vencida: boolean; aConfirmar: boolean;
};
export type Levantamento = {
  /** O que entra na conta do saldo. */
  movimentos: Movimento[];
  /** A receber já vencido: mostrado em vermelho, não soma. */
  vencidasAReceber: Movimento[];
  /** Sem data ou sem valor: não dá para pôr no fluxo. */
  semData: Movimento[];
  semValor: number;
};
export type Fontes = {
  titulos: Titulo[]; receber: ContaReceber[]; previsoes: Previsao[]; cartoes: Cartao[]; lancamentos: LancamentoDoCartao[];
  /** Chaves das faturas já fechadas (viraram título a pagar). */
  faturasFechadas: ReadonlySet<string>; fixas: ContaFixa[];
};

export const somarDias = (dia: string, n: number): string => new Date(Date.parse(`${dia}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

/** Tudo o que se espera pagar e receber, até `ate` (inclusive). */
export function levantar(f: Fontes, hoje: string, ate: string): Levantamento {
  const r: Levantamento = { movimentos: [], vencidasAReceber: [], semData: [], semValor: 0 };
  type Entrada = Omit<Movimento, 'dia' | 'vencimento' | 'vencida' | 'aConfirmar' | 'entreEmpresas'> & { aConfirmar?: boolean; entreEmpresas?: boolean };
  const por = (m: Entrada, vencimento: string | null) => {
    const base = { ...m, entreEmpresas: !!m.entreEmpresas, aConfirmar: !!m.aConfirmar, vencimento: vencimento || '', vencida: !!vencimento && vencimento < hoje };
    if (!vencimento) { r.semData.push({ ...base, dia: '' }); return; }
    if (base.vencida && m.sentido === 'entra') { r.vencidasAReceber.push({ ...base, dia: vencimento }); return; }
    const dia = base.vencida ? hoje : vencimento;
    if (dia <= ate) r.movimentos.push({ ...base, dia });
  };

  for (const t of f.titulos) {
    if (t.situacao !== 'aberto' || t.antes_do_inicio) continue;
    por({ chave: `t:${t.id}`, origem: 'pagar', sentido: 'sai', centavos: centavos(t.valor), quem: t.credor_nome, descricao: `${t.numero}${t.descricao ? ' · ' + t.descricao : ''}`,
      empresa: t.empresa, entreEmpresas: t.entre_empresas, aConfirmar: t.vencimento_a_confirmar || t.valor_a_confirmar }, t.programado_para || t.vencimento);
  }

  for (const t of f.receber) {
    if (t.situacao !== 'aberto' || t.antes_do_inicio || t.onde === 'antecipado') continue;
    const saldo = saldoEmCentavos(t);
    if (!saldo) continue;
    por({ chave: `r:${t.id}`, origem: 'receber', sentido: 'entra', centavos: saldo, quem: t.cliente_nome, descricao: t.numero, empresa: t.empresa, entreEmpresas: t.entre_empresas,
      aConfirmar: t.vencimento_a_confirmar || t.valor_a_confirmar }, t.vencimento);
  }

  for (const p of f.previsoes) {
    if (p.dispensa) continue;
    const d = desenhoDaPrevisao(p);
    if (d.semValor) { r.semValor++; continue; }
    for (const x of d.parcelas) {
      por({ chave: `p:${p.pedido_id}:${p.cotacao_id || ''}:${x.n}`, origem: 'pedido', sentido: 'sai', centavos: x.centavos, quem: p.fornecedor,
        descricao: `${p.numero_pedido || 'pedido'}${x.de > 1 ? ` · ${x.n} de ${x.de}` : ''}`, empresa: codigoDaEmpresa(p.empresa) || '' }, x.dia);
    }
  }

  const cartaoDe = new Map(f.cartoes.map(c => [c.id, c]));
  for (const mes of mesesComFatura(f.lancamentos, hoje)) {
    for (const fatura of faturasDoMes(f.lancamentos, mes)) {
      const c = cartaoDe.get(fatura.cartao_id);
      if (!c || f.faturasFechadas.has(chaveDaFatura(fatura.cartao_id, mes))) continue;
      r.semValor += fatura.semValor;
      const total = centavos(fatura.total);
      if (total <= 0) continue;
      por({ chave: `c:${fatura.cartao_id}:${mes}`, origem: 'cartao', sentido: 'sai', centavos: total, quem: nomeDoCartao(c), descricao: `Fatura de ${mes.slice(5, 7)}/${mes.slice(0, 4)}`, empresa: c.empresa }, fatura.vencimento);
    }
  }

  // a conta fixa dos meses que ainda não têm título (nem linha no cartão): estimativa pelo último valor
  const comTitulo = new Set(f.titulos.filter(t => t.conta_fixa_id && t.competencia).map(t => `${t.conta_fixa_id}|${t.competencia!.slice(0, 7)}`));
  const comLinha = new Set(f.lancamentos.filter(l => l.conta_fixa_id).map(l => `${l.conta_fixa_id}|${l.dia_compra.slice(0, 7)}`));
  for (const c of f.fixas) {
    if (!c.ativo) continue;
    const cartao = c.cartao_id ? cartaoDe.get(c.cartao_id) : null;
    if (c.cartao_id && (!cartao || !cartao.ativo)) continue;
    for (let mes = hoje.slice(0, 7) + '-01'; mes <= ate; mes = somarMeses(mes, 1)) {
      if (mes < c.inicio.slice(0, 7) + '-01' || (c.fim && mes > c.fim)) continue;
      const chave = `${c.id}|${mes.slice(0, 7)}`;
      const doCartao = !!cartao;
      if (doCartao ? comLinha.has(chave) || c.ultimo_cartao?.mes?.slice(0, 7) === mes.slice(0, 7) : comTitulo.has(chave)) continue;
      const cobranca = vencimentoNoMes(+mes.slice(0, 4), +mes.slice(5, 7), c.dia_vencimento);
      // o que já passou e não nasceu não é previsão (a tela das contas fixas avisa o que falta)
      if (cobranca < hoje || cobranca < INICIO_DAS_CONTAS_AVULSAS) continue;
      const vencimento = cartao ? parcelasDaCompra(cobranca, cartao.dia_fechamento, cartao.dia_vencimento, 1)[0]?.vencimento : cobranca;
      por({ chave: `f:${chave}`, origem: 'fixa', sentido: 'sai', centavos: centavos(valorMensalDaConta(c)), quem: c.credor_nome, descricao: `${c.numero} · ${c.descricao}${cartao ? ' (no cartão)' : ''}`,
        empresa: c.empresa, aConfirmar: c.valor_muda }, vencimento || null);
    }
  }
  const ordem = (a: Movimento, b: Movimento) => a.dia.localeCompare(b.dia) || a.sentido.localeCompare(b.sentido) || b.centavos - a.centavos;
  r.movimentos.sort(ordem); r.vencidasAReceber.sort(ordem);
  return r;
}

/** O filtro de empresa e a chave dos pedidos. Com "Todas", o que é entre as duas não soma; o que não diz empresa só aparece em "Todas". */
export function filtrar(l: Levantamento, empresa: FiltroDeEmpresa, comPedidos: boolean): Levantamento & { entreEmpresas: number } {
  let entreEmpresas = 0;
  const passa = (m: Movimento) => (comPedidos || m.origem !== 'pedido') && (empresa === TODAS_AS_EMPRESAS || m.empresa === empresa);
  const tirarEntre = (ms: Movimento[]) => ms.filter(passa).filter(m => { if (empresa === TODAS_AS_EMPRESAS && m.entreEmpresas) { entreEmpresas++; return false; } return true; });
  return { movimentos: tirarEntre(l.movimentos), vencidasAReceber: tirarEntre(l.vencidasAReceber), semData: tirarEntre(l.semData), semValor: l.semValor, entreEmpresas };
}

// ── Saldo de partida ──
export type SaldoDoExtrato = { conta_id: string; dia: string; saldo: number };
export type SaldoInformado = { id: string; conta_id: string; dia: string; saldo: number; criado_em: string; criado_por_nome: string | null };
export type SaldoDaConta = { centavos: number; dia: string; fonte: 'extrato' | 'informado'; por: string | null };

/** O mais novo pelo dia; no mesmo dia vale o informado à mão (o último informado). */
export function saldoDaConta(contaId: string, extratos: readonly SaldoDoExtrato[], informados: readonly SaldoInformado[]): SaldoDaConta | null {
  const inf = informados.filter(s => s.conta_id === contaId).sort((a, b) => b.dia.localeCompare(a.dia) || b.criado_em.localeCompare(a.criado_em))[0];
  const ext = extratos.filter(s => s.conta_id === contaId).sort((a, b) => b.dia.localeCompare(a.dia))[0];
  if (inf && (!ext || inf.dia >= ext.dia)) return { centavos: centavos(inf.saldo), dia: inf.dia, fonte: 'informado', por: inf.criado_por_nome };
  return ext ? { centavos: centavos(ext.saldo), dia: ext.dia, fonte: 'extrato', por: null } : null;
}

export type ContaDoFluxo = { id: string; empresa: string; apelido: string; ativo: boolean };
export type SaldoDePartida = {
  linhas: { conta: ContaDoFluxo; saldo: SaldoDaConta | null }[];
  /** A soma do que se sabe; nulo = nenhuma conta com saldo. */
  centavos: number | null;
  /** Só com o saldo de TODAS as contas a tela pode dizer que o saldo fica negativo. */
  completo: boolean;
};
export function saldoDePartida(contas: readonly ContaDoFluxo[], empresa: FiltroDeEmpresa, extratos: readonly SaldoDoExtrato[], informados: readonly SaldoInformado[]): SaldoDePartida {
  const linhas = contas.filter(c => c.ativo && (empresa === TODAS_AS_EMPRESAS || c.empresa === empresa)).map(conta => ({ conta, saldo: saldoDaConta(conta.id, extratos, informados) }));
  const com = linhas.filter(l => l.saldo);
  return { linhas, centavos: com.length ? com.reduce((s, l) => s + l.saldo!.centavos, 0) : null, completo: linhas.length > 0 && com.length === linhas.length };
}

/** Saldo mais velho que isto, a tela avisa: o que foi pago e recebido depois do dia dele não está descontado. */
export const DIAS_DE_SALDO_VELHO = 3;
export const saldoVelho = (dia: string, hoje: string): boolean => somarDias(dia, DIAS_DE_SALDO_VELHO) < hoje;

// ── A linha do tempo ──
export type Periodo = { de: string; ate: string; entra: number; sai: number; saldo: number | null; movimentos: Movimento[] };
export type Agrupar = 'dia' | 'semana';

/** A semana vai de segunda a domingo; a primeira começa hoje e a última termina no fim do horizonte. Por dia, só os dias que têm movimento (e hoje). */
export function periodos(movimentos: readonly Movimento[], hoje: string, ate: string, agrupar: Agrupar, partida: number | null): Periodo[] {
  const lista: Periodo[] = [];
  let saldo = partida;
  let de = hoje;
  while (de <= ate) {
    const diaDaSemana = new Date(`${de}T12:00:00Z`).getUTCDay();
    let fim = agrupar === 'dia' ? de : somarDias(de, (7 - diaDaSemana) % 7);
    if (fim > ate) fim = ate;
    const ms = movimentos.filter(m => m.dia >= de && m.dia <= fim);
    const entra = ms.filter(m => m.sentido === 'entra').reduce((s, m) => s + m.centavos, 0);
    const sai = ms.filter(m => m.sentido === 'sai').reduce((s, m) => s + m.centavos, 0);
    if (saldo != null) saldo += entra - sai;
    if (agrupar === 'semana' || ms.length || de === hoje) lista.push({ de, ate: fim, entra, sai, saldo, movimentos: ms });
    de = somarDias(fim, 1);
  }
  return lista;
}

/** O primeiro dia em que o saldo fica abaixo de zero (nulo = não fica, ou não há saldo de partida). */
export function primeiroDiaNegativo(movimentos: readonly Movimento[], hoje: string, ate: string, partida: number | null): { dia: string; centavos: number } | null {
  if (partida == null) return null;
  const p = periodos(movimentos, hoje, ate, 'dia', partida).find(x => x.saldo != null && x.saldo < 0);
  return p ? { dia: p.de, centavos: p.saldo! } : null;
}
