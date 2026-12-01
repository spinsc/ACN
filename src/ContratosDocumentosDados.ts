// Leitura e gravação dos documentos da ata ou do contrato (L4c, 01/12/2026, PLANO_LICITACOES_CONTRATOS.md). As regras estão em `ContratosDocumentos.ts`.
// A LEITURA vem junto da página do instrumento: a função do banco `licitacao_instrumento_detalhe` traz os documentos que a pessoa pode ver e QUANTOS ela não vê (`documentos_ocultos`: os que mostram
// valores em reais, para quem não tem a caixa "Ver valores"); ver `ContratosItensDados.ts`. Leitura recusada devolve `erro` lá, nunca "nenhum documento".
// A GRAVAÇÃO só passa pelas funções do banco `licitacao_documento_gravar` (anexar e corrigir: é a mesma, com os campos que mudam) e `licitacao_documento_cancelar` (tudo ou nada, trancam a ata como as
// dos empenhos, das entregas, dos aditivos e das notas, conferem a trava por `atualizado_em` e o "Ver valores"): a tabela não tem política de escrita, então nunca `insert` ou `update` direto.
// O arquivo sobe ao bucket PRIVADO antes da gravação, na pasta desta ata; se o banco recusa o documento, o arquivo já enviado fica no armazenamento sem ligação (o navegador não apaga arquivo) e a janela
// o reaproveita na tentativa seguinte, sem enviar de novo. Arquivo de documento nunca vai por `getPublicUrl`: abre-se com `LinkDeArquivo` ou `abrirArquivo`.
import { bancoLicitacoes as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { enviarArquivoPrivado } from './ArquivoPrivado';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { contentTypeUpload } from './FormatosArquivo';
import { TIPOS_DE_DOCUMENTO, caminhoDoArquivoDoDocumento, type AvisoDoDocumento, type DocumentoDaAta, type EntradaDoHistoricoDoDocumento, type TipoDeDocumento } from './ContratosDocumentos';
import type { Json } from './banco/tipos.licitacoes';

// texto que o banco devolve (ou nulo): o mesmo `?? null` de sempre, só dito em tipo para a normalização não precisar de `any`
const txt = (v: unknown): string | null => (v ?? null) as string | null;
const TIPOS_CONHECIDOS: string[] = TIPOS_DE_DOCUMENTO.map(x => x.id);

/**
 * O documento como o banco o devolve. Tipo desconhecido vira "outro" (nunca some da lista) e, se a leitura não disser a marca "mostra valores", vale o lado seguro: restrito
 * (a marca só muda o selo "Restrito": quem decide quem lê é o banco).
 */
export function normalizarDocumento(x: Record<string, unknown>): DocumentoDaAta {
  const tipo = String(x.tipo ?? '');
  return {
    id: String(x.id), instrumento_id: String(x.instrumento_id),
    tipo: (TIPOS_CONHECIDOS.includes(tipo) ? tipo : 'outro') as TipoDeDocumento,
    titulo: String(x.titulo ?? ''), observacao: txt(x.observacao), mostra_valores: x.mostra_valores !== false,
    empenho_id: txt(x.empenho_id), entrega_id: txt(x.entrega_id), aditivo_id: txt(x.aditivo_id), nota_id: txt(x.nota_id),
    arquivo: String(x.arquivo ?? ''), arquivo_nome: String(x.arquivo_nome ?? ''),
    situacao: x.situacao === 'cancelado' ? 'cancelado' : 'ativo', motivo_cancelamento: txt(x.motivo_cancelamento), cancelado_em: txt(x.cancelado_em), cancelado_por_nome: txt(x.cancelado_por_nome),
    historico: Array.isArray(x.historico) ? (x.historico as EntradaDoHistoricoDoDocumento[]) : null,
    criado_por_nome: txt(x.criado_por_nome), criado_em: String(x.criado_em ?? ''), atualizado_por_nome: txt(x.atualizado_por_nome), atualizado_em: String(x.atualizado_em ?? ''),
  };
}

// um tipo só (e não duas formas): o TypeScript não separa as duas formas pelo `ok` neste projeto (o mesmo motivo de `ResultadoDaGravacao` em ContratosAtasDados.ts)
// `avisos` = o que o banco quer que a pessoa veja depois de gravar (outra ata ou contrato assinado ainda ativo): avisam e não impedem.
export type ResultadoDoDocumento = { ok: boolean; id?: string; atualizado_em?: string; semMudanca?: boolean; avisos?: AvisoDoDocumento[]; erro?: string; codigo?: string; reler?: boolean };

const semResposta = 'O banco não respondeu o que era esperado.';

function lerResultadoDoDocumento(data: unknown): ResultadoDoDocumento {
  const r = (data ?? null) as Record<string, unknown> | null;
  if (!r || r.ok !== true) return { ok: false, erro: String(r?.erro || semResposta), codigo: r?.codigo as string | undefined, reler: !!r?.reler };
  const avisos: AvisoDoDocumento[] = Array.isArray(r.avisos) ? r.avisos.map(a => ({ codigo: String(a?.codigo ?? ''), texto: String(a?.texto ?? '') })).filter((a: AvisoDoDocumento) => a.texto) : [];
  return { ok: true, id: r.id ? String(r.id) : undefined, atualizado_em: r.atualizado_em ? String(r.atualizado_em) : undefined, semMudanca: !!r.sem_mudanca, avisos };
}

/**
 * Anexa (id vazio, com `instrumento_id` e o arquivo já enviado dentro de `dados`) ou corrige um documento. O banco trava a ata, confere de verdade o que a tela só estima (o "Ver valores", o caminho do
 * arquivo na pasta da ata, a ligação com um registro da mesma ata) e devolve `avisos`. `atualizadoEm` é o carimbo que a tela leu do documento (na correção): se outra pessoa mexeu depois, o banco recusa
 * e `reler` diz para reler. Na correção só se manda o que mudou (`payloadDoDocumento`): o banco só mexe no que vem na chave, e o arquivo nunca se troca (LD026).
 */
export async function gravarDocumento(id: string | null, dados: Record<string, unknown>, atualizadoEm: string | null): Promise<ResultadoDoDocumento> {
  // `id` nulo = documento novo e `atualizadoEm` nulo = sem carimbo para conferir: a função aceita os dois (os tipos gerados só dizem `string`), por isso a anotação
  const { data, error } = await supabase.rpc('licitacao_documento_gravar', { p_id: id as string, p_dados: dados as Json, p_atualizado_em: atualizadoEm as string });
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  return lerResultadoDoDocumento(data);
}

/** Cancela o documento (a linha e o arquivo continuam guardados, com o motivo; nada se apaga). O motivo é obrigatório (5 letras ou mais). */
export async function cancelarDocumento(id: string, motivo: string, atualizadoEm: string | null): Promise<ResultadoDoDocumento> {
  const { data, error } = await supabase.rpc('licitacao_documento_cancelar', { p_id: id, p_motivo: motivo, p_atualizado_em: atualizadoEm as string });
  if (error) return { ok: false, erro: explicarErroDoBanco(error) };
  return lerResultadoDoDocumento(data);
}

export type ResultadoDoEnvioDoDocumento = { ok: boolean; valor?: string; nome?: string; erro?: string };
/**
 * Envia o arquivo do documento ao bucket privado, na pasta desta ata, e devolve o valor que se grava ("privado:<caminho>") e o nome que a pessoa deu ao arquivo. A falha vem em português
 * ("Falha ao enviar o arquivo: …"), com o motivo que `explicarErroDeEnvio` sabe dizer (nome com caractere especial, arquivo grande, sem conexão, sem permissão).
 */
export async function enviarArquivoDoDocumento(licitacaoId: string, instrumentoId: string, arquivo: File): Promise<ResultadoDoEnvioDoDocumento> {
  const caminho = caminhoDoArquivoDoDocumento(licitacaoId, instrumentoId, arquivo.name, Date.now());
  const r = await enviarArquivoPrivado(caminho, arquivo, contentTypeUpload(arquivo) || undefined);
  if (!r.valor) return { ok: false, erro: `Falha ao enviar o arquivo: ${explicarErroDeEnvio(r.erro, arquivo)}` };
  return { ok: true, valor: r.valor, nome: arquivo.name };
}
