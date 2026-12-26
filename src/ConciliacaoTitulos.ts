// Conciliação com as contas a pagar e a receber (26/12/2026, decisões do Matheus Spinelli). Regras PURAS: montam os candidatos, escolhem a sugestão e fazem a conta da diferença.
// A baixa em si é do banco (`financeiro_conciliar`), que confere tudo de novo.
import { centavos } from './ContasAPagar';
import type { Titulo, PoderNasContas } from './ContasAPagar';
import { saldoEmCentavos } from './ContasAReceber';
import type { ContaReceber } from './ContasAReceber';

export type TipoDoCandidato = 'titulo' | 'receber';
export type CandidatoDoFinanceiro = {
  tipo: TipoDoCandidato; id: string; sentido: 1 | -1; valor: number; data: string | null; descricao: string;
  nome: string; doc: string | null; empresa: string;
  /** Já pago ou recebido: só liga o lançamento (e a conta bancária tem de ser a mesma). */
  quitado: boolean; conta_id: string | null;
  atualizado_em: string;
  /** Só das contas a pagar abertas. */
  aprovado?: boolean; travado?: boolean; aConfirmar?: boolean;
};
export type LancamentoDoExtrato = { valor: number; data: string; descricao: string | null; documento: string | null; conta_id: string | null };

const PALAVRAS_QUE_NAO_IDENTIFICAM = ['LTDA', 'EIRELI', 'EPP', 'COMERCIO', 'INDUSTRIA', 'SERVICOS', 'SERVICO', 'EQUIPAMENTOS', 'DISTRIBUIDORA', 'PRODUTOS', 'MATERIAIS', 'MATERIAL', 'BRASIL', 'PECAS', 'TRANSPORTES', 'TRANSPORTE', 'PAGAMENTO', 'BOLETO', 'TRANSFERENCIA', 'RECEBIMENTO', 'FORNECEDOR', 'CLIENTE', 'PIX', 'TED', 'DOC'];
const normalizar = (t: string | null | undefined): string => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
const digitos = (t: string | null | undefined): string => String(t || '').replace(/\D/g, '');

/** O histórico do banco cita quem é este registro? (uma palavra própria do nome, ou o CNPJ/CPF) */
export function nomeBate(l: Pick<LancamentoDoExtrato, 'descricao' | 'documento'>, c: Pick<CandidatoDoFinanceiro, 'nome' | 'doc'>): boolean {
  const texto = ` ${normalizar(l.descricao)} ${normalizar(l.documento)} `;
  const soDigitos = `${digitos(l.descricao)} ${digitos(l.documento)}`;
  const doc = digitos(c.doc);
  if (doc.length === 14 && (soDigitos.includes(doc) || soDigitos.includes(doc.slice(0, 8)))) return true;
  if (doc.length === 11 && soDigitos.includes(doc)) return true;
  return normalizar(c.nome).split(' ').some(p => p.length >= 4 && !PALAVRAS_QUE_NAO_IDENTIFICAM.includes(p) && texto.includes(` ${p} `));
}

/** Contas a pagar que podem casar com uma saída: as abertas (valor do título) e as pagas (valor que saiu, na conta que saiu). */
export function candidatosDosTitulos(titulos: readonly Titulo[]): CandidatoDoFinanceiro[] {
  return titulos.flatMap((t): CandidatoDoFinanceiro[] => {
    if (t.situacao === 'cancelado') return [];
    const quitado = t.situacao === 'pago';
    const valor = quitado ? t.valor_pago : t.valor;
    if (valor == null || !(valor > 0)) return [];
    return [{
      tipo: 'titulo', id: t.id, sentido: -1, valor, data: quitado ? t.pago_em : (t.programado_para || t.vencimento),
      descricao: `Conta a pagar ${t.numero} — ${t.credor_nome}${t.nota_numero ? ` · NF ${t.nota_numero}` : ''}`,
      nome: t.credor_nome, doc: t.credor_doc, empresa: t.empresa, quitado, conta_id: quitado ? t.pago_conta_id : null, atualizado_em: t.atualizado_em,
      aprovado: quitado || !!t.aprovado_em, travado: !quitado && t.travado, aConfirmar: !quitado && t.valor_a_confirmar,
    }];
  });
}

/** Contas a receber que podem casar com uma entrada: as abertas (o que falta) e cada recebimento já registrado. Antecipada ou reservada em borderô fica de fora. */
export function candidatosDoReceber(contas: readonly ContaReceber[]): CandidatoDoFinanceiro[] {
  return contas.flatMap((t): CandidatoDoFinanceiro[] => {
    if (t.situacao === 'cancelado' || t.onde === 'antecipado' || t.bordero_situacao === 'montado') return [];
    const base = {
      tipo: 'receber' as const, id: t.id, sentido: 1 as const, nome: t.cliente_nome, doc: t.cliente_doc, empresa: t.empresa, atualizado_em: t.atualizado_em,
      descricao: `Conta a receber ${t.numero} — ${t.cliente_nome}${t.nota_numero ? ` · NF ${t.nota_numero}` : ''}`,
    };
    const feitos = (t.baixas || []).filter(b => !b.estornada_em && b.recebido > 0)
      .map(b => ({ ...base, valor: b.recebido, data: b.dia, quitado: true, conta_id: b.conta_id }));
    if (t.situacao !== 'aberto') return feitos;
    const falta = saldoEmCentavos(t) / 100;
    return falta > 0 ? [{ ...base, valor: falta, data: t.vencimento, quitado: false, conta_id: null }, ...feitos] : feitos;
  });
}

const diasEntre = (a: string, b: string): number => Math.abs(Math.round((Date.parse(`${a}T12:00:00Z`) - Date.parse(`${b}T12:00:00Z`)) / 86400000));

export type Sugestao = CandidatoDoFinanceiro & { difValor: number; difDias: number; nomeOk: boolean };

/** Os melhores para um lançamento: valor igual primeiro, depois o nome que o banco cita, depois a data mais perto. A conta bancária diz a empresa; a paga só casa na conta que pagou. */
export function sugerirDoFinanceiro(l: LancamentoDoExtrato, candidatos: readonly CandidatoDoFinanceiro[], empresaDaConta: string, usados: ReadonlySet<string>): Sugestao[] {
  const alvo = Math.abs(l.valor);
  const sentido = l.valor > 0 ? 1 : -1;
  return candidatos
    .filter(c => c.sentido === sentido
      && !(c.tipo === 'titulo' && usados.has(`titulo:${c.id}`))
      && !(empresaDaConta && c.empresa && c.empresa !== empresaDaConta)
      && !(c.quitado && c.conta_id !== l.conta_id))
    .map((c): Sugestao => ({ ...c, difValor: Math.round(Math.abs(c.valor - alvo) * 100) / 100, difDias: c.data ? diasEntre(c.data, l.data) : 999, nomeOk: nomeBate(l, c) }))
    .filter(c => c.quitado ? c.difValor <= 0.005 : c.difValor <= Math.max(0.05, alvo * (c.nomeOk ? 0.1 : 0.02)))
    .sort((a, b) => Number(b.difValor <= 0.005) - Number(a.difValor <= 0.005) || Number(b.nomeOk) - Number(a.nomeOk) || a.difDias - b.difDias || a.difValor - b.difValor)
    .slice(0, 5);
}

/** Por que a baixa não vai dar (nulo = pode). O banco confere de novo. */
export function motivoQueNaoBaixa(c: CandidatoDoFinanceiro, poder: PoderNasContas | null): string | null {
  if (c.quitado || c.tipo !== 'titulo') return null;
  if (c.travado) return 'Travado: a nota foge do pedido. Libere o pagamento em Contas a pagar antes.';
  if (c.aConfirmar) return 'O valor desta conta ainda é estimado: confirme o valor antes.';
  if (!c.aprovado && !(poder?.admin || poder?.gerente)) return 'Não foi aprovado: só o Admin ou o gerente dá a baixa dele pelo extrato.';
  return null;
}

// ── A diferença entre o que o sistema esperava e o que o banco mostra ──
export type ModoDoQueFalta = 'parcial' | 'retido' | 'desconto';
export type Ajuste = { juros: number; multa: number; desconto: number; retido: number };
export const SEM_AJUSTE: Ajuste = { juros: 0, multa: 0, desconto: 0, retido: 0 };

/** Sugestão de partida: a pagar, o que saiu a mais é juros e o que saiu a menos é desconto; a receber, a menos fica em aberto (nada se afirma) e a mais é juros. */
export function ajusteDePartida(tipo: TipoDoCandidato, esperado: number, saiu: number, modo: ModoDoQueFalta = 'parcial'): Ajuste {
  const dif = (centavos(saiu) - centavos(esperado)) / 100;
  if (dif === 0) return SEM_AJUSTE;
  if (tipo === 'titulo') return dif > 0 ? { ...SEM_AJUSTE, juros: dif } : { ...SEM_AJUSTE, desconto: -dif };
  if (dif > 0) return { ...SEM_AJUSTE, juros: dif };
  return { ...SEM_AJUSTE, retido: modo === 'retido' ? -dif : 0, desconto: modo === 'desconto' ? -dif : 0 };
}

/** A pagar, o valor que saiu tem de ser o título mais juros e multa, menos o desconto. A receber, o que entra mais retido e desconto não passa do que falta (mais juros). */
export function erroDoAjuste(tipo: TipoDoCandidato, esperado: number, saiu: number, a: Ajuste): string {
  if ([a.juros, a.multa, a.desconto, a.retido].some(v => !Number.isFinite(v) || v < 0)) return 'Informe valores em reais, sem número negativo.';
  const e = centavos(esperado), s = centavos(saiu), j = centavos(a.juros), m = centavos(a.multa), d = centavos(a.desconto), r = centavos(a.retido);
  if (tipo === 'titulo') return e + j + m - d === s ? '' : `A conta não fecha: ${reais(e)} mais juros e multa, menos o desconto, tem de dar ${reais(s)}.`;
  return s + r + d <= e + j ? '' : `O que entrou mais o retido e o desconto passa do que falta (${reais(e)}). Se entrou a mais, informe em juros.`;
}
const reais = (c: number): string => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
