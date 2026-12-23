// Cartões de crédito, fatia C1 (16/12/2026, pedido do setor financeiro): cadastro, forma de pagamento da compra e em que fatura cai cada parcela. Regras puras.
// A conta que VALE é a do banco (cartao_parcelas, em supabase/sql/cartoes_c1.sql); a daqui mostra a prévia e precisa dar o mesmo resultado.
import type { CodigoDeEmpresa } from './Empresas';

export type FormaDePagamento = 'credito' | 'debito' | 'pix' | 'boleto' | 'deposito' | 'dinheiro';
export const FORMAS_DE_PAGAMENTO: { id: FormaDePagamento; rotulo: string }[] = [
  { id: 'credito', rotulo: 'Cartão de crédito' }, { id: 'boleto', rotulo: 'Boleto' }, { id: 'pix', rotulo: 'Pix' }, { id: 'deposito', rotulo: 'Depósito' }, { id: 'debito', rotulo: 'Cartão de débito' }, { id: 'dinheiro', rotulo: 'Dinheiro' },
];
export const rotuloDaForma = (f: string) => FORMAS_DE_PAGAMENTO.find(x => x.id === f)?.rotulo || f;

export type Cartao = { id: string; empresa: string; apelido: string; banco: string; final4: string; dia_fechamento: number; dia_vencimento: number; ativo: boolean };
export const nomeDoCartao = (c: Pick<Cartao, 'apelido' | 'final4' | 'empresa'>) => `${c.apelido} (${c.empresa}, final ${c.final4})`;

/** O que a pessoa preenche para um fornecedor (ou para um gasto avulso). */
export type FormDoPagamento = { forma: FormaDePagamento | ''; cartao_id: string; parcelas: string; dia_compra: string; mercado_livre: boolean; valor: string };
export const formVazio = (hoje: string, valor = ''): FormDoPagamento => ({ forma: '', cartao_id: '', parcelas: '1', dia_compra: hoje, mercado_livre: false, valor });

/** '' = pode gravar. `pedeValor`: a pessoa vê valores (quem não vê não informa; o banco usa o da cotação). */
export function erroDoPagamento(f: FormDoPagamento, hoje: string, pedeValor: boolean): string {
  if (!f.forma) return 'Diga a forma de pagamento.';
  if (f.forma !== 'credito') return '';
  if (!f.cartao_id) return 'Escolha o cartão.';
  const p = Number(f.parcelas);
  if (!Number.isInteger(p) || p < 1 || p > 48) return 'Diga em quantas vezes (de 1 a 48).';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.dia_compra) || f.dia_compra > hoje || f.dia_compra < '2025-01-01') return 'Diga o dia da compra no cartão (não pode ser no futuro).';
  if (pedeValor && !(Number(f.valor) > 0)) return 'Diga o valor lançado no cartão.';
  return '';
}

export const entreEmpresas = (empresaDoCartao: string, empresaDaCompra: CodigoDeEmpresa | string | null | undefined) => !!empresaDoCartao && !!empresaDaCompra && empresaDoCartao !== empresaDaCompra;

// ── Em que fatura cai cada parcela ──
const ultimoDia = (ano: number, mes0: number) => new Date(Date.UTC(ano, mes0 + 1, 0)).getUTCDate();
const iso = (ano: number, mes0: number, dia: number) => new Date(Date.UTC(ano, mes0, dia)).toISOString().slice(0, 10);

export type Parcela = { n: number; fatura_mes: string; vencimento: string };
/** Compra no dia do fechamento (ou depois) cai na fatura do mês seguinte; dia que o mês não tem vale o último. */
export function parcelasDaCompra(dia: string, fechamento: number, vencimento: number, parcelas: number): Parcela[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return [];
  const ano = +dia.slice(0, 4), mes0 = +dia.slice(5, 7) - 1, d = +dia.slice(8, 10);
  const primeira = d >= Math.min(fechamento, ultimoDia(ano, mes0)) ? mes0 + 1 : mes0;
  return Array.from({ length: parcelas }, (_, i) => {
    const fm = primeira + i;
    const pg = vencimento <= fechamento ? fm + 1 : fm;
    const anoPg = ano + Math.floor(pg / 12), mesPg = ((pg % 12) + 12) % 12;
    return { n: i + 1, fatura_mes: iso(ano, fm, 1), vencimento: iso(anoPg, mesPg, Math.min(vencimento, ultimoDia(anoPg, mesPg))) };
  });
}

/** Divide em centavos inteiros; os que sobram vão na primeira parcela. */
export function valoresDasParcelas(total: number, parcelas: number): number[] {
  const centavos = Math.round(total * 100);
  if (!(centavos > 0) || parcelas < 1) return [];
  const base = Math.floor(centavos / parcelas);
  return Array.from({ length: parcelas }, (_, i) => (i === 0 ? centavos - base * (parcelas - 1) : base) / 100);
}

export const nomeDoMes = (fatura_mes: string) => {
  const nomes = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  return `${nomes[+fatura_mes.slice(5, 7) - 1] || '?'} de ${fatura_mes.slice(0, 4)}`;
};

// ── As faturas ──
export type LancamentoDoCartao = {
  id: string; pedido_id: string; numero_pedido: string; pedido_fora: boolean; estorno: boolean; descricao: string; fornecedor: string; cartao_id: string; mercado_livre: boolean; parcelas: number; dia_compra: string;
  empresa: string; empresa_compra: string; valor: number | null; parcelas_valores: number[]; faturas: Parcela[];
  /** 23/12/2026: a linha que uma assinatura no cartão gerou sozinha (vazio = lançada por uma pessoa ou pelo pedido). */
  conta_fixa_id: string;
};
export type ItemDaFatura = { lancamento: LancamentoDoCartao; parcela: Parcela; valor: number | null };
export type Fatura = { cartao_id: string; fatura_mes: string; vencimento: string; itens: ItemDaFatura[]; total: number; semValor: number };

/** As faturas de um mês (o do fechamento), uma por cartão, com o total. Item sem valor (quem não vê) é contado à parte, nunca como zero. */
export function faturasDoMes(lancamentos: LancamentoDoCartao[], fatura_mes: string): Fatura[] {
  const porCartao = new Map<string, Fatura>();
  for (const l of lancamentos) {
    for (const p of l.faturas) {
      if (p.fatura_mes !== fatura_mes) continue;
      const f = porCartao.get(l.cartao_id) || { cartao_id: l.cartao_id, fatura_mes, vencimento: p.vencimento, itens: [], total: 0, semValor: 0 };
      const valor = l.parcelas_valores[p.n - 1] ?? null;
      f.itens.push({ lancamento: l, parcela: p, valor });
      if (valor == null) f.semValor++; else f.total = Math.round((f.total + valor) * 100) / 100;
      porCartao.set(l.cartao_id, f);
    }
  }
  for (const f of porCartao.values()) f.itens.sort((a, b) => a.lancamento.dia_compra.localeCompare(b.lancamento.dia_compra) || a.lancamento.numero_pedido.localeCompare(b.lancamento.numero_pedido));
  return [...porCartao.values()];
}

/** Os meses que têm alguma parcela, mais o de hoje. */
export function mesesComFatura(lancamentos: LancamentoDoCartao[], hoje: string): string[] {
  const meses = new Set<string>([hoje.slice(0, 7) + '-01']);
  for (const l of lancamentos) for (const p of l.faturas) meses.add(p.fatura_mes);
  return [...meses].sort();
}

/** C2: a previsão de pagamento do pedido pago no cartão sai (está na fatura). Com um fornecedor só no pedido, vale qualquer lançamento dele. */
export function tirarAsDoCartao<T extends { pedido_id: string; cotacao_id: string | null }>(linhas: T[], noCartao: { pedido_id: string; cotacao_id: string | null }[]): { ficam: T[]; saem: number } {
  const porPedido = new Map<string, number>();
  for (const l of linhas) porPedido.set(l.pedido_id, (porPedido.get(l.pedido_id) || 0) + 1);
  const ficam = linhas.filter(l => !noCartao.some(p => p.pedido_id === l.pedido_id && ((p.cotacao_id || null) === (l.cotacao_id || null) || porPedido.get(l.pedido_id) === 1)));
  return { ficam, saem: linhas.length - ficam.length };
}

// ── Fechar a fatura (C2) ──
/** O dia em que a fatura do mês fecha (o último do mês, se o mês não tem o dia). */
export function diaDoFechamento(fatura_mes: string, fechamento: number): string {
  const ano = +fatura_mes.slice(0, 4), mes0 = +fatura_mes.slice(5, 7) - 1;
  return iso(ano, mes0, Math.min(fechamento, ultimoDia(ano, mes0)));
}
/** O título da fatura, como o Financeiro o vê (nulo = a fatura está aberta). */
export type TituloDaFatura = { id: string; numero: string; situacao: string; valor: number };
export const chaveDaFatura = (cartao_id: string, fatura_mes: string) => `cartao:${cartao_id}:${fatura_mes}`;
/** '' = pode fechar. A mesma conta do banco (cartao_fatura_fechar), para avisar antes. */
export function motivoQueNaoFecha(f: Fatura, fechamento: number, hoje: string): string {
  const fecha = diaDoFechamento(f.fatura_mes, fechamento);
  if (fecha > hoje) return `Esta fatura ainda não fechou no banco (fecha em ${fecha.slice(8, 10)}/${fecha.slice(5, 7)}).`;
  if (f.semValor) return 'Há linha sem valor na fatura.';
  return f.total > 0 ? '' : 'A soma da fatura não dá um valor a pagar.';
}

/** O que o cadastro do cartão precisa. */
export type FormDoCartao = { empresa: string; apelido: string; banco: string; final4: string; dia_fechamento: string; dia_vencimento: string };
export function erroDoCartao(f: FormDoCartao): string {
  if (!f.empresa) return 'Diga de qual empresa é o cartão.';
  if (!f.apelido.trim()) return 'Dê um nome ao cartão (ex.: "Compras ACN").';
  if (!/^\d{4}$/.test(f.final4)) return 'Informe só os 4 últimos dígitos.';
  const dia = (v: string) => Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 31;
  if (!dia(f.dia_fechamento)) return 'Diga o dia do fechamento (1 a 31).';
  return dia(f.dia_vencimento) ? '' : 'Diga o dia do vencimento (1 a 31).';
}

export const FRASE_DO_ERRO_DO_CARTAO: Record<string, string> = {
  CC001: 'Diga a forma de pagamento.', CC002: 'Só pedido comprado ou recebido tem forma de pagamento.', CC003: 'Escolha um cartão ativo.', CC004: 'Diga em quantas vezes (de 1 a 48).',
  CC005: 'Diga o dia da compra no cartão (não pode ser no futuro).', CC006: 'Diga o valor lançado no cartão.', CC007: 'Escreva o motivo (5 letras ou mais).', CC008: 'Escreva o que é o gasto.',
  CC009: 'O pedido não diz a empresa que comprou.', CC010: 'O lançamento mudou enquanto a tela estava aberta. Leia de novo.',
  CC011: 'Escolha o centro de custo (um, ou vários em porcentagem que somem 100).',
};

// ── Estorno esperado (23/12/2026, item 6 dos pedidos do Financeiro; banco em supabase/sql/cartoes_estorno_assinatura.sql) ──
// O Financeiro anota que um estorno é esperado (valor, dia da compra, data) e depois LIGA a linha de crédito que veio na fatura.
export type SituacaoGravadaDoEstorno = 'esperado' | 'recebido' | 'cancelado';
export type EstornoEsperado = {
  id: string; numero: string; cartao_id: string; empresa: string; pagamento_id: string; descricao: string; fornecedor: string; dia_compra: string; fatura_ref: string;
  valor: number; data_esperada: string; situacao: SituacaoGravadaDoEstorno; credito_id: string; valor_recebido: number | null; recebido_em: string;
  cancelado_motivo: string; atualizado_em: string; historico: { em: string; por: string; acao: string; texto: string }[];
};

/** Quantas faturas do banco precisam fechar, depois da fatura da compra, para o estorno que não veio ficar vermelho (escolha do Matheus, 23/12/2026). */
export const FATURAS_PARA_FICAR_VERMELHO = 2;

const somarMesesDaFatura = (primeiroDia: string, n: number): string => iso(+primeiroDia.slice(0, 4), +primeiroDia.slice(5, 7) - 1 + n, 1);

/** Quantas faturas (do banco, pelo dia do fechamento) já fecharam depois da fatura de referência. */
export function faturasQueFecharamDepois(faturaRef: string, fechamento: number, hoje: string): number {
  if (!/^\d{4}-\d{2}-01$/.test(faturaRef)) return 0;
  let n = 0;
  for (let i = 1; i <= 36; i++) {
    if (diaDoFechamento(somarMesesDaFatura(faturaRef, i), fechamento) > hoje) break;
    n++;
  }
  return n;
}

export type SituacaoDoEstorno = { chave: 'esperando' | 'passou_da_data' | 'nao_veio' | 'veio' | 'veio_diferente' | 'cancelado'; rotulo: string; tom: 'neutro' | 'atencao' | 'erro' | 'ok'; pedeAcao: boolean };
/** Como o estorno aparece: vermelho só quando passaram 2 faturas sem ele; âmbar quando passou a data que o Financeiro esperava. */
export function situacaoDoEstorno(e: Pick<EstornoEsperado, 'situacao' | 'fatura_ref' | 'data_esperada' | 'valor' | 'valor_recebido'>, fechamento: number, hoje: string): SituacaoDoEstorno {
  if (e.situacao === 'cancelado') return { chave: 'cancelado', rotulo: 'Cancelado', tom: 'neutro', pedeAcao: false };
  if (e.situacao === 'recebido') {
    const diferente = e.valor_recebido != null && Math.round(e.valor_recebido * 100) !== Math.round(e.valor * 100);
    return diferente ? { chave: 'veio_diferente', rotulo: 'Veio com outro valor', tom: 'atencao', pedeAcao: false } : { chave: 'veio', rotulo: 'Veio', tom: 'ok', pedeAcao: false };
  }
  const depois = faturasQueFecharamDepois(e.fatura_ref, fechamento, hoje);
  if (depois >= FATURAS_PARA_FICAR_VERMELHO) return { chave: 'nao_veio', rotulo: `Não veio em ${depois} faturas`, tom: 'erro', pedeAcao: true };
  if (e.data_esperada && e.data_esperada < hoje) return { chave: 'passou_da_data', rotulo: 'Passou da data esperada', tom: 'atencao', pedeAcao: false };
  return { chave: 'esperando', rotulo: 'Esperando', tom: 'neutro', pedeAcao: false };
}

/** As linhas de estorno do MESMO cartão que ainda não estão ligadas a nenhum estorno esperado; a de valor igual vem primeiro. */
export function creditosParaLigar(e: Pick<EstornoEsperado, 'cartao_id' | 'valor'>, lancamentos: LancamentoDoCartao[], ligados: ReadonlySet<string>): { lancamento: LancamentoDoCartao; igual: boolean }[] {
  const alvo = Math.round(e.valor * 100);
  return lancamentos
    .filter(l => l.estorno && l.cartao_id === e.cartao_id && !ligados.has(l.id) && l.valor != null)
    .map(l => ({ lancamento: l, igual: Math.abs(Math.round((l.valor as number) * 100)) === alvo }))
    .sort((a, b) => Number(b.igual) - Number(a.igual) || b.lancamento.dia_compra.localeCompare(a.lancamento.dia_compra));
}

export const FILTROS_DOS_ESTORNOS = [
  { id: 'abertos', rotulo: 'Esperando' }, { id: 'vermelhos', rotulo: 'Não vieram' }, { id: 'recebidos', rotulo: 'Vieram' }, { id: 'cancelados', rotulo: 'Cancelados' }, { id: 'todos', rotulo: 'Todos' },
] as const;
export type FiltroDosEstornos = typeof FILTROS_DOS_ESTORNOS[number]['id'];
export const filtroDosEstornosValido = (v: string): boolean => FILTROS_DOS_ESTORNOS.some(f => f.id === v);
export function passaNoFiltroDoEstorno(filtro: FiltroDosEstornos, e: Pick<EstornoEsperado, 'situacao'>, s: SituacaoDoEstorno): boolean {
  switch (filtro) {
    case 'abertos': return e.situacao === 'esperado';
    case 'vermelhos': return s.chave === 'nao_veio';
    case 'recebidos': return e.situacao === 'recebido';
    case 'cancelados': return e.situacao === 'cancelado';
    default: return true;
  }
}

/** O que a pessoa preenche para anotar um estorno esperado. */
export type FormDoEstorno = { cartao_id: string; pagamento_id: string; descricao: string; fornecedor: string; dia_compra: string; valor: string; data_esperada: string };
export const FORM_DO_ESTORNO_VAZIO: FormDoEstorno = { cartao_id: '', pagamento_id: '', descricao: '', fornecedor: '', dia_compra: '', valor: '', data_esperada: '' };
/** Parte da compra que já está na fatura: o cartão, o dia, a descrição e o valor vêm dela (o estorno pode ser de parte do valor: a pessoa ajusta). */
export function formDoEstornoDaCompra(l: LancamentoDoCartao): FormDoEstorno {
  return {
    cartao_id: l.cartao_id, pagamento_id: l.id, descricao: l.descricao || (l.numero_pedido ? `Pedido ${l.numero_pedido}` : l.fornecedor), fornecedor: l.fornecedor,
    dia_compra: l.dia_compra, valor: l.valor != null && l.valor > 0 ? String(l.valor) : '', data_esperada: '',
  };
}
export function formDoEstornoGravado(e: EstornoEsperado): FormDoEstorno {
  return { cartao_id: e.cartao_id, pagamento_id: e.pagamento_id, descricao: e.descricao, fornecedor: e.fornecedor, dia_compra: e.dia_compra, valor: e.valor.toFixed(2), data_esperada: e.data_esperada };
}
/** As mesmas recusas do banco (CE004 a CE008), ditas antes de mandar. Vazio = pode mandar. */
export function erroDoEstorno(f: FormDoEstorno, hoje: string): string {
  if (!f.cartao_id) return 'Escolha o cartão em que a compra foi feita.';
  if (f.descricao.trim().length < 3) return 'Escreva de que compra é o estorno (3 letras ou mais).';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.dia_compra) || f.dia_compra > hoje || f.dia_compra < '2025-01-01') return 'Diga o dia da compra no cartão (não pode ser no futuro).';
  const v = Number(f.valor);
  if (!(v > 0) || Math.round(v * 100) / 100 !== v || v > 99999999) return 'Diga o valor do estorno esperado (maior que zero, com até dois centavos).';
  if (f.data_esperada && f.data_esperada < f.dia_compra) return 'A data esperada não pode vir antes da compra.';
  return '';
}
/** O que vai ao banco (`esperar` e `editar` levam os mesmos campos; o banco ignora o que não usa). */
export function payloadDoEstorno(f: FormDoEstorno): Record<string, unknown> {
  return { cartao_id: f.cartao_id, pagamento_id: f.pagamento_id, descricao: f.descricao.trim(), fornecedor: f.fornecedor.trim(), dia_compra: f.dia_compra, valor: f.valor, data_esperada: f.data_esperada };
}

/** Os códigos (CE001 a CE016, CA010) já vêm do banco em português: a tela mostra a frase dele. Estes pedem ler a tela de novo. */
export const CODIGOS_DO_ESTORNO_QUE_PEDEM_RELER = ['CE002', 'CE003', 'CE011', 'CE012', 'CE013', 'CE016', 'CC010', 'CC020', 'CC030'];
export const ehErroDeEstornoOuAssinatura = (code: string | null | undefined): boolean => /^(CE|CA)\d{3}$/.test(String(code || ''));
/** Corrigir o valor da linha da assinatura: além dos CE e CA, o banco usa CC006 (valor), CC010 (linha tirada), CC020 (fatura fechada) e CC030 (o valor mudou depois que a tela o leu), todos já em português. */
export const ehErroDaLinhaDaAssinatura = (code: string | null | undefined): boolean => ehErroDeEstornoOuAssinatura(code) || ['CC006', 'CC010', 'CC020', 'CC030'].includes(String(code || ''));
