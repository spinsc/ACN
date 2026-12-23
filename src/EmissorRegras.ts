// Regras da tela do emissor (fatia F1, 23/12/2026): o que a espera das notas diz, o estado de cada empresa e as frases. Puro: sem React e sem banco.
// A recepção em si (ler a lista, dar ciência, buscar o XML) é da função de servidor `emissor-recebidas` (supabase/functions/emissor-recebidas/nucleo.ts);
// aqui só se desenha o que ela deixou na tabela de espera. Plano local: MODULO_FISCAL/PLANO_INTEGRACAO_EMISSOR.md.

export type AmbienteDoEmissor = 'homologacao' | 'producao';

export type EmpresaDoEmissor = {
  empresa: string;
  ambiente: AmbienteDoEmissor;
  receber: boolean;
  ciencia_automatica: boolean;
  versao_lida: number;
  ultima_leitura_em: string | null;
  ultima_leitura_ok: boolean | null;
  ultima_leitura_erro: string | null;
  ultima_leitura_resumo: string | null;
  rodando_desde: string | null;
  atualizado_em: string;
};

export type DocDoEmissor = {
  id: string;
  empresa: string;
  ambiente: AmbienteDoEmissor;
  chave: string;
  situacao: string | null;
  manifestacao: string;
  estado: string;
  xml_em: string | null;
  ciencia_em: string | null;
  ciencia_definitiva: boolean;
  ciencia_erro: string | null;
  xml_erro: string | null;
};

export const ROTULO_DO_AMBIENTE: Record<AmbienteDoEmissor, string> = { homologacao: 'Teste', producao: 'Produção' };

/** O que a espera de uma empresa, num ambiente, tem para a pessoa fazer ou acompanhar. */
export type EsperaDaEmpresa = {
  /** Autorizadas, com o XML já recebido: é o que o botão "Trazer do emissor" leva. */
  prontas: number;
  /** Com ciência dada, esperando o XML chegar. */
  aguardandoXml: number;
  /** Autorizadas, sem ciência (a ciência automática está desligada, ou ainda não rodou). */
  semCiencia: number;
  /** O emissor recusou a ciência de vez: a nota fica sem XML e só se resolve por fora. */
  recusadas: number;
  /** Canceladas e denegadas: ficam registradas, sem XML. */
  semXmlPorSituacao: number;
  /** Notas cujo destinatário não é esta empresa. */
  deOutroDestinatario: number;
  ilegiveis: number;
};

export const ESPERA_VAZIA: EsperaDaEmpresa = { prontas: 0, aguardandoXml: 0, semCiencia: 0, recusadas: 0, semXmlPorSituacao: 0, deOutroDestinatario: 0, ilegiveis: 0 };

/** Onde cada nota da espera cai. A conta do banco (`emissor_sem_ciencia` e `emissor_sem_xml`) é a mesma: mudou uma, mudar a outra. */
export type PosicaoDaNota = keyof EsperaDaEmpresa;
export function posicaoDaNota(d: Pick<DocDoEmissor, 'estado' | 'situacao' | 'manifestacao' | 'xml_em' | 'ciencia_definitiva'>): PosicaoDaNota {
  if (d.estado === 'ilegivel') return 'ilegiveis';
  if (d.estado === 'ignorada') return 'deOutroDestinatario';
  if (d.situacao !== 'autorizada') return 'semXmlPorSituacao';
  if (d.xml_em) return 'prontas';
  if (d.manifestacao !== 'nenhuma') return 'aguardandoXml';
  return d.ciencia_definitiva ? 'recusadas' : 'semCiencia';
}

export function esperaDaEmpresa(docs: DocDoEmissor[], empresa: string, ambiente: AmbienteDoEmissor): EsperaDaEmpresa {
  const e: EsperaDaEmpresa = { ...ESPERA_VAZIA };
  for (const d of docs) if (d.empresa === empresa && d.ambiente === ambiente) e[posicaoDaNota(d)]++;
  return e;
}

/** As notas que o botão leva: SÓ de produção (a de teste nunca entra nas notas de entrada) e já com o XML. */
export function prontasParaTrazer(docs: DocDoEmissor[]): DocDoEmissor[] {
  return docs.filter(d => d.ambiente === 'producao' && posicaoDaNota(d) === 'prontas');
}

/** O nome do arquivo montado para a tela de soltar XML: a mesma conta do nome que o fornecedor mandaria. */
export const nomeDoArquivoDaNota = (chave: string): string => `${chave}.xml`;

export type TomDaEmpresa = 'ok' | 'atencao' | 'erro' | 'neutro' | 'info';
export type SituacaoDaEmpresa = { tom: TomDaEmpresa; rotulo: string; detalhe: string };

/** "há 5 minutos", "há 3 horas", "há 2 dias". `agora` entra de fora para o teste. Data ilegível não vira "agora". */
export function quandoFoi(iso: string | null | undefined, agora: number): string {
  if (!iso) return '';
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return '';
  const min = Math.max(0, Math.round((agora - t) / 60000));
  if (min < 1) return 'agora há pouco';
  if (min < 60) return `há ${min} minuto${min === 1 ? '' : 's'}`;
  const h = Math.round(min / 60);
  if (h < 48) return `há ${h} hora${h === 1 ? '' : 's'}`;
  const d = Math.round(h / 24);
  return `há ${d} dias`;
}

/** Uma rodada travada há mais que isto é tratada como caída (o banco a solta em 10 minutos). */
const MINUTOS_DA_TRAVA = 10;

export function situacaoDaEmpresa(e: EmpresaDoEmissor, agora: number): SituacaoDaEmpresa {
  if (!e.receber) return { tom: 'neutro', rotulo: 'Desligada', detalhe: e.ultima_leitura_em ? `Última leitura ${quandoFoi(e.ultima_leitura_em, agora)}.` : 'Ainda não leu nada.' };
  const trava = e.rodando_desde ? Date.parse(e.rodando_desde) : NaN;
  if (Number.isFinite(trava) && agora - trava < MINUTOS_DA_TRAVA * 60000) return { tom: 'info', rotulo: 'Lendo agora', detalhe: 'Uma leitura está em andamento.' };
  if (e.ultima_leitura_ok === false) return { tom: 'erro', rotulo: 'A última leitura falhou', detalhe: `${e.ultima_leitura_erro || 'Sem detalhe.'} (${quandoFoi(e.ultima_leitura_em, agora) || 'sem data'})` };
  if (e.ultima_leitura_ok === null || !e.ultima_leitura_em) return { tom: 'atencao', rotulo: 'Ligada, ainda sem leitura', detalhe: 'A primeira leitura sai na próxima rodada ou pelo botão "Ler agora".' };
  return { tom: 'ok', rotulo: 'Lendo', detalhe: `Última leitura ${quandoFoi(e.ultima_leitura_em, agora)}${e.ultima_leitura_resumo ? `: ${e.ultima_leitura_resumo}` : '.'}` };
}

/** O número do botão "Trazer do emissor". */
export const quantasProntas = (docs: DocDoEmissor[]): number => prontasParaTrazer(docs).length;

/** Tira o código do erro do banco ("FE003: ...") e diz se a tela deve reler a configuração antes de tentar de novo. */
export function fraseDoErroDoEmissor(erro: unknown): { texto: string; reler: boolean } {
  const bruto = String((erro as { message?: unknown } | null)?.message ?? erro ?? '').trim();
  const m = bruto.match(/\b(FE|FM|FO)(\d{3}): ?(.*)$/s);
  if (m) return { texto: m[3].trim(), reler: `${m[1]}${m[2]}` === 'FE003' };
  if (/permission denied|row-level security|42501/i.test(bruto)) return { texto: 'Você não tem permissão para fazer isso.', reler: false };
  return { texto: bruto || 'O banco não respondeu.', reler: false };
}

/** A resposta da função de servidor (ou o erro de quem não a alcançou) vira uma frase para a pessoa. */
export type RespostaDaLeitura = { resultados?: { empresa?: string; ok?: boolean; pulada?: boolean; erro?: string | null; resumo?: string }[]; aviso?: string; erro?: string };
export function fraseDaLeitura(resp: RespostaDaLeitura | null, status?: number): { tom: 'ok' | 'atencao' | 'erro'; texto: string } {
  if (status === 404) return { tom: 'atencao', texto: 'A leitura automática ainda não foi publicada. Quando estiver no ar, este botão passa a funcionar.' };
  if (status === 403) return { tom: 'erro', texto: 'Você não tem permissão para ler as notas do emissor.' };
  if (!resp) return { tom: 'erro', texto: 'Falha ao ler as notas do emissor: a função não respondeu.' };
  if (resp.erro) return { tom: 'erro', texto: `Falha ao ler as notas do emissor: ${resp.erro}` };
  const lista = resp.resultados || [];
  if (!lista.length) return { tom: 'atencao', texto: resp.aviso || 'Nenhuma empresa está ligada para receber.' };
  const falhas = lista.filter(r => r.ok === false);
  const texto = lista.map(r => r.resumo || (r.erro ? `${r.empresa}: ${r.erro}` : `${r.empresa}: concluído.`)).join(' ');
  return falhas.length ? { tom: 'erro', texto: `Falha ao ler as notas do emissor. ${texto}` } : { tom: 'ok', texto };
}
