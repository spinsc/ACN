// Leitura e gravação do Mercado Livre (17/12/2026; regras em MercadoLivreRegras.ts, banco em supabase/sql/mercado_livre.sql).
// Leitura recusada devolve `erro` (nunca "nenhuma compra"); quem grava são só as funções ml_* do banco.
import { bancoFinanceiro as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import { lerResposta, type CompraML, type Candidata } from './MercadoLivreRegras';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Json } from './banco/tipos.financeiro';

type Erro = { code?: string; message?: string };
// ML, CN e CC: a mensagem do banco já é a frase para a pessoa
const frase = (e: Erro) => (/^(ML|CN|CC)\d{3}$/.test(e.code || '') ? String(e.message) : explicarErroDoBanco(e as Error));

export async function lerMercadoLivre(): Promise<{ compras: CompraML[] | null; verValores: boolean; erro: string }> {
  const { data, error } = await supabase.rpc('ml_ler');
  if (error) return { compras: null, verValores: false, erro: frase(error) };
  const r = lerResposta(data);
  return r ? { compras: r.compras, verValores: r.verValores, erro: '' } : { compras: null, verValores: false, erro: 'O banco não respondeu o que era esperado.' };
}

const ok = (data: unknown) => !!(data as { ok?: boolean; id?: string } | null)?.ok || !!(data as { id?: string } | null)?.id;

function registrar(entidade: string, id: string, tipo: 'CREATE' | 'UPDATE' | 'DELETE', dado: Record<string, unknown>, usuario: UsuarioLogado) {
  logChange({ module: 'financeiro', entityType: entidade, entityId: id, changeType: tipo, newRow: dado, user: usuario });
}

export async function juntarCompras(compras: string[], identificacao: string, usuario: UsuarioLogado): Promise<{ erro: string }> {
  const p = { compras, identificacao: identificacao.trim() };
  const { data, error } = await supabase.rpc('ml_cobranca_juntar', { p: p as unknown as Json });
  if (error) return { erro: frase(error) };
  if (!ok(data)) return { erro: 'O banco não confirmou a gravação.' };
  registrar('ml_cobrancas', (data as { id: string }).id, 'CREATE', p, usuario);
  return { erro: '' };
}

export async function desfazerCobranca(id: string, usuario: UsuarioLogado): Promise<{ erro: string }> {
  const { data, error } = await supabase.rpc('ml_cobranca_desfazer', { p_id: id });
  if (error) return { erro: frase(error) };
  if (!ok(data)) return { erro: 'O banco não confirmou.' };
  registrar('ml_cobrancas', id, 'UPDATE', { desfeita: true }, usuario);
  return { erro: '' };
}

/** `motivo` nulo tira a justificativa. */
export async function gravarSemNota(compra: string, motivo: string | null, usuario: UsuarioLogado): Promise<{ erro: string }> {
  const { data, error } = await supabase.rpc('ml_sem_nota_gravar', { p_compra: compra, p_motivo: motivo as string });   // o banco aceita nulo (o gerador de tipos não sabe)
  if (error) return { erro: frase(error) };
  if (!ok(data)) return { erro: 'O banco não confirmou.' };
  registrar('ml_sem_nota', compra, motivo ? 'CREATE' : 'DELETE', { compra, motivo }, usuario);
  return { erro: '' };
}

export async function ligarNotaDaCompra(compra: string, chave: string, usuario: UsuarioLogado): Promise<{ erro: string; emOutra: boolean }> {
  const { data, error } = await supabase.rpc('ml_nota_ligar', { p: { acao: 'ligar', compra, chave } as unknown as Json });
  if (error) return { erro: frase(error), emOutra: false };
  if (!ok(data)) return { erro: 'O banco não confirmou a ligação.', emOutra: false };
  registrar('ml_notas', compra, 'CREATE', { compra, chave }, usuario);
  return { erro: '', emOutra: ((data as { avisos?: string[] }).avisos || []).includes('nota_em_outro_pedido') };
}

export async function desligarNotaDaCompra(compra: string, chave: string, motivo: string, usuario: UsuarioLogado): Promise<{ erro: string }> {
  const { data, error } = await supabase.rpc('ml_nota_ligar', { p: { acao: 'desligar', compra, chave, motivo } as unknown as Json });
  if (error) return { erro: frase(error) };
  if (!ok(data)) return { erro: 'O banco não confirmou.' };
  registrar('ml_notas', compra, 'DELETE', { compra, chave, motivo }, usuario);
  return { erro: '' };
}

export async function lerCandidatasDaCompra(compra: string, busca: string): Promise<{ candidatas: Candidata[] | null; erro: string }> {
  const { data, error } = await supabase.rpc('ml_notas_candidatas', { p_compra: compra, p_busca: busca });
  if (error) return { candidatas: null, erro: frase(error) };
  const lista = (data as { candidatas?: unknown } | null)?.candidatas;
  return Array.isArray(lista) ? { candidatas: lista as Candidata[], erro: '' } : { candidatas: null, erro: 'O banco não respondeu o que era esperado.' };
}
