// As notas fiscais da ata ou do contrato (L4b, 01/12/2026, PLANO_LICITACOES_CONTRATOS.md): as regras, todas puras (sem banco e sem tela).
// A nota é lançada à mão contra UM empenho (e, se a pessoa quiser, contra a ENTREGA dele que ela cobre) e tem o pagamento acompanhado em três campos: "pagamento previsto até", "pago em" e
// "valor recebido". A situação do pagamento (A receber, Atrasada, Paga) é DERIVADA das datas na leitura, como o prazo da OP e o aviso do frete: nada de "atrasada" gravada que fique velha
// na manhã seguinte. A nota só tem selo e filtro; o aviso de pagamento atrasado (UM por ata, no painel Avisos, sem valores) nasceu na L5, em 01/12/2026, e vive em ContratosAvisos.ts e na rotina do banco.
// As regras de gravação repetem as das funções do banco `licitacao_nota_gravar` (códigos LN010 a LN030) e `licitacao_nota_cancelar` (LN040 a LN042): o banco não confia na tela, e a tela
// avisa antes de ir ao banco. O que a tela mostra pode estar velho (outra pessoa pode ter mexido depois que a janela abriu); quem decide é o banco, que trava a ata e confere de verdade.
// Dinheiro (o valor da nota, o valor recebido e, desde a L4c, o PDF e o XML da nota, que trazem o valor) só existe para quem vê valores; as somas são feitas em centavos inteiros. Datas sempre como texto AAAA-MM-DD (nunca `new Date(texto)`
// para o dia: devolve o dia de Londres). Nada se apaga: a nota errada se cancela, com motivo, e o número dela fica livre para ser lançado de novo.
import { dataBR, diaExiste, diasEntre, type Instrumento } from './ContratosAtas';
import { somarMeses } from './ContratosAditivos';
import type { Empenho, Entrega } from './ContratosItens';
import { lerValorDigitado } from './LerValor';
import { nomeSeguroDeArquivo } from './FormatosArquivo';

type FamiliaDoSelo = 'ok' | 'erro' | 'atencao' | 'neutro' | 'info';
const t = (v: unknown): string => (v === null || v === undefined ? '' : String(v));
const semAcento = (s: unknown): string => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// ── os tipos (o que a leitura do banco devolve, já com os números como número) ──
export type SituacaoDaNota = 'ativa' | 'cancelada';
export type EmpresaDaNota = 'ACN' | 'Detech';
export const EMPRESAS_DA_NOTA: EmpresaDaNota[] = ['ACN', 'Detech'];
export type EntradaDoHistoricoDaNota = { em: string; por: string; acao: 'criada' | 'editada' | 'cancelada'; campos?: string[]; motivo?: string; texto?: string };
export type Nota = {
  id: string; instrumento_id: string; empenho_id: string;
  /** A entrega (do MESMO empenho) que a nota cobre; opcional. */
  entrega_id: string | null;
  /** Quem emitiu a nota: começa igual à da ata, mas é da nota (corrigir a ata depois não mexe nas notas). */
  empresa: EmpresaDaNota;
  numero: string; serie: string | null;
  data_emissao: string; pagamento_previsto_em: string | null; pago_em: string | null;
  observacao: string | null;
  situacao: SituacaoDaNota; motivo_cancelamento: string | null; cancelado_em: string | null; cancelado_por_nome: string | null;
  historico: EntradaDoHistoricoDaNota[] | null;
  criado_por_nome: string | null; criado_em: string; atualizado_por_nome: string | null; atualizado_em: string;
  /** Só vêm para quem vê valores (tabela-irmã de acesso restrito); `undefined` = esta pessoa não lê o dinheiro, `null` = ninguém informou. */
  valor_total?: number | null; valor_pago?: number | null;
  /**
   * O PDF e o XML da nota. Desde a L4c (01/12/2026) trazem o valor da nota, então seguem a regra do dinheiro: só vêm para quem vê valores (`undefined` = esta pessoa não os lê; `null` = ninguém anexou).
   * "privado:licitacoes/…": o arquivo mora no bucket privado e se abre pelo `LinkDeArquivo` / `abrirArquivo`. O nome é o que a pessoa enviou.
   */
  pdf_arquivo?: string | null; pdf_nome?: string | null; xml_arquivo?: string | null; xml_nome?: string | null;
};
/** O que a pessoa precisa ver depois que o banco gravou: a nota emitida antes do empenho e o valor recebido maior que o da nota (avisam e não impedem). */
export type AvisoDaNota = { codigo: string; texto: string };

/** "Nota 1234" ou "Nota 1234 (série 1)": como a equipe fala da nota (o banco escreve do mesmo jeito no histórico da ata). */
export const nomeDaNota = (n: Pick<Nota, 'numero' | 'serie'>): string => `Nota ${n.numero}${n.serie ? ` (série ${n.serie})` : ''}`;

/**
 * A chave que diz se duas notas são a mesma (a mesma conta da função do banco `licitacao_nota_chave`): só dígitos = o número sem os zeros à esquerda ("001234" e "1234" são a mesma nota);
 * com letra ou símbolo = o texto sem maiúscula. Vazio vale vazio (nota sem série).
 */
export function chaveDaNota(texto: string | null | undefined): string {
  const x = t(texto).trim();
  if (/^[0-9]+$/.test(x)) return x.replace(/^0+/, '') || '0';
  return x.toLowerCase();
}

/** A nota mais nova primeiro (dia da emissão e, no mesmo dia, a mais recente lançada): é a ordem em que o banco as devolve. */
export const ordenarNotas = (lista: Nota[]): Nota[] => [...lista].sort((a, b) =>
  (a.data_emissao < b.data_emissao ? 1 : a.data_emissao > b.data_emissao ? -1 : 0) || (a.criado_em < b.criado_em ? 1 : a.criado_em > b.criado_em ? -1 : 0) || (a.id < b.id ? -1 : 1));
export const notasDoEmpenho = (lista: Pick<Nota, 'empenho_id'>[], empenhoId: string) => lista.filter(n => n.empenho_id === empenhoId);
/** Quantas notas ATIVAS cada empenho tem (a cancelada não conta). */
export function notasAtivasPorEmpenho(lista: Pick<Nota, 'empenho_id' | 'situacao'>[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const n of lista) if (n.situacao === 'ativa') m.set(n.empenho_id, (m.get(n.empenho_id) || 0) + 1);
  return m;
}

// ── o pagamento (derivado das datas) ──
export type SituacaoDoPagamento = 'cancelada' | 'paga' | 'atrasada' | 'a_receber';
/**
 * Onde a nota está no pagamento. Paga = tem o dia do pagamento (suposição a confirmar com a gerente: o valor recebido pode ser menor que o da nota, por retenção, e isso não a deixa "paga em parte");
 * atrasada = não paga e o pagamento previsto já passou (o dia previsto ainda não é atraso); a nota sem pagamento previsto fica "a receber" sem prazo; a cancelada não deve nada.
 */
export function situacaoDoPagamento(n: Pick<Nota, 'situacao' | 'pago_em' | 'pagamento_previsto_em'>, hoje: string): SituacaoDoPagamento {
  if (n.situacao === 'cancelada') return 'cancelada';
  if (n.pago_em) return 'paga';
  if (n.pagamento_previsto_em && diaExiste(n.pagamento_previsto_em) && n.pagamento_previsto_em < hoje) return 'atrasada';
  return 'a_receber';
}
/** Quantos dias a nota está atrasada (1 ou mais); 0 se não está. */
export function diasDeAtraso(n: Pick<Nota, 'situacao' | 'pago_em' | 'pagamento_previsto_em'>, hoje: string): number {
  return situacaoDoPagamento(n, hoje) === 'atrasada' ? (diasEntre(n.pagamento_previsto_em, hoje) as number) : 0;
}

export type TextoDoPagamento = { selo: string; familia: FamiliaDoSelo; detalhe: string };
/** O que a coluna "Pagamento" diz: o selo (A receber, Vence hoje, Atrasada, Paga, Cancelada) e, embaixo, a frase com as datas. */
export function textoDoPagamento(n: Pick<Nota, 'situacao' | 'pago_em' | 'pagamento_previsto_em'>, hoje: string): TextoDoPagamento {
  const s = situacaoDoPagamento(n, hoje);
  if (s === 'cancelada') return { selo: 'Cancelada', familia: 'neutro', detalhe: '' };
  if (s === 'paga') {
    const depois = n.pagamento_previsto_em && n.pago_em ? diasEntre(n.pagamento_previsto_em, n.pago_em) : null;
    const extra = depois !== null && depois > 0 ? ` · ${depois} ${depois === 1 ? 'dia' : 'dias'} depois do previsto` : '';
    return { selo: 'Paga', familia: 'ok', detalhe: `em ${dataBR(n.pago_em)}${extra}` };
  }
  if (s === 'atrasada') {
    const d = diasDeAtraso(n, hoje);
    return { selo: 'Atrasada', familia: 'erro', detalhe: d === 1 ? `venceu ontem (${dataBR(n.pagamento_previsto_em)})` : `venceu em ${dataBR(n.pagamento_previsto_em)} · há ${d} dias` };
  }
  if (!n.pagamento_previsto_em || !diaExiste(n.pagamento_previsto_em)) return { selo: 'A receber', familia: 'info', detalhe: 'sem data prevista' };
  const d = diasEntre(hoje, n.pagamento_previsto_em) as number;
  if (d === 0) return { selo: 'Vence hoje', familia: 'atencao', detalhe: `previsto para hoje (${dataBR(n.pagamento_previsto_em)})` };
  return { selo: 'A receber', familia: 'info', detalhe: `previsto até ${dataBR(n.pagamento_previsto_em)} · ${d === 1 ? 'amanhã' : `em ${d} dias`}` };
}

// ── os totais da aba e do alto da página ──
export type ResumoDasNotas = {
  total: number; ativas: number; canceladas: number;
  /** As notas ativas ainda não pagas (as atrasadas também). */
  aReceber: number; atrasadas: number; pagas: number;
  /** Em reais; só fazem sentido para quem vê valores. A nota ativa sem valor entra em `semValor` e faz o total ser parcial. */
  faturado: number; recebido: number; faltaReceber: number; atrasado: number; semValor: number;
  /** A nota a receber, ainda dentro do prazo, com o pagamento previsto mais perto; `null` se nenhuma tem prazo à frente. */
  proxima: { nota: Nota; dia: string } | null;
};
const centavos = (v: number | null | undefined): number | null => (v === null || v === undefined || !isFinite(Number(v)) ? null : Math.round(Number(v) * 100));
export function resumoDasNotas(notas: Nota[], hoje: string): ResumoDasNotas {
  const r: ResumoDasNotas = { total: notas.length, ativas: 0, canceladas: 0, aReceber: 0, atrasadas: 0, pagas: 0, faturado: 0, recebido: 0, faltaReceber: 0, atrasado: 0, semValor: 0, proxima: null };
  let fat = 0, rec = 0, falta = 0, atr = 0;
  for (const n of notas) {
    if (n.situacao === 'cancelada') { r.canceladas++; continue; }
    r.ativas++;
    const total = centavos(n.valor_total);
    if (total === null) r.semValor++; else fat += total;
    const s = situacaoDoPagamento(n, hoje);
    if (s === 'paga') {
      r.pagas++;
      // vazio = pagou o valor da nota
      const pago = centavos(n.valor_pago) ?? total;
      if (pago !== null) rec += pago;
      continue;
    }
    r.aReceber++;
    if (total !== null) falta += total;
    if (s === 'atrasada') { r.atrasadas++; if (total !== null) atr += total; }
    else if (n.pagamento_previsto_em && diaExiste(n.pagamento_previsto_em) && (!r.proxima || n.pagamento_previsto_em < r.proxima.dia)) r.proxima = { nota: n, dia: n.pagamento_previsto_em };
  }
  r.faturado = fat / 100; r.recebido = rec / 100; r.faltaReceber = falta / 100; r.atrasado = atr / 100;
  return r;
}
/** "3 notas · 2 a receber (1 atrasada) · 1 paga": a linha do alto da página. */
export function textoDoResumoDeNotas(r: ResumoDasNotas): string {
  if (r.ativas <= 0) return 'Nenhuma nota ativa';
  const partes = [`${r.ativas} ${r.ativas === 1 ? 'nota' : 'notas'}`];
  if (r.aReceber) partes.push(`${r.aReceber} a receber${r.atrasadas ? ` (${r.atrasadas} ${r.atrasadas === 1 ? 'atrasada' : 'atrasadas'})` : ''}`);
  if (r.pagas) partes.push(`${r.pagas} ${r.pagas === 1 ? 'paga' : 'pagas'}`);
  return partes.join(' · ');
}

// ── os filtros e a busca da lista ──
export type MostrarNotas = 'ativas' | 'canceladas' | 'todas';
export type FiltroDePagamento = 'todos' | 'a_receber' | 'atrasadas' | 'pagas';
export const FILTROS_DE_PAGAMENTO: { id: FiltroDePagamento; rotulo: string; ajuda: string }[] = [
  { id: 'todos', rotulo: 'Todas', ajuda: 'Todas as notas da lista' },
  { id: 'a_receber', rotulo: 'A receber', ajuda: 'Notas ativas ainda não pagas (as atrasadas também)' },
  { id: 'atrasadas', rotulo: 'Atrasadas', ajuda: 'A receber e com o pagamento previsto já passado' },
  { id: 'pagas', rotulo: 'Pagas', ajuda: 'Notas com o dia do pagamento registrado' },
];
export function passaNoFiltroDeNotas(n: Pick<Nota, 'situacao' | 'pago_em' | 'pagamento_previsto_em'>, mostrar: MostrarNotas, pagamento: FiltroDePagamento, hoje: string): boolean {
  if (mostrar !== 'todas' && (mostrar === 'ativas' ? n.situacao !== 'ativa' : n.situacao !== 'cancelada')) return false;
  if (pagamento === 'todos') return true;
  const s = situacaoDoPagamento(n, hoje);
  return pagamento === 'a_receber' ? s === 'a_receber' || s === 'atrasada' : pagamento === 'atrasadas' ? s === 'atrasada' : s === 'paga';
}
/** Procura no número, na série, na empresa, no empenho, na entrega, nos dias, na observação e nos nomes dos arquivos; sem acento nem maiúscula, todas as palavras têm de aparecer. */
export function notaCombinaComABusca(n: Nota, busca: string, empenhos: Pick<Empenho, 'id' | 'numero_ne' | 'entregas'>[]): boolean {
  const termos = semAcento(busca).split(/\s+/).filter(Boolean);
  if (!termos.length) return true;
  const e = empenhos.find(x => x.id === n.empenho_id);
  const g = n.entrega_id ? (e?.entregas || []).find(x => x.id === n.entrega_id) : undefined;
  const texto = semAcento([n.numero, n.serie, n.empresa, e?.numero_ne, g ? `entrega ${g.numero}` : '', dataBR(n.data_emissao), n.pagamento_previsto_em ? dataBR(n.pagamento_previsto_em) : '',
    n.pago_em ? dataBR(n.pago_em) : '', n.observacao, n.pdf_nome, n.xml_nome].filter(Boolean).join(' '));
  return termos.every(x => texto.includes(x));
}

// ── a nota (o formulário) ──
/** Tudo como texto, como a tela digita; `payloadDaNota` converte. O dinheiro é o texto canônico do `CampoMoeda` ("5000.5"); os arquivos moram na janela (o `File` não cabe aqui). */
export type FormNota = {
  empenho_id: string; entrega_id: string; empresa: '' | EmpresaDaNota; numero: string; serie: string; data_emissao: string;
  valor_total: string; pagamento_previsto_em: string; pago_em: string; valor_pago: string; observacao: string;
};
/** A nota nova: a empresa é a da ata, o dia é hoje e, se a ata só tem um empenho ativo (ou o botão já sabia qual), o empenho já vem escolhido. */
export function formDaNovaNota(instrumento: Pick<Instrumento, 'empresa'>, hoje: string, empenhos: Pick<Empenho, 'id' | 'situacao'>[], empenhoInicial = ''): FormNota {
  const ativos = empenhos.filter(e => e.situacao === 'ativo');
  const escolhido = ativos.find(e => e.id === empenhoInicial)?.id ?? (ativos.length === 1 ? ativos[0].id : '');
  return { empenho_id: escolhido, entrega_id: '', empresa: instrumento.empresa, numero: '', serie: '', data_emissao: hoje, valor_total: '', pagamento_previsto_em: '', pago_em: '', valor_pago: '', observacao: '' };
}
export function formDaNota(n: Nota): FormNota {
  return {
    empenho_id: n.empenho_id, entrega_id: t(n.entrega_id), empresa: n.empresa, numero: t(n.numero), serie: t(n.serie), data_emissao: t(n.data_emissao),
    valor_total: t(n.valor_total), pagamento_previsto_em: t(n.pagamento_previsto_em), pago_em: t(n.pago_em), valor_pago: t(n.valor_pago), observacao: t(n.observacao),
  };
}
export const formDaNotaMudou = (a: FormNota, b: FormNota): boolean => JSON.stringify(a) !== JSON.stringify(b);
/** Os dois textos de dinheiro dizem o mesmo valor? ("5000.5" e "5000.50" sim; vazio e vazio sim; vazio e 0 não.) */
function mesmoDinheiro(a: string, b: string): boolean {
  const x = lerValorDigitado(a), y = lerValorDigitado(b);
  if (x.vazio && y.vazio) return true;
  return x.valor !== undefined && y.valor !== undefined && x.valor === y.valor;
}
/** O campo mudou em relação ao que está gravado? Nota nova (`antes` nulo) vale como mudado. O dinheiro se compara pelo valor, o resto pelo texto sem espaço nas pontas. */
function mudou(campo: keyof FormNota, f: FormNota, antes: FormNota | null): boolean {
  if (!antes) return true;
  return campo === 'valor_total' || campo === 'valor_pago' ? !mesmoDinheiro(f[campo], antes[campo]) : f[campo].trim() !== antes[campo].trim();
}

export type ContextoDaNota = {
  /** Os empenhos da ata, com as entregas de cada um: o da nota nova tem de estar ativo, e a entrega escolhida tem de ser de um deles. */
  empenhos: Pick<Empenho, 'id' | 'numero_ne' | 'situacao' | 'entregas'>[];
  /** A nota que está sendo corrigida (o que já estava gravado e o que nunca se repete contra ela mesma); `null` = nota nova. */
  original: Nota | null;
  veValores: boolean;
  hoje: string;
  /** Todas as notas da ata: a repetição só se confere contra elas (o banco confere contra o sistema inteiro e diz em que ata a nota já está). */
  notas?: Pick<Nota, 'id' | 'empresa' | 'numero' | 'serie' | 'situacao' | 'empenho_id'>[];
};

/** A nota que já existe, ativa, com a mesma empresa, série e número (sem contar zeros à esquerda): `null` se nenhuma. A nota que está sendo corrigida não conta contra ela mesma. */
export function notaRepetida(f: Pick<FormNota, 'empresa' | 'numero' | 'serie'>, notas: Pick<Nota, 'id' | 'empresa' | 'numero' | 'serie' | 'situacao' | 'empenho_id'>[], idAtual: string | null) {
  const numero = chaveDaNota(f.numero);
  if (!numero) return null;
  return notas.find(n => n.situacao === 'ativa' && n.id !== idAtual && n.empresa === f.empresa && chaveDaNota(n.serie) === chaveDaNota(f.serie) && chaveDaNota(n.numero) === numero) ?? null;
}

/**
 * O que impede de gravar a nota (a primeira coisa, em português); vazio = pode ir ao banco. Espelha, na mesma ordem, LN005, LN010 a LN020, LN022, LN023, LN025 a LN027, LN029, LN030 e a repetição
 * (LN021). Na edição só valem as regras do que MUDOU: a nota antiga sem valor (lançada por quem não via valores) não trava a correção de outro campo.
 */
export function erroDaNota(f: FormNota, ctx: ContextoDaNota): string {
  const nova = !ctx.original;
  const antes = ctx.original ? formDaNota(ctx.original) : null;
  const empenhoDaNota = ctx.empenhos.find(e => e.id === (ctx.original ? ctx.original.empenho_id : f.empenho_id));
  if (nova) {
    if (!f.empenho_id) return 'Escolha o empenho a que a nota pertence.';
    if (!empenhoDaNota) return 'Não achei este empenho (talvez a lista esteja antiga). Releia e faça de novo.';
    if (empenhoDaNota.situacao !== 'ativo') return `O empenho ${empenhoDaNota.numero_ne} está cancelado: não se lança nota nele.`;
  }
  const numero = f.numero.trim();
  if (!numero) return 'O número da nota é obrigatório.';
  if (numero.length > 20) return 'O número da nota aceita até 20 letras ou números.';
  if (f.serie.trim().length > 10) return 'A série da nota aceita até 10 letras ou números.';
  if (f.empresa !== 'ACN' && f.empresa !== 'Detech') return 'Diga qual empresa emitiu a nota: ACN ou Detech.';
  const emissao = f.data_emissao.trim();
  if (!emissao) return 'O dia da emissão da nota é obrigatório.';
  if (!diaExiste(emissao)) return 'O dia da emissão não é uma data válida.';
  if (emissao > ctx.hoje || emissao < '2000-01-01') return `O dia da emissão (${dataBR(emissao)}) não pode ser no futuro nem antes de 2000. Confira o dia.`;
  const previsto = f.pagamento_previsto_em.trim();
  if (previsto) {
    if (!diaExiste(previsto)) return 'O pagamento previsto não é uma data válida.';
    if (previsto < emissao) return 'O pagamento previsto não pode ser antes da emissão da nota.';
    const limite = somarMeses(emissao, 36);
    if (limite && previsto > limite) return `O pagamento previsto (${dataBR(previsto)}) está a mais de 3 anos da emissão: confira o ano.`;
  }
  const pago = f.pago_em.trim();
  if (pago) {
    if (!diaExiste(pago)) return 'O dia do pagamento não é uma data válida.';
    if (pago < emissao) return 'O dia do pagamento não pode ser antes da emissão da nota.';
    if (pago > ctx.hoje) return 'O dia do pagamento está no futuro. Registre só o pagamento que já aconteceu.';
  }
  if (f.observacao.trim().length > 2000) return 'A observação da nota aceita até 2.000 letras.';

  // a entrega que a nota cobre: do MESMO empenho e ainda valendo (a que já estava ligada e foi cancelada depois pode continuar ligada)
  const entregaId = f.entrega_id.trim();
  if (entregaId) {
    const g: Entrega | undefined = (empenhoDaNota?.entregas || []).find(x => x.id === entregaId);
    if (!g) return 'Escolha uma entrega deste mesmo empenho (talvez a lista de entregas esteja antiga). Releia e faça de novo.';
    if (g.situacao !== 'ativa' && mudou('entrega_id', f, antes)) return `A entrega ${g.numero} está cancelada: escolha outra ou deixe a nota sem entrega.`;
  }

  // o dinheiro só se grava com "Ver valores" (quem não vê nem sabe que existe)
  if (ctx.veValores) {
    const total = lerValorDigitado(f.valor_total), pagoV = lerValorDigitado(f.valor_pago);
    if (total.invalido) return `O valor da nota "${f.valor_total}" não é um número válido.`;
    if (pagoV.invalido) return `O valor recebido "${f.valor_pago}" não é um número válido.`;
    if (mudou('valor_total', f, antes) && total.vazio) return 'Diga o valor da nota.';
    if (total.valor !== undefined && total.valor <= 0) return 'O valor da nota tem de ser maior que zero.';
    if (pagoV.valor !== undefined && pagoV.valor < 0) return 'O valor recebido não pode ser negativo.';
    if ((total.valor !== undefined && Math.round(total.valor * 100) / 100 !== total.valor) || (pagoV.valor !== undefined && Math.round(pagoV.valor * 100) / 100 !== pagoV.valor)) {
      return 'Os valores aceitam no máximo 2 casas decimais (centavos).';
    }
    if (!pago && pagoV.valor !== undefined && mudou('valor_pago', f, antes)) return 'Diga o dia do pagamento para registrar o valor recebido.';
  }

  // a mesma nota (empresa + série + número) não pode estar ativa duas vezes (só se mexeu na empresa, no número ou na série)
  if (ctx.notas && (nova || mudou('empresa', f, antes) || mudou('numero', f, antes) || mudou('serie', f, antes))) {
    const igual = notaRepetida(f, ctx.notas, ctx.original ? ctx.original.id : null);
    if (igual) {
      const ne = ctx.empenhos.find(e => e.id === igual.empenho_id)?.numero_ne;
      return `A ${nomeDaNota(igual).toLowerCase()} da ${f.empresa} já está lançada nesta ata ou contrato${ne ? `, empenho ${ne}` : ''}. Confira o número, a série ou a empresa.`;
    }
  }
  return '';
}

// ── os arquivos da nota (PDF e XML) ──
export const LIMITE_DO_ARQUIVO_DA_NOTA_MB = 20;
export type TipoDeArquivoDaNota = 'pdf' | 'xml';
/** O que impede de enviar o arquivo escolhido (a extensão, o tamanho e o tamanho do nome, que o banco guarda até 200 letras); vazio = pode. O limite de 20 MB é meu (o do armazenamento é 50). */
export function erroDoArquivoDaNota(tipo: TipoDeArquivoDaNota, arquivo: { name: string; size: number }): string {
  const rotulo = tipo === 'pdf' ? 'PDF' : 'XML';
  if (!new RegExp(`\\.${tipo}$`, 'i').test(arquivo.name)) return `O ${rotulo} da nota tem de ser um arquivo .${tipo}.`;
  if (!(arquivo.size > 0)) return `O arquivo "${arquivo.name}" está vazio.`;
  if (arquivo.size > LIMITE_DO_ARQUIVO_DA_NOTA_MB * 1024 * 1024) return `O ${rotulo} tem mais de ${LIMITE_DO_ARQUIVO_DA_NOTA_MB} MB. Reduza o arquivo.`;
  if (arquivo.name.length > 200) return 'O nome do arquivo aceita até 200 letras.';
  return '';
}
/**
 * Onde o arquivo da nota é guardado: na pasta DESTA ata (o banco só aceita o caminho que começa por ela e recusa o resto, LN024). `agora` entra no nome para dois arquivos de mesmo nome nunca se
 * pisarem (o envio não sobrescreve), e o nome seguro tira acento e símbolo, que o armazenamento recusa; o nome que a pessoa deu é guardado à parte (`pdf_nome`, `xml_nome`).
 */
export function caminhoDoArquivoDaNota(licitacaoId: string, instrumentoId: string, tipo: TipoDeArquivoDaNota, nomeOriginal: string, agora: number): string {
  return `licitacoes/${licitacaoId}/instrumentos/${instrumentoId}/notas/${agora}_${tipo}_${nomeSeguroDeArquivo(nomeOriginal)}`;
}

/** O que fazer com um dos arquivos ao gravar: `undefined` = não mexe; `null` = retira o que estava; com valor = o arquivo que acabou de ser enviado ("privado:…") e o nome que a pessoa deu. */
export type ArquivoParaGravar = undefined | null | { valor: string; nome: string };

/**
 * A nota como a função do banco a recebe. Nota NOVA leva tudo; na EDIÇÃO vai só o que mudou (o banco só mexe no que vem na chave: mandar o dia da emissão sem ele ter mudado repetiria o aviso
 * "nota antes do empenho" a cada correção, e mandar o valor vazio de uma nota antiga sem valor travaria uma correção que nada tem a ver com dinheiro). O dinheiro só vai para quem vê valores.
 */
export function payloadDaNota(f: FormNota, ctx: { original: Nota | null; veValores: boolean; pdf?: ArquivoParaGravar; xml?: ArquivoParaGravar }): Record<string, unknown> {
  const antes = ctx.original ? formDaNota(ctx.original) : null;
  const p: Record<string, unknown> = {};
  if (!ctx.original) p.empenho_id = f.empenho_id;
  for (const campo of ['empresa', 'numero', 'serie', 'data_emissao', 'entrega_id', 'pagamento_previsto_em', 'pago_em', 'observacao'] as const) {
    if (mudou(campo, f, antes)) p[campo] = f[campo].trim();
  }
  if (ctx.veValores) {
    for (const campo of ['valor_total', 'valor_pago'] as const) if (mudou(campo, f, antes)) p[campo] = f[campo].trim();
  }
  // o PDF e o XML trazem o valor da nota (L4c): quem não vê valores nunca manda as chaves deles (o banco recusa, LN031)
  if (ctx.veValores) {
    for (const [chave, a] of [['pdf', ctx.pdf], ['xml', ctx.xml]] as const) {
      if (a === undefined) continue;
      if (a === null) { if (ctx.original) p[`${chave}_arquivo`] = null; continue; }
      p[`${chave}_arquivo`] = a.valor; p[`${chave}_nome`] = a.nome;
    }
  }
  return p;
}

// ── as entregas que a nota pode cobrir ──
/** As entregas do empenho que a nota pode escolher: as ativas e, na nota que já estava ligada a uma, essa mesma (mesmo se foi cancelada depois, para o campo não esconder a ligação). */
export function entregasParaANota(e: Pick<Empenho, 'entregas'> | undefined, entregaDaNota: string | null): Entrega[] {
  return (e?.entregas || []).filter(g => g.situacao === 'ativa' || g.id === entregaDaNota).sort((a, b) => a.numero - b.numero);
}
export const rotuloDaEntregaDaNota = (g: Pick<Entrega, 'numero' | 'data_entrega' | 'situacao'>): string => `Entrega ${g.numero} · ${dataBR(g.data_entrega)}${g.situacao === 'cancelada' ? ' (cancelada)' : ''}`;

// ── cancelar e ler de novo ──
/** O motivo do cancelamento: 5 letras ou mais (LN040). */
export const erroDoMotivoDoCancelamentoDaNota = (motivo: string): string => (motivo.trim().length < 5 ? 'Diga o motivo do cancelamento (5 letras ou mais).' : '');
/**
 * Por que a nota não se cancela agora (a mesma conta do banco, LN041 e LN042, para o botão dizer o porquê antes do clique); vazio = pode ir ao banco, que confere de novo. A nota PAGA não se
 * cancela de uma vez: tirar o pagamento antes obriga a pessoa a olhar o que está desfazendo (o valor recebido some das somas).
 */
export function motivoQueNaoCancelaANota(n: Pick<Nota, 'situacao' | 'numero' | 'pago_em'>): string {
  if (n.situacao === 'cancelada') return 'Esta nota já está cancelada.';
  if (n.pago_em) return `A nota ${n.numero} tem o pagamento registrado (${dataBR(n.pago_em)}). Tire o pagamento (editando a nota) antes de cancelar.`;
  return '';
}
/** Os números das notas que a frase do banco cita: até 5, em ordem, e "e mais N" se há mais (um empenho pode ter dezenas de notas). */
function numerosParaAFrase(notas: Pick<Nota, 'numero'>[]): { lista: string; mais: number } {
  const nums = notas.map(n => n.numero).sort();
  return { lista: nums.slice(0, 5).join(', '), mais: Math.max(nums.length - 5, 0) };
}
/**
 * O empenho que já tem nota fiscal ativa não se cancela (LE044 do banco): cancelam-se as notas dele antes, cada uma com o motivo, para a nota nunca ficar solta de um empenho que não vale mais.
 * Vazio = pelo que a tela sabe, pode; o banco confere de novo. A frase é a do banco, para a pessoa ler a mesma coisa antes e depois do clique.
 */
export function motivoQueNaoCancelaOEmpenhoPorNotas(e: Pick<Empenho, 'id' | 'numero_ne'>, notas: Pick<Nota, 'empenho_id' | 'situacao' | 'numero'>[]): string {
  const ativas = notas.filter(n => n.empenho_id === e.id && n.situacao === 'ativa');
  if (!ativas.length) return '';
  const { lista, mais } = numerosParaAFrase(ativas);
  return `O empenho ${e.numero_ne} tem ${ativas.length === 1 ? 'uma nota fiscal lançada' : `${ativas.length} notas fiscais lançadas`} (${lista}${mais ? ` e mais ${mais}` : ''}). Cancele as notas dele primeiro (cada uma com o motivo) e depois cancele o empenho.`;
}
/** A entrega ligada a uma nota fiscal ativa não se cancela (LG042 do banco): tire a ligação (editando a nota) ou cancele a nota antes. Vazio = pode. A frase é a do banco. */
export function motivoQueNaoCancelaAEntregaPorNotas(g: Pick<Entrega, 'id' | 'numero'>, notas: Pick<Nota, 'entrega_id' | 'situacao' | 'numero'>[]): string {
  const ligadas = notas.filter(n => n.entrega_id === g.id && n.situacao === 'ativa');
  if (!ligadas.length) return '';
  const { lista, mais } = numerosParaAFrase(ligadas);
  return `A entrega ${g.numero} está ligada ${ligadas.length === 1 ? `à nota fiscal ${lista}` : `a ${ligadas.length} notas fiscais (${lista}${mais ? ` e mais ${mais}` : ''})`}. Tire a ligação (editando a nota) ou cancele a nota antes de cancelar a entrega.`;
}
/** Por que não se lança nota agora (vazio = pode): a ata encerrada recebe nota (o pagamento costuma vir depois do fim do contrato), mas sem empenho ativo não há contra o que lançar. */
export function motivoQueNaoLancaNota(empenhos: Pick<Empenho, 'situacao'>[]): string {
  return empenhos.some(e => e.situacao === 'ativo') ? '' : 'Esta ata ou contrato não tem empenho ativo. A nota é lançada contra um empenho: registre o empenho primeiro, na aba Empenhos e entregas.';
}
/**
 * O que fazer com a tela quando o banco recusa: `atualizar` = a tela estava velha (o empenho ou a entrega mudou, a nota ganhou o pagamento, outra pessoa lançou a mesma nota ao mesmo tempo) mas o
 * que foi digitado vale, então a janela fica aberta e a página é lida de novo; `fechar` = a nota em si mudou (ou sumiu, ou foi cancelada) e a janela tem de fechar para ler de novo;
 * vazio = o erro é do que foi digitado, a pessoa corrige e grava outra vez.
 */
export function modoDeReleituraDaNota(codigo: string | undefined, reler: boolean | undefined): '' | 'atualizar' | 'fechar' {
  if (codigo && ['LN001', 'LN005', 'LN022', 'LN023', 'LN042', 'LN052'].includes(codigo)) return 'atualizar';
  return reler ? 'fechar' : '';
}

/** A frase de uma entrada do histórico da própria nota (o banco já a escreve em `texto`; as outras são reserva). */
export function textoDaEntradaDaNota(h: EntradaDoHistoricoDaNota): string {
  if (h.texto) return h.texto;
  if (h.acao === 'criada') return 'lançou a nota';
  if (h.acao === 'cancelada') return `cancelou a nota (${h.motivo || 'sem motivo informado'})`;
  return `editou a nota: ${(h.campos || []).join(', ') || 'dados'}`;
}
