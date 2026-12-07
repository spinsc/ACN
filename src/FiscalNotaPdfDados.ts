// Leitura e gravação do PDF da nota emitida (07/12/2026). O arquivo vai para o bucket privado, pasta `notas-emitidas/`, e a tabela `fiscal_nota_pdfs`
// liga cada OP ao arquivo. O banco repete a regra: só quem vê valores lê (tabela e pasta) e só o Fiscal anexa. Regras em FiscalNotaPdf.ts.
import { bancoFiscal as supabase } from './banco';
import { enviarArquivoPrivado } from './ArquivoPrivado';
import { nomeSeguroDeArquivo } from './FormatosArquivo';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { explicarErroDoBanco } from './ErroDoBanco';
import { codigoDaEmpresa } from './Empresas';
import { chaveDoPdf, nomeDaNotaComNumero, opTemANota, textoDaEmpresaDaNota, type NotaInformada } from './FiscalNotaPdf';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';

export type PdfDaNota = { id: string; opl_id: string; tipo: string; numero: string; arquivo: string; nome: string; anexado_em: string; anexado_por_nome: string | null };

const COLUNAS = 'id,opl_id,tipo,numero,arquivo,nome,anexado_em,anexado_por_nome';

/** Os PDFs das OPs pedidas. Quem não vê valores recebe lista vazia (o banco esconde); leitura que falha devolve o erro, nunca "sem PDF". */
export async function lerPdfsDasNotas(oplIds: string[]): Promise<{ linhas: PdfDaNota[]; erro: string }> {
  const linhas: PdfDaNota[] = [];
  for (let i = 0; i < oplIds.length; i += 100) {
    const { data, error } = await supabase.from('fiscal_nota_pdfs').select(COLUNAS).in('opl_id', oplIds.slice(i, i + 100));
    if (error) return { linhas: [], erro: explicarErroDoBanco(error) };
    linhas.push(...(data || []));
  }
  return { linhas, erro: '' };
}

/**
 * Sobe cada PDF UMA vez e o liga a todas as OPs da nota. É tudo ou nada do ponto de vista de quem fatura: se qualquer passo falhar devolve a frase e a OP não deve ser faturada.
 * `somenteDaOp` (anexar depois): cada nota entra só nas OPs que guardam aquele número.
 */
export async function anexarPdfsDasNotas({ ops, notas, arquivos, usuario, somenteDaOp = false }: {
  ops: Livre[]; notas: NotaInformada[]; arquivos: (chave: string) => File | null | undefined; usuario: UsuarioLogado; somenteDaOp?: boolean;
}): Promise<{ erro: string; gravados: number }> {
  const falhou = (erro: string) => ({ erro, gravados: 0 });
  const plano = notas.map(nota => ({ nota, arquivo: arquivos(chaveDoPdf(nota.tipo, nota.numero)), alvos: somenteDaOp ? ops.filter(o => opTemANota(o, nota)) : ops }))
    .filter(p => p.arquivo && p.alvos.length) as { nota: NotaInformada; arquivo: File; alvos: Livre[] }[];
  if (!plano.length) return falhou('Nenhum PDF para anexar.');
  // a empresa de cada documento é conferida antes de subir qualquer arquivo: sem ela não se grava (nunca vira ACN por padrão)
  for (const p of plano) {
    const semEmpresa = p.alvos.filter(o => !codigoDaEmpresa(textoDaEmpresaDaNota(o, p.nota.tipo))).map(o => o.opl);
    if (semEmpresa.length) return falhou(`Não foi possível anexar: a OP ${semEmpresa.join(', ')} não diz qual empresa emite a ${nomeDaNotaComNumero(p.nota)}. O Comercial informa na edição da OP.`);
  }
  const rows: Livre[] = [];
  for (const p of plano) {
    const empresa = codigoDaEmpresa(textoDaEmpresaDaNota(p.alvos[0], p.nota.tipo)) as string;
    const caminho = `notas-emitidas/${empresa}/${p.nota.tipo}-${p.nota.numero.replace(/[^a-zA-Z0-9-]/g, '_')}/${Date.now()}_${Math.random().toString(36).slice(2, 6)}_${nomeSeguroDeArquivo(p.arquivo.name)}`;
    const { valor, erro } = await enviarArquivoPrivado(caminho, p.arquivo, 'application/pdf');
    if (!valor) return falhou(`Falha ao enviar o PDF da ${nomeDaNotaComNumero(p.nota)}: ${explicarErroDeEnvio(erro, p.arquivo)}`);
    for (const o of p.alvos) {
      rows.push({ opl_id: o.id, tipo: p.nota.tipo, numero: p.nota.numero, empresa: codigoDaEmpresa(textoDaEmpresaDaNota(o, p.nota.tipo)), arquivo: valor, nome: p.arquivo.name, anexado_em: new Date().toISOString(), anexado_por_nome: usuario?.nome || usuario?.email || null });
    }
  }
  const { data, error } = await supabase.from('fiscal_nota_pdfs').upsert(rows as never, { onConflict: 'opl_id,tipo,numero' }).select('id');
  if (error) return falhou(`Não foi possível registrar o PDF da nota: ${explicarErroDoBanco(error)}`);
  if ((data || []).length !== rows.length) return falhou('Não foi possível registrar o PDF da nota: o banco não confirmou a gravação.');
  return { erro: '', gravados: rows.length };
}
