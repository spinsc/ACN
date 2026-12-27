// Regras puras da locação de rádios (PLANO_LOCACAO_RADIOS.md, fatias L1 e L2, 26/12/2026). O banco repete as que protegem o dado (supabase/sql/locacao_l1.sql e locacao_l2.sql).
import { explicarErroDoBanco } from './ErroDoBanco';

export type PrecoModo = 'por_radio' | 'fixo';
export type SituacaoDoRadio = 'disponivel' | 'com_cliente' | 'no_conserto' | 'perdido' | 'fora';
export type SituacaoDoContrato = 'vigente' | 'vencido' | 'encerrado' | 'cancelado';

export type RadioLocacao = {
  id: string; serie: string; modelo: string; item_id: string | null; observacao: string | null; ativo: boolean; fora_motivo: string | null; atualizado_em: string;
  contrato_id: string | null; contrato_numero: string | null; cliente_nome: string | null; desde: string | null; ultima_volta: string | null;
  perdido_em?: string | null; perdido_motivo?: string | null; conserto?: ConsertoAberto | null;
};
/** o conserto em aberto do rádio: a OS do Laboratório e em que etapa ela está */
export type ConsertoAberto = { id: string; os_numero: string; os_status: string | null; desde: string; defeito: string };
export type HistoricoDoRadio = { dia: string; texto: string; por: string | null };
export type ContratoLocacao = {
  id: string; numero: string; empresa: string; cliente_id: string; cliente_nome: string; preco_modo: PrecoModo; tem_preco: boolean; valor: number | null;
  dia_vencimento: number; inicio: string; fim_previsto: string | null; cobrar_desde: string; observacao: string | null;
  encerrado_em: string | null; cancelado_em: string | null; cancelado_motivo: string | null; atualizado_em: string;
  radios_fora: number; movimentos: number; acessorios_fora: number;
  /** o preço já marcado para uma data à frente (só para quem tem "Ver valores") */
  proximo_preco?: { valor: number; preco_modo: PrecoModo; vale_desde: string } | null;
  /** L4: o índice combinado (só anotação) e o aniversário que pede o valor novo (o banco decide) */
  indice_reajuste?: string | null; reajuste_em?: string | null;
};
export type MovimentoLocacao = { id: string; radio_id: string; serie: string; modelo: string; saida_dia: string; volta_dia: string | null; cancelado_em: string | null; cancelado_motivo: string | null; perdido?: boolean; os_numero?: string | null };
export type AcessorioLocacao = { id: string; descricao: string; tipo: 'saida' | 'volta'; quantidade: number; dia: string; cancelado_em: string | null; cancelado_motivo: string | null };
export type HistoricoLocacao = { em: string; por: string; texto: string };
export type PrecoDoHistorico = { id: string; preco_modo: PrecoModo; valor: number; motivo: string | null; em: string; por: string | null; vale_desde?: string };
/** a cobrança de um mês, vista no contrato (L3); `conferir` = o registro mudou depois de ela nascer */
export type CobrancaDoContrato = { id: string; competencia: string; numero: string; situacao: 'aberto' | 'recebido' | 'cancelado'; valor: number | null; conferir: boolean };
/** `precos` só vem para quem tem "Ver valores" */
export type DetalheLocacao = { historico: HistoricoLocacao[]; movimentos: MovimentoLocacao[]; acessorios: AcessorioLocacao[]; precos?: PrecoDoHistorico[] | null; cobrancas?: CobrancaDoContrato[] };
export type LeituraDaLocacao = { hoje: string; pode_gravar: boolean; ver_valores: boolean; radios: RadioLocacao[]; contratos: ContratoLocacao[]; detalhe: DetalheLocacao | null };

/** resposta do banco fora do formato é erro, nunca "nenhum rádio" */
export function lerLeitura(bruto: unknown): { dados?: LeituraDaLocacao; erro?: string } {
  const d = bruto as Partial<LeituraDaLocacao> | null;
  if (!d || typeof d !== 'object' || typeof d.hoje !== 'string' || !Array.isArray(d.radios) || !Array.isArray(d.contratos)) return { erro: 'O banco não respondeu o que era esperado.' };
  const det = d.detalhe ?? null;
  if (det && (!Array.isArray(det.historico) || !Array.isArray(det.movimentos) || !Array.isArray(det.acessorios))) return { erro: 'O banco não respondeu o que era esperado.' };
  return { dados: { hoje: d.hoje, pode_gravar: d.pode_gravar === true, ver_valores: d.ver_valores === true, radios: d.radios, contratos: d.contratos, detalhe: det } };
}

/** só letras e números: "ZZ-001", "zz 001" e "ZZ001" são o mesmo rádio (a mesma conta do banco) */
export const normalizarSerie = (s: string): string => String(s || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();

/** lista colada: uma série por linha (ou separadas por vírgula, ponto e vírgula ou tabulação) */
export function lerSeries(texto: string): { series: string[]; repetidas: string[]; invalidas: string[] } {
  const series: string[] = [], repetidas: string[] = [], invalidas: string[] = [];
  const vistas = new Set<string>();
  for (const pedaco of String(texto || '').split(/[\n\r,;\t]+/)) {
    const s = pedaco.trim();
    if (!s) continue;
    const n = normalizarSerie(s);
    if (!n) { invalidas.push(s); continue; }
    if (vistas.has(n)) { repetidas.push(s); continue; }
    vistas.add(n);
    series.push(s);
  }
  return { series, repetidas, invalidas };
}

export function jaCadastradas(series: string[], radios: Pick<RadioLocacao, 'serie' | 'id'>[], menos?: string): string[] {
  const existentes = new Map(radios.filter(r => r.id !== menos).map(r => [normalizarSerie(r.serie), r.serie]));
  return series.map(s => existentes.get(normalizarSerie(s))).filter((s): s is string => !!s);
}

export const situacaoDoRadio = (r: Pick<RadioLocacao, 'ativo' | 'contrato_id' | 'perdido_em' | 'conserto'>): SituacaoDoRadio =>
  (r.perdido_em ? 'perdido' : r.conserto ? 'no_conserto' : !r.ativo ? 'fora' : r.contrato_id ? 'com_cliente' : 'disponivel');

/** o rádio pode voltar à prateleira: a OS foi concluída, entregue ou cancelada (o banco recusa nas outras etapas) */
export const consertoPronto = (c: Pick<ConsertoAberto, 'os_status'>): boolean => !c.os_status || ['Concluído', 'Entregue', 'Cancelada'].includes(c.os_status);
/** o envio ao conserto só se desfaz antes de o Laboratório começar */
export const consertoCancelavel = (c: Pick<ConsertoAberto, 'os_status'>): boolean => !c.os_status || c.os_status === 'Aprovado' || c.os_status === 'Cancelada';
export const erroDoDefeito = (texto: string): string => (texto.trim().length >= 3 ? '' : 'Descreva o defeito com 3 letras ou mais.');

/** "voltou com defeito" por movimento: só os preenchidos vão ao conserto */
export const defeitosPreenchidos = (porMovimento: Record<string, string>, escolhidos: string[]): Record<string, string> =>
  Object.fromEntries(escolhidos.filter(id => (porMovimento[id] || '').trim()).map(id => [id, porMovimento[id].trim()]));

/** quem pode sair naquele dia: em uso, na casa e que já tinha voltado até ele (sair no dia em que voltou vale) */
export const radiosQuePodemSair = <T extends Pick<RadioLocacao, 'ativo' | 'contrato_id' | 'ultima_volta' | 'perdido_em' | 'conserto'>>(radios: T[], dia: string): T[] =>
  radios.filter(r => situacaoDoRadio(r) === 'disponivel' && (!r.ultima_volta || r.ultima_volta <= dia));

export function situacaoDoContrato(c: Pick<ContratoLocacao, 'cancelado_em' | 'encerrado_em' | 'fim_previsto'>, hoje: string): SituacaoDoContrato {
  if (c.cancelado_em) return 'cancelado';
  if (c.encerrado_em) return 'encerrado';
  if (c.fim_previsto && c.fim_previsto < hoje) return 'vencido';
  return 'vigente';
}

/** quantos dias faltam para o fim previsto, quando é em 30 dias ou menos (L4: o aviso de um mês antes) */
export function diasParaOFim(c: Pick<ContratoLocacao, 'fim_previsto'>, hoje: string): number | null {
  if (!c.fim_previsto) return null;
  const n = Math.round((Date.parse(`${c.fim_previsto}T12:00:00Z`) - Date.parse(`${hoje}T12:00:00Z`)) / 86400000);
  return n >= 0 && n <= 30 ? n : null;
}
export const textoDoFim = (n: number): string => (n === 0 ? 'Vence hoje' : n === 1 ? 'Vence amanhã' : `Vence em ${n} dias`);

/** o que pede ação (vermelho): prazo vencido ou perto, reajuste a informar e contrato sem preço */
export function alertasDoContrato(c: Pick<ContratoLocacao, 'cancelado_em' | 'encerrado_em' | 'fim_previsto' | 'tem_preco' | 'reajuste_em'>, hoje: string): string[] {
  const s = situacaoDoContrato(c, hoje);
  if (s === 'cancelado' || s === 'encerrado') return [];
  const fim = s === 'vigente' ? diasParaOFim(c, hoje) : null;
  return [...(s === 'vencido' ? ['Prazo vencido'] : []), ...(fim !== null ? [textoDoFim(fim)] : []),
    ...(c.reajuste_em ? [`Reajuste ${c.reajuste_em.slice(8, 10)}/${c.reajuste_em.slice(5, 7)}`] : []), ...(c.tem_preco ? [] : ['Sem preço'])];
}

export const dinheiroBR = (v: number): string => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const ROTULO_DO_PRECO: Record<PrecoModo, string> = { por_radio: 'Por rádio ao mês', fixo: 'Valor fechado por mês' };
export const ROTULO_DO_CONTRATO: Record<SituacaoDoContrato, string> = { vigente: 'Vigente', vencido: 'Prazo vencido', encerrado: 'Encerrado', cancelado: 'Cancelado' };
export const ROTULO_DO_RADIO: Record<SituacaoDoRadio, string> = { disponivel: 'Disponível', com_cliente: 'Com cliente', no_conserto: 'No conserto', perdido: 'Perdido', fora: 'Fora de uso' };

/** quanto de cada acessório está com o cliente (o nome é comparado sem maiúscula nem espaço nas pontas) */
export function saldoDeAcessorios(movs: AcessorioLocacao[]): { descricao: string; quantidade: number }[] {
  const saldo = new Map<string, { descricao: string; quantidade: number }>();
  for (const m of movs) {
    if (m.cancelado_em) continue;
    const chave = m.descricao.trim().toUpperCase();
    const atual = saldo.get(chave) || { descricao: m.descricao.trim(), quantidade: 0 };
    atual.quantidade += m.tipo === 'saida' ? m.quantidade : -m.quantidade;
    saldo.set(chave, atual);
  }
  return [...saldo.values()].filter(s => s.quantidade > 0).sort((a, b) => a.descricao.localeCompare(b.descricao, 'pt-BR'));
}

// ── Contrato: formulário ─────────────────────────────────────────────────────
export type FormContrato = {
  empresa: string; cliente_id: string; cliente_nome: string; preco_modo: PrecoModo | ''; valor: string; dia_vencimento: string;
  inicio: string; fim_previsto: string; cobrar_desde: string /* AAAA-MM */; observacao: string; indice_reajuste: string;
};

const mesDe = (dia: string) => dia.slice(0, 7);
const DIA = /^\d{4}-\d{2}-\d{2}$/;

/** contrato antigo cadastrado agora cobra a partir do mês atual: o passado não é cobrado sozinho */
export const mesSugerido = (inicio: string, hoje: string): string => (DIA.test(inicio) && mesDe(inicio) > mesDe(hoje) ? mesDe(inicio) : mesDe(hoje));

export const formVazio = (hoje: string): FormContrato => ({
  empresa: '', cliente_id: '', cliente_nome: '', preco_modo: '', valor: '', dia_vencimento: '', inicio: hoje, fim_previsto: '', cobrar_desde: mesDe(hoje), observacao: '', indice_reajuste: '',
});

export const formDoContrato = (c: ContratoLocacao): FormContrato => ({
  empresa: c.empresa, cliente_id: c.cliente_id, cliente_nome: c.cliente_nome, preco_modo: c.preco_modo, valor: c.valor == null ? '' : String(c.valor),
  dia_vencimento: String(c.dia_vencimento), inicio: c.inicio, fim_previsto: c.fim_previsto || '', cobrar_desde: mesDe(c.cobrar_desde), observacao: c.observacao || '', indice_reajuste: c.indice_reajuste || '',
});

export function erroDoContrato(f: FormContrato): string {
  if (!f.empresa) return 'Escolha a empresa que aluga (ACN ou DETECH).';
  if (!f.cliente_id) return 'Escolha o cliente no cadastro.';
  if (!f.preco_modo) return 'Escolha o jeito do preço: por rádio ou valor fechado.';
  const dia = Number(f.dia_vencimento);
  if (!/^\d{1,2}$/.test(f.dia_vencimento.trim()) || dia < 1 || dia > 31) return 'Informe o dia do vencimento (1 a 31).';
  if (!DIA.test(f.inicio)) return 'Informe o início do contrato.';
  if (f.fim_previsto && (!DIA.test(f.fim_previsto) || f.fim_previsto < f.inicio)) return 'O fim previsto não pode ser antes do início.';
  if (!/^\d{4}-\d{2}$/.test(f.cobrar_desde)) return 'Informe o primeiro mês a cobrar.';
  if (f.cobrar_desde < mesDe(f.inicio)) return 'O primeiro mês a cobrar não pode ser antes do início do contrato.';
  if (f.valor && !(Number(f.valor) > 0)) return 'O valor tem de ser maior que zero.';
  return '';
}

/** o que vai ao banco; o valor só vai quando quem salva pode informá-lo (na edição o preço tem ação própria) */
export function payloadDoContrato(f: FormContrato, acao: 'criar' | 'editar', extra: { id?: string; atualizado_em?: string; comValor?: boolean } = {}) {
  return {
    acao, empresa: f.empresa, cliente_id: f.cliente_id, preco_modo: f.preco_modo, dia_vencimento: f.dia_vencimento.trim(), inicio: f.inicio,
    fim_previsto: f.fim_previsto, cobrar_desde: f.cobrar_desde + '-01', observacao: f.observacao.trim(), indice_reajuste: f.indice_reajuste.trim(),
    ...(extra.id ? { id: extra.id, atualizado_em: extra.atualizado_em } : {}),
    ...(acao === 'criar' && extra.comValor && f.valor ? { valor: f.valor } : {}),
  };
}

export function erroDoDia(dia: string, hoje: string, inicio: string): string {
  if (!DIA.test(dia)) return 'Informe o dia.';
  if (dia > hoje) return 'O dia não pode ser no futuro.';
  if (dia < inicio) return 'O dia não pode ser antes do início do contrato.';
  return '';
}

/** as recusas do banco já vêm em português (códigos LR); algumas pedem ler de novo porque o dado mudou */
const PEDEM_RELER = new Set(['LR002', 'LR004', 'LR031', 'LR040', 'LR050', 'LR052', 'LR053', 'LR060', 'LR061', 'LR071', 'LR072', 'LR074', 'LR075', 'LR079']);
export function erroDaLocacao(erro: unknown): { mensagem: string; reler: boolean } {
  const codigo = String((erro as { code?: unknown } | null)?.code ?? '');
  const msg = String((erro as { message?: unknown } | null)?.message ?? '');
  if (/^LR\d{3}$/.test(codigo) && msg) return { mensagem: msg, reler: PEDEM_RELER.has(codigo) };
  return { mensagem: explicarErroDoBanco(erro), reler: false };
}

// ── Cobrança mensal (L3): o que o banco calculou, para mostrar ────────────────
/** o preço novo precisa da data a partir de que vale: nem antes do contrato, nem mais de um ano à frente */
export function erroDoValeDesde(dia: string, inicio: string, hoje: string): string {
  if (!DIA.test(dia)) return 'Informe a partir de quando o preço vale.';
  if (dia < inicio) return 'O preço não pode valer antes do início do contrato.';
  const limite = new Date(`${hoje}T12:00:00Z`);
  limite.setUTCDate(limite.getUTCDate() + 366);
  if (dia > limite.toISOString().slice(0, 10)) return 'A data é longe demais (no máximo um ano à frente).';
  return '';
}

export type RadioDaCobranca = { serie: string; modelo: string; dias: number; de: string; ate: string };
export type PrecoDaCobranca = { valor: number; modo: PrecoModo; de: string; ate: string; unidades: number };
export type CobrancaDaLocacao = {
  id: string; receber_id: string; contrato_id: string; contrato: string; competencia: string; valor: number; valor_de_hoje: number | null; conferir: boolean;
  detalhe: { dias_no_mes: number; radios: RadioDaCobranca[]; precos: PrecoDaCobranca[] };
};
/** meses passados que não viraram cobrança: sem preço (pede ação) ou que a rotina ainda vai gerar */
export type PendenciaDaLocacao = { contrato_id: string; contrato: string; cliente_nome: string; empresa: string; preco_modo: PrecoModo; inicio: string; sem_preco: string[]; a_gerar: string[] };

export function lerCobrancas(bruto: unknown): { cobrancas: CobrancaDaLocacao[]; pendencias: PendenciaDaLocacao[] } | null {
  const d = bruto as { cobrancas?: unknown; pendencias?: unknown } | null;
  if (!d || typeof d !== 'object' || !Array.isArray(d.cobrancas) || !Array.isArray(d.pendencias)) return null;
  const cobrancas = d.cobrancas as CobrancaDaLocacao[];
  if (cobrancas.some(c => !c || typeof c.receber_id !== 'string' || !c.detalhe || !Array.isArray(c.detalhe.radios) || !Array.isArray(c.detalhe.precos))) return null;
  return { cobrancas, pendencias: d.pendencias as PendenciaDaLocacao[] };
}

export const mesBR = (dia: string): string => `${dia.slice(5, 7)}/${dia.slice(0, 4)}`;
/** a conta de um trecho de preço, como se faz à mão (o arredondamento é um só, no total do mês) */
export const contaDoPreco = (p: PrecoDaCobranca, diasNoMes: number): string => (p.modo === 'por_radio'
  ? `${dinheiroBR(p.valor)} por rádio × ${p.unidades} dia(s) de rádio ÷ ${diasNoMes}`
  : `${dinheiroBR(p.valor)} fechado × ${p.unidades} de ${diasNoMes} dias`);
