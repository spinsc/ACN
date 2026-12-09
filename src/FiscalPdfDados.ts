// Leitura do PDF no computador, envio ao armazenamento privado e gravação das ligações (08/12/2026; regras em FiscalPdf.ts, banco em supabase/sql/fiscal_entrada_pdfs.sql).
// O arquivo vai para o bucket privado, pasta `notas-entrada/`, e só quem vê valores o lê (a nota e o frete trazem os valores).
import { bancoFiscal as supabase } from './banco';
import { lerPaginado } from './LerPaginado';
import { explicarErroDoBanco } from './ErroDoBanco';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { nomeSeguroDeArquivo } from './FormatosArquivo';
import { enviarArquivoPrivado } from './ArquivoPrivado';
import { valorParaGravar } from './ArquivoPrivadoRegras';
import { logChange } from './AuditSystem';
import { pdfLido, type PdfLido } from './FiscalPdf';
import { emLinhas, lerDanfse, type Pedaco } from './FiscalNfse';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';

const PAGINAS_LIDAS = 10;
export const TAMANHO_MAXIMO_DO_PDF = 20 * 1024 * 1024;
const LIGACOES_POR_CHAMADA = 50;

async function impressaoDigital(bytes: ArrayBuffer): Promise<string> {
  if (globalThis.crypto?.subtle) return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
  // sem https (servidor interno) o navegador não dá o SHA: um resumo simples basta para não anexar o mesmo arquivo duas vezes
  let h = 0x811c9dc5; for (const b of new Uint8Array(bytes)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
  return `f${h.toString(16)}-${bytes.byteLength}`;
}

// A biblioteca de PDF é pesada: só é baixada quando alguém solta um PDF.
async function biblioteca() {
  const [pdfjs, trabalhador] = await Promise.all([import('pdfjs-dist/legacy/build/pdf.mjs'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')]);
  pdfjs.GlobalWorkerOptions.workerSrc = trabalhador.default;
  return pdfjs;
}

/** Lê um PDF neste computador (nada vai a lugar nenhum). Arquivo que não abre volta com `erro`, nunca como "sem chave" calado. */
export async function lerPdf(arquivo: File): Promise<PdfLido> {
  let hash = '';
  try {
    if (arquivo.size > TAMANHO_MAXIMO_DO_PDF) return pdfLido(arquivo.name, `grande-${arquivo.name}-${arquivo.size}`, arquivo.size, '', 'o arquivo passa de 20 MB');
    const bytes = await arquivo.arrayBuffer();
    hash = await impressaoDigital(bytes);
    const pdfjs = await biblioteca();
    const tarefa = pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)), verbosity: 0 });
    try {
      const doc = await tarefa.promise;
      let texto = '';
      let linhas: Pedaco[][] = [];
      for (let p = 1; p <= Math.min(doc.numPages, PAGINAS_LIDAS); p++) {
        const c = await (await doc.getPage(p)).getTextContent();
        texto += c.items.map(i => ('str' in i ? i.str + (i.hasEOL ? '\n' : ' ') : '')).join('') + '\n';
        linhas = linhas.concat(emLinhas(c.items as { str?: string; transform?: number[] }[]));
      }
      // a nota de serviço traz os dados todos na folha: sai daqui já lida e não entra na procura das chaves de produto e frete
      const nfse = lerDanfse(arquivo.name, linhas);
      if (nfse) return { ...pdfLido(arquivo.name, hash, arquivo.size, ''), semTexto: false, nfse };
      return pdfLido(arquivo.name, hash, arquivo.size, texto);
    } finally { await tarefa.destroy(); }
  } catch {
    return pdfLido(arquivo.name, hash || `erro-${arquivo.name}-${arquivo.size}`, arquivo.size, '', 'não foi possível abrir este PDF');
  }
}

export type PdfGuardado = { chave: string; tipo: string; arquivo: string; nome: string; hash: string; anexado_em: string };

/** Os PDFs já ligados. Quem não vê valores recebe lista vazia (o banco esconde); leitura que falha devolve o erro. */
export async function lerPdfsGuardados(): Promise<{ linhas: PdfGuardado[]; erro: string }> {
  try {
    const linhas = await lerPaginado(() => supabase.from('fiscal_entradas_pdfs').select('chave, tipo, arquivo, nome, hash, anexado_em').order('anexado_em').order('id'));
    return { linhas: linhas as PdfGuardado[], erro: '' };
  } catch (e: unknown) { return { linhas: [], erro: explicarErroDoBanco(e as Error) }; }
}

/** Sobe cada arquivo UMA vez e o liga aos documentos. O que falhar é dito; repetir é seguro (o mesmo arquivo não entra duas vezes). */
export async function anexarPdfs(ligacoes: { chave: string; hash: string }[], arquivos: Map<string, File>, usuario: UsuarioLogado, aoProgredir?: (feitos: number, total: number) => void) {
  const r = { anexados: 0, repetidos: 0, semDocumento: 0, erros: [] as string[] };
  const subidos = new Map<string, string>();
  const itens: Livre[] = [];
  const total = new Set(ligacoes.map(l => l.hash)).size;
  for (const l of ligacoes) {
    const arquivo = arquivos.get(l.hash);
    if (!arquivo) continue;
    let valor = subidos.get(l.hash);
    if (valor === undefined) {
      const caminho = `notas-entrada/${l.chave}/${l.hash.slice(0, 20)}_${nomeSeguroDeArquivo(arquivo.name)}`;
      const envio = await enviarArquivoPrivado(caminho, arquivo, 'application/pdf');
      // "já existe" = o mesmo conteúdo subiu numa tentativa anterior: serve
      valor = envio.valor || (/already exists|duplicate/i.test(String((envio.erro as { message?: string } | null)?.message || '')) ? valorParaGravar(caminho) : '');
      if (!valor) r.erros.push(`${arquivo.name}: ${explicarErroDeEnvio(envio.erro, arquivo)}`);
      subidos.set(l.hash, valor);
      aoProgredir?.(subidos.size, total);
    }
    if (valor) itens.push({ chave: l.chave, hash: l.hash, arquivo: valor, nome: arquivo.name, tamanho: arquivo.size });
  }
  for (let i = 0; i < itens.length; i += LIGACOES_POR_CHAMADA) {
    const { data, error } = await supabase.rpc('fiscal_entrada_pdf_anexar', { p: itens.slice(i, i + LIGACOES_POR_CHAMADA) });
    if (error || !data) { r.erros.push(error ? explicarErroDoBanco(error) : 'O banco não confirmou os PDFs.'); break; }
    const d = data as Livre;
    r.anexados += Number(d.anexados) || 0; r.repetidos += Number(d.repetidos) || 0; r.semDocumento += Array.isArray(d.sem_documento) ? d.sem_documento.length : 0;
  }
  if (r.anexados) logChange({ module: 'fiscal', entityType: 'fiscal_entradas_pdfs', entityId: 'anexo', changeType: 'CREATE', newRow: { anexados: r.anexados }, user: usuario });
  return r;
}

export type FormSoPdf = { chave: string; empresa: string; emitente_nome: string; emissao_dia: string; valor: string; pago_por_nos: boolean | null; nfe_chaves: string[]; arquivo: string };

export async function registrarSoPdf(form: FormSoPdf, usuario: UsuarioLogado): Promise<{ erro: string }> {
  const { data, error } = await supabase.rpc('fiscal_entrada_so_pdf', { p: form });
  if (error || !data) return { erro: error ? explicarErroDoBanco(error).replace(/^LP\d{3}:\s*/, '') : 'O banco não confirmou a gravação.' };
  logChange({ module: 'fiscal', entityType: 'fiscal_entradas', entityId: form.chave, changeType: 'CREATE', newRow: { so_pdf: true, empresa: form.empresa, numero: Number(form.chave.slice(25, 34)) }, user: usuario });
  return { erro: '' };
}
