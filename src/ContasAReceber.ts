// As regras PURAS das contas a receber (R1, 24/12/2026; banco em supabase/sql/financeiro_receber_r1.sql). Sem acesso ao banco: os testes rodam direto no Node.
// Uma conta nasce do XML da nota emitida (parcela ou a nota inteira) ou é lançada à mão. Vencimento vazio = o cliente ainda não tem prazo. A baixa pode ser parcial, com imposto retido,
// desconto e juros: falta receber = valor + juros − (recebido + retido + desconto).
import { centavos, dataBR, formatarReais } from './ContasAPagar';
import { passaNoFiltroDeEmpresa, TODAS_AS_EMPRESAS, type FiltroDeEmpresa } from './Empresas';

export type Onde = 'carteira' | 'cobranca' | 'antecipado';
export type Situacao = 'aberto' | 'recebido' | 'cancelado';

export type Baixa = {
  id: string; dia: string; conta_id: string; recebido: number; retido: number; desconto: number; juros: number;
  observacao: string | null; por: string | null; estornada_em: string | null; estorno_motivo: string | null;
};
export type Evento = { em: string; por: string; texto: string };

export type ContaReceber = {
  id: string; numero: string; empresa: string; origem: 'nota_parcela' | 'nota_sem_parcela' | 'manual';
  chave: string | null; parcela_n: number; parcela_numero: string | null; parcelas_total: number | null;
  cliente_id: string | null; cliente_nome: string; cliente_doc: string | null; entre_empresas: boolean;
  nota_numero: number | null; nota_serie: number | null; nota_de_servico: boolean; emissao_dia: string | null; descricao: string | null;
  vencimento: string | null; vencimento_a_confirmar: boolean; valor: number; valor_a_confirmar: boolean; situacao: Situacao; antes_do_inicio: boolean;
  onde: Onde; conta_id: string | null; antecipado_em: string | null; antecipacao_taxa: number | null; antecipacao_liquido: number | null;
  nota_cancelada_com_recebimento: boolean; cancelado_motivo: string | null; cancelado_origem: 'pessoa' | 'nota' | null;
  recebido: number; retido: number; desconto: number; juros: number; atualizado_em: string;
  historico: Evento[] | null; baixas: Baixa[] | null;
  /** Conta lançada à mão cujo XML já foi guardado: o sistema não cria outra, a pessoa decide trocar. */
  xml_guardado?: boolean;
};
export type PrazoDoCliente = { documento: string; cliente_nome: string | null; prazo_dias: number; sobrepoe_nota: boolean };
export type NotaSemXml = { empresa: string; numero: number; servico: boolean; dia: string; ops: string };
export type ReceberLido = { hoje: string; inicio: string; titulos: ContaReceber[]; prazos: PrazoDoCliente[]; sem_xml: { total: number; linhas: NotaSemXml[] } };

const ehObjeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const numeroDe = (v: unknown): number => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);

/** O que o banco respondeu, conferido. Resposta fora do formato = nulo (a tela diz que não leu), nunca "nenhuma conta". */
export function lerReceber(data: unknown): ReceberLido | null {
  if (!ehObjeto(data) || typeof data.hoje !== 'string' || !Array.isArray(data.titulos) || !Array.isArray(data.prazos) || !ehObjeto(data.sem_xml) || !Array.isArray(data.sem_xml.linhas)) return null;
  const titulos: ContaReceber[] = [];
  for (const t of data.titulos) {
    if (!ehObjeto(t) || typeof t.id !== 'string' || typeof t.numero !== 'string' || typeof t.empresa !== 'string') return null;
    const n = { valor: numeroDe(t.valor), recebido: numeroDe(t.recebido), retido: numeroDe(t.retido), desconto: numeroDe(t.desconto), juros: numeroDe(t.juros) };
    if (Object.values(n).some(x => !Number.isFinite(x))) return null;
    titulos.push({ ...(t as unknown as ContaReceber), ...n, antecipacao_taxa: t.antecipacao_taxa == null ? null : numeroDe(t.antecipacao_taxa), antecipacao_liquido: t.antecipacao_liquido == null ? null : numeroDe(t.antecipacao_liquido) });
  }
  return {
    hoje: data.hoje, inicio: String(data.inicio || '2026-12-01'), titulos, prazos: data.prazos as PrazoDoCliente[],
    sem_xml: { total: numeroDe(data.sem_xml.total) || 0, linhas: data.sem_xml.linhas as NotaSemXml[] },
  };
}

// ── Contas ──
/** Quanto falta receber, em centavos (nunca negativo). */
export const saldoEmCentavos = (t: Pick<ContaReceber, 'valor' | 'recebido' | 'retido' | 'desconto' | 'juros'>): number =>
  Math.max(0, centavos(t.valor) + centavos(t.juros) - centavos(t.recebido) - centavos(t.retido) - centavos(t.desconto));

export const aberta = (t: Pick<ContaReceber, 'situacao'>): boolean => t.situacao === 'aberto';
/** Conta que entra nos números: aberta e do período (de 01/12/2026 em diante). */
export const contaNosTotais = (t: Pick<ContaReceber, 'situacao' | 'antes_do_inicio'>): boolean => aberta(t) && !t.antes_do_inicio;
export const vencida = (t: ContaReceber, hoje: string): boolean => contaNosTotais(t) && !!t.vencimento && t.vencimento < hoje && t.onde !== 'antecipado';
/** Sem data, data ou valor a confirmar: pede alguém. */
export const precisaConfirmar = (t: ContaReceber): boolean => aberta(t) && (t.vencimento_a_confirmar || t.valor_a_confirmar || !t.vencimento);

const somarDias = (dia: string, n: number): string => { const d = new Date(`${dia}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const venceAte = (t: ContaReceber, hoje: string, dias: number): boolean => contaNosTotais(t) && !!t.vencimento && t.vencimento >= hoje && t.vencimento <= somarDias(hoje, dias) && t.onde !== 'antecipado';

export type SeloDaConta = { familia: 'ok' | 'atencao' | 'erro' | 'info' | 'neutro'; texto: string };
export function seloDaConta(t: ContaReceber, hoje: string): SeloDaConta {
  if (t.situacao === 'cancelado') return { familia: 'neutro', texto: 'Cancelada' };
  if (t.nota_cancelada_com_recebimento) return { familia: 'erro', texto: 'Nota cancelada: confira' };
  if (t.situacao === 'recebido') return { familia: 'ok', texto: 'Recebida' };
  if (t.antes_do_inicio) return { familia: 'neutro', texto: 'Antes do início' };
  if (t.onde === 'antecipado') return { familia: 'info', texto: 'Antecipada' };
  if (!t.vencimento) return { familia: 'erro', texto: 'Sem data: defina o prazo' };
  if (t.vencimento < hoje) return { familia: 'erro', texto: `Vencida há ${diasEntre(t.vencimento, hoje)} dia(s)` };
  if (t.vencimento === hoje) return { familia: 'erro', texto: 'Vence hoje' };
  if (t.vencimento_a_confirmar) return { familia: 'atencao', texto: 'Data a confirmar' };
  if (diasEntre(hoje, t.vencimento) <= 7) return { familia: 'atencao', texto: `Vence em ${diasEntre(hoje, t.vencimento)} dia(s)` };
  return { familia: 'neutro', texto: 'A receber' };
}
export const diasEntre = (de: string, ate: string): number => Math.round((Date.parse(`${ate}T12:00:00Z`) - Date.parse(`${de}T12:00:00Z`)) / 86400000);

export const temParcial = (t: ContaReceber): boolean => aberta(t) && (t.recebido > 0 || t.retido > 0 || t.desconto > 0);

export function textoDaNota(t: Pick<ContaReceber, 'origem' | 'nota_numero' | 'nota_de_servico' | 'parcelas_total' | 'parcela_n'>): string {
  const nota = t.nota_numero != null ? `${t.nota_de_servico ? 'NFS-e' : 'NF'} ${t.nota_numero}` : 'Sem nota';
  if (t.origem === 'nota_parcela' && (t.parcelas_total || 0) > 1) return `${nota} · ${t.parcela_n} de ${t.parcelas_total}`;
  if (t.origem === 'manual') return `${nota} · lançada à mão`;
  return nota;
}

export function textoDoOnde(t: Pick<ContaReceber, 'onde' | 'conta_id'>, apelidos: Record<string, string>): string {
  const banco = t.conta_id ? apelidos[t.conta_id] || 'banco' : '';
  return t.onde === 'carteira' ? 'Em carteira' : t.onde === 'cobranca' ? `Cobrança · ${banco}` : `Antecipada · ${banco}`;
}

// ── Filtros e totais ──
export type Mostrar = 'abertas' | 'vencidas' | 'sete' | 'trinta' | 'confirmar' | 'antecipadas' | 'recebidas' | 'canceladas' | 'antes' | 'todas';
export const MOSTRAR: Mostrar[] = ['abertas', 'vencidas', 'sete', 'trinta', 'confirmar', 'antecipadas', 'recebidas', 'canceladas', 'antes', 'todas'];
export const ROTULO_DO_MOSTRAR: Record<Mostrar, string> = {
  abertas: 'Em aberto', vencidas: 'Vencidas', sete: 'Próximos 7 dias', trinta: 'Próximos 30 dias', confirmar: 'A confirmar', antecipadas: 'Antecipadas',
  recebidas: 'Recebidas', canceladas: 'Canceladas', antes: 'Antes do início', todas: 'Tudo',
};

export function passaNoMostrar(t: ContaReceber, mostrar: Mostrar, hoje: string): boolean {
  switch (mostrar) {
    case 'abertas': return contaNosTotais(t);
    case 'vencidas': return vencida(t, hoje);
    case 'sete': return venceAte(t, hoje, 7);
    case 'trinta': return venceAte(t, hoje, 30);
    case 'confirmar': return precisaConfirmar(t) && !t.antes_do_inicio;
    case 'antecipadas': return contaNosTotais(t) && t.onde === 'antecipado';
    case 'recebidas': return t.situacao === 'recebido';
    case 'canceladas': return t.situacao === 'cancelado';
    case 'antes': return t.antes_do_inicio && t.situacao !== 'cancelado';
    default: return true;
  }
}

const semAcento = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function combina(t: ContaReceber, busca: string): boolean {
  const termos = semAcento(busca).split(/\s+/).filter(Boolean);
  if (!termos.length) return true;
  const texto = semAcento([t.numero, t.cliente_nome, t.cliente_doc, t.nota_numero, t.descricao, textoDaNota(t)].join(' '));
  return termos.every(p => texto.includes(p) || (/^\d+$/.test(p) && String(t.cliente_doc || '').includes(p)));
}

export function filtrarContas(lista: ContaReceber[], f: { mostrar: Mostrar; empresa: FiltroDeEmpresa; busca: string; hoje: string }): ContaReceber[] {
  return lista.filter(t => passaNoMostrar(t, f.mostrar, f.hoje) && passaNoFiltroDeEmpresa(t.empresa, f.empresa) && combina(t, f.busca));
}

export type Soma = { qtd: number; centavos: number };
export type Resumo = { aReceber: Soma; vencidas: Soma; sete: Soma; antecipadas: Soma; confirmar: number; porEmpresa: { empresa: string; aReceber: Soma }[] };

/** Os números do topo. Com "Todas", o somado NÃO conta o que é entre as duas empresas (regra dos dois CNPJ); o total de cada empresa conta. */
export function resumoDoReceber(lista: ContaReceber[], hoje: string, empresa: FiltroDeEmpresa): Resumo {
  const somar = (ts: ContaReceber[]): Soma => ({ qtd: ts.length, centavos: ts.reduce((s, t) => s + saldoEmCentavos(t), 0) });
  const daVista = lista.filter(t => passaNoFiltroDeEmpresa(t.empresa, empresa) && (empresa !== TODAS_AS_EMPRESAS || !t.entre_empresas));
  const abertas = daVista.filter(contaNosTotais);
  const antecipadas = abertas.filter(t => t.onde === 'antecipado');
  const empresas = [...new Set(lista.filter(contaNosTotais).map(t => t.empresa))].sort();
  return {
    aReceber: somar(abertas.filter(t => t.onde !== 'antecipado')),
    vencidas: somar(daVista.filter(t => vencida(t, hoje))),
    sete: somar(daVista.filter(t => venceAte(t, hoje, 7))),
    antecipadas: somar(antecipadas),
    confirmar: daVista.filter(t => precisaConfirmar(t) && !t.antes_do_inicio).length,
    porEmpresa: empresas.map(e => ({ empresa: e, aReceber: somar(lista.filter(t => t.empresa === e && contaNosTotais(t) && t.onde !== 'antecipado')) })),
  };
}

export const somaEmTexto = (s: Soma) => `${s.qtd} · ${formatarReais(s.centavos)}`;

/** A ordem da lista: sem data primeiro (pede alguém), depois pelo vencimento mais antigo. */
export const ordenarContas = (lista: ContaReceber[]): ContaReceber[] =>
  [...lista].sort((a, b) => String(a.vencimento || '').localeCompare(String(b.vencimento || '')) || a.numero.localeCompare(b.numero));

// ── Formulários (a mesma conta que o banco faz, para avisar antes de gravar) ──
export type ContaDoBanco = { id: string; empresa: string; apelido: string; ativo: boolean };
export const contasDaEmpresa = (contas: ContaDoBanco[], empresa: string) => contas.filter(c => c.ativo && c.empresa === empresa);
export const MOTIVO_MINIMO = 5;
export const erroDoMotivo = (motivo: string): string | null => (motivo.trim().length >= MOTIVO_MINIMO ? null : `Diga o motivo (${MOTIVO_MINIMO} letras ou mais).`);

/** Texto do campo de dinheiro ("1234.56", vazio) → centavos; nulo = inválido. */
export function centavosDoCampo(v: string): number | null {
  if (!String(v || '').trim()) return 0;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
}

export type BaixaDigitada = { dia: string; conta_id: string; recebido: string; retido: string; desconto: string; juros: string; observacao: string };

/** Quanto ficaria faltando depois da baixa digitada (centavos; nulo = campo inválido). */
export function faltaDepois(t: ContaReceber, b: BaixaDigitada): number | null {
  const [r, i, d, j] = [b.recebido, b.retido, b.desconto, b.juros].map(centavosDoCampo);
  if (r == null || i == null || d == null || j == null) return null;
  return saldoEmCentavos(t) + j - r - i - d;
}

export function erroDaBaixa(t: ContaReceber, b: BaixaDigitada, contas: ContaDoBanco[], hoje: string): string | null {
  if (!b.dia) return 'Informe o dia em que o dinheiro entrou.';
  if (b.dia > hoje) return 'O dia não pode ser no futuro.';
  if (!contasDaEmpresa(contas, t.empresa).some(c => c.id === b.conta_id)) return 'Escolha a conta bancária onde entrou.';
  const [r, i, d, j] = [b.recebido, b.retido, b.desconto, b.juros].map(centavosDoCampo);
  if (r == null || i == null || d == null || j == null) return 'Confira os valores digitados.';
  if (r + i + d <= 0) return 'Informe o que entrou, o que foi retido ou o desconto.';
  if (r + i + d > saldoEmCentavos(t) + j) return `A soma passa do que falta receber (${formatarReais(saldoEmCentavos(t))}). Se entrou a mais, informe a diferença em Juros.`;
  return null;
}

export type ManualDigitado = { empresa: string; cliente_nome: string; cliente_doc: string; valor: string; vencimento: string; nota_numero: string; servico: boolean; descricao: string };
export function erroDoManual(m: ManualDigitado): string | null {
  if (!m.empresa) return 'Escolha a empresa que vai receber.';
  if (m.cliente_nome.trim().length < 3) return 'Informe o cliente.';
  const doc = m.cliente_doc.replace(/\D/g, '');
  if (doc && doc.length !== 11 && doc.length !== 14) return 'O CNPJ ou CPF está incompleto.';
  const c = centavosDoCampo(m.valor);
  if (c == null || c <= 0) return 'Informe o valor.';
  if (!m.vencimento) return 'Informe o vencimento.';
  if (m.nota_numero.trim() && !/^\d{1,15}$/.test(m.nota_numero.trim())) return 'O número da nota é só número.';
  return null;
}

export function erroDoPrazo(documento: string, prazo: string): string | null {
  const doc = documento.replace(/\D/g, '');
  if (doc.length !== 11 && doc.length !== 14) return 'O prazo é por CNPJ ou CPF: informe o documento.';
  if (!/^\d{1,3}$/.test(prazo.trim()) || Number(prazo) > 365) return 'Informe o prazo em dias, de 0 a 365.';
  return null;
}

export type OndeDigitado = { onde: Onde; conta_id: string; antecipado_em: string; liquido: string; taxa: string };
export function erroDoOnde(t: ContaReceber, o: OndeDigitado, motivo: string, contas: ContaDoBanco[], hoje: string): string | null {
  if (o.onde !== 'carteira' && !contasDaEmpresa(contas, t.empresa).some(c => c.id === o.conta_id)) return 'Escolha a conta bancária.';
  if (o.onde === 'antecipado') {
    if (!o.antecipado_em || o.antecipado_em > hoje) return 'Informe o dia da antecipação (até hoje).';
    const l = centavosDoCampo(o.liquido);
    if (l == null || l <= 0 || l > saldoEmCentavos(t)) return `Informe o valor que caiu na conta (até ${formatarReais(saldoEmCentavos(t))}).`;
    if (centavosDoCampo(o.taxa) == null) return 'Confira a taxa.';
  }
  if (t.onde === 'antecipado' && o.onde !== 'antecipado') return erroDoMotivo(motivo);
  return null;
}

/** As recusas do banco que pedem ler de novo (a conta já não é a que a janela mostrou). */
const PEDEM_RELER = ['CR002', 'CR003', 'CR004', 'CR040', 'CR051', 'CR055'];
export const traduzirErroDoReceber = (codigo: string | undefined, mensagem: string | undefined): { texto: string; reler: boolean } => ({
  texto: codigo && codigo.startsWith('CR') && mensagem ? mensagem : mensagem ? `Não foi possível gravar: ${mensagem}` : 'Não foi possível gravar.',
  reler: !!codigo && PEDEM_RELER.includes(codigo),
});

export const formatarDoc = (d: string | null): string => {
  const s = String(d || '').replace(/\D/g, '');
  return s.length === 14 ? s.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : s.length === 11 ? s.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4') : (d || '');
};

export { centavos, dataBR, formatarReais };
