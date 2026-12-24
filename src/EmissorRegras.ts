// Regras da tela do emissor (fatia F1, 23/12/2026): o que a espera das notas diz, o estado de cada empresa e as frases. Puro: sem React e sem banco.
// A recepção em si (ler a lista, dar ciência, buscar o XML) é da função de servidor `emissor-recebidas` (supabase/functions/emissor-recebidas/nucleo.ts);
// aqui só se desenha o que ela deixou na tabela de espera. Plano local: MODULO_FISCAL/PLANO_INTEGRACAO_EMISSOR.md.

export type AmbienteDoEmissor = 'homologacao' | 'producao';
/** NF-e, CT-e (frete) e NFS-e nacional (serviço); ausente = NF-e (24/12/2026). */
export type TipoNoEmissor = 'nfe' | 'cte' | 'nfse';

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
  /** F2: quando o certificado digital guardado no emissor vence (o Admin informa; nulo = ninguém informou). */
  certificado_valido_ate: string | null;
  atualizado_em: string;
  /** Ler também os conhecimentos de frete e as notas de serviço (ausente = o banco ainda não tem a chave). */
  receber_cte?: boolean;
  receber_nfse?: boolean;
};

export type DocDoEmissor = {
  id: string;
  empresa: string;
  ambiente: AmbienteDoEmissor;
  chave: string;
  tipo?: TipoNoEmissor;
  situacao: string | null;
  manifestacao: string;
  estado: string;
  xml_em: string | null;
  ciencia_em: string | null;
  ciencia_definitiva: boolean;
  ciencia_erro: string | null;
  ciencia_tentativas: number;
  xml_erro: string | null;
  xml_tentativas: number;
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
  /** O emissor recusou a ciência de vez: a nota fica sem XML até o Admin pedir para tentar de novo. */
  recusadas: number;
  /** Gastaram as tentativas (3 de ciência ou 24 de XML) e a rodada desistiu: aparecem com o motivo, e o Admin pode pedir para tentar de novo. */
  desistidas: number;
  /** Canceladas e denegadas: ficam registradas, sem XML. */
  semXmlPorSituacao: number;
  /** Notas cujo destinatário não é esta empresa. */
  deOutroDestinatario: number;
  ilegiveis: number;
};

export const ESPERA_VAZIA: EsperaDaEmpresa = { prontas: 0, aguardandoXml: 0, semCiencia: 0, recusadas: 0, desistidas: 0, semXmlPorSituacao: 0, deOutroDestinatario: 0, ilegiveis: 0 };

/** Onde cada nota da espera cai. A conta do banco (`emissor_sem_ciencia` e `emissor_sem_xml`) é a mesma: mudou uma, mudar a outra. */
export type PosicaoDaNota = keyof EsperaDaEmpresa;
/** Quantas vezes a rodada tenta a ciência e o XML de uma nota antes de desistir: os mesmos números das funções do banco (`emissor_sem_ciencia` e `emissor_sem_xml`) e do núcleo. */
export const TENTATIVAS_DE_CIENCIA = 3;
export const TENTATIVAS_DE_XML = 24;
export function posicaoDaNota(d: Pick<DocDoEmissor, 'tipo' | 'estado' | 'situacao' | 'manifestacao' | 'xml_em' | 'ciencia_definitiva' | 'ciencia_tentativas' | 'xml_tentativas'>): PosicaoDaNota {
  if (d.estado === 'ilegivel') return 'ilegiveis';
  if (d.estado === 'ignorada') return 'deOutroDestinatario';
  if (d.situacao !== 'autorizada') return 'semXmlPorSituacao';
  if (d.xml_em) return 'prontas';
  // frete e serviço não têm ciência: ou o XML chegou, ou ainda se espera
  if (semCiencia(d)) return d.xml_tentativas >= TENTATIVAS_DE_XML ? 'desistidas' : 'aguardandoXml';
  if (d.manifestacao !== 'nenhuma') return d.xml_tentativas >= TENTATIVAS_DE_XML ? 'desistidas' : 'aguardandoXml';
  if (d.ciencia_definitiva) return 'recusadas';
  return d.ciencia_tentativas >= TENTATIVAS_DE_CIENCIA ? 'desistidas' : 'semCiencia';
}

const semCiencia = (d: { tipo?: TipoNoEmissor }): boolean => d.tipo === 'cte' || d.tipo === 'nfse';
const ROTULO_DO_DOCUMENTO: Record<TipoNoEmissor, string> = { nfe: 'Nota', cte: 'Frete (CT-e)', nfse: 'Nota de serviço' };

export type ProblemaDoEmissor = { id: string; empresa: string; ambiente: AmbienteDoEmissor; chave: string; frase: string };

/** O número do documento está na própria chave (44 dígitos: posições 26 a 34; nota de serviço, 50 dígitos: 24 a 36): serve para a pessoa reconhecer sem abrir nada. */
export function numeroDaChave(chave: string): string {
  if (/^\d{44}$/.test(chave)) return String(Number(chave.slice(25, 34)));
  if (/^\d{50}$/.test(chave)) return String(Number(chave.slice(23, 36)));
  return chave.slice(0, 12);
}

/** As notas que pararam (ciência recusada ou tentativas esgotadas), cada uma com o motivo que o emissor ou a rede deram: nada some calado. */
export function problemasDoEmissor(docs: DocDoEmissor[]): ProblemaDoEmissor[] {
  const lista: ProblemaDoEmissor[] = [];
  for (const d of docs) {
    const pos = posicaoDaNota(d);
    if (pos !== 'recusadas' && pos !== 'desistidas') continue;
    const noXml = pos === 'desistidas' && (semCiencia(d) || d.manifestacao !== 'nenhuma');
    const motivo = (noXml ? d.xml_erro : d.ciencia_erro) || 'sem detalhe do emissor';
    const o_que = pos === 'recusadas' ? 'o emissor recusou a ciência' : noXml ? `o XML não chegou depois de ${TENTATIVAS_DE_XML} tentativas` : `a ciência falhou ${TENTATIVAS_DE_CIENCIA} vezes`;
    lista.push({ id: d.id, empresa: d.empresa, ambiente: d.ambiente, chave: d.chave, frase: `${ROTULO_DO_DOCUMENTO[d.tipo || 'nfe']} nº ${numeroDaChave(d.chave)} (${d.empresa}, ${ROTULO_DO_AMBIENTE[d.ambiente].toLowerCase()}): ${o_que} (${motivo}).` });
  }
  return lista;
}

/** Nota que JÁ foi guardada nas notas de entrada e que o fornecedor cancelou depois: o título a pagar dela só cancela quando o XML do cancelamento for guardado. */
export type CanceladaTrazida = { empresa: string; chave: string; emitente_nome: string | null; cancelada_em: string | null; tipo?: TipoNoEmissor };
export function fraseDaCanceladaTrazida(c: CanceladaTrazida): string {
  const quando = c.cancelada_em ? ` em ${dataBR(c.cancelada_em.slice(0, 10))}` : '';
  const de = c.emitente_nome ? ` de ${c.emitente_nome}` : '';
  if (c.tipo === 'cte') return `O frete (CT-e) nº ${numeroDaChave(c.chave)}${de} (${c.empresa}), que você já guardou, foi cancelado pela transportadora${quando}. Solte o XML do cancelamento para o título a pagar do frete sair.`;
  if (c.tipo === 'nfse') return `A nota de serviço nº ${numeroDaChave(c.chave)}${de} (${c.empresa}), que você já guardou, foi cancelada ou substituída pelo prestador${quando}. Solte o evento de cancelamento ou o PDF com o carimbo CANCELADA na visão Serviços (NFS-e).`;
  return `A nota nº ${numeroDaChave(c.chave)}${c.emitente_nome ? ` de ${c.emitente_nome}` : ''} (${c.empresa}), que você já guardou, foi cancelada pelo fornecedor${quando}. Solte o XML do cancelamento (ou use "Conferir com o SAT") para o título a pagar dela sair.`;
}

export function esperaDaEmpresa(docs: DocDoEmissor[], empresa: string, ambiente: AmbienteDoEmissor): EsperaDaEmpresa {
  const e: EsperaDaEmpresa = { ...ESPERA_VAZIA };
  for (const d of docs) if (d.empresa === empresa && d.ambiente === ambiente) e[posicaoDaNota(d)]++;
  return e;
}

/** O que, além das notas de mercadoria, vai no botão: "incluindo 1 frete (CT-e) e 2 notas de serviço". Vazio = só notas. */
export function textoDosTiposProntos(docs: DocDoEmissor[]): string {
  const prontas = prontasParaTrazer(docs);
  const ctes = prontas.filter(d => d.tipo === 'cte').length, servicos = prontas.filter(d => d.tipo === 'nfse').length;
  const partes = [ctes && `${ctes} frete${ctes === 1 ? '' : 's'} (CT-e)`, servicos && `${servicos} nota${servicos === 1 ? '' : 's'} de serviço`].filter(Boolean);
  return partes.length ? `incluindo ${partes.join(' e ')}` : '';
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
  const m = bruto.match(/\b(FE|FM|FO|FX)(\d{3}): ?(.*)$/s);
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

// ── F2 (23/12/2026): a validade do certificado digital ─────────────────────────────────────────────────────────────────────────
// O certificado em si fica guardado no emissor (nunca no nosso banco): aqui só a DATA em que vence, que o Admin informa. O aviso em etapas (60, 30 e 7 dias antes) é do Calendário
// (fonte `certificado_vencimento`, supabase/sql/emissor_certificado_f2.sql); a tela mostra o mesmo prazo com a mesma régua: vermelho a partir de 30 dias (alerta é vermelho), âmbar até 60.
export const DIAS_PARA_FICAR_VERMELHO = 30;
export const DIAS_PARA_FICAR_AMARELO = 60;
const MAIS_DIAS_QUE_O_BANCO_ACEITA = 1830;   // 5 anos: o mesmo limite de emissor_empresa_gravar (FE005)
export const FRASE_DA_VALIDADE_INVALIDA = 'A validade do certificado precisa ser uma data real (de 2020 até 5 anos à frente).';

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const diaReal = (a: number, m: number, d: number): boolean => { const x = new Date(Date.UTC(a, m - 1, d)); return x.getUTCFullYear() === a && x.getUTCMonth() === m - 1 && x.getUTCDate() === d; };
const emDias = (iso: string): number | null => { const m = ISO.exec(iso); return m && diaReal(+m[1], +m[2], +m[3]) ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) : null; };

/** Quantos dias faltam de `hoje` até `dia` (os dois AAAA-MM-DD; negativo = já passou), contados no calendário; `null` se algum não é uma data real. */
export function diasAteOCertificado(hoje: string, dia: string | null | undefined): number | null {
  const a = emDias(String(hoje || '')); const b = emDias(String(dia || ''));
  return a === null || b === null ? null : b - a;
}

/** AAAA-MM-DD para DD/MM/AAAA; texto que não é data volta como veio. */
export const dataBR = (iso: string | null | undefined): string => { const m = ISO.exec(String(iso || '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || ''); };

export type SituacaoDoCertificado = { tom: TomDaEmpresa; rotulo: string; detalhe: string; dias: number | null };

/** O que a tela diz do certificado de uma empresa. Sem data informada é atenção (ninguém avisa um vencimento que não se sabe); data ilegível também (nunca vira "válido"). */
export function situacaoDoCertificado(validoAte: string | null | undefined, hoje: string): SituacaoDoCertificado {
  if (!validoAte) return { tom: 'atencao', rotulo: 'Validade não informada', detalhe: 'Informe quando o certificado vence: o sistema avisa 60, 30 e 7 dias antes.', dias: null };
  const dias = diasAteOCertificado(hoje, validoAte);
  if (dias === null) return { tom: 'atencao', rotulo: 'Validade ilegível', detalhe: `Não consegui entender a data guardada (${validoAte}). Informe de novo.`, dias: null };
  const ate = dataBR(validoAte);
  if (dias < 0) return { tom: 'erro', rotulo: 'Certificado vencido', detalhe: `Venceu em ${ate} (há ${-dias} dia${dias === -1 ? '' : 's'}). Sem ele a empresa não recebe nem emite notas.`, dias };
  if (dias === 0) return { tom: 'erro', rotulo: 'Vence hoje', detalhe: `Vence hoje (${ate}). Sem ele a empresa não recebe nem emite notas.`, dias };
  const faltam = `Vence em ${dias} dia${dias === 1 ? '' : 's'} (${ate}).`;
  if (dias <= DIAS_PARA_FICAR_VERMELHO) return { tom: 'erro', rotulo: `Vence em ${dias} dia${dias === 1 ? '' : 's'}`, detalhe: `${faltam} Renove e envie o novo no painel do emissor.`, dias };
  if (dias <= DIAS_PARA_FICAR_AMARELO) return { tom: 'atencao', rotulo: `Vence em ${dias} dias`, detalhe: `${faltam} Vá se preparando para renovar.`, dias };
  return { tom: 'ok', rotulo: 'Válido', detalhe: `Válido até ${ate} (faltam ${dias} dias).`, dias };
}

/** As frases de alerta (só o que está vermelho) para o topo do painel: uma por empresa com o certificado vencido ou perto de vencer. */
export function avisosDoCertificado(empresas: Pick<EmpresaDoEmissor, 'empresa' | 'certificado_valido_ate'>[], hoje: string): string[] {
  const frases: string[] = [];
  for (const e of empresas) {
    if (!e.certificado_valido_ate) continue;
    const s = situacaoDoCertificado(e.certificado_valido_ate, hoje);
    if (s.tom === 'erro') frases.push(`Certificado digital da ${e.empresa}: ${s.detalhe}`);
  }
  return frases;
}

/**
 * O que a pessoa digitou na janela da validade: "12/03/2027" (ou com - ou .), "2027-03-12", ou vazio para limpar. Devolve a data em AAAA-MM-DD (`null` = limpar) ou o erro.
 * É a mesma conta de `emissor_empresa_gravar` (FE005): data real, de 2020 até 5 anos à frente; o banco confere de novo.
 */
export function lerValidadeDigitada(texto: string, hoje: string): { ok: true; iso: string | null } | { ok: false; erro: string } {
  const bruto = String(texto ?? '').trim();
  if (!bruto) return { ok: true, iso: null };
  let a: number, m: number, d: number;
  const br = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(bruto);
  const us = ISO.exec(bruto);
  if (br) { d = +br[1]; m = +br[2]; a = +br[3]; } else if (us) { a = +us[1]; m = +us[2]; d = +us[3]; } else return { ok: false, erro: FRASE_DA_VALIDADE_INVALIDA };
  if (!diaReal(a, m, d)) return { ok: false, erro: FRASE_DA_VALIDADE_INVALIDA };
  const iso = `${String(a).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const dias = diasAteOCertificado(hoje, iso);
  if (dias === null || a < 2020 || dias > MAIS_DIAS_QUE_O_BANCO_ACEITA) return { ok: false, erro: FRASE_DA_VALIDADE_INVALIDA };
  return { ok: true, iso };
}
