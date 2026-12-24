// Núcleo da RECEPÇÃO de notas pelo emissor de notas (fatia F1 do plano da integração, 23/12/2026; plano local em MODULO_FISCAL/PLANO_INTEGRACAO_EMISSOR.md).
//
// PURO de propósito: não usa Deno, banco nem rede. Quem fala com a rede (`Http`) e com o banco (`Repositorio`) entra por parâmetro, de modo que o teste
// (src/__tests__/regras/emissor_recebidas.test.ts) roda uma rodada inteira contra um emissor de mentira e um banco na memória. O arquivo `index.ts` da função
// de servidor só liga essas duas pontas de verdade (segredos, crachá de quem chamou, cliente do Supabase).
//
// O que a rodada faz, por empresa: (1) lê do emissor as notas novas (a leitura é por VERSÃO, que só cresce) e guarda o que veio na tabela de espera;
// (2) se a empresa pediu ciência automática, registra a ciência das que ainda não têm (sem ela o emissor só entrega o resumo, sem o XML com o chassi);
// (3) busca o XML completo das que já têm ciência. Quem grava a nota de entrada de verdade NÃO é esta rodada: é a tela, pela mesma porta de quem solta o XML.
//
// Regras que o teste confere (cada uma tem o seu defeito plantado em ferramentas/teste_fiscal/plantar_defeitos_emissor_recebidas.cjs):
//   • leitura recusada, token recusado ou resposta fora do formato NUNCA vira "nenhuma nota nova" e NUNCA avança a versão lida;
//   • a versão só avança DEPOIS de a página inteira estar guardada, e nunca volta; página repetida é inofensiva (a gravação é por chave);
//   • nota cujo destinatário não é a empresa que está sendo lida fica de lado, sem ciência (regra dos dois CNPJ: nunca se assume a empresa);
//   • o valor da nota NÃO é guardado na tabela de espera (dinheiro só em tabela de quem vê valores; o XML, que traz o valor, mora à parte);
//   • o limite do emissor é de 100 pedidos por minuto por token: a rodada tem um teto de chamadas e retoma de onde parou na rodada seguinte.

export type Ambiente = 'homologacao' | 'producao';

/** NF-e (mercadoria), CT-e (conhecimento de frete) e NFS-e Nacional (serviço). Frete e serviço não têm ciência: o emissor já os recebe com o XML completo (24/12/2026). */
export type TipoDoDocumento = 'nfe' | 'cte' | 'nfse';
export type TipoExtra = 'cte' | 'nfse';
export const TIPOS_EXTRAS: readonly TipoExtra[] = ['cte', 'nfse'];
const NOME_DO_TIPO: Record<TipoExtra, string> = { cte: 'conhecimentos de frete (CT-e)', nfse: 'notas de serviço (NFS-e)' };

/** O emissor devolve no máximo 100 notas por chamada da lista. */
export const POR_PAGINA = 100;
/** Teto de chamadas por empresa e por rodada: bem abaixo dos 100 por minuto do emissor; o que faltar fica para a rodada seguinte. */
export const CHAMADAS_POR_RODADA = 60;
/** Quantas vezes se tenta a ciência de uma nota antes de desistir e deixar o erro visível na tela. */
export const TENTATIVAS_DE_CIENCIA = 3;
/** Quantas rodadas se espera o XML completo de uma nota que já tem ciência (a rodada é de hora em hora: um dia). */
export const TENTATIVAS_DE_XML = 24;
/** Quantas notas se atende de cada vez, em cada etapa (ciência e XML), para a rodada caber no tempo da função. */
export const NOTAS_POR_ETAPA = 30;
/** Quantas notas seguidas podem falhar SEM resposta do emissor antes de a rodada parar (para uma queda do emissor não gastar a tentativa de todas as notas). */
export const FALHAS_SEGUIDAS_PARA_PARAR = 3;

// ── A rede ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export type PedidoHttp = { metodo: 'GET' | 'POST'; url: string; cabecalhos: Record<string, string>; corpo?: string };
export type RespostaHttp = { status: number; cabecalho(nome: string): string | null; texto(): Promise<string> };
export type Http = (pedido: PedidoHttp) => Promise<RespostaHttp>;

/** O emissor autentica por HTTP Basic: o token da empresa é o usuário e a senha fica em branco. */
export function autorizacaoBasic(token: string): string {
  return 'Basic ' + btoa(token + ':');
}

// ── O banco ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export type EstadoDoDocumento = 'recebida' | 'ignorada' | 'ilegivel';

export type DocumentoParaGravar = {
  empresa: string;
  tipo: TipoDoDocumento;
  chave: string;
  versao: number;
  situacao: string | null;
  manifestacao: string;
  emitente_nome: string | null;
  emitente_documento: string | null;
  data_emissao: string | null;
  cancelada_em: string | null;
  cancelamento_motivo: string | null;
  carta_correcao_em: string | null;
  estado: EstadoDoDocumento;
  motivo_estado: string | null;
  /** O resumo como o emissor mandou, SEM o valor da nota. */
  bruto: Record<string, unknown>;
};

export type ResultadoDaCiencia = { ok: boolean; erro: string | null; definitivo: boolean };

/** Tudo o que o banco faz por esta rodada. Cada método lança `Error` se o banco recusar: a rodada para e NÃO avança a versão. */
export interface Repositorio {
  /** Guarda (ou atualiza, pela chave da empresa) as notas lidas. Nunca rebaixa a versão de uma nota nem apaga o XML que ela já tem. */
  gravarDocumentos(docs: DocumentoParaGravar[]): Promise<void>;
  /** A maior versão já lida da empresa só sobe: valor menor que o guardado é ignorado. */
  avancarVersao(empresa: string, versao: number): Promise<void>;
  /** Notas autorizadas, da empresa, sem ciência registrada e ainda com tentativas. */
  semCiencia(empresa: string, limite: number): Promise<string[]>;
  registrarCiencia(empresa: string, chave: string, r: ResultadoDaCiencia): Promise<void>;
  /** Notas com ciência (ou manifestadas por outro caminho) e ainda sem o XML completo, com tentativas. */
  semXml(empresa: string, limite: number): Promise<string[]>;
  gravarXml(empresa: string, chave: string, xml: string): Promise<void>;
  registrarTentativaDeXml(empresa: string, chave: string, erro: string | null): Promise<void>;
  /** A versão lida de CT-e e de NFS-e é outra: cada tipo tem o seu cursor e só sobe. */
  avancarVersaoDoTipo(empresa: string, tipo: TipoExtra, versao: number): Promise<void>;
  /** CT-e e NFS-e autorizados, ainda sem o XML, com tentativas (não dependem de ciência). */
  semXmlDoTipo(empresa: string, tipo: TipoExtra, limite: number): Promise<string[]>;
  /** O que ficou da rodada, para o painel de saúde: se deu certo, o erro em português, a versão, o resumo e quantas chamadas gastou. */
  registrarLeitura(empresa: string, r: { ok: boolean; erro: string | null; versao: number; resumo: string; chamadas: number }): Promise<void>;
}

// ── Ler a resposta do emissor (sem confiar nela) ──────────────────────────────────────────────────────────────────────────────────
const objeto = (x: unknown): Record<string, unknown> | null => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : null);
const texto = (x: unknown): string | null => (typeof x === 'string' && x.trim() ? x.trim() : null);
const soDigitos = (x: unknown): string => String(x ?? '').replace(/\D/g, '');

/** Só estes campos do resumo do emissor ficam na tabela de espera (lista permitida, não lista de proibidos: um campo novo com valor em reais, como o de ICMS, nunca vaza para quem não vê valores). */
export const CAMPOS_DO_RESUMO = ['chave_nfe', 'versao', 'situacao', 'manifestacao_destinatario', 'nome_emitente', 'documento_emitente', 'cnpj_destinatario', 'data_emissao', 'data_cancelamento', 'justificativa_cancelamento', 'data_carta_correcao', 'numero', 'serie'] as const;
export const CAMPOS_DO_RESUMO_CTE = ['chave_cte', 'versao', 'situacao', 'nome_emitente', 'documento_emitente', 'cnpj_destinatario', 'data_emissao', 'tipo_cte', 'data_cancelamento', 'justificativa_cancelamento', 'data_carta_correcao'] as const;
export const CAMPOS_DO_RESUMO_NFSE = ['chave_nfse', 'versao', 'situacao', 'nome_prestador', 'documento_prestador', 'data_emissao', 'data_geracao', 'data_cancelamento', 'motivo_cancelamento', 'chave_nfse_substituta'] as const;
const soOsCamposPermitidos = (o: Record<string, unknown>, campos: readonly string[]): Record<string, unknown> => {
  const r: Record<string, unknown> = {};
  for (const k of campos) if (k in o) r[k] = o[k];
  return r;
};

/** Os nomes dos campos de cada lista do emissor. O frete e a nota de serviço dizem a situação no masculino: a tabela guarda como a da NF-e. */
const FORMATOS: Record<TipoDoDocumento, { chave: string; digitos: number; nome: string; documento: string; motivo: string; campos: readonly string[] }> = {
  nfe: { chave: 'chave_nfe', digitos: 44, nome: 'nome_emitente', documento: 'documento_emitente', motivo: 'justificativa_cancelamento', campos: CAMPOS_DO_RESUMO },
  cte: { chave: 'chave_cte', digitos: 44, nome: 'nome_emitente', documento: 'documento_emitente', motivo: 'justificativa_cancelamento', campos: CAMPOS_DO_RESUMO_CTE },
  nfse: { chave: 'chave_nfse', digitos: 50, nome: 'nome_prestador', documento: 'documento_prestador', motivo: 'motivo_cancelamento', campos: CAMPOS_DO_RESUMO_NFSE },
};
const SITUACAO_NO_FEMININO: Record<string, string> = { autorizado: 'autorizada', cancelado: 'cancelada', denegado: 'denegada', substituido: 'substituida' };

/** A versão do item: inteiro de 0 para cima. Ausente, nula, vazia, com casas ou fora do inteiro seguro NÃO é versão (Number(null) e Number('') valeriam 0 e uma versão 12.5 derrubaria a gravação da página). */
export function lerVersao(x: unknown): number | null {
  if (typeof x !== 'number' && typeof x !== 'string') return null;   // lista, objeto, lógico e nulo não são versão (Number([]) valeria 0)
  if (typeof x === 'string' && !x.trim()) return null;
  const n = typeof x === 'number' ? x : Number(x);
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}

export type Lista = {
  ok: true;
  /** Cada item já pronto para guardar (legível ou, se faltou dado, marcado `ilegivel`). */
  docs: Omit<DocumentoParaGravar, 'empresa'>[];
  /** A maior versão dos itens LEGÍVEIS desta página: o ponto de onde a próxima leitura parte. O cabeçalho X-Max-Version NÃO entra na conta: se ele dissesse o máximo do servidor (e não o da página), o cursor pularia as notas do meio sem aviso (revisão de 23/12/2026). */
  maiorVersao: number | null;
  totalNoServidor: number | null;
  quantos: number;
};

/** Lê o corpo da lista de notas recebidas. Corpo que não é uma lista é ERRO, nunca "lista vazia". */
export function lerListaDeRecebidas(corpo: string, cabecalho: (nome: string) => string | null, tipo: TipoDoDocumento = 'nfe'): Lista | { ok: false; erro: string } {
  const formato = FORMATOS[tipo];
  const oQue = tipo === 'nfe' ? 'da nota' : 'do documento';
  let json: unknown;
  try { json = JSON.parse(corpo); } catch { return { ok: false, erro: 'O emissor devolveu uma resposta que não é JSON.' }; }
  if (!Array.isArray(json)) return { ok: false, erro: 'O emissor não devolveu uma lista de notas.' };
  const docs: Omit<DocumentoParaGravar, 'empresa'>[] = [];
  let maior: number | null = null;
  for (const item of json) {
    const o = objeto(item);
    if (!o) { docs.push(ilegivel(tipo, 0, { item: String(item) }, {}, 'item da lista que não é um objeto')); continue; }
    const { valor_total: _valor, ...semValor } = o;   // o dinheiro não fica na tabela de espera (e, abaixo, só os campos permitidos vão no resumo)
    const permitidos = soOsCamposPermitidos(semValor, formato.campos);
    const chave = soDigitos(o[formato.chave]);
    const versaoLida = lerVersao(o.versao);
    if (chave.length !== formato.digitos) { docs.push(ilegivel(tipo, versaoLida ?? 0, semValor, permitidos, `chave ${oQue} ausente ou fora do formato`)); continue; }
    if (versaoLida === null) { docs.push(ilegivel(tipo, 0, semValor, permitidos, `versão ${oQue} ausente ou inválida`)); continue; }
    const versaoBruta = versaoLida;
    const manifestacao = tipo === 'nfe' ? texto(o.manifestacao_destinatario) : null;
    const situacao = texto(o.situacao);
    docs.push({
      tipo, chave, versao: versaoBruta,
      situacao: situacao && (SITUACAO_NO_FEMININO[situacao] ?? situacao),
      manifestacao: !manifestacao || manifestacao === 'nulo' ? 'nenhuma' : manifestacao,
      emitente_nome: texto(o[formato.nome]), emitente_documento: soDigitos(o[formato.documento]) || null,
      data_emissao: texto(o.data_emissao),
      cancelada_em: texto(o.data_cancelamento), cancelamento_motivo: texto(o[formato.motivo]),
      carta_correcao_em: texto(o.data_carta_correcao),
      estado: 'recebida', motivo_estado: null,
      bruto: permitidos,
    });
    if (maior === null || versaoBruta > maior) maior = versaoBruta;
  }
  const total = Number(cabecalho('X-Total-Count'));
  return { ok: true, docs, maiorVersao: maior, totalNoServidor: Number.isFinite(total) && cabecalho('X-Total-Count') !== null ? total : null, quantos: json.length };
}

/** Impressão digital curta e SEMPRE igual para o mesmo conteúdo (djb2): o item ilegível relido cai na mesma linha em vez de abrir uma nova. */
export function impressaoDoItem(conteudo: unknown): string {
  const s = JSON.stringify(conteudo) ?? '';
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/** A chave de um item ilegível é SEMPRE a impressão do conteúdo INTEIRO (nunca a chave torta que veio): sujeiras diferentes não se fundem numa linha só. O que fica guardado é só o resumo permitido. */
function ilegivel(tipo: TipoDoDocumento, versao: number, conteudo: Record<string, unknown>, bruto: Record<string, unknown>, motivo: string): Omit<DocumentoParaGravar, 'empresa'> {
  return {
    tipo, chave: `ilegivel-${impressaoDoItem(conteudo)}`, versao, situacao: null, manifestacao: 'nenhuma',
    emitente_nome: null, emitente_documento: null, data_emissao: null, cancelada_em: null, cancelamento_motivo: null, carta_correcao_em: null,
    estado: 'ilegivel', motivo_estado: motivo, bruto,
  };
}

/** Quem precisa de ciência: a nota autorizada, da empresa, em que ninguém se manifestou. Cancelada e denegada não recebem ciência. */
export function precisaDeCiencia(d: Pick<DocumentoParaGravar, 'estado' | 'situacao' | 'manifestacao'>): boolean {
  return d.estado === 'recebida' && d.situacao === 'autorizada' && d.manifestacao === 'nenhuma';
}

/** O XML que chegou é mesmo o do documento pedido (a chave aparece no `Id`) e não uma página de erro. */
export function xmlEhDaNota(xml: string, chave: string, tipo: TipoDoDocumento = 'nfe'): boolean {
  if (tipo === 'cte') return /<CTe[\s>]/.test(xml) && xml.includes(`Id="CTe${chave}"`);
  if (tipo === 'nfse') return /<infNFSe[\s>]/.test(xml) && xml.includes(`Id="NFS${chave}"`);
  return /<NFe[\s>]/.test(xml) && xml.includes(`Id="NFe${chave}"`);
}

/** Lê a resposta do pedido de ciência do emissor. Duplicidade de evento (573) é "já estava feita": conta como feita. */
export function lerRespostaDaCiencia(status: number, corpo: string): ResultadoDaCiencia {
  let json: unknown = null;
  try { json = JSON.parse(corpo); } catch { /* corpo sem JSON: tratado pelo status */ }
  const o = objeto(json);
  if (status === 200 && o) {
    const st = texto(o.status);
    const sefaz = String(o.status_sefaz ?? '');
    if (st === 'evento_registrado' || sefaz === '135' || sefaz === '136') return { ok: true, erro: null, definitivo: false };
    if (sefaz === '573') return { ok: true, erro: null, definitivo: false };
    return { ok: false, erro: texto(o.mensagem_sefaz) || 'O emissor não registrou a ciência.', definitivo: false };
  }
  const motivo = (o && (texto(o.mensagem) || texto(o.codigo))) || `resposta ${status}`;
  // pedido que o emissor diz não permitido para esta nota, ou nota que ela não conhece: repetir não adianta
  if (status === 400 || status === 404 || status === 415) return { ok: false, erro: `O emissor recusou a ciência: ${motivo}`, definitivo: true };
  return { ok: false, erro: `A ciência não foi registrada (${motivo})`, definitivo: false };
}

// ── A rodada de uma empresa ────────────────────────────────────────────────────────────────────────────────────────────────────
export type EntradaDaRodada = {
  empresa: string;
  /** CNPJ da empresa, vindo do perfil (fiscal_emitentes), nunca digitado em outro lugar. */
  cnpj: string;
  /** O endereço da API do emissor neste ambiente (teste ou produção). Vem de segredo da função: o nome do fornecedor não fica escrito no repositório, que é público. */
  baseDaApi: string;
  /** O token desta empresa neste ambiente (segredo do servidor). Vazio = a empresa ainda não tem token: nada é chamado. */
  token: string;
  cienciaAutomatica: boolean;
  /** A maior versão já lida desta empresa. */
  versaoAtual: number;
  /** CT-e e NFS-e que a empresa quer ler, cada um com a versão já lida (tipo ausente = não lê). */
  extras?: Partial<Record<TipoExtra, number>>;
  chamadasPorRodada?: number;
};

export type ResultadoDaRodada = {
  empresa: string;
  ok: boolean;
  /** A rodada parou antes de acabar (limite de pedidos ou teto de chamadas): o que faltar segue na rodada seguinte. */
  parcial: boolean;
  erro: string | null;
  lidas: number;
  ilegiveis: number;
  ignoradas: number;
  ciencias: number;
  falhasDeCiencia: number;
  xmls: number;
  chamadas: number;
  versaoFinal: number;
  /** Conhecimentos de frete e notas de serviço lidos nesta rodada. */
  ctes?: number;
  servicos?: number;
};

class ParadaDaRodada extends Error {
  motivo: 'limite' | 'teto';
  // sem "propriedade no construtor": o projeto liga `erasableSyntaxOnly`
  constructor(motivo: 'limite' | 'teto', mensagem: string) { super(mensagem); this.motivo = motivo; }
}
class FalhaFatal extends Error {}

export async function rodarEmpresa(ent: EntradaDaRodada, http: Http, repo: Repositorio): Promise<ResultadoDaRodada> {
  const r: ResultadoDaRodada = { empresa: ent.empresa, ok: false, parcial: false, erro: null, lidas: 0, ilegiveis: 0, ignoradas: 0, ciencias: 0, falhasDeCiencia: 0, xmls: 0, chamadas: 0, versaoFinal: ent.versaoAtual, ctes: 0, servicos: 0 };
  const errosDosExtras: string[] = [];
  const cnpj = soDigitos(ent.cnpj);
  if (!ent.token.trim()) { r.erro = 'A empresa ainda não tem token do emissor configurado neste ambiente.'; return registrarEFechar(r, ent, repo); }
  if (!/^\d{14}$/.test(cnpj)) { r.erro = 'O CNPJ da empresa no perfil não tem 14 dígitos.'; return registrarEFechar(r, ent, repo); }
  if (!/^https:\/\/\S+$/.test(ent.baseDaApi.trim())) { r.erro = 'O endereço do emissor neste ambiente não está configurado.'; return registrarEFechar(r, ent, repo); }
  const teto = ent.chamadasPorRodada ?? CHAMADAS_POR_RODADA;
  const base = ent.baseDaApi.trim().replace(/\/+$/, '');
  const cabecalhos = { Authorization: autorizacaoBasic(ent.token), Accept: 'application/json' };

  // Falha de rede ou tempo esgotado numa nota só (revisão de 23/12/2026): antes o erro subia, não contava tentativa e a MESMA nota, sempre a primeira da fila, travava as outras em toda rodada.
  // Agora conta como tentativa dessa nota e a rodada segue; se o emissor parou de responder (FALHAS_SEGUIDAS notas seguidas), a rodada para, para não gastar a tentativa de todas.
  let falhasSeguidas = 0;
  const falhaDaNota = (e: unknown): string => {
    if (e instanceof ParadaDaRodada || e instanceof FalhaFatal) throw e;
    return e instanceof Error && e.message ? e.message : 'falha de rede';
  };
  const chamar = async (pedido: Omit<PedidoHttp, 'cabecalhos'>, recusa = 'O emissor recusou o token desta empresa (confira o token e o ambiente).'): Promise<RespostaHttp> => {
    if (r.chamadas >= teto) throw new ParadaDaRodada('teto', 'Teto de chamadas da rodada atingido.');
    r.chamadas++;
    const resp = await http({ ...pedido, cabecalhos });
    if (resp.status === 401 || resp.status === 403) throw new FalhaFatal(recusa);
    if (resp.status === 429) throw new ParadaDaRodada('limite', 'O emissor pediu para esperar (limite de pedidos por minuto).');
    return resp;
  };

  const lerTipoExtra = async (tipo: TipoExtra, versaoAtual: number): Promise<void> => {
    const caminho = tipo === 'cte' ? 'ctes_recebidas' : 'nfsens_recebidas';
    const recusa = `O emissor recusou a leitura de ${NOME_DO_TIPO[tipo]} desta empresa (confira se o recebimento está habilitado no emissor).`;
    let cursor = versaoAtual;
    for (;;) {
      const resp = await chamar({ metodo: 'GET', url: `${base}/${caminho}?cnpj=${cnpj}&versao=${cursor}` }, recusa);
      if (resp.status !== 200) throw new FalhaFatal(`O emissor não entregou a lista (resposta ${resp.status}).`);
      const lista = lerListaDeRecebidas(await resp.texto(), n => resp.cabecalho(n), tipo);
      if (!lista.ok) throw new FalhaFatal(lista.erro);
      // o frete que pagamos pode ter outro destinatário (quem paga é o tomador, que só o XML diz): aqui nada fica de lado por destinatário
      const docs: DocumentoParaGravar[] = lista.docs.map(d => ({ ...d, empresa: ent.empresa }));
      if (docs.length) await repo.gravarDocumentos(docs);
      const legiveis = docs.filter(d => d.estado === 'recebida').length;
      if (tipo === 'cte') r.ctes = (r.ctes ?? 0) + legiveis; else r.servicos = (r.servicos ?? 0) + legiveis;
      r.ilegiveis += docs.filter(d => d.estado === 'ilegivel').length;
      if (lista.maiorVersao !== null && lista.maiorVersao > cursor) {
        await repo.avancarVersaoDoTipo(ent.empresa, tipo, lista.maiorVersao);
        cursor = lista.maiorVersao;
      } else if (lista.quantos >= POR_PAGINA) {
        throw new FalhaFatal('O emissor devolveu uma página cheia sem avançar a versão: a leitura parou para não repetir sem fim.');
      }
      if (lista.quantos < POR_PAGINA) break;
    }
    await buscarXmls(tipo, await repo.semXmlDoTipo(ent.empresa, tipo, NOTAS_POR_ETAPA), caminho, recusa);
  };

  const buscarXmls = async (tipo: TipoDoDocumento, chaves: string[], caminho: string, recusa?: string): Promise<void> => {
    for (const chave of chaves) {
      let resp: RespostaHttp | null = null;
      let xml = '';
      let falhaDaRede = '';
      try { resp = await chamar({ metodo: 'GET', url: `${base}/${caminho}/${chave}.xml` }, recusa); if (resp.status === 200) xml = await resp.texto(); falhasSeguidas = 0; }
      catch (e) { falhaDaRede = falhaDaNota(e); }
      if (falhaDaRede) {
        await repo.registrarTentativaDeXml(ent.empresa, chave, `falha de rede: ${falhaDaRede}`);
        if (++falhasSeguidas >= FALHAS_SEGUIDAS_PARA_PARAR) throw new FalhaFatal('O emissor parou de responder durante a rodada.');
        continue;
      }
      if (resp && resp.status === 200) {
        if (xmlEhDaNota(xml, chave, tipo)) {
          // o banco recusa XML vazio, curto demais ou grande demais (FO030): isso é problema DESTA nota e conta como tentativa; se o banco inteiro cair, o registro abaixo também falha e a rodada para
          try { await repo.gravarXml(ent.empresa, chave, xml); r.xmls++; }
          catch (e) { await repo.registrarTentativaDeXml(ent.empresa, chave, `o banco não guardou o XML: ${e instanceof Error ? e.message : 'erro desconhecido'}`); }
        } else await repo.registrarTentativaDeXml(ent.empresa, chave, 'o emissor devolveu um XML que não é desta nota');
      } else if (resp && resp.status === 404) {
        await repo.registrarTentativaDeXml(ent.empresa, chave, null);   // ainda só o resumo: tenta de novo na próxima rodada
      } else {
        await repo.registrarTentativaDeXml(ent.empresa, chave, `resposta ${resp ? resp.status : 'nenhuma'}`);
      }
    }
  };

  try {
    // 1) as notas novas, página por página
    let cursor = ent.versaoAtual;
    for (;;) {
      const resp = await chamar({ metodo: 'GET', url: `${base}/nfes_recebidas?cnpj=${cnpj}&versao=${cursor}` });
      if (resp.status !== 200) throw new FalhaFatal(`O emissor não entregou a lista de notas (resposta ${resp.status}).`);
      const lista = lerListaDeRecebidas(await resp.texto(), n => resp.cabecalho(n));
      if (!lista.ok) throw new FalhaFatal(lista.erro);
      const docs: DocumentoParaGravar[] = lista.docs.map(d => {
        const dest = soDigitos(d.bruto.cnpj_destinatario);
        if (d.estado === 'recebida' && dest && dest !== cnpj) {
          return { ...d, empresa: ent.empresa, estado: 'ignorada' as const, motivo_estado: 'o destinatário da nota não é esta empresa' };
        }
        return { ...d, empresa: ent.empresa };
      });
      if (docs.length) await repo.gravarDocumentos(docs);
      r.lidas += docs.filter(d => d.estado === 'recebida').length;
      r.ilegiveis += docs.filter(d => d.estado === 'ilegivel').length;
      r.ignoradas += docs.filter(d => d.estado === 'ignorada').length;
      // a versão só avança com a página já guardada, e nunca para trás
      if (lista.maiorVersao !== null && lista.maiorVersao > cursor) {
        await repo.avancarVersao(ent.empresa, lista.maiorVersao);
        cursor = lista.maiorVersao;
        r.versaoFinal = cursor;
      } else if (lista.quantos >= POR_PAGINA) {
        throw new FalhaFatal('O emissor devolveu uma página cheia sem avançar a versão: a leitura parou para não repetir sem fim.');
      }
      if (lista.quantos < POR_PAGINA) break;
    }

    // 2) a ciência automática, só se a empresa pediu
    if (ent.cienciaAutomatica) {
      for (const chave of await repo.semCiencia(ent.empresa, NOTAS_POR_ETAPA)) {
        let res: ResultadoDaCiencia;
        let semResposta = false;
        try {
          const resp = await chamar({ metodo: 'POST', url: `${base}/nfes_recebidas/${chave}/manifesto`, corpo: JSON.stringify({ tipo: 'ciencia' }) });
          res = lerRespostaDaCiencia(resp.status, await resp.texto());
          falhasSeguidas = 0;
        } catch (e) {
          res = { ok: false, erro: `A ciência não foi registrada (${falhaDaNota(e)})`, definitivo: false };
          semResposta = true;
        }
        await repo.registrarCiencia(ent.empresa, chave, res);
        if (res.ok) r.ciencias++; else r.falhasDeCiencia++;
        if (semResposta && ++falhasSeguidas >= FALHAS_SEGUIDAS_PARA_PARAR) throw new FalhaFatal('O emissor parou de responder durante a rodada.');
      }
    }

    // 3) o XML completo das que já têm ciência
    await buscarXmls('nfe', await repo.semXml(ent.empresa, NOTAS_POR_ETAPA), 'nfes_recebidas');
    // 4) frete (CT-e) e serviço (NFS-e): sem ciência, o XML já vem completo. A falha de um não derruba o outro nem desfaz o que a NF-e já leu.
    for (const tipo of TIPOS_EXTRAS) {
      const versaoDoTipo = ent.extras?.[tipo];
      if (versaoDoTipo === undefined) continue;
      try { await lerTipoExtra(tipo, versaoDoTipo); }
      catch (e) {
        if (e instanceof ParadaDaRodada) throw e;
        errosDosExtras.push(`Falha nos ${NOME_DO_TIPO[tipo]}: ${e instanceof Error ? e.message : 'erro desconhecido'}`);
      }
    }
    r.ok = errosDosExtras.length === 0;
  } catch (e) {
    if (e instanceof ParadaDaRodada) { r.parcial = true; r.ok = e.motivo === 'teto' && errosDosExtras.length === 0; r.erro = e.motivo === 'teto' ? null : e.message; }
    else r.erro = e instanceof Error ? e.message : 'Falha desconhecida na rodada.';
  }
  if (errosDosExtras.length) r.erro = [r.erro, ...errosDosExtras].filter(Boolean).join(' ');

  return registrarEFechar(r, ent, repo);
}

/** Todo fim de rodada, boa ou ruim, passa por aqui: o painel mostra o resultado e o banco libera a trava de "rodando". Se nem isso o banco aceitar, a rodada NÃO conta como boa. */
async function registrarEFechar(r: ResultadoDaRodada, ent: EntradaDaRodada, repo: Repositorio): Promise<ResultadoDaRodada> {
  try { await repo.registrarLeitura(ent.empresa, { ok: r.erro === null, erro: r.erro, versao: r.versaoFinal, resumo: resumoDaRodada(r), chamadas: r.chamadas }); }
  catch (e) { r.ok = false; r.erro = r.erro ?? (e instanceof Error ? e.message : 'Não foi possível registrar a leitura.'); }
  return r;
}

/** Uma frase para o registro da rodada (aparece no painel de saúde e no histórico). */
export function resumoDaRodada(r: ResultadoDaRodada): string {
  if (r.erro) return `${r.empresa}: ${r.erro}`;
  const partes = [`${r.lidas} nota(s) lida(s)`, r.ctes ? `${r.ctes} conhecimento(s) de frete` : '', r.servicos ? `${r.servicos} nota(s) de serviço` : '', r.ciencias ? `${r.ciencias} ciência(s)` : '', r.xmls ? `${r.xmls} XML(s)` : '', r.falhasDeCiencia ? `${r.falhasDeCiencia} ciência(s) sem sucesso` : '',
    r.ilegiveis ? `${r.ilegiveis} ilegível(is)` : '', r.ignoradas ? `${r.ignoradas} de outro destinatário` : '', r.parcial ? 'rodada parcial' : ''].filter(Boolean);
  return `${r.empresa}: ${partes.join(', ')}.`;
}
