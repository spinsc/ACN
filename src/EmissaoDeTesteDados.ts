// Leitura e gravação da tela "Emissão de teste" (fatia F3, 23/12/2026). As regras estão em EmissaoDeTesteRegras.ts; o envio e a consulta no emissor são da função de servidor
// `emissor-emitir`. Pedir uma emissão é pela função do banco `fiscal_emissao_pedir` (só o Admin; nunca `insert` direto). Leitura recusada devolve `erro`, nunca "nenhuma emissão".
import { bancoFiscal as supabase } from './banco';
import type { Json } from './banco/tipos.fiscal';
import { fraseDoErroDoEmissor } from './EmissorRegras';
import { fraseDaRodada, type EmissaoDeTeste, type EmpresaDaEmissao, type RespostaDaRodada } from './EmissaoDeTesteRegras';

const falha = (e: unknown): string => fraseDoErroDoEmissor(e).texto;

const COLUNAS_DA_EMISSAO = 'id, empresa, ref, descricao, situacao, numero, serie, chave, protocolo, mensagem, codigo_status, xml_caminho, danfe_caminho, tentativas_envio, tentativas_consulta, pedida_em, enviada_em, concluida_em';
/** A tela mostra as últimas emissões, não a tabela inteira: uma leitura por minuto não pode crescer com o uso. */
const QUANTAS_NA_TELA = 100;

export type EmissoesLidas = { empresas: EmpresaDaEmissao[]; emissoes: EmissaoDeTeste[]; erro: string | null };

export async function lerEmissoes(): Promise<EmissoesLidas> {
  try {
    const [cfg, em] = await Promise.all([
      supabase.from('emissor_empresas').select('empresa, emissao_teste, atualizado_em').order('empresa'),
      supabase.from('fiscal_emissoes').select(COLUNAS_DA_EMISSAO).order('pedida_em', { ascending: false }).limit(QUANTAS_NA_TELA),
    ]);
    if (cfg.error) return { empresas: [], emissoes: [], erro: falha(cfg.error) };
    if (em.error) return { empresas: [], emissoes: [], erro: falha(em.error) };
    return { empresas: (cfg.data || []) as unknown as EmpresaDaEmissao[], emissoes: (em.data || []) as unknown as EmissaoDeTeste[], erro: null };
  } catch (e) { return { empresas: [], emissoes: [], erro: falha(e) }; }
}

/** O Admin liga ou desliga a emissão de teste de uma empresa. `atualizado_em` é o carimbo que a tela leu: se outra pessoa mexeu antes, o banco recusa e a tela relê. */
export async function ligarEmissaoDeTeste(empresa: EmpresaDaEmissao, ligar: boolean): Promise<{ ok: boolean; erro: string; reler: boolean }> {
  const { error } = await supabase.rpc('emissor_empresa_gravar', { p: { empresa: empresa.empresa, atualizado_em: empresa.atualizado_em, emissao_teste: ligar } });
  if (error) { const f = fraseDoErroDoEmissor(error); return { ok: false, erro: f.texto, reler: f.reler }; }
  return { ok: true, erro: '', reler: false };
}

/** Guarda o pedido (fica "pedida", na fila). O corpo vai como está: o sistema não o altera. */
export async function pedirEmissao(empresa: string, descricao: string, corpo: Record<string, unknown>): Promise<{ ok: boolean; erro: string; ref: string }> {
  const { data, error } = await supabase.rpc('fiscal_emissao_pedir', { p: { empresa, descricao: descricao.trim() || null, payload: corpo as unknown as Json } });
  if (error) return { ok: false, erro: falha(error), ref: '' };
  const ref = String((data as { ref?: unknown } | null)?.ref ?? '');
  return { ok: true, erro: '', ref };
}

/** O Admin encerra uma emissão que ficou esperando e não vai andar (sem token, aviso que não chegou, nota que o emissor nunca respondeu); ela vira "erro" com o motivo escrito e libera a vaga. */
export async function encerrarEmissao(id: string, motivo: string): Promise<{ ok: boolean; erro: string }> {
  const { error } = await supabase.rpc('fiscal_emissao_encerrar', { p_id: id, p_motivo: motivo });
  if (error) return { ok: false, erro: falha(error) };
  return { ok: true, erro: '' };
}

/** O botão "Atualizar agora": uma rodada da função de servidor (consulta o que está processando e envia o que foi pedido). */
export async function atualizarAgora(): Promise<{ tom: 'ok' | 'atencao' | 'erro'; texto: string }> {
  const { data, error } = await supabase.functions.invoke('emissor-emitir', { body: { acao: 'rodar' } });
  if (error) {
    let corpo: RespostaDaRodada | null = null;
    const status = Number((error as { context?: { status?: unknown } }).context?.status) || undefined;
    try { corpo = await (error as { context?: { json?: () => Promise<RespostaDaRodada> } }).context?.json?.() ?? null; } catch { /* sem corpo legível */ }
    if (corpo?.erro) return fraseDaRodada(corpo);
    if (status === 404 || status === 403) return fraseDaRodada(null, status);
    return { tom: 'erro', texto: `Falha ao falar com o emissor: ${error.message || 'a função não respondeu'}` };
  }
  return fraseDaRodada(data as RespostaDaRodada | null);
}

export type CorpoEResposta = { payload: unknown; resposta: unknown };

/** O corpo enviado e a última resposta do emissor. Só quem tem "Ver valores" os recebe (a política do banco esconde a linha dos outros): sem linha, `semPermissao`. */
export async function lerCorpoEResposta(id: string): Promise<{ dados: CorpoEResposta | null; semPermissao: boolean; erro: string | null }> {
  try {
    const { data, error } = await supabase.from('fiscal_emissoes_valores').select('payload, resposta').eq('emissao_id', id).maybeSingle();
    if (error) return { dados: null, semPermissao: false, erro: falha(error) };
    if (!data) return { dados: null, semPermissao: true, erro: null };
    return { dados: data as unknown as CorpoEResposta, semPermissao: false, erro: null };
  } catch (e) { return { dados: null, semPermissao: false, erro: falha(e) }; }
}
