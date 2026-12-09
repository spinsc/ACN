// As regras PURAS da conferência "nota de entrada × pedido de compra × recebimento" (09/12/2026, fatia E7 de `MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md`).
// A conferência é POR FORNECEDOR de cada pedido (cada vencedora da cotação é uma entrega): o valor do pedido (a cotação, sem o frete cobrado à parte) contra o valor das notas ligadas (sem o frete
// que a nota traz; o frete vem pelo CT-e). Item a item só se confere a quantidade, e só quando o fornecedor tem um item no pedido e a nota uma linha (o de-para dos produtos, E4, ainda está vazio).
// QUEM FAZ A CONTA É O BANCO (`compras_conferencia`, supabase/sql/compras_conferencia_de_notas.sql): esta tela só lê o veredito e o mostra. O que mora aqui é a leitura segura da resposta, os
// textos, o filtro, a ordem e a validação da tolerância (a mesma que o banco repete). A conferência só AVISA: nada trava o recebimento nem o "Liberado p/ pagamento" (decidido em 09/12/2026).
// Sem importar nada do projeto (roda direto no Node nos testes).

export type SituacaoDaConferencia = 'sem_nota' | 'dentro' | 'fora' | 'atencao' | 'nao_conferivel' | 'nota_cancelada';
export type SituacaoDaQuantidade = 'igual' | 'diferente' | 'nao_conferida';
export type AvisoDaLigacao = 'empresa_diferente' | 'nota_em_outro_pedido' | 'fornecedor_nao_confere';

export const ROTULO_DA_SITUACAO: Record<SituacaoDaConferencia, string> = {
  sem_nota: 'Sem nota', dentro: 'Dentro da tolerância', fora: 'Fora da tolerância', atencao: 'Atenção', nao_conferivel: 'Não conferível', nota_cancelada: 'Nota cancelada',
};
export const SITUACOES: readonly SituacaoDaConferencia[] = ['fora', 'atencao', 'nota_cancelada', 'nao_conferivel', 'sem_nota', 'dentro'];

export type NotaDaLinha = {
  chave: string; numero: number | null; serie: number | null; emissao_dia: string | null; emitente_nome: string | null; empresa: string | null;
  origem: 'automatica' | 'manual'; ligada_em: string | null; ligada_por: string | null; cancelada: boolean; compartilhada: boolean; valor_nf: number | null;
};

export type LinhaDaConferencia = {
  pedido_id: string; numero_pedido: string | null; numero_oc: string | null; status_compra: string; empresa: string | null; descricao: string;
  cotacao_id: string | null; fornecedor: string; fornecedor_cadastro_id: string | null; tem_cadastro: boolean;
  nf_digitada: string | null; nf_numero: number | null; data_recebimento: string | null; situacao_entrega: string;
  situacao: SituacaoDaConferencia; diferenca_pct: number | null; tolerancia_pct: number; valor_pedido: number | null; valor_nota: number | null;
  qtd_itens: number; qtd_esperada: number | null; qtd_nota: number | null; qtd_situacao: SituacaoDaQuantidade; empresa_diferente: boolean; notas: NotaDaLinha[];
};

export type Conferencia = { tolerancia_pct: number; ver_valores: boolean; linhas: LinhaDaConferencia[] };

export type Candidata = {
  chave: string; numero: number | null; serie: number | null; emissao_dia: string | null; emitente_nome: string | null; empresa: string | null;
  valor_nf: number | null; pelo_numero: boolean; prova_do_fornecedor: boolean; diferenca_pct: number | null; situacao_se_ligar: SituacaoDaConferencia | null; ja_ligada_em: string[];
};
export type Candidatas = { entrega: { numero_pedido: string | null; fornecedor: string; nf_digitada: string | null; nf_numero: number | null; valor_pedido: number | null }; tolerancia_pct: number; candidatas: Candidata[] };

// ═══ Ler a resposta do banco sem confiar nela ═══════════════════════════════════════════════
const eObjeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const texto = (v: unknown): string | null => (v == null || v === '' ? null : String(v));
const numero = (v: unknown): number | null => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const eSituacao = (v: unknown): v is SituacaoDaConferencia => typeof v === 'string' && (SITUACOES as readonly string[]).includes(v);

export function lerNota(x: unknown): NotaDaLinha | null {
  if (!eObjeto(x) || typeof x.chave !== 'string' || !x.chave) return null;
  return {
    chave: x.chave, numero: numero(x.numero), serie: numero(x.serie), emissao_dia: texto(x.emissao_dia), emitente_nome: texto(x.emitente_nome), empresa: texto(x.empresa),
    origem: x.origem === 'manual' ? 'manual' : 'automatica', ligada_em: texto(x.ligada_em), ligada_por: texto(x.ligada_por), cancelada: x.cancelada === true, compartilhada: x.compartilhada === true, valor_nf: numero(x.valor_nf),
  };
}

export function lerLinha(x: unknown): LinhaDaConferencia | null {
  if (!eObjeto(x) || typeof x.pedido_id !== 'string' || !eSituacao(x.situacao)) return null;
  return {
    pedido_id: x.pedido_id, numero_pedido: texto(x.numero_pedido), numero_oc: texto(x.numero_oc), status_compra: String(x.status_compra ?? ''), empresa: texto(x.empresa), descricao: String(x.descricao ?? ''),
    cotacao_id: texto(x.cotacao_id), fornecedor: String(x.fornecedor ?? ''), fornecedor_cadastro_id: texto(x.fornecedor_cadastro_id), tem_cadastro: x.tem_cadastro === true,
    nf_digitada: texto(x.nf_digitada), nf_numero: numero(x.nf_numero), data_recebimento: texto(x.data_recebimento), situacao_entrega: String(x.situacao_entrega ?? ''),
    situacao: x.situacao, diferenca_pct: numero(x.diferenca_pct), tolerancia_pct: numero(x.tolerancia_pct) ?? 0, valor_pedido: numero(x.valor_pedido), valor_nota: numero(x.valor_nota),
    qtd_itens: numero(x.qtd_itens) ?? 0, qtd_esperada: numero(x.qtd_esperada), qtd_nota: numero(x.qtd_nota),
    qtd_situacao: x.qtd_situacao === 'igual' || x.qtd_situacao === 'diferente' ? x.qtd_situacao : 'nao_conferida', empresa_diferente: x.empresa_diferente === true,
    notas: (Array.isArray(x.notas) ? x.notas : []).map(lerNota).filter((n): n is NotaDaLinha => !!n),
  };
}

/** Resposta de `compras_conferencia`. Resposta fora do formato é erro: nunca vale como "nenhum pedido a conferir". */
export function lerConferencia(data: unknown): { conferencia: Conferencia | null; erro: string } {
  if (!eObjeto(data) || !Array.isArray(data.linhas) || numero(data.tolerancia_pct) == null) return { conferencia: null, erro: 'O banco não respondeu o que era esperado.' };
  const linhas = data.linhas.map(lerLinha);
  if (linhas.some(l => !l)) return { conferencia: null, erro: 'O banco devolveu um pedido que o sistema não entende. Atualize a tela.' };
  return { conferencia: { tolerancia_pct: numero(data.tolerancia_pct) as number, ver_valores: data.ver_valores === true, linhas: linhas as LinhaDaConferencia[] }, erro: '' };
}

export function lerCandidatas(data: unknown): { candidatas: Candidatas | null; erro: string } {
  if (!eObjeto(data) || !Array.isArray(data.candidatas) || !eObjeto(data.entrega)) return { candidatas: null, erro: 'O banco não respondeu o que era esperado.' };
  const e = data.entrega;
  return {
    erro: '',
    candidatas: {
      entrega: { numero_pedido: texto(e.numero_pedido), fornecedor: String(e.fornecedor ?? ''), nf_digitada: texto(e.nf_digitada), nf_numero: numero(e.nf_numero), valor_pedido: numero(e.valor_pedido) },
      tolerancia_pct: numero(data.tolerancia_pct) ?? 0,
      candidatas: data.candidatas.filter(eObjeto).filter(c => typeof c.chave === 'string' && c.chave).map(c => ({
        chave: String(c.chave), numero: numero(c.numero), serie: numero(c.serie), emissao_dia: texto(c.emissao_dia), emitente_nome: texto(c.emitente_nome), empresa: texto(c.empresa), valor_nf: numero(c.valor_nf),
        pelo_numero: c.pelo_numero === true, prova_do_fornecedor: c.prova_do_fornecedor === true, diferenca_pct: numero(c.diferenca_pct),
        situacao_se_ligar: eSituacao(c.situacao_se_ligar) ? c.situacao_se_ligar : null, ja_ligada_em: (Array.isArray(c.ja_ligada_em) ? c.ja_ligada_em : []).map(String),
      })),
    },
  };
}

// ═══ O número da nota que a Logística digita ═══════════════════════════════════════════════
/**
 * O número que o sistema procura entre as notas, a partir do que a Logística digitou no recebimento. A MESMA conta de `compras_nf_numero` do banco: corta da palavra "série" em diante, pega a
 * primeira nota de "A / B", fica só com os dígitos e tira os zeros da frente ("000.086.313" é 86313; "0000" não é número). Mais de 9 dígitos não é número de nota.
 */
export function numeroDaNfDigitada(digitado: unknown): number | null {
  let t = String(digitado ?? '').replace(/s[eé]rie[\s\S]*$/i, '');
  t = t.split(' / ')[0];
  const so = t.replace(/\D/g, '').replace(/^0+/, '');
  if (!so || so.length > 9) return null;
  return Number(so);
}

// ═══ Textos ══════════════════════════════════════════════════════════════════════════════════
const pct = (v: number, casas = 2): string => Math.abs(v).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas });
export const frasePct = (v: number | null): string => (v == null ? '—' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${pct(v)}%`);

/** "a nota está 9,41% abaixo do pedido" / "acima" / "igual ao pedido". */
export function fraseDaDiferenca(l: Pick<LinhaDaConferencia, 'diferenca_pct'>): string {
  const d = l.diferenca_pct;
  if (d == null) return '';
  if (d === 0) return 'o valor da nota é igual ao do pedido';
  return `a nota está ${pct(d)}% ${d > 0 ? 'acima' : 'abaixo'} do pedido`;
}

export function fraseDaQuantidade(l: Pick<LinhaDaConferencia, 'qtd_situacao' | 'qtd_esperada' | 'qtd_nota'>): string {
  const q = (v: number | null) => (v == null ? '—' : v.toLocaleString('pt-BR', { maximumFractionDigits: 4 }));
  if (l.qtd_situacao === 'igual') return `quantidade igual (${q(l.qtd_nota)})`;
  if (l.qtd_situacao === 'diferente') return `a nota traz ${q(l.qtd_nota)} e o pedido espera ${q(l.qtd_esperada)}`;
  return 'a quantidade não foi conferida (só se confere com um item no pedido e uma linha na nota)';
}

/** O veredito em uma frase, para a lista e para a janela. */
export function fraseDoVeredito(l: LinhaDaConferencia): string {
  switch (l.situacao) {
    case 'dentro': return `Dentro da tolerância de ${pct(l.tolerancia_pct)}%: ${fraseDaDiferenca(l)}.`;
    case 'fora': return `Fora da tolerância de ${pct(l.tolerancia_pct)}%: ${fraseDaDiferenca(l)}.`;
    case 'atencao': return `O valor confere, mas ${fraseDaQuantidade(l)}.`;
    case 'nota_cancelada': return 'A nota ligada foi cancelada na Fazenda: não vale para conferir. Ligue a nota certa.';
    case 'nao_conferivel':
      return l.notas.some(n => n.compartilhada)
        ? 'A nota está ligada também a outro fornecedor ou pedido, então o valor dela não é só deste: não dá para conferir.'
        : 'Falta o valor do pedido ou o da nota para conferir.';
    default: return l.nf_digitada ? `Nenhuma nota ligada (no recebimento foi digitado "${l.nf_digitada}").` : 'Nenhuma nota ligada.';
  }
}

export const TEXTO_DO_AVISO: Record<AvisoDaLigacao, string> = {
  empresa_diferente: 'A nota é de outra empresa (ACN ou DETECH) que a do pedido.',
  nota_em_outro_pedido: 'Esta nota já estava ligada a outro pedido: o valor dela passa a ser dividido, e os dois ficam "não conferível".',
  fornecedor_nao_confere: 'O fornecedor da nota não é o do pedido (nem pelo cadastro nem pelo CNPJ).',
};
export function textoDosAvisos(avisos: unknown): string[] {
  return (Array.isArray(avisos) ? avisos : []).map(a => TEXTO_DO_AVISO[a as AvisoDaLigacao] ?? '').filter(Boolean);
}

// ═══ O que merece olhar, a ordem e o filtro ═══════════════════════════════════════════════════
/** Fora da tolerância, quantidade diferente ou nota cancelada: é o que o Financeiro precisa ver. (Sem nota e não conferível são outro assunto.) */
export const precisaDeOlhar = (l: Pick<LinhaDaConferencia, 'situacao'>): boolean => l.situacao === 'fora' || l.situacao === 'atencao' || l.situacao === 'nota_cancelada';

export const chaveDaLinha = (l: Pick<LinhaDaConferencia, 'pedido_id' | 'cotacao_id'>): string => `${l.pedido_id}|${l.cotacao_id ?? ''}`;

/** Primeiro o que pede olhar (o mais longe do valor na frente), depois sem nota, depois o que está certo; dentro de cada grupo, o recebimento mais novo. */
export function ordenarParaOlhar(linhas: readonly LinhaDaConferencia[]): LinhaDaConferencia[] {
  const posto = (l: LinhaDaConferencia) => SITUACOES.indexOf(l.situacao);
  return [...linhas].sort((a, b) => {
    if (posto(a) !== posto(b)) return posto(a) - posto(b);
    if (a.situacao === 'fora') { const d = Math.abs(b.diferenca_pct ?? 0) - Math.abs(a.diferenca_pct ?? 0); if (d) return d; }
    const da = a.data_recebimento || '', db = b.data_recebimento || '';
    if (da !== db) return da < db ? 1 : -1;
    return String(b.numero_pedido || '').localeCompare(String(a.numero_pedido || ''), 'pt-BR', { numeric: true });
  });
}

export type FiltroDaConferencia = { situacao: 'olhar' | 'todas' | SituacaoDaConferencia; momento: 'todos' | 'Comprado' | 'Recebido'; busca: string };
export const FILTRO_DE_PARTIDA: FiltroDaConferencia = { situacao: 'olhar', momento: 'todos', busca: '' };

const semAcento = (s: unknown): string => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function filtrarLinhas(linhas: readonly LinhaDaConferencia[], f: FiltroDaConferencia): LinhaDaConferencia[] {
  const termo = semAcento(f.busca).trim();
  return linhas.filter(l => {
    if (f.situacao === 'olhar' ? !precisaDeOlhar(l) : f.situacao !== 'todas' && l.situacao !== f.situacao) return false;
    if (f.momento !== 'todos' && l.status_compra !== f.momento) return false;
    if (!termo) return true;
    const palheiro = semAcento([l.numero_pedido, l.numero_oc, l.fornecedor, l.nf_digitada, l.descricao, ...l.notas.flatMap(n => [n.numero, n.emitente_nome])].join(' '));
    return termo.split(/\s+/).every(p => palheiro.includes(p));
  });
}

export type ResumoDaConferencia = { total: number; porSituacao: Record<SituacaoDaConferencia, number>; olhar: number };
export function resumoDaConferencia(linhas: readonly LinhaDaConferencia[]): ResumoDaConferencia {
  const porSituacao = { sem_nota: 0, dentro: 0, fora: 0, atencao: 0, nao_conferivel: 0, nota_cancelada: 0 } as Record<SituacaoDaConferencia, number>;
  for (const l of linhas) porSituacao[l.situacao]++;
  return { total: linhas.length, porSituacao, olhar: porSituacao.fora + porSituacao.atencao + porSituacao.nota_cancelada };
}

// ═══ A tolerância ═════════════════════════════════════════════════════════════════════════════
export const TOLERANCIA_MINIMA = 0;
export const TOLERANCIA_MAXIMA = 50;
export const MOTIVO_MINIMO_DE_LETRAS = 5;

/** "2", "2,5" ou "2.5" viram número; texto que não é número vira `null`. */
export function lerTolerancia(digitado: unknown): number | null {
  const t = String(digitado ?? '').trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  const v = Number(t);
  return Number.isFinite(v) ? Math.round(v * 100) / 100 : null;
}

/** O que impede de gravar a tolerância nova (a mesma conta do banco: CT001 a CT003); vazio = pode gravar. */
export function erroDaTolerancia(digitado: unknown, motivo: unknown, atual: number | null): string {
  const v = lerTolerancia(digitado);
  if (v == null) return 'Digite a tolerância em por cento (por exemplo, 2 ou 2,5).';
  if (v < TOLERANCIA_MINIMA || v > TOLERANCIA_MAXIMA) return `A tolerância fica entre ${TOLERANCIA_MINIMA} e ${TOLERANCIA_MAXIMA} por cento.`;
  if (atual != null && v === Math.round(atual * 100) / 100) return 'Essa já é a tolerância de agora.';
  if (String(motivo ?? '').trim().length < MOTIVO_MINIMO_DE_LETRAS) return `Diga o motivo da mudança (${MOTIVO_MINIMO_DE_LETRAS} letras ou mais).`;
  return '';
}

// ═══ Os erros do banco ═══════════════════════════════════════════════════════════════════════
const CODIGOS_QUE_PEDEM_RELER = ['CN010', 'CN011', 'CN012', 'CN021', 'CN030'];
/** O texto que o banco já manda em português; `reler` diz quando alguém mexeu antes e a pessoa deve atualizar a tela. */
export function traduzirErroDaConferencia(code: string | null | undefined, message: string | null | undefined): { texto: string; reler: boolean } {
  const reler = CODIGOS_QUE_PEDEM_RELER.includes(String(code || ''));
  const m = String(message || '').trim();
  return { texto: m || 'Não foi possível gravar. Tente de novo.', reler };
}

/** O que dizer à Logística depois de receber e ligar a nota (só quando algo pede atenção; vazio = nada a dizer). Nunca trava: o recebimento já foi gravado. */
export function avisoDoRecebimento(r: { situacao: SituacaoDaConferencia | null; diferenca_pct: number | null; tolerancia_pct: number | null; numero: number | null } | null): string {
  if (!r || !r.situacao) return '';
  const nota = r.numero != null ? `A nota ${r.numero}` : 'A nota';
  const tol = r.tolerancia_pct != null ? ` (tolerância de ${pct(r.tolerancia_pct)}%)` : '';
  if (r.situacao === 'fora') return `${nota} foi ligada ao pedido, mas o valor dela está fora da tolerância${tol}: ${fraseDaDiferenca({ diferenca_pct: r.diferenca_pct })}. O recebimento foi registrado normalmente; o Financeiro vai ver o aviso.`;
  if (r.situacao === 'atencao') return `${nota} foi ligada ao pedido. O valor confere, mas a quantidade da nota não é a do pedido. O recebimento foi registrado normalmente; o Financeiro vai ver o aviso.`;
  return '';
}
