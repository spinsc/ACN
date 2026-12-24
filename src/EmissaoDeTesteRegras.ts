// Regras (puras) da tela "Emissão de teste" do Fiscal (fatia F3 da integração com o emissor de notas, 23/12/2026). Sem rede, sem banco e sem React: o teste roda aqui
// (src/__tests__/regras/emissao_de_teste.test.ts). A leitura e a gravação estão em EmissaoDeTesteDados.ts e o desenho em EmissaoDeTesteTela.tsx.
// SÓ O AMBIENTE DE TESTE (homologação do emissor): nada aqui vale como nota fiscal. A produção é uma fatia à parte, com decisão do Matheus.

export type SituacaoDaEmissao = 'pedida' | 'processando' | 'autorizada' | 'rejeitada' | 'denegada' | 'cancelada' | 'erro';

export type EmissaoDeTeste = {
  id: string;
  empresa: string;
  ref: string;
  descricao: string | null;
  situacao: SituacaoDaEmissao;
  numero: string | null;
  serie: string | null;
  chave: string | null;
  protocolo: string | null;
  mensagem: string | null;
  codigo_status: string | null;
  xml_caminho: string | null;
  danfe_caminho: string | null;
  tentativas_envio: number;
  tentativas_consulta: number;
  pedida_em: string;
  enviada_em: string | null;
  concluida_em: string | null;
};

export type EmpresaDaEmissao = { empresa: string; emissao_teste: boolean; atualizado_em: string };

export const LIMITE_DO_CORPO = 300000;

export type TomDaEmissao = 'ok' | 'atencao' | 'erro' | 'info' | 'neutro';

/** O selo de cada situação. Tudo o que não deu certo e que a pessoa precisa ver (rejeitada, denegada, erro) é vermelho; "processando" só informa. */
export function seloDaEmissao(s: SituacaoDaEmissao): { rotulo: string; tom: TomDaEmissao } {
  switch (s) {
    case 'pedida': return { rotulo: 'Na fila para enviar', tom: 'neutro' };
    case 'processando': return { rotulo: 'Processando no emissor', tom: 'info' };
    case 'autorizada': return { rotulo: 'Autorizada (teste)', tom: 'ok' };
    case 'rejeitada': return { rotulo: 'Rejeitada', tom: 'erro' };
    case 'denegada': return { rotulo: 'Denegada', tom: 'erro' };
    case 'cancelada': return { rotulo: 'Cancelada', tom: 'atencao' };
    case 'erro': return { rotulo: 'Erro', tom: 'erro' };
    default: return { rotulo: 'Situação desconhecida', tom: 'erro' };
  }
}

/** Ainda vai mudar sozinha (a rotina e o aviso do emissor acompanham). */
export const estaEmAndamento = (s: SituacaoDaEmissao): boolean => s === 'pedida' || s === 'processando';

/** Lê o texto colado pela pessoa como corpo da nota: tem de ser JSON, objeto e preenchido (o banco confere de novo: FX004 e FX005). A frase diz o que falta, nunca devolve um corpo "mais ou menos". */
export function lerCorpoDaNota(texto: string): { ok: true; corpo: Record<string, unknown> } | { ok: false; erro: string } {
  const t = String(texto ?? '').trim();
  if (!t) return { ok: false, erro: 'Cole o corpo da nota (um JSON) antes de enviar.' };
  if (t.length > LIMITE_DO_CORPO) return { ok: false, erro: 'O corpo da nota passa de 300 mil caracteres.' };
  let json: unknown;
  try { json = JSON.parse(t); } catch (e) { return { ok: false, erro: `O texto não é um JSON válido (${(e as Error).message}).` }; }
  if (!json || typeof json !== 'object' || Array.isArray(json)) return { ok: false, erro: 'O corpo da nota precisa ser um objeto JSON (entre chaves), não uma lista nem um valor solto.' };
  if (!Object.keys(json as object).length) return { ok: false, erro: 'O corpo da nota está vazio.' };
  return { ok: true, corpo: json as Record<string, unknown> };
}

/** Os números do topo: o que está esperando o emissor, o que deu certo e o que precisa de olhar. */
export function resumoDasEmissoes(lista: Pick<EmissaoDeTeste, 'situacao'>[]): { total: number; emAndamento: number; autorizadas: number; comProblema: number } {
  let emAndamento = 0, autorizadas = 0, comProblema = 0;
  for (const e of lista) {
    if (estaEmAndamento(e.situacao)) emAndamento++;
    else if (e.situacao === 'autorizada') autorizadas++;
    else if (e.situacao === 'rejeitada' || e.situacao === 'denegada' || e.situacao === 'erro') comProblema++;
  }
  return { total: lista.length, emAndamento, autorizadas, comProblema };
}

/** Do mais novo para o mais velho; pedida_em ilegível vai para o fim. */
export function emOrdemDeTela<T extends Pick<EmissaoDeTeste, 'pedida_em'>>(lista: T[]): T[] {
  const t = (e: T) => { const n = Date.parse(e.pedida_em); return Number.isFinite(n) ? n : -Infinity; };
  return [...lista].sort((a, b) => t(b) - t(a));
}

/** O que a pessoa lê quando a função de servidor responde ao "Atualizar agora". Função ainda não publicada (404) e sem permissão (403) viram frase, não erro técnico. */
export type RespostaDaRodada = { ok?: boolean; parcial?: boolean; erro?: string | null; resumo?: string };
export function fraseDaRodada(resp: RespostaDaRodada | null, status?: number): { tom: 'ok' | 'atencao' | 'erro'; texto: string } {
  if (status === 404) return { tom: 'atencao', texto: 'O envio automático ainda não foi publicado. O pedido fica guardado e segue quando a função estiver no ar.' };
  if (status === 403) return { tom: 'erro', texto: 'Você não tem permissão para a emissão de teste.' };
  if (!resp) return { tom: 'erro', texto: 'Falha ao falar com o emissor: a função não respondeu.' };
  if (resp.erro) return { tom: 'erro', texto: `Falha ao falar com o emissor: ${resp.erro}` };
  const texto = resp.resumo || 'Atualizado.';
  return resp.ok === false ? { tom: 'erro', texto: `Falha ao falar com o emissor. ${texto}` } : { tom: resp.parcial ? 'atencao' : 'ok', texto };
}

/** Frase da janela de pedido, quando o pedido foi gravado mas o envio ainda não pôde ser feito. */
export const FRASE_PEDIDO_GUARDADO = 'O pedido foi guardado e entra na fila de envio. O emissor responde em alguns instantes; use "Atualizar agora" para acompanhar.';

/** As empresas que já têm a emissão de teste ligada (as únicas que aparecem na janela de pedir). */
export const empresasLigadas = (empresas: EmpresaDaEmissao[]): EmpresaDaEmissao[] => empresas.filter(e => e.emissao_teste);
