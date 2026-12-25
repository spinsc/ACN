// Data prometida ao cliente (Comercial, Onda 4; decisões D4 e D25 a D28 do Matheus, 24 e 25/12/2026): a data que se combinou com o cliente, separada da previsão da fábrica.
// Nasce com a OP (gatilho do banco, copiada do que a Nova OP pede: uma data, ou "N dias depois da chegada do carro") e depois só muda pela função op_prometida_gravar,
// com motivo. Aqui ficam as regras das telas, sem banco. A conta de risco é a mesma do aviso do banco (supabase/sql/comercial_data_prometida.sql).
import { dataBr, somarDias, diaEmBrasilia, motivoQueNaoAciona } from './ChegadaDoVeiculo';
import { soEnvio, TIPO_VENDA_ENVIO } from './FluxoEntrega';
import { ehAdminOuGerente } from './utils/permissoes';
import { ehEu } from './QuemFez';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

export type OpComPrometida = {
  id?: string | null; opl?: string | null; data_prometida?: string | null; prometida_dias?: number | null;
  data_prevista_entrega?: string | null; data_chegada_veiculo?: string | null; veiculo_chegou_em?: string | null;
  status_geral?: string | null; fluxo_entrega?: string | null; tipo_projeto?: string | null; pausa_comercial_em?: string | null;
};

/** A entrega já aconteceu (ou a venda caiu): não há mais prazo em risco. */
export const OP_ENCERRADA = ['Faturado', 'Cancelado', 'Cancelada'];
/** A fábrica terminou: a previsão dela não é mais risco (a data prometida ainda pode vencer). A mesma lista do aviso do banco. */
export const OP_PRONTA = ['Aguardando Liberacao Comercial', 'Aprovado CQ - Aguardando Liberacao Comercial', 'Aguarda Emissao NF', 'Faturado e Disponivel para Entrega'];

export const diaDe = (v: unknown): string | null => (/^\d{4}-\d{2}-\d{2}/.test(String(v ?? '')) ? String(v).slice(0, 10) : null);

export type Risco = 'vencida' | 'previsao' | null;
export type SituacaoDaPrometida =
  | { tipo: 'sem' }
  | { tipo: 'data'; data: string; dias: number | null; risco: Risco; previsao: string | null }
  | { tipo: 'dias'; dias: number; referencia: string | null; risco: Risco; previsao: string | null };

export const temPrometida = (op: OpComPrometida | null | undefined): boolean => !!op && (!!diaDe(op.data_prometida) || op.prometida_dias != null);

export function situacaoDaPrometida(op: OpComPrometida, hoje: string): SituacaoDaPrometida {
  const previsao = diaDe(op.data_prevista_entrega);
  const encerrada = OP_ENCERRADA.includes(String(op.status_geral || ''));
  const pronta = OP_PRONTA.includes(String(op.status_geral || ''));
  const data = diaDe(op.data_prometida);
  if (data) {
    const risco: Risco = encerrada ? null : data < hoje ? 'vencida' : !pronta && previsao && previsao > data ? 'previsao' : null;
    return { tipo: 'data', data, dias: op.prometida_dias ?? null, risco, previsao };
  }
  if (op.prometida_dias != null) {
    // o carro ainda não chegou: a promessa só vira data na chegada; a referência pela previsão de chegada serve para ver o risco
    const chegadaPrevista = op.veiculo_chegou_em ? null : diaDe(op.data_chegada_veiculo);
    const referencia = chegadaPrevista ? somarDias(chegadaPrevista, op.prometida_dias) : null;
    const risco: Risco = !encerrada && !pronta && referencia && previsao && referencia > hoje && previsao > referencia ? 'previsao' : null;
    return { tipo: 'dias', dias: op.prometida_dias, referencia, risco, previsao };
  }
  return { tipo: 'sem' };
}

export function textoDaPrometida(op: OpComPrometida): string {
  const data = diaDe(op.data_prometida);
  if (data) return dataBr(data);
  if (op.prometida_dias != null) return `${op.prometida_dias} dia(s) depois da chegada do carro`;
  return 'sem data prometida';
}

/** A frase curta do selo (lista, card e janela da OP). */
export function resumoDaPrometida(s: SituacaoDaPrometida): { texto: string; alerta: boolean } {
  if (s.tipo === 'sem') return { texto: 'Sem data prometida', alerta: false };
  if (s.tipo === 'data') {
    if (s.risco === 'vencida') return { texto: `Prometida vencida em ${dataBr(s.data)}`, alerta: true };
    if (s.risco === 'previsao') return { texto: `Prometida ${dataBr(s.data)} · previsão ${dataBr(s.previsao)}`, alerta: true };
    return { texto: `Prometida ${dataBr(s.data)}`, alerta: false };
  }
  if (s.risco === 'previsao') return { texto: `Prometida ${s.dias} dia(s) após o carro · previsão ${dataBr(s.previsao)}`, alerta: true };
  return { texto: `Prometida ${s.dias} dia(s) após o carro`, alerta: false };
}

/** A explicação do risco, para a janela da OP. Vazia se não há risco. */
export function explicacaoDoRisco(s: SituacaoDaPrometida): string {
  if (s.tipo === 'sem' || !s.risco) return '';
  if (s.risco === 'vencida') return 'A data prometida ao cliente já passou e a OP não foi entregue.';
  const ref = s.tipo === 'data' ? s.data : s.referencia;
  return `A previsão da fábrica (${dataBr(s.previsao)}) passou da data prometida ao cliente (${dataBr(ref)}).`;
}

// ── quem muda ────────────────────────────────────────────────────────────────

/** D26: o responsável ou o vendedor da OP, os gerentes e o Admin. O banco confere de novo. */
export function podeMudarPrometida(usuario: UsuarioLogado, op: Opl): boolean {
  if (!usuario) return false;
  return ehAdminOuGerente(usuario) || ehEu(usuario, op, 'responsavel_comercial') || ehEu(usuario, op, 'vendedor');
}

/** Promessa em "dias depois da chegada" só faz sentido onde há carro para chegar. */
export const permiteDias = (op: OpComPrometida): boolean => op.tipo_projeto !== TIPO_VENDA_ENVIO && !soEnvio(op.fluxo_entrega || '');

export type FormDaPrometida = { modo: 'data' | 'dias'; data: string; dias: string; motivo: string };

export function formInicial(op: OpComPrometida): FormDaPrometida {
  const emDias = op.prometida_dias != null && permiteDias(op);
  return { modo: emDias ? 'dias' : 'data', data: diaDe(op.data_prometida) || '', dias: op.prometida_dias != null ? String(op.prometida_dias) : '', motivo: '' };
}

export function erroDoForm(f: FormDaPrometida, op: OpComPrometida): string | null {
  if (f.modo === 'dias') {
    if (!/^\d{1,4}$/.test(f.dias.trim()) || Number(f.dias) > 3650) return 'Informe os dias depois da chegada do carro (0 a 3650).';
  } else if (!diaDe(f.data)) return 'Informe a data prometida.';
  const igual = f.modo === 'dias' ? op.prometida_dias === Number(f.dias) : op.prometida_dias == null && diaDe(op.data_prometida) === f.data;
  if (igual) return 'Essa já é a data prometida da OP.';
  if (f.motivo.trim().length < 5) return 'Escreva o motivo (pelo menos 5 letras).';
  return null;
}

/** Os parâmetros da função do banco; `p_data_vista` e `p_dias_vistos` são o que a tela mostrava (o banco recusa se mudou). */
export function pedidoParaGravar(id: string, f: FormDaPrometida, op: OpComPrometida) {
  return {
    p_id: id,
    p_data: (f.modo === 'data' ? f.data : null) as unknown as string,
    p_dias: (f.modo === 'dias' ? Number(f.dias) : null) as unknown as number,
    p_motivo: f.motivo.trim(),
    p_data_vista: (diaDe(op.data_prometida) as unknown) as string,
    p_dias_vistos: (op.prometida_dias ?? null) as unknown as number,
  };
}

// ── retomada da pausa (D27) ─────────────────────────────────────────────────

/** Os dias parados pela conta do banco: hoje menos o dia da pausa, no horário de Brasília. */
export function diasParados(pausadaEm: string | null | undefined, hoje: string): number {
  if (!pausadaEm) return 0;
  const instante = new Date(pausadaEm);
  if (isNaN(instante.getTime())) return 0;
  const inicio = instante.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  return Math.max(0, Math.round((Date.parse(`${hoje}T12:00:00Z`) - Date.parse(`${inicio}T12:00:00Z`)) / 86400000));
}

/** A pergunta da retomada, ou '' quando não há o que perguntar (nenhuma OP tem data prometida ou não houve dia parado). */
export function perguntaDaRetomada(ops: (OpComPrometida & { opl?: string | null })[], hoje: string): string {
  const com = ops.filter(o => temPrometida(o) && diasParados(o.pausa_comercial_em, hoje) > 0);
  if (!com.length) return '';
  const parados = com.map(o => diasParados(o.pausa_comercial_em, hoje));
  const dias = Math.min(...parados) === Math.max(...parados) ? String(parados[0]) : `até ${Math.max(...parados)}, conforme a unidade`;
  const quais = com.length === 1
    ? `A OP ${com[0].opl} tem data prometida ao cliente (${textoDaPrometida(com[0])}).`
    : `${com.length} unidades têm data prometida ao cliente.`;
  return `${quais}\n\nA previsão da fábrica ganha os dias parados (${dias}). A data prometida também ganha?\n\nSome quando a pausa foi a pedido do cliente. Mantenha quando foi nossa.`;
}

// ── lista e card ────────────────────────────────────────────────────────────

export const emRisco = (op: OpComPrometida, hoje: string): boolean => { const s = situacaoDaPrometida(op, hoje); return s.tipo !== 'sem' && !!s.risco; };

/** Os cards do Comercial que têm alguma OP com a data prometida em risco (as OPs já lidas para o quadro). */
export function cardsEmRisco(ops: (OpComPrometida & { crm_oportunidade_id?: string | null })[], hoje: string): Set<string> {
  return new Set(ops.filter(o => o.crm_oportunidade_id && emRisco(o, hoje)).map(o => String(o.crm_oportunidade_id)));
}

/** "carro chegou 02/01" ou "carro previsto 02/01", só onde há carro para chegar. */
export function textoDoCarroDaOp(op: OpComPrometida): string {
  if (!permiteDias(op)) return '';
  if (op.veiculo_chegou_em) return `carro chegou ${dataBr(diaEmBrasilia(op.veiculo_chegou_em)).slice(0, 5)}`;
  const prev = diaDe(op.data_chegada_veiculo);
  return prev ? `carro previsto ${dataBr(prev).slice(0, 5)}` : '';
}

// ── chegada de vários carros (4.2) ──────────────────────────────────────────

/** As unidades do lote que ainda esperam o carro (a mesma regra do botão de chegada). */
export function unidadesEsperandoCarro(lista: Opl[]): Opl[] {
  return (lista || []).filter(u => motivoQueNaoAciona(u) === null);
}
