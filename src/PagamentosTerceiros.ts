// Pagamentos de terceiros no Financeiro (pedido do usuário em 02/12/2026): o pedido de pagamento do serviço de terceiro deixou de ser uma demanda avulsa e virou um CARTÃO de um quadro próprio.
// As regras abaixo são as da tela, todas puras; quem confere de verdade é o banco (`terceiros_pagamento_mover` e `terceiros_pagamento_cancelar`, supabase/sql/terceiros_pagamentos_kanban.sql).
// Colunas (decididas com o usuário em 02/12/2026): Solicitado → Em análise → Programado (com o dia) → Pago, mais Devolvido (com motivo). Cancelado só existe como registro (o pedido ainda não analisado,
// cancelado por quem pediu) e não tem coluna: aparece só no filtro "Cancelados". Pago e Devolvido ficam no quadro por 30 dias; o resto fica na lista "Mostrar tudo".
// Nota fiscal: opcional no pedido, e o cartão sem o ARQUIVO da nota leva o selo vermelho "Sem nota fiscal" (decidido em 02/12/2026; obrigar fica para quando o Financeiro pedir).
// P4 das contas a pagar (11/12/2026, decisão do Matheus: "ao aceitar, vira título"): o quadro fica só com a TRIAGEM (Solicitado, Em análise, Devolvido). O Financeiro ACEITA o pedido
// escolhendo a empresa que paga e nasce o título nas Contas a pagar; programar, aprovar pela alçada e pagar acontecem só lá, e as colunas "Nas contas a pagar", "Programado" e "Pago"
// acompanham o título sozinhas (gatilho do banco). Com título, o quadro só devolve (e só com o título fora da programação: o banco recusa, TP007). O pedido pago antes da P4
// (sem título) continua como estava e só reabre para "Em análise".
import type { Database } from './banco/tipos.terceiros';
import type { Familia } from './Interface';
import { codigoDaEmpresa, empresaParaGravar, erroDaEmpresaObrigatoria, rotuloDaEmpresa } from './Empresas';
import type { CodigoDeEmpresa } from './Empresas';

export type Pagamento = Database['public']['Tables']['terceiros_pagamentos']['Row'];
export type AnexoDePagamento = Database['public']['Tables']['terceiros_pagamento_anexos']['Row'];
/** O nome de cada tipo de arquivo do cartão (usado no cartão e na janela do título das contas a pagar). */
export const ROTULO_DO_ANEXO: Record<string, string> = { nota_fiscal: 'Nota fiscal', comprovante: 'Comprovante', outro: 'Arquivo' };
export type SituacaoDoCartao = 'solicitado' | 'em_analise' | 'aceito' | 'programado' | 'pago' | 'devolvido' | 'cancelado';
export type ResumoDoServico = { id: string; numero: string; tipo: string; ligacao_tipo: string | null; ligacao_rotulo: string | null; valor: number | null };

export const DIAS_DO_QUADRO = 30;   // pago e devolvido saem do quadro depois disto (continuam na lista "Mostrar tudo")
export const VENCE_EM_BREVE_DIAS = 3;   // o selo "Vence em N dias" aparece a partir daqui (suposição minha, a confirmar com o Financeiro)

export const COLUNAS_DO_QUADRO: { id: SituacaoDoCartao; rotulo: string; ajuda: string; vazia: string }[] = [
  { id: 'solicitado', rotulo: 'Solicitado', ajuda: 'Pedidos novos, esperando o Financeiro olhar.', vazia: 'Nenhum pedido novo.' },
  { id: 'em_analise', rotulo: 'Em análise', ajuda: 'O Financeiro está conferindo a nota e os dados.', vazia: 'Nada em análise.' },
  { id: 'aceito', rotulo: 'Nas contas a pagar', ajuda: 'Aceito pelo Financeiro: virou título nas Contas a pagar, onde se programa, aprova e paga.', vazia: 'Nada nas contas a pagar.' },
  { id: 'programado', rotulo: 'Programado', ajuda: 'O título tem dia marcado nas Contas a pagar (esta coluna acompanha sozinha).', vazia: 'Nada programado.' },
  { id: 'pago', rotulo: 'Pago', ajuda: 'Pago nas Contas a pagar: o serviço passa sozinho para "Pago" em Serviços de terceiros.', vazia: 'Nenhum pagamento concluído nos últimos 30 dias.' },
  { id: 'devolvido', rotulo: 'Devolvido', ajuda: 'Devolvido a quem pediu, com o motivo. Quem pediu corrige e pede de novo (nasce outro cartão).', vazia: 'Nada devolvido nos últimos 30 dias.' },
];

const SO_DIA = /^(\d{4})-(\d{2})-(\d{2})/;
/** AAAA-MM-DD do texto (data pura ou com hora): sem `new Date`, para o dia não andar com o fuso. */
export const diaDe = (t: string | null | undefined): string | null => { const m = SO_DIA.exec(String(t || '')); return m ? `${m[1]}-${m[2]}-${m[3]}` : null; };
export const dataBR = (t: string | null | undefined): string => { const d = diaDe(t); return d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '—'; };
const diaNumero = (iso: string): number => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86400000;
/** Dias de `de` até `ate` (positivo = `ate` é depois). */
export const diasEntre = (de: string, ate: string): number => Math.round(diaNumero(ate) - diaNumero(de));
export const somarDias = (iso: string, n: number): string => {
  const d = new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10) + n));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
};

export const FRASE_DA_SITUACAO: Record<SituacaoDoCartao, string> = { solicitado: 'Solicitado', em_analise: 'Em análise', aceito: 'Nas contas a pagar', programado: 'Programado', pago: 'Pago', devolvido: 'Devolvido', cancelado: 'Cancelado' };
export const situacaoDe = (p: Pick<Pagamento, 'status'>): SituacaoDoCartao => (p.status in FRASE_DA_SITUACAO ? p.status as SituacaoDoCartao : 'solicitado');
/** O pedido ainda está com o Financeiro (não pago, devolvido nem cancelado): é o que conta para vencimento e para a "fila". */
export const estaEmAberto = (p: Pick<Pagamento, 'status'>): boolean => ['solicitado', 'em_analise', 'aceito', 'programado'].includes(p.status);
/** P4: o pedido já virou título nas Contas a pagar (o pagamento anda lá). */
export const temTitulo = (p: Pick<Pagamento, 'titulo_id'>): boolean => !!p.titulo_id;

// ═══ PARA ONDE O CARTÃO PODE IR ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
/** A mesma tabela de passos do banco (`terceiros_pagamento_mover`, P4) para o pedido SEM título; devolvido e cancelado não andam mais (o pedido novo é outro cartão).
 *  "programado" e "pago" sem título só existem de antes da P4: o programado vai a "Nas contas a pagar" (aceitar) ou é devolvido; o pago reabre para "Em análise". */
const DESTINOS: Record<SituacaoDoCartao, SituacaoDoCartao[]> = {
  solicitado: ['em_analise', 'aceito', 'devolvido'],
  em_analise: ['solicitado', 'aceito', 'devolvido'],
  aceito: ['devolvido'],
  programado: ['aceito', 'devolvido'],
  pago: ['em_analise'],
  devolvido: [],
  cancelado: [],
};
/** Com título, o quadro só devolve, e só enquanto o título está aberto e fora da programação ("Nas contas a pagar"). */
export const destinosDe = (de: SituacaoDoCartao, comTitulo = false): SituacaoDoCartao[] => (comTitulo ? (de === 'aceito' ? ['devolvido'] : []) : DESTINOS[de]);

/** O que a tela pede antes de gravar o passo: a empresa que paga (aceitar) ou o motivo (devolver, reabrir). `nada` = grava direto. */
export type PedidoDoPasso = 'nada' | 'aceitar' | 'devolver' | 'reabrir';
export type Passo = { pode: true; pede: PedidoDoPasso } | { pode: false; porque: string };

export const FRASE_ANDA_NAS_CONTAS = 'O pagamento deste pedido anda nas Contas a pagar: programe, aprove e pague lá. Esta coluna acompanha o título sozinha.';

export function passoAte(de: SituacaoDoCartao, para: SituacaoDoCartao, comTitulo = false): Passo {
  if (de === para) return { pode: false, porque: 'O cartão já está nesta coluna.' };
  if (de === 'devolvido') return { pode: false, porque: 'Um pagamento devolvido não volta: quem pediu corrige e pede de novo, e nasce outro cartão.' };
  if (de === 'cancelado') return { pode: false, porque: 'Este pedido foi cancelado por quem pediu.' };
  if (comTitulo) {
    if (para !== 'devolvido') return { pode: false, porque: FRASE_ANDA_NAS_CONTAS };
    if (de === 'programado') return { pode: false, porque: 'O título está programado nas Contas a pagar: tire da programação lá antes de devolver.' };
    if (de === 'pago') return { pode: false, porque: 'O título já foi pago: para devolver, a baixa precisa ser estornada nas Contas a pagar.' };
    return { pode: true, pede: 'devolver' };
  }
  if (para === 'programado' || para === 'pago') return { pode: false, porque: 'Programar e pagar agora é nas Contas a pagar: aceite o pedido (leve-o para "Nas contas a pagar") e o título nasce lá.' };
  if (!DESTINOS[de].includes(para)) return { pode: false, porque: de === 'pago' ? 'Um pagamento feito antes das Contas a pagar só pode ser reaberto para "Em análise", com o motivo.' : 'Este passo não existe: leve o cartão para outra coluna.' };
  if (para === 'aceito') return { pode: true, pede: 'aceitar' };
  if (de === 'pago') return { pode: true, pede: 'reabrir' };
  if (para === 'devolvido') return { pode: true, pede: 'devolver' };
  return { pode: true, pede: 'nada' };
}

// ═══ O QUE A TELA PEDE E CONFERE ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// 04/12/2026 ("Uma operação, dois CNPJ"): o título é de um CNPJ só, e sem padrão calado. P4: quem paga se escolhe ao ACEITAR (é quando o título nasce).
export type DadosDoPasso = { motivo?: string; empresa?: CodigoDeEmpresa | null };
/** O passo pede a empresa que paga? (só aceitar; devolver e reabrir não) */
export const passoPedeEmpresa = (pede: PedidoDoPasso): boolean => pede === 'aceitar';

/** O que falta para gravar o passo (null = pode). O banco confere de novo. */
export function erroDoPasso(pede: PedidoDoPasso, d: DadosDoPasso): string | null {
  const motivo = String(d.motivo || '').trim();
  if (passoPedeEmpresa(pede)) { const e = erroDaEmpresaObrigatoria(d.empresa, 'que paga'); if (e) return e; }
  if ((pede === 'devolver' || pede === 'reabrir') && motivo.length < 5) return pede === 'devolver' ? 'Diga o motivo da devolução (pelo menos 5 letras): quem pediu vai ler.' : 'Diga o motivo de reabrir o pagamento (pelo menos 5 letras).';
  return null;
}

export function dadosParaOBanco(pede: PedidoDoPasso, d: DadosDoPasso): Record<string, string> {
  const r: Record<string, string> = {};
  // a chave `empresa` só vai no aceitar: é ela que faz o banco exigir a empresa (terceiros_pagamento_mover, erro TP006)
  if (passoPedeEmpresa(pede)) r.empresa = empresaParaGravar(d.empresa) || '';
  if ((pede === 'devolver' || pede === 'reabrir') && d.motivo) r.motivo = d.motivo.trim();
  return r;
}

/** P4: o vencimento que o título vai ter ao aceitar (a mesma conta do banco): o do pedido; sem ele, ou de antes do início das contas a pagar, hoje "a confirmar". */
export function vencimentoDoTitulo(p: Pick<Pagamento, 'vencimento'>, hoje: string): { dia: string; aConfirmar: boolean } {
  const v = diaDe(p.vencimento);
  if (!v || v < INICIO_DAS_CONTAS_A_PAGAR) return { dia: hoje, aConfirmar: true };
  return { dia: v, aConfirmar: false };
}
export const INICIO_DAS_CONTAS_A_PAGAR = '2026-12-01';

// ═══ SELOS E LEITURA DO CARTÃO ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
export type SeloDoCartao = { texto: string; familia: Familia; dica?: string };

export const temArquivoDaNota = (anexos: Pick<AnexoDePagamento, 'tipo'>[]): boolean => anexos.some(a => a.tipo === 'nota_fiscal');

/** O vencimento só preocupa enquanto o pagamento está com o Financeiro. */
export function situacaoDoVencimento(p: Pick<Pagamento, 'status' | 'vencimento'>, hoje: string): { dias: number; texto: string; familia: Familia } | null {
  if (!estaEmAberto(p) || !p.vencimento) return null;
  const dias = diasEntre(hoje, diaDe(p.vencimento) || hoje);
  if (dias < 0) return { dias, texto: `Vencido há ${-dias} dia${dias === -1 ? '' : 's'}`, familia: 'erro' };
  if (dias === 0) return { dias, texto: 'Vence hoje', familia: 'erro' };
  if (dias <= VENCE_EM_BREVE_DIAS) return { dias, texto: `Vence em ${dias} dia${dias === 1 ? '' : 's'}`, familia: 'atencao' };
  return null;
}

export function selosDoCartao(p: Pagamento, anexos: AnexoDePagamento[], hoje: string, anexosLidos: boolean): SeloDoCartao[] {
  const r: SeloDoCartao[] = [];
  if (p.status !== 'cancelado' && p.status !== 'devolvido') {
    if (!anexosLidos) r.push({ texto: 'Nota não conferida', familia: 'neutro', dica: 'Não foi possível ler os arquivos deste pedido agora.' });
    else if (!temArquivoDaNota(anexos)) r.push({ texto: 'Sem nota fiscal', familia: 'erro', dica: 'Nenhum arquivo de nota fiscal foi anexado a este pedido. Quem pediu pode anexar, ou o Financeiro pode devolver.' });
  }
  const v = situacaoDoVencimento(p, hoje);
  if (v) r.push({ texto: v.texto, familia: v.familia });
  // quem paga: o cartão programado ou pago antes da regra (sem empresa) leva o aviso, para o Financeiro completar ao marcar como pago; nunca vira ACN
  if (codigoDaEmpresa(p.empresa)) r.push({ texto: rotuloDaEmpresa(p.empresa), familia: 'neutro', dica: `Quem paga: ${rotuloDaEmpresa(p.empresa)}` });
  else if (p.status === 'programado') r.push({ texto: 'Sem empresa', familia: 'atencao', dica: 'Este pagamento foi programado antes de o sistema pedir quem paga (ACN ou DETECH). A empresa é pedida ao aceitar.' });
  if (p.titulo_numero) r.push({ texto: p.titulo_numero, familia: 'info', dica: 'O título deste pedido nas Contas a pagar: programar, aprovar e pagar é lá.' });
  if (p.status === 'programado' && p.programado_para) r.push({ texto: `Pagar em ${dataBR(p.programado_para)}`, familia: 'info' });
  if (p.status === 'pago' && p.pago_em) r.push({ texto: `Pago em ${dataBR(p.pago_em)}`, familia: 'ok' });
  return r;
}

/** Quantos dias o cartão está na coluna (para o "há N dias" do pé). */
export const diasNaColuna = (p: Pick<Pagamento, 'status_desde'>, hoje: string): number => Math.max(0, diasEntre(diaDe(p.status_desde) || hoje, hoje));

export function resumoDosServicos(p: Pick<Pagamento, 'resumo'>): ResumoDoServico[] {
  return Array.isArray(p.resumo) ? (p.resumo as ResumoDoServico[]).filter(x => x && typeof x === 'object') : [];
}
/** "OP A1234.2611", "OS 15"…: de onde vêm os serviços do pedido, sem repetir. */
export function ligacoesDoPedido(p: Pick<Pagamento, 'resumo'>): string[] {
  const l = resumoDosServicos(p).map(s => (s.ligacao_rotulo ? `${String(s.ligacao_tipo || '').toUpperCase()} ${s.ligacao_rotulo}`.trim() : '')).filter(Boolean);
  return [...new Set(l)];
}

// ═══ BUSCA, FILTROS E ORDEM ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
export const FILTROS_DO_QUADRO: { id: string; rotulo: string }[] = [
  { id: 'todos', rotulo: 'Todos' },
  { id: 'sem-nota', rotulo: 'Sem nota fiscal' },
  { id: 'vencidos', rotulo: 'Vencidos e de hoje' },
  { id: 'semana', rotulo: 'Vencem em 7 dias' },
  { id: 'cancelados', rotulo: 'Cancelados' },
];
const semAcento = (t: unknown): string => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function pagamentoCombinaComABusca(p: Pagamento, busca: string, prestador: string): boolean {
  const q = semAcento(busca).trim();
  if (!q) return true;
  const texto = semAcento([p.numero, p.favorecido, p.documento, p.nota_fiscal, p.solicitante_nome, prestador, p.observacao, ...resumoDosServicos(p).map(s => `${s.numero} ${s.tipo} ${s.ligacao_rotulo || ''}`)].join(' '));
  return q.split(/\s+/).every(parte => texto.includes(parte));
}

export function passaNoFiltro(p: Pagamento, anexos: AnexoDePagamento[], filtro: string, hoje: string, anexosLidos: boolean): boolean {
  if (filtro === 'cancelados') return p.status === 'cancelado';
  if (p.status === 'cancelado') return false;
  if (filtro === 'sem-nota') return anexosLidos && p.status !== 'devolvido' && !temArquivoDaNota(anexos);
  if (filtro === 'vencidos') { const v = situacaoDoVencimento(p, hoje); return !!v && v.dias <= 0; }
  if (filtro === 'semana') { if (!estaEmAberto(p) || !p.vencimento) return false; const d = diasEntre(hoje, diaDe(p.vencimento) || hoje); return d >= 0 && d <= 7; }
  return true;
}

/** Pago e devolvido só ficam no quadro por 30 dias; "Mostrar tudo" tira o corte. */
export function estaNaJanelaDoQuadro(p: Pagamento, hoje: string, mostrarTudo: boolean): boolean {
  if (mostrarTudo || estaEmAberto(p)) return true;
  const quando = diaDe(p.status === 'pago' ? (p.pago_em || p.status_desde) : p.status_desde) || hoje;
  return diasEntre(quando, hoje) <= DIAS_DO_QUADRO;
}

/** Dentro da coluna: o que vence primeiro vem primeiro (sem vencimento, por último); no Pago, o mais recente primeiro. */
export function ordenarDaColuna(lista: Pagamento[], coluna: SituacaoDoCartao): Pagamento[] {
  const c = [...lista];
  if (coluna === 'pago' || coluna === 'devolvido') return c.sort((a, b) => String(b.status_desde).localeCompare(String(a.status_desde)));
  return c.sort((a, b) => {
    const va = a.vencimento || '9999-12-31', vb = b.vencimento || '9999-12-31';
    return va === vb ? String(a.criado_em).localeCompare(String(b.criado_em)) : va.localeCompare(vb);
  });
}

export const somaDoValor = (lista: Pick<Pagamento, 'valor'>[]): number => Math.round(lista.reduce((t, p) => t + Number(p.valor || 0), 0) * 100) / 100;
