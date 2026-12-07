// Pausar e retomar a OP, a trava das telas e o aviso ao setor que está com ela (07/12/2026). Regras em PausaDaOpRegras.ts; quem grava é o banco (op_pausar / op_retomar).
import { bancoLogistica as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { setoresDaSeparacao } from './SeparacaoEnvio';
import { avisoDeBloqueio, setorComAOp, type OpPausavel } from './PausaDaOpRegras';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';

/**
 * A pergunta que cada setor faz ANTES de agir (baixar estoque, abrir demanda, mudar etapa): lê a situação de agora, porque a tela pode estar desatualizada.
 * Devolve true quando NÃO se deve seguir (já avisou). Leitura que falha também segura: o banco recusaria, e depois de já ter mexido no resto.
 */
export async function barradaPorPausa(ops: { id: string; opl?: string | null }[]): Promise<boolean> {
  const ids = ops.map(o => o.id).filter(Boolean);
  if (!ids.length) return false;
  const { data, error } = await supabase.from('oples').select('id,opl,pausa_comercial_em,pausa_comercial_motivo,pausa_comercial_por').in('id', ids).not('pausa_comercial_em', 'is', null);
  if (error) { alert(`Não foi possível conferir se a OP está pausada pelo Comercial (${explicarErroDoBanco(error)}). Tente de novo.`); return true; }
  const aviso = avisoDeBloqueio((data || []) as OpPausavel[]);
  if (aviso) alert(aviso);
  return !!aviso;
}

/** As unidades do mesmo lote (A1.2612/01, /02…); a própria OP quando não é de lote. Leitura que falha devolve o erro. */
export async function lerUnidadesDoLoteParaPausa(opl: string, id: string): Promise<{ lista: Livre[]; erro: string }> {
  const base = String(opl || '').split('/')[0];
  const consulta = supabase.from('oples').select('id,opl,status_geral,data_inicio_producao,partes_adaptacao,pausa_comercial_em,pausa_comercial_motivo,pausa_comercial_por,excluida_em,tipo_projeto,fluxo_entrega,itens_vendidos,envio_partes,veiculo_id,data_chegada_pcp,cliente_nome');
  const { data, error } = await (String(opl || '').includes('/') ? consulta.like('opl', `${base}/%`) : consulta.eq('id', id)).order('opl');
  if (error) return { lista: [], erro: explicarErroDoBanco(error) };
  return { lista: data || [], erro: '' };
}

/** Avisa, nas Menções, quem está com cada OP. Devolve a frase do que não saiu (a pausa já está gravada: o aviso nunca a desfaz). */
async function avisarSetor(ops: Livre[], texto: string, usuario: UsuarioLogado): Promise<string> {
  try {
    const [{ data: usuarios, error }, { data: responsaveis }] = await Promise.all([
      supabase.from('auth_usuarios').select('id,nome,email,perfil,abas_permitidas,ativo').eq('ativo', true),
      supabase.from('notificacoes_responsaveis').select('perfil, usuario_id'),
    ]);
    if (error) throw new Error(error.message);
    // o frete é cotado por quem não tem perfil nem aba própria (a aba Logística é de quase todos): avisa quem cotou nos últimos 90 dias
    let cotadores: string[] = [];
    if (ops.some(o => o.status_geral === 'Aguardando Cotacao Frete')) {
      const { data } = await supabase.from('pcp_cotacoes_fretes').select('criado_por_nome').gte('criado_em', new Date(Date.now() - 90 * 86400000).toISOString()).limit(200);
      cotadores = [...new Set((data || []).map(c => String(c.criado_por_nome || '')).filter(Boolean))];
    }
    const quem = usuario?.nome || usuario?.email || 'Comercial';
    const agora = new Date().toISOString();
    const linhas: Livre[] = [];
    const semNinguem = new Set<string>();
    for (const o of ops) {
      const separaNoTelecom = setoresDaSeparacao(o as never).includes('Telecom' as never);
      const setor = setorComAOp(o.status_geral, separaNoTelecom);
      const alvos = (usuarios || []).filter(u => !/@teste\.acn\.invalid$/i.test(u.email || '') && String(u.id) !== String(usuario?.id) && (
        (responsaveis || []).some(r => r.perfil === setor.responsaveis && String(r.usuario_id) === String(u.id))
        || (setor.aba === 'logistica' ? cotadores.includes(String(u.nome)) : u.perfil !== 'Admin' && Array.isArray(u.abas_permitidas) && (u.abas_permitidas as unknown[]).includes(setor.aba))));
      if (!alvos.length) semNinguem.add(setor.rotulo);
      for (const u of alvos) linhas.push({
        mencionado_id: u.id, mencionado_nome: u.nome, mencionante_id: String(usuario?.id || ''), mencionante_nome: quem,
        contexto: 'op', contexto_id: String(o.opl), contexto_descricao: `OP ${o.opl}${o.cliente_nome ? ' — ' + o.cliente_nome : ''}`,
        campo: 'acompanhamento', texto_trecho: texto, aba_destino: setor.aba, lida: false, criado_em: agora,
      });
    }
    if (linhas.length) {
      const { error: erroMenc } = await supabase.from('mencoes').insert(linhas as never);
      if (erroMenc) throw new Error(erroMenc.message);
    }
    return semNinguem.size ? `Ninguém do setor ${[...semNinguem].join(', ')} está no cadastro para ser avisado.` : '';
  } catch (e: unknown) {
    return `Não foi possível avisar o setor nas Menções (${e instanceof Error ? e.message : String(e)}).`;
  }
}

export async function pausarOps(ops: Livre[], motivo: string, usuario: UsuarioLogado): Promise<{ erro: string; semAviso: string }> {
  const { error } = await supabase.rpc('op_pausar', { p_ids: ops.map(o => o.id), p_motivo: motivo.trim() });
  if (error) return { erro: explicarErroDoBanco(error), semAviso: '' };
  return { erro: '', semAviso: await avisarSetor(ops, `OP PAUSADA pelo Comercial — não seguir até a retomada. Justificativa: ${motivo.trim()}`, usuario) };
}

export async function retomarOps(ops: Livre[], usuario: UsuarioLogado): Promise<{ erro: string; semAviso: string }> {
  const { error } = await supabase.rpc('op_retomar', { p_ids: ops.map(o => o.id) });
  if (error) return { erro: explicarErroDoBanco(error), semAviso: '' };
  return { erro: '', semAviso: await avisarSetor(ops, 'OP RETOMADA pelo Comercial — pode seguir.', usuario) };
}
