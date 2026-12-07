// O PDF da nota emitida (pedido do Comercial em 07/12/2026). Decisões do usuário: o PDF é OBRIGATÓRIO para faturar a OP, só quem tem "Ver valores" o abre
// e as notas já emitidas ganham o PDF depois. Aqui só as regras, sem imports: testável com `node` (ferramentas/teste_fiscal/teste_pdf_da_nota.mjs).

export type TipoDeNota = 'nfe' | 'nfse';
export const ROTULO_DA_NOTA: Record<TipoDeNota, string> = { nfe: 'NF-e', nfse: 'NFS-e' };
export const MAXIMO_DO_PDF = 20 * 1024 * 1024;

export type NotaInformada = { tipo: TipoDeNota; numero: string };
type OpComNotas = { id?: string; numero_nf?: string | null; numero_nf_servico?: string | null; faturamento_empresa?: string | null; faturamento_empresa_servico?: string | null };
export type LinhaDePdf = { opl_id: string; tipo: string; numero: string };

const limpo = (v: unknown) => String(v ?? '').trim();

/**
 * Os números de uma nota gravada na OP. A OP que saiu em remessas com NF-e diferentes guarda "111 / 222" (com espaços, como o Fiscal grava);
 * uma barra sem espaços faz parte do número (há prefeitura que numera "2026/45"). A NFS-e é sempre um número só.
 */
export function numerosDaNota(texto: unknown, tipo: TipoDeNota): string[] {
  const t = limpo(texto);
  if (!t) return [];
  return tipo === 'nfe' ? [...new Set(t.split(' / ').map(limpo).filter(Boolean))] : [t];
}

/** As notas informadas no faturamento (o que precisa de PDF). */
export function notasInformadas(nfe: unknown, nfse: unknown): NotaInformada[] {
  return [
    ...numerosDaNota(nfe, 'nfe').map(numero => ({ tipo: 'nfe' as const, numero })),
    ...numerosDaNota(nfse, 'nfse').map(numero => ({ tipo: 'nfse' as const, numero })),
  ];
}

export const chaveDoPdf = (tipo: string, numero: string) => `${tipo}:${limpo(numero)}`;
export const nomeDaNotaComNumero = (n: NotaInformada) => `${ROTULO_DA_NOTA[n.tipo]} ${n.numero}`;

/** Por que este arquivo não serve como PDF da nota; vazio = serve. */
export function erroDoPdf(a: { name?: string; size?: number; type?: string } | null | undefined): string {
  if (!a) return 'Escolha o arquivo.';
  if (!(a.type === 'application/pdf' || /\.pdf$/i.test(limpo(a.name)))) return 'O arquivo da nota tem de ser um PDF.';
  if (!a.size) return 'O arquivo está vazio.';
  if (a.size > MAXIMO_DO_PDF) return 'O PDF passa de 20 MB.';
  return '';
}

/** A frase que barra o faturamento quando falta PDF; vazio = todas as notas informadas têm o seu. `temArquivo` olha pela chave `tipo:número`. */
export function faltaDePdf(notas: NotaInformada[], temArquivo: (chave: string) => boolean): string {
  const faltam = notas.filter(n => !temArquivo(chaveDoPdf(n.tipo, n.numero))).map(nomeDaNotaComNumero);
  if (!faltam.length) return '';
  const lista = faltam.length > 1 ? `${faltam.slice(0, -1).join(', da ')} e da ${faltam[faltam.length - 1]}` : faltam[0];
  return `Anexe o PDF da ${lista}: sem o PDF a OP não é faturada.`;
}

/** O texto da empresa que emite aquele tipo de nota (a de serviço pode ser outra; vazia = a mesma da OP). Quem lê o código é `Empresas.ts`. */
export const textoDaEmpresaDaNota = (op: OpComNotas, tipo: TipoDeNota): string =>
  limpo(tipo === 'nfse' ? limpo(op?.faturamento_empresa_servico) || op?.faturamento_empresa : op?.faturamento_empresa);

/** A OP tem este número naquele tipo? (no "anexar depois", uma nota do grupo só entra nas OPs que a citam) */
export const opTemANota = (op: OpComNotas, n: NotaInformada): boolean =>
  numerosDaNota(n.tipo === 'nfe' ? op?.numero_nf : op?.numero_nf_servico, n.tipo).includes(n.numero);

/** Os PDFs que valem para a OP: os dos números que ela guarda HOJE (número trocado depois não mostra o PDF do antigo). */
export function pdfDaNota<T extends LinhaDePdf>(op: OpComNotas, n: NotaInformada, linhas: T[]): T | null {
  return (linhas || []).find(l => l.opl_id === op?.id && l.tipo === n.tipo && limpo(l.numero) === n.numero) || null;
}

/** As notas que a OP guarda, cada uma com o PDF dela (ou sem). */
export function notasDaOpComPdf<T extends LinhaDePdf>(op: OpComNotas, linhas: T[]): { nota: NotaInformada; pdf: T | null }[] {
  return notasInformadas(op?.numero_nf, op?.numero_nf_servico).map(nota => ({ nota, pdf: pdfDaNota(op, nota, linhas) }));
}
