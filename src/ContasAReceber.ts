// As regras PURAS das contas a receber (R1, 24/12/2026; banco em supabase/sql/financeiro_receber_r1.sql). Sem acesso ao banco: os testes rodam direto no Node.
// Uma conta nasce do XML da nota emitida (parcela ou a nota inteira) ou é lançada à mão. Vencimento vazio = o cliente ainda não tem prazo. A baixa pode ser parcial, com imposto retido,
// desconto e juros: falta receber = valor + juros − (recebido + retido + desconto).
// Locação de rádios (L3, 26/12/2026, supabase/sql/locacao_l3.sql): a rotina do dia 1 lança a conta do mês com a origem "locacao" (sem nota).
// R2 (24/12/2026, supabase/sql/financeiro_receber_r2.sql): o órgão público. Etapas nota emitida → aceite → liquidação → pagamento; com o aceite o vencimento passa a contar dele.
import { centavos, dataBR, erroDoComprovante, formatarReais } from './ContasAPagar';
import { passaNoFiltroDeEmpresa, TODAS_AS_EMPRESAS, type FiltroDeEmpresa } from './Empresas';
import type { CobrancaDaLocacao } from './Locacao';

export type Onde = 'carteira' | 'cobranca' | 'antecipado';
export type Situacao = 'aberto' | 'recebido' | 'cancelado';

export type Baixa = {
  id: string; dia: string; conta_id: string; recebido: number; retido: number; desconto: number; juros: number;
  observacao: string | null; por: string | null; estornada_em: string | null; estorno_motivo: string | null;
  comprovante: string | null; comprovante_nome: string | null;
};
export type Evento = { em: string; por: string; texto: string };

export type ContaReceber = {
  id: string; numero: string; empresa: string; origem: 'nota_parcela' | 'nota_sem_parcela' | 'manual' | 'locacao';
  chave: string | null; parcela_n: number; parcela_numero: string | null; parcelas_total: number | null;
  cliente_id: string | null; cliente_nome: string; cliente_doc: string | null; entre_empresas: boolean;
  nota_numero: number | null; nota_serie: number | null; nota_de_servico: boolean; emissao_dia: string | null; descricao: string | null;
  vencimento: string | null; vencimento_a_confirmar: boolean; valor: number; valor_a_confirmar: boolean; situacao: Situacao; antes_do_inicio: boolean;
  onde: Onde; conta_id: string | null; antecipado_em: string | null; antecipacao_taxa: number | null; antecipacao_liquido: number | null;
  nota_cancelada_com_recebimento: boolean; cancelado_motivo: string | null; cancelado_origem: 'pessoa' | 'nota' | null;
  recebido: number; retido: number; desconto: number; juros: number; atualizado_em: string;
  /** Quando a conta nasceu no sistema (para marcar a que chegou com o mês já fechado). Ausente enquanto o banco não tem essa leitura. */
  criado_em?: string | null;
  /** O cliente é órgão público (marcado no prazo do cliente ou no cadastro fiscal): o vencimento conta do aceite. */
  orgao: boolean; aceite_dia: string | null; liquidacao_dia: string | null;
  /** O borderô de antecipação em que a conta está (R3). Montado = reservada: não se recebe, cancela nem muda de valor ou de lugar. */
  bordero_id: string | null; bordero: string | null; bordero_situacao: 'montado' | 'creditado' | 'cancelado' | null;
  historico: Evento[] | null; baixas: Baixa[] | null;
  /** Conta lançada à mão cujo XML já foi guardado: o sistema não cria outra, a pessoa decide trocar. */
  xml_guardado?: boolean;
  /** Veio da carga do Focco (24/12/2026): quando o XML da nota chegar, a conta do XML a substitui. */
  do_focco?: boolean;
  /** Conta de locação: o que foi cobrado e se o registro mudou depois (a tela junta à leitura das contas). */
  locacao?: CobrancaDaLocacao | null;
};
export type PrazoDoCliente = { documento: string; cliente_nome: string | null; prazo_dias: number; sobrepoe_nota: boolean; orgao_publico: boolean };
/** Quantos dias o cliente levou, em média, nas contas já recebidas. */
export type MediaDoCliente = { documento: string; cliente_nome: string; contas: number; dias_emissao: number | null; dias_aceite: number | null };
export type NotaSemXml = { empresa: string; numero: number; servico: boolean; dia: string; ops: string };
export type ReceberLido = { hoje: string; inicio: string; titulos: ContaReceber[]; prazos: PrazoDoCliente[]; sem_xml: { total: number; linhas: NotaSemXml[] }; medias: MediaDoCliente[] };

const ehObjeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const numeroDe = (v: unknown): number => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);

/** O que o banco respondeu, conferido. Resposta fora do formato = nulo (a tela diz que não leu), nunca "nenhuma conta". */
export function lerReceber(data: unknown): ReceberLido | null {
  if (!ehObjeto(data) || typeof data.hoje !== 'string' || !Array.isArray(data.titulos) || !Array.isArray(data.prazos) || !ehObjeto(data.sem_xml) || !Array.isArray(data.sem_xml.linhas) || !Array.isArray(data.medias)) return null;
  const titulos: ContaReceber[] = [];
  for (const t of data.titulos) {
    if (!ehObjeto(t) || typeof t.id !== 'string' || typeof t.numero !== 'string' || typeof t.empresa !== 'string') return null;
    const n = { valor: numeroDe(t.valor), recebido: numeroDe(t.recebido), retido: numeroDe(t.retido), desconto: numeroDe(t.desconto), juros: numeroDe(t.juros) };
    if (Object.values(n).some(x => !Number.isFinite(x))) return null;
    titulos.push({ ...(t as unknown as ContaReceber), ...n, orgao: t.orgao === true, aceite_dia: (t.aceite_dia as string) || null, liquidacao_dia: (t.liquidacao_dia as string) || null, bordero_id: (t.bordero_id as string) || null, bordero: (t.bordero as string) || null, bordero_situacao: (t.bordero_situacao as ContaReceber['bordero_situacao']) || null, antecipacao_taxa: t.antecipacao_taxa == null ? null : numeroDe(t.antecipacao_taxa), antecipacao_liquido: t.antecipacao_liquido == null ? null : numeroDe(t.antecipacao_liquido) });
  }
  return {
    hoje: data.hoje, inicio: String(data.inicio || '2026-12-01'), titulos, prazos: data.prazos as PrazoDoCliente[],
    sem_xml: { total: numeroDe(data.sem_xml.total) || 0, linhas: data.sem_xml.linhas as NotaSemXml[] },
    medias: data.medias as MediaDoCliente[],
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

/** Em que grupo da Lista a conta entra (visual novo, 26/12/2026): o que pede alguém primeiro. A antecipada sai do prazo porque já não se cobra do cliente. */
export type GrupoDaConta = 'semdata' | 'vencida' | 'sete' | 'trinta' | 'depois' | 'antecipada' | 'antes' | 'recebida' | 'cancelada';
export function grupoDaConta(t: ContaReceber, hoje: string): GrupoDaConta {
  if (t.situacao === 'cancelado') return 'cancelada';
  if (t.situacao === 'recebido') return 'recebida';
  if (t.antes_do_inicio) return 'antes';
  if (t.onde === 'antecipado') return 'antecipada';
  if (!t.vencimento) return 'semdata';
  if (vencida(t, hoje)) return 'vencida';
  return venceAte(t, hoje, 7) ? 'sete' : venceAte(t, hoje, 30) ? 'trinta' : 'depois';
}

export type SeloDaConta = { familia: 'ok' | 'atencao' | 'erro' | 'info' | 'neutro'; texto: string };
export function seloDaConta(t: ContaReceber, hoje: string): SeloDaConta {
  if (t.situacao === 'cancelado') return { familia: 'neutro', texto: 'Cancelada' };
  if (t.nota_cancelada_com_recebimento) return { familia: 'erro', texto: 'Nota cancelada: confira' };
  if (t.situacao === 'recebido') return { familia: 'ok', texto: 'Recebida' };
  if (t.antes_do_inicio) return { familia: 'neutro', texto: 'Antes do início' };
  if (t.onde === 'antecipado') return { familia: 'info', texto: 'Antecipada' };
  const semAceite = diasSemAceite(t, hoje);
  if (semAceite != null) return { familia: 'erro', texto: `Sem aceite há ${semAceite} dias` };
  if (!t.vencimento) return { familia: 'erro', texto: 'Sem data: defina o prazo' };
  if (t.vencimento < hoje) return { familia: 'erro', texto: `Vencida há ${diasEntre(t.vencimento, hoje)} dia(s)` };
  if (t.vencimento === hoje) return { familia: 'erro', texto: 'Vence hoje' };
  if (t.vencimento_a_confirmar) return { familia: 'atencao', texto: 'Data a confirmar' };
  if (diasEntre(hoje, t.vencimento) <= 7) return { familia: 'atencao', texto: `Vence em ${diasEntre(hoje, t.vencimento)} dia(s)` };
  return { familia: 'neutro', texto: 'A receber' };
}
export const diasEntre = (de: string, ate: string): number => Math.round((Date.parse(`${ate}T12:00:00Z`) - Date.parse(`${de}T12:00:00Z`)) / 86400000);

/** Órgão público sem o aceite anotado há mais que isto, contado da emissão, pede atenção. */
export const DIAS_SEM_ACEITE = 15;
/** Os dias desde a emissão da conta de órgão que ainda não tem aceite há mais de 15; nulo = não é o caso (a lançada à mão não diz a emissão). */
export function diasSemAceite(t: ContaReceber, hoje: string): number | null {
  if (!t.orgao || t.aceite_dia || !t.emissao_dia || !contaNosTotais(t) || t.onde === 'antecipado') return null;
  const dias = diasEntre(t.emissao_dia, hoje);
  return dias > DIAS_SEM_ACEITE ? dias : null;
}

const diaMes = (d: string) => dataBR(d).slice(0, 5);
/** A linha miúda da lista: em que passo está no órgão. Vazio = não é de órgão. */
export function passoNoOrgao(t: Pick<ContaReceber, 'orgao' | 'aceite_dia' | 'liquidacao_dia' | 'situacao'>): string {
  if (t.aceite_dia) return `Aceite ${diaMes(t.aceite_dia)}${t.liquidacao_dia ? ` · liquidada ${diaMes(t.liquidacao_dia)}` : ''}`;
  return t.orgao && t.situacao === 'aberto' ? 'Aguardando aceite' : '';
}

export type Etapa = { rotulo: string; dia: string | null; dias: number | null };
/** Nota emitida → aceite → liquidação → pagamento, cada passo com os dias desde o anterior que tem data. O pagamento é o último recebimento de uma conta recebida. */
export function etapasNoOrgao(t: Pick<ContaReceber, 'emissao_dia' | 'aceite_dia' | 'liquidacao_dia' | 'situacao'>, baixas: readonly Baixa[]): Etapa[] {
  const pagas = baixas.filter(b => !b.estornada_em).map(b => b.dia).sort();
  const pagamento = t.situacao === 'recebido' && pagas.length ? pagas[pagas.length - 1] : null;
  let anterior: string | null = null;
  return ([['Nota emitida', t.emissao_dia], ['Aceite', t.aceite_dia], ['Liquidação', t.liquidacao_dia], ['Pagamento', pagamento]] as [string, string | null][]).map(([rotulo, dia]) => {
    const dias: number | null = dia && anterior ? diasEntre(anterior, dia) : null;
    if (dia) anterior = dia;
    return { rotulo, dia, dias };
  });
}

export const temParcial = (t: ContaReceber): boolean => aberta(t) && (t.recebido > 0 || t.retido > 0 || t.desconto > 0);

export function textoDaNota(t: Pick<ContaReceber, 'origem' | 'nota_numero' | 'nota_de_servico' | 'parcelas_total' | 'parcela_n'> & Partial<Pick<ContaReceber, 'do_focco' | 'parcela_numero' | 'descricao'>>): string {
  if (t.origem === 'locacao') return t.descricao || 'Locação de rádios';
  const nota = t.nota_numero != null ? `${t.nota_de_servico ? 'NFS-e' : 'NF'} ${t.nota_numero}` : 'Sem nota';
  if (t.origem === 'nota_parcela' && (t.parcelas_total || 0) > 1) return `${nota} · ${t.parcela_n} de ${t.parcelas_total}`;
  if (t.do_focco) return `${nota}${t.parcela_numero ? ` · parc. ${t.parcela_numero}` : ''} · veio do Focco`;
  if (t.origem === 'manual') return `${nota} · lançada à mão`;
  return nota;
}

export function textoDoOnde(t: Pick<ContaReceber, 'onde' | 'conta_id'>, apelidos: Record<string, string>): string {
  const banco = t.conta_id ? apelidos[t.conta_id] || 'banco' : '';
  return t.onde === 'carteira' ? 'Em carteira' : t.onde === 'cobranca' ? `Cobrança · ${banco}` : `Antecipada · ${banco}`;
}

// ── Filtros e totais ──
export type Mostrar = 'abertas' | 'vencidas' | 'sete' | 'trinta' | 'confirmar' | 'semaceite' | 'orgaos' | 'bordero' | 'antecipadas' | 'recebidas' | 'canceladas' | 'antes' | 'todas';
export const MOSTRAR: Mostrar[] = ['abertas', 'vencidas', 'sete', 'trinta', 'confirmar', 'semaceite', 'orgaos', 'bordero', 'antecipadas', 'recebidas', 'canceladas', 'antes', 'todas'];
export const ROTULO_DO_MOSTRAR: Record<Mostrar, string> = {
  abertas: 'Em aberto', vencidas: 'Vencidas', sete: 'Próximos 7 dias', trinta: 'Próximos 30 dias', confirmar: 'A confirmar', semaceite: 'Órgão sem aceite', orgaos: 'Órgãos públicos', bordero: 'No borderô, a creditar', antecipadas: 'Antecipadas',
  recebidas: 'Recebidas', canceladas: 'Canceladas', antes: 'Antes do início', todas: 'Tudo',
};

export function passaNoMostrar(t: ContaReceber, mostrar: Mostrar, hoje: string): boolean {
  switch (mostrar) {
    case 'abertas': return contaNosTotais(t);
    case 'vencidas': return vencida(t, hoje);
    case 'sete': return venceAte(t, hoje, 7);
    case 'trinta': return venceAte(t, hoje, 30);
    case 'confirmar': return precisaConfirmar(t) && !t.antes_do_inicio;
    case 'semaceite': return contaNosTotais(t) && t.orgao && !t.aceite_dia && t.onde !== 'antecipado';
    case 'orgaos': return contaNosTotais(t) && t.orgao;
    case 'bordero': return contaNosTotais(t) && t.bordero_situacao === 'montado';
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
export type Resumo = { aReceber: Soma; vencidas: Soma; sete: Soma; antecipadas: Soma; confirmar: number; semAceite: number; porEmpresa: { empresa: string; aReceber: Soma }[] };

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
    semAceite: daVista.filter(t => diasSemAceite(t, hoje) != null).length,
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

// ── O aceite e a liquidação (as mesmas recusas do banco: CR070 a CR084) ──
export function erroDoAceite(t: ContaReceber, dia: string, motivo: string, hoje: string): string | null {
  if (!dia) return 'Informe o dia do aceite.';
  const minimo = t.origem === 'manual' ? '2020-01-01' : t.emissao_dia || '2020-01-01';
  if (dia > hoje || dia < minimo) return 'O aceite é de hoje para trás, e não antes da emissão da nota.';
  if (t.liquidacao_dia && dia > t.liquidacao_dia) return 'O aceite não pode ser depois da liquidação.';
  if (t.aceite_dia === dia) return 'O aceite já é deste dia.';
  return t.aceite_dia ? erroDoMotivo(motivo) : null;
}
export function erroDaLiquidacao(t: ContaReceber, dia: string, motivo: string, hoje: string): string | null {
  if (!t.aceite_dia) return 'Anote o aceite antes da liquidação.';
  if (!dia) return 'Informe o dia da liquidação.';
  if (dia > hoje || dia < t.aceite_dia) return 'A liquidação é entre o dia do aceite e hoje.';
  if (t.liquidacao_dia === dia) return 'A liquidação já é deste dia.';
  return t.liquidacao_dia ? erroDoMotivo(motivo) : null;
}
/** O vencimento que o banco vai pôr ao anotar o aceite (só conta aberta com prazo do cliente); nulo = a data não muda. */
export const vencimentoPeloAceite = (t: Pick<ContaReceber, 'situacao'>, dia: string, prazo: PrazoDoCliente | null): string | null =>
  (t.situacao === 'aberto' && prazo && dia ? somarDias(dia, prazo.prazo_dias) : null);

/** O comprovante do recebimento é opcional; o arquivo escolhido segue a mesma regra das contas a pagar. */
export const erroDoArquivoOpcional = (arquivo: { name: string; size: number; type: string } | null): string => (arquivo ? erroDoComprovante(arquivo) : '');

// ── Prazos e médias ──
export type LinhaDePrazo = { documento: string; cliente_nome: string; prazo: PrazoDoCliente | null; media: MediaDoCliente | null };
/** Quem tem prazo definido ou já pagou alguma conta, pelo nome. */
export function linhasDePrazos(prazos: readonly PrazoDoCliente[], medias: readonly MediaDoCliente[]): LinhaDePrazo[] {
  const por = new Map<string, LinhaDePrazo>();
  for (const p of prazos) por.set(p.documento, { documento: p.documento, cliente_nome: p.cliente_nome || '', prazo: p, media: null });
  for (const m of medias) {
    const l = por.get(m.documento) ?? { documento: m.documento, cliente_nome: m.cliente_nome, prazo: null, media: null };
    por.set(m.documento, { ...l, cliente_nome: l.cliente_nome || m.cliente_nome, media: m });
  }
  return [...por.values()].sort((a, b) => semAcento(a.cliente_nome).localeCompare(semAcento(b.cliente_nome)) || a.documento.localeCompare(b.documento));
}
export function textoDaMedia(m: MediaDoCliente | null): string {
  if (!m) return 'Ainda não pagou nenhuma conta';
  const partes = [m.dias_emissao != null ? `${m.dias_emissao} dia(s) da emissão` : '', m.dias_aceite != null ? `${m.dias_aceite} do aceite` : ''].filter(Boolean);
  return `${partes.join(' · ') || 'sem data para contar'} (${m.contas} conta(s))`;
}

/** Reservada num borderô ainda não creditado: receber, cancelar, mudar valor ou lugar esperam. */
export const reservadaNoBordero = (t: Pick<ContaReceber, 'bordero_situacao' | 'situacao'>): boolean => t.situacao === 'aberto' && t.bordero_situacao === 'montado';

/** As recusas do banco que pedem ler de novo (a conta já não é a que a janela mostrou). */
const PEDEM_RELER = ['CR002', 'CR003', 'CR004', 'CR040', 'CR047', 'CR051', 'CR055', 'CR090', 'BO003', 'BO004', 'BO005', 'BO021'];
export const traduzirErroDoReceber = (codigo: string | undefined, mensagem: string | undefined): { texto: string; reler: boolean } => ({
  texto: codigo && /^(CR|BO)/.test(codigo) && mensagem ? mensagem : mensagem ? `Não foi possível gravar: ${mensagem}` : 'Não foi possível gravar.',
  reler: !!codigo && PEDEM_RELER.includes(codigo),
});

export const formatarDoc = (d: string | null): string => {
  const s = String(d || '').replace(/\D/g, '');
  return s.length === 14 ? s.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : s.length === 11 ? s.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4') : (d || '');
};

export { centavos, dataBR, formatarReais };
