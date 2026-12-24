// As regras PURAS do borderô de antecipação (R3, 24/12/2026; banco em supabase/sql/financeiro_receber_r3.sql). Sem acesso ao banco: os testes rodam direto no Node.
// Borderô = as contas que vão juntas ao banco. Dois passos: MONTAR (as contas ficam reservadas) e CONFIRMAR O CRÉDITO, quando se anota o líquido que caiu;
// o custo (total − líquido) é dividido entre as contas pelo valor de cada uma (quem faz a conta é o banco de dados). Conta de órgão sem aceite entra, com aviso.
import { centavos, dataBR, formatarReais } from './ContasAPagar';
import { centavosDoCampo, contasDaEmpresa, formatarDoc, saldoEmCentavos, textoDaNota, type ContaDoBanco, type ContaReceber, type Evento } from './ContasAReceber';

export type SituacaoBordero = 'montado' | 'creditado' | 'cancelado';
export type Bordero = {
  id: string; numero: string; empresa: string; conta_id: string; situacao: SituacaoBordero; observacao: string | null;
  creditado_dia: string | null; bruto: number | null; liquido: number | null; cancelado_motivo: string | null;
  criado_em: string; por: string | null; atualizado_em: string; qtd: number; a_creditar: number | null; historico: Evento[] | null;
};
export type ItemDoBordero = {
  titulo_id: string; numero: string; cliente_nome: string; cliente_doc: string | null; nota_numero: number | null; nota_de_servico: boolean;
  parcela_n: number; parcelas_total: number | null; chave: string | null; vencimento: string | null; situacao: 'aberto' | 'recebido' | 'cancelado';
  onde: 'carteira' | 'cobranca' | 'antecipado'; neste: boolean; saldo: number; bruto: number | null; liquido: number | null;
};
export type BorderosLidos = { borderos: Bordero[]; itens: ItemDoBordero[] | null };

export const MAXIMO_DE_CONTAS = 200;
export const ROTULO_DA_SITUACAO: Record<SituacaoBordero, string> = { montado: 'Esperando o crédito', creditado: 'Creditado', cancelado: 'Cancelado' };
export const familiaDaSituacao = (s: SituacaoBordero): 'atencao' | 'ok' | 'neutro' => (s === 'montado' ? 'atencao' : s === 'creditado' ? 'ok' : 'neutro');

const ehObjeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const numeroOuNulo = (v: unknown): number | null | undefined => (v == null ? null : typeof v === 'number' || (typeof v === 'string' && v.trim() !== '') ? (Number.isFinite(Number(v)) ? Number(v) : undefined) : undefined);

/** O que o banco respondeu, conferido. Resposta fora do formato = nulo (a tela diz que não leu), nunca "nenhum borderô". */
export function lerBorderos(data: unknown): BorderosLidos | null {
  if (!ehObjeto(data) || !Array.isArray(data.borderos) || !(data.itens == null || Array.isArray(data.itens))) return null;
  const borderos: Bordero[] = [];
  for (const b of data.borderos) {
    if (!ehObjeto(b) || typeof b.id !== 'string' || typeof b.numero !== 'string' || !['montado', 'creditado', 'cancelado'].includes(String(b.situacao))) return null;
    const [qtd, a, bruto, liquido] = [b.qtd, b.a_creditar, b.bruto, b.liquido].map(numeroOuNulo);
    if (qtd == null || a === undefined || bruto === undefined || liquido === undefined) return null;
    borderos.push({ ...(b as unknown as Bordero), qtd, a_creditar: a, bruto, liquido });
  }
  let itens: ItemDoBordero[] | null = null;
  if (Array.isArray(data.itens)) {
    itens = [];
    for (const i of data.itens) {
      if (!ehObjeto(i) || typeof i.titulo_id !== 'string' || typeof i.numero !== 'string') return null;
      const [saldo, bruto, liquido] = [i.saldo, i.bruto, i.liquido].map(numeroOuNulo);
      if (saldo == null || bruto === undefined || liquido === undefined) return null;
      itens.push({ ...(i as unknown as ItemDoBordero), saldo, bruto, liquido });
    }
  }
  return { borderos, itens };
}

/** Por que a conta não entra num borderô desta empresa (as mesmas recusas do banco); nulo = entra. */
export function motivoQueNaoEntra(t: ContaReceber, empresa: string, hoje: string): string | null {
  if (t.empresa !== empresa) return 'É da outra empresa';
  if (t.situacao !== 'aberto') return 'Não está aberta';
  if (t.antes_do_inicio) return 'É de antes do início';
  if (t.entre_empresas) return 'É entre as empresas do grupo';
  if (t.onde === 'antecipado') return 'Já está antecipada';
  if (t.bordero_id && t.bordero_situacao !== 'cancelado') return `Já está no borderô ${t.bordero}`;
  if (!t.vencimento) return 'Sem vencimento';
  if (t.vencimento < hoje) return 'Vencida';
  if (t.nota_cancelada_com_recebimento) return 'Nota cancelada';
  if (t.valor_a_confirmar) return 'Valor a confirmar';
  if (saldoEmCentavos(t) <= 0) return 'Nada a receber';
  return null;
}

export const contasElegiveis = (titulos: readonly ContaReceber[], empresa: string, hoje: string): ContaReceber[] =>
  titulos.filter(t => !motivoQueNaoEntra(t, empresa, hoje)).sort((a, b) => String(a.vencimento).localeCompare(String(b.vencimento)) || a.numero.localeCompare(b.numero));

/** Quantas contas ficam de fora, por motivo (só das contas abertas da empresa, para a pessoa entender a lista). */
export function deForaDoBordero(titulos: readonly ContaReceber[], empresa: string, hoje: string): { motivo: string; qtd: number }[] {
  const por = new Map<string, number>();
  for (const t of titulos) {
    if (t.empresa !== empresa || t.situacao !== 'aberto' || t.antes_do_inicio) continue;
    const m = motivoQueNaoEntra(t, empresa, hoje);
    if (!m) continue;
    const chave = m.startsWith('Já está no borderô') ? 'Já está em um borderô' : m;
    por.set(chave, (por.get(chave) || 0) + 1);
  }
  return [...por.entries()].map(([motivo, qtd]) => ({ motivo, qtd })).sort((a, b) => b.qtd - a.qtd || a.motivo.localeCompare(b.motivo));
}

/** O que a pessoa precisa saber antes de mandar a conta ao banco (não impede). */
export function avisosDaConta(t: Pick<ContaReceber, 'orgao' | 'aceite_dia' | 'vencimento_a_confirmar'>): string[] {
  return [t.orgao && !t.aceite_dia ? 'Órgão sem aceite' : '', t.vencimento_a_confirmar ? 'Data a confirmar' : ''].filter(Boolean);
}

export const somaDosSaldos = (titulos: readonly ContaReceber[]): number => titulos.reduce((s, t) => s + saldoEmCentavos(t), 0);

export function erroDaMontagem(empresa: string, contaId: string, contas: readonly ContaDoBanco[], marcadas: number, incluindo = false): string | null {
  if (!incluindo) {
    if (!empresa) return 'Escolha a empresa.';
    if (!contasDaEmpresa([...contas], empresa).some(c => c.id === contaId)) return 'Escolha a conta bancária.';
  }
  if (!marcadas) return 'Marque ao menos uma conta.';
  if (marcadas > MAXIMO_DE_CONTAS) return `Um borderô leva até ${MAXIMO_DE_CONTAS} contas.`;
  return null;
}

/** O custo da antecipação (total − líquido), em centavos, e o quanto é do total; nulo enquanto o líquido não serve. */
export function custoDoCredito(totalCentavos: number, liquido: string): { custo: number; percentual: number } | null {
  const l = centavosDoCampo(liquido);
  if (l == null || l <= 0 || l > totalCentavos || totalCentavos <= 0) return null;
  return { custo: totalCentavos - l, percentual: Math.round(((totalCentavos - l) / totalCentavos) * 10000) / 100 };
}

export function erroDoCredito(dia: string, liquido: string, totalCentavos: number, hoje: string): string | null {
  if (!dia) return 'Informe o dia em que o dinheiro caiu.';
  if (dia > hoje) return 'O dia não pode ser no futuro.';
  if (!custoDoCredito(totalCentavos, liquido)) return `Informe o que caiu na conta: maior que zero e até o total das contas (${formatarReais(totalCentavos)}).`;
  return null;
}

export const percentualEmTexto = (p: number): string => `${p.toFixed(2).replace('.', ',')}%`;
export const valorDoBordero = (b: Pick<Bordero, 'situacao' | 'a_creditar' | 'liquido'>): number | null =>
  (b.situacao === 'montado' ? (b.a_creditar == null ? null : centavos(b.a_creditar)) : b.situacao === 'creditado' && b.liquido != null ? centavos(b.liquido) : null);

export const notaDoItem = (i: Pick<ItemDoBordero, 'nota_numero' | 'nota_de_servico' | 'parcelas_total' | 'parcela_n'>): string =>
  textoDaNota({ ...i, origem: (i.parcelas_total || 0) > 1 ? 'nota_parcela' : 'nota_sem_parcela' });

/** A relação para levar ao banco (ou, depois do crédito, o que caiu e o custo de cada uma). */
export function planilhaDoBordero(b: Bordero, itens: readonly ItemDoBordero[]) {
  const creditado = b.situacao === 'creditado';
  return [{
    nome: 'Borderô',
    colunas: [{ rotulo: 'Conta' }, { rotulo: 'Cliente', largura: 34 }, { rotulo: 'CNPJ/CPF', largura: 20 }, { rotulo: 'Nota', largura: 20 }, { rotulo: 'Chave da NF-e', largura: 46 }, { rotulo: 'Vencimento', largura: 12 },
      { rotulo: 'Valor', formato: 'moeda' as const }, ...(creditado ? [{ rotulo: 'Líquido', formato: 'moeda' as const }, { rotulo: 'Custo', formato: 'moeda' as const }] : [])],
    linhas: itens.map(i => {
      const valor = creditado && i.bruto != null ? i.bruto : i.saldo;
      return [i.numero, i.cliente_nome, formatarDoc(i.cliente_doc), notaDoItem(i), i.chave || '', dataBR(i.vencimento), valor,
        ...(creditado ? [i.liquido ?? 0, (centavos(valor) - centavos(i.liquido ?? 0)) / 100] : [])];
    }),
  }];
}
