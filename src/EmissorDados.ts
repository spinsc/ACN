// Leitura e gravação da recepção das notas pelo emissor (fatia F1, 23/12/2026). As regras da tela estão em EmissorRegras.ts; a leitura das notas no emissor é da função de servidor
// `emissor-recebidas`. Aqui a tela só: lê a configuração e a espera, busca o XML das notas prontas, liga e desliga (só o Admin), pede "Ler agora" e marca o que já foi levado.
// Leitura recusada devolve `erro`, nunca "nenhuma nota": a tela diz que não conseguiu ler.
import { bancoFiscal as supabase } from './banco';
import { lerPaginado } from './LerPaginado';
import { fraseDoErroDoEmissor, fraseDaLeitura, nomeDoArquivoDaNota, type EmpresaDoEmissor, type DocDoEmissor, type RespostaDaLeitura, type CanceladaTrazida } from './EmissorRegras';

const falha = (e: unknown): string => fraseDoErroDoEmissor(e).texto;

// a configuração é lida inteira: não há segredo nela, e a tela não quebra enquanto o banco não tiver as chaves de frete e serviço
const COLUNAS_DA_EMPRESA = '*';
const COLUNAS_DA_ESPERA = 'id, empresa, ambiente, chave, tipo, situacao, manifestacao, estado, xml_em, ciencia_em, ciencia_definitiva, ciencia_erro, ciencia_tentativas, xml_erro, xml_tentativas';

export type EmissorLida = { empresas: EmpresaDoEmissor[]; docs: DocDoEmissor[]; erro: string | null; canceladasTrazidas: CanceladaTrazida[]; erroDasCanceladas: string | null };

/** A espera que a tela lê (o que ainda não foi trazido) só olha os últimos 150 dias: a tabela cresce com cancelada, de outro destinatário e nota de teste, que nunca saem; sem o limite a leitura de todo minuto cresceria junto (revisão de 23/12/2026). */
const DIAS_DA_ESPERA_NA_TELA = 150;
const DIAS_DAS_CANCELADAS_NA_TELA = 120;
const diasAtras = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

/** A configuração de cada empresa e a espera das notas que ainda não foram levadas para as notas de entrada. */
export async function lerEmissor(): Promise<EmissorLida> {
  try {
    const [cfg, docs, canc] = await Promise.all([
      supabase.from('emissor_empresas').select(COLUNAS_DA_EMPRESA).order('empresa'),
      lerPaginado<DocDoEmissor>(() => supabase.from('emissor_documentos').select(COLUNAS_DA_ESPERA).is('trazida_em', null).gte('recebida_em', diasAtras(DIAS_DA_ESPERA_NA_TELA)).order('id') as never),
      // as já guardadas que o fornecedor cancelou depois (poucas): a leitura que falha NÃO vira "nenhuma cancelada"
      supabase.from('emissor_documentos').select('empresa, chave, tipo, emitente_nome, cancelada_em').not('trazida_em', 'is', null).in('situacao', ['cancelada', 'substituida'])
        .gte('atualizada_em', diasAtras(DIAS_DAS_CANCELADAS_NA_TELA)).order('atualizada_em', { ascending: false }).limit(20),
    ]);
    if (cfg.error) return { empresas: [], docs: [], erro: falha(cfg.error), canceladasTrazidas: [], erroDasCanceladas: null };
    return {
      empresas: (cfg.data || []) as unknown as EmpresaDoEmissor[], docs, erro: null,
      canceladasTrazidas: canc.error ? [] : ((canc.data || []) as unknown as CanceladaTrazida[]), erroDasCanceladas: canc.error ? falha(canc.error) : null,
    };
  } catch (e) { return { empresas: [], docs: [], erro: falha(e), canceladasTrazidas: [], erroDasCanceladas: null }; }
}

export type XmlDoEmissor = { chave: string; xml: string };

/** O XML das notas prontas, em blocos pequenos (cada um tem dezenas de KB). Falta de XML numa nota pronta é erro, nunca "sem notas". */
export async function lerXmlsDasProntas(prontas: Pick<DocDoEmissor, 'id' | 'chave'>[], aoProgredir?: (feitos: number, total: number) => void): Promise<{ arquivos: XmlDoEmissor[]; erro: string | null }> {
  const arquivos: XmlDoEmissor[] = [];
  const chaveDoId = new Map(prontas.map(p => [p.id, p.chave]));
  const ids = prontas.map(p => p.id);
  const BLOCO = 20;
  try {
    for (let i = 0; i < ids.length; i += BLOCO) {
      const { data, error } = await supabase.from('emissor_documentos_xml').select('documento_id, xml').in('documento_id', ids.slice(i, i + BLOCO));
      if (error) return { arquivos, erro: falha(error) };
      for (const x of (data || []) as { documento_id: string; xml: string }[]) {
        const chave = chaveDoId.get(x.documento_id);
        if (chave && x.xml) arquivos.push({ chave, xml: x.xml });
      }
      aoProgredir?.(Math.min(i + BLOCO, ids.length), ids.length);
    }
    const faltaram = prontas.length - arquivos.length;
    if (faltaram > 0) return { arquivos, erro: `${faltaram} nota(s) pronta(s) vieram sem o XML (ou você não tem "Ver valores"). Nada foi levado para a tela.` };
    return { arquivos, erro: null };
  } catch (e) { return { arquivos, erro: falha(e) }; }
}

/** Monta, no navegador, os arquivos que a tela de soltar XML já sabe ler (o mesmo caminho e as mesmas conferências de uma nota que alguém soltou). */
export const arquivosDosXmls = (xmls: XmlDoEmissor[]): File[] => xmls.map(x => new File([x.xml], nomeDoArquivoDaNota(x.chave), { type: 'text/xml' }));

/** Liga ou desliga uma empresa, muda o ambiente, a ciência automática ou a validade do certificado (só o Admin; o banco confere; `certificado_valido_ate: null` limpa). `atualizado_em` é o carimbo que a tela leu. */
export async function configurarEmpresa(empresa: EmpresaDoEmissor, mudancas: { receber?: boolean; receber_cte?: boolean; receber_nfse?: boolean; ciencia_automatica?: boolean; ambiente?: string; certificado_valido_ate?: string | null }): Promise<{ ok: boolean; erro: string; reler: boolean }> {
  const { error } = await supabase.rpc('emissor_empresa_gravar', { p: { empresa: empresa.empresa, atualizado_em: empresa.atualizado_em, ...mudancas } });
  if (error) { const f = fraseDoErroDoEmissor(error); return { ok: false, erro: f.texto, reler: f.reler }; }
  return { ok: true, erro: '', reler: false };
}

/** O Admin devolve a tentativa às notas que desistiram (ciência esgotada ou recusada, XML esgotado) para a próxima rodada tentar de novo. Devolve quantas foram reabertas. */
export async function reabrirNotas(empresa: string): Promise<{ ok: boolean; erro: string; reabertas: number }> {
  const { data, error } = await supabase.rpc('emissor_reabrir', { p_empresa: empresa });
  if (error) return { ok: false, erro: falha(error), reabertas: 0 };
  return { ok: true, erro: '', reabertas: Number(data) || 0 };
}

/** Marca como levadas as notas que a tela acabou de guardar. Só vale para a nota de produção. */
export async function marcarTrazidas(chaves: string[]): Promise<{ ok: boolean; erro: string; marcadas: number }> {
  if (!chaves.length) return { ok: true, erro: '', marcadas: 0 };
  const { data, error } = await supabase.rpc('emissor_marcar_trazidas', { p_chaves: chaves });
  if (error) return { ok: false, erro: falha(error), marcadas: 0 };
  return { ok: true, erro: '', marcadas: Number(data) || 0 };
}

/** O botão "Ler agora": chama a função de servidor. Função ainda não publicada (404) ou sem permissão (403) viram frase, não erro técnico. */
export async function lerAgora(empresa?: string): Promise<{ tom: 'ok' | 'atencao' | 'erro'; texto: string }> {
  const { data, error } = await supabase.functions.invoke('emissor-recebidas', { body: { acao: 'rodar', ...(empresa ? { empresa } : {}) } });
  if (error) {
    let corpo: RespostaDaLeitura | null = null;
    const status = Number((error as { context?: { status?: unknown } }).context?.status) || undefined;
    try { corpo = await (error as { context?: { json?: () => Promise<RespostaDaLeitura> } }).context?.json?.() ?? null; } catch { /* sem corpo legível */ }
    if (corpo?.erro) return { tom: 'erro', texto: `Falha ao ler as notas do emissor: ${corpo.erro}` };
    const f = fraseDaLeitura(null, status);
    return status === 404 || status === 403 ? f : { tom: 'erro', texto: `Falha ao ler as notas do emissor: ${error.message || 'a função não respondeu'}` };
  }
  return fraseDaLeitura(data as RespostaDaLeitura | null);
}
