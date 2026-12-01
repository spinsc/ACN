// Leitura e gravação das notas fiscais da ata ou do contrato (L4b, 01/12/2026, PLANO_LICITACOES_CONTRATOS.md). As regras estão em `ContratosNotas.ts`.
// A LEITURA vem junto da página do instrumento: a função do banco `licitacao_instrumento_detalhe` traz as notas (ver `ContratosItensDados.ts`); leitura recusada devolve `erro` lá, nunca "nenhuma nota".
// A GRAVAÇÃO só passa pelas funções do banco `licitacao_nota_gravar` (lançar, editar e registrar o pagamento: é a mesma, com os campos que mudam) e `licitacao_nota_cancelar` (tudo ou nada, trancam a
// ata como as dos empenhos, das entregas e dos aditivos, conferem a trava por `atualizado_em` e o "Ver valores"): as tabelas não têm política de escrita, então nunca `insert` ou `update` direto.
// L4c (01/12/2026): o PDF e o XML da nota trazem o valor, então só quem vê valores os lê e os anexa (o banco os guarda na tabela do dinheiro e recusa os outros, LN031).
// Os arquivos da nota (PDF e XML) sobem ao bucket PRIVADO antes da gravação, na pasta desta ata; se o banco recusa a nota, o arquivo já enviado fica no armazenamento sem ligação (o navegador não
// apaga arquivo) e a janela o reaproveita na tentativa seguinte, sem enviar de novo. Arquivo da nota nunca vai por `getPublicUrl`: abre-se com `LinkDeArquivo` ou `abrirArquivo`.
import { bancoLicitacoes as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { enviarArquivoPrivado } from './ArquivoPrivado';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { contentTypeUpload } from './FormatosArquivo';
import { caminhoDoArquivoDaNota, type AvisoDaNota, type EntradaDoHistoricoDaNota, type Nota, type TipoDeArquivoDaNota } from './ContratosNotas';
import type { Json } from './banco/tipos.licitacoes';

// texto que o banco devolve (ou nulo): o mesmo `?? null` de sempre, só dito em tipo para a normalização não precisar de `any`
const txt = (v: unknown): string | null => (v ?? null) as string | null;
const numeroOuNulo = (v: unknown): number | null => (v === null || v === undefined || v === '' ? null : Number(v));

/** A nota como o banco a devolve, com os números como número (o dinheiro só existe para quem vê valores: as chaves não vêm para os outros). */
export function normalizarNota(x: Record<string, unknown>): Nota {
  const n: Nota = {
    id: String(x.id), instrumento_id: String(x.instrumento_id), empenho_id: String(x.empenho_id), entrega_id: txt(x.entrega_id),
    empresa: x.empresa === 'Detech' ? 'Detech' : 'ACN',
    numero: String(x.numero ?? ''), serie: txt(x.serie), data_emissao: String(x.data_emissao ?? ''), pagamento_previsto_em: txt(x.pagamento_previsto_em), pago_em: txt(x.pago_em),
    observacao: txt(x.observacao),
    situacao: x.situacao === 'cancelada' ? 'cancelada' : 'ativa', motivo_cancelamento: txt(x.motivo_cancelamento), cancelado_em: txt(x.cancelado_em), cancelado_por_nome: txt(x.cancelado_por_nome),
    historico: Array.isArray(x.historico) ? (x.historico as EntradaDoHistoricoDaNota[]) : null,
    criado_por_nome: txt(x.criado_por_nome), criado_em: String(x.criado_em ?? ''), atualizado_por_nome: txt(x.atualizado_por_nome), atualizado_em: String(x.atualizado_em ?? ''),
  };
  if ('valor_total' in x) n.valor_total = numeroOuNulo(x.valor_total);
  if ('valor_pago' in x) n.valor_pago = numeroOuNulo(x.valor_pago);
  // o PDF e o XML trazem o valor da nota (L4c): as chaves só existem para quem vê valores
  if ('pdf_arquivo' in x) n.pdf_arquivo = txt(x.pdf_arquivo);
  if ('pdf_nome' in x) n.pdf_nome = txt(x.pdf_nome);
  if ('xml_arquivo' in x) n.xml_arquivo = txt(x.xml_arquivo);
  if ('xml_nome' in x) n.xml_nome = txt(x.xml_nome);
  return n;
}

// um tipo só (e não duas formas): o TypeScript não separa as duas formas pelo `ok` neste projeto (o mesmo motivo de `ResultadoDaGravacao` em ContratosAtasDados.ts)
// `avisos` = o que o banco quer que a pessoa veja depois de gravar (nota emitida antes do empenho, valor recebido maior que o da nota): avisam e não impedem.
export type ResultadoDaNota = { ok: boolean; id?: string; atualizado_em?: string; semMudanca?: boolean; avisos?: AvisoDaNota[]; erro?: string; codigo?: string; reler?: boolean };

const semResposta = 'O banco não respondeu o que era esperado.';

function lerResultadoDaNota(data: unknown): ResultadoDaNota {
  const r = (data ?? null) as Record<string, unknown> | null;
  if (!r || r.ok !== true) return { ok: false, erro: String(r?.erro || semResposta), codigo: r?.codigo as string | undefined, reler: !!r?.reler };
  const avisos: AvisoDaNota[] = Array.isArray(r.avisos) ? r.avisos.map(a => ({ codigo: String(a?.codigo ?? ''), texto: String(a?.texto ?? '') })).filter((a: AvisoDaNota) => a.texto) : [];
  return { ok: true, id: r.id ? String(r.id) : undefined, atualizado_em: r.atualizado_em ? String(r.atualizado_em) : undefined, semMudanca: !!r.sem_mudanca, avisos };
}

/**
 * Lança (id vazio, com `empenho_id` dentro de `dados`) ou corrige uma nota; o pagamento é a mesma função com `pago_em` e `valor_pago`. O banco trava a ata, confere de verdade o que a tela só estima
 * (a nota repetida no sistema inteiro, a entrega do mesmo empenho, o valor) e devolve `avisos`. `atualizadoEm` é o carimbo que a tela leu da nota (na edição): se outra pessoa mexeu depois,
 * o banco recusa e `reler` diz para reler. Na edição só se manda o que mudou (`payloadDaNota`): o banco só mexe no que vem na chave.
 */
export async function gravarNota(id: string | null, dados: Record<string, unknown>, atualizadoEm: string | null): Promise<ResultadoDaNota> {
  // `id` nulo = nota nova e `atualizadoEm` nulo = sem carimbo para conferir: a função aceita os dois (os tipos gerados só dizem `string`), por isso a anotação
  const { data, error } = await supabase.rpc('licitacao_nota_gravar', { p_id: id as string, p_dados: dados as Json, p_atualizado_em: atualizadoEm as string });
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  return lerResultadoDaNota(data);
}

/** Cancela a nota (a linha continua guardada, com o motivo, e o número dela fica livre para ser lançado de novo; nada se apaga). O motivo é obrigatório (5 letras ou mais). O banco recusa a nota com pagamento registrado (LN042). */
export async function cancelarNota(id: string, motivo: string, atualizadoEm: string | null): Promise<ResultadoDaNota> {
  const { data, error } = await supabase.rpc('licitacao_nota_cancelar', { p_id: id, p_motivo: motivo, p_atualizado_em: atualizadoEm as string });
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  return lerResultadoDaNota(data);
}

export type ResultadoDoEnvioDaNota = { ok: boolean; valor?: string; nome?: string; erro?: string };
/**
 * Envia o PDF ou o XML da nota ao bucket privado, na pasta desta ata, e devolve o valor que se grava ("privado:<caminho>") e o nome que a pessoa deu ao arquivo. A falha vem em português
 * ("Falha ao enviar o PDF: …"), com o motivo que `explicarErroDeEnvio` sabe dizer (nome com caractere especial, arquivo grande, sem conexão, sem permissão).
 */
export async function enviarArquivoDaNota(licitacaoId: string, instrumentoId: string, tipo: TipoDeArquivoDaNota, arquivo: File): Promise<ResultadoDoEnvioDaNota> {
  const caminho = caminhoDoArquivoDaNota(licitacaoId, instrumentoId, tipo, arquivo.name, Date.now());
  const r = await enviarArquivoPrivado(caminho, arquivo, contentTypeUpload(arquivo) || undefined);
  if (!r.valor) return { ok: false, erro: `Falha ao enviar o ${tipo === 'pdf' ? 'PDF' : 'XML'}: ${explicarErroDeEnvio(r.erro, arquivo)}` };
  return { ok: true, valor: r.valor, nome: arquivo.name };
}
