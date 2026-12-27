// Pausar e retomar a OP, a trava das telas e o aviso ao setor que está com ela (07/12/2026). Regras em PausaDaOpRegras.ts; quem grava é o banco (op_pausar / op_retomar).
import { bancoLogistica as supabase, bancoPcp } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { setoresDaSeparacao } from './SeparacaoEnvio';
import { COMPRA_ENCERRADA } from './PedidoDaFaltaDaOp';
import { avisoDeBloqueio, setorComAOp, alvosDoSetor, type OpPausavel } from './PausaDaOpRegras';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';

/**
 * A pergunta que cada setor faz ANTES de agir (baixar estoque, abrir demanda, mudar etapa): lê a situação de agora, porque a tela pode estar desatualizada.
 * Devolve true quando NÃO se deve seguir (já avisou). Leitura que falha também segura: o banco recusaria, e depois de já ter mexido no resto.
 */
export async function barradaPorPausa(ops: { id: string; opl?: string | null }[]): Promise<boolean> {
  const ids = ops.map(o => o.id).filter(Boolean);
  if (!ids.length) return false;
  const { data, error } = await supabase.from('oples').select('id,opl,status_geral,pausa_comercial_em,pausa_comercial_motivo,pausa_comercial_por,cancel_pedido_em').in('id', ids).or('pausa_comercial_em.not.is.null,cancel_pedido_em.not.is.null');
  if (error) { alert(`Não foi possível conferir se a OP está pausada pelo Comercial (${explicarErroDoBanco(error)}). Tente de novo.`); return true; }
  const aviso = avisoDeBloqueio(((data || []) as (OpPausavel & { status_geral?: string; cancel_pedido_em?: unknown })[]).filter(o => o.status_geral !== 'Cancelado'));
  if (aviso) alert(aviso);
  return !!aviso;
}

/** As unidades do mesmo lote (A1.2612/01, /02…); a própria OP quando não é de lote. Leitura que falha devolve o erro. */
export async function lerUnidadesDoLoteParaPausa(opl: string, id: string): Promise<{ lista: Livre[]; erro: string }> {
  const base = String(opl || '').split('/')[0];
  const consulta = supabase.from('oples').select('id,opl,status_geral,data_inicio_producao,partes_adaptacao,pausa_comercial_em,pausa_comercial_motivo,pausa_comercial_por,excluida_em,tipo_projeto,fluxo_entrega,itens_vendidos,envio_partes,veiculo_id,data_chegada_pcp,cliente_nome,data_prometida,prometida_dias');
  const { data, error } = await (String(opl || '').includes('/') ? consulta.like('opl', `${base}/%`) : consulta.eq('id', id)).order('opl');
  if (error) return { lista: [], erro: explicarErroDoBanco(error) };
  return { lista: data || [], erro: '' };
}

/** Lê usuários, responsáveis e, para a Logística, quem cotou frete nos últimos 90 dias (ela não tem perfil nem aba própria). Leitura recusada lança o erro. */
export async function lerQuemRecebeAvisos(comLogistica: boolean) {
  const [{ data: usuarios, error }, { data: responsaveis, error: erroResp }] = await Promise.all([
    supabase.from('auth_usuarios').select('id,nome,email,perfil,abas_permitidas,ativo').eq('ativo', true),
    supabase.from('notificacoes_responsaveis').select('perfil, usuario_id'),
  ]);
  if (error) throw new Error(error.message);
  if (erroResp) throw new Error(erroResp.message);
  let cotadores: string[] = [];
  if (comLogistica) {
    const { data } = await supabase.from('pcp_cotacoes_fretes').select('criado_por_nome').gte('criado_em', new Date(Date.now() - 90 * 86400000).toISOString()).limit(200);
    cotadores = [...new Set((data || []).map(c => String(c.criado_por_nome || '')).filter(Boolean))];
  }
  return { usuarios: usuarios || [], responsaveis: responsaveis || [], cotadores };
}

/** Avisa, nas Menções, quem está com cada OP. Devolve a frase do que não saiu (a pausa já está gravada: o aviso nunca a desfaz). */
async function avisarSetor(ops: Livre[], texto: string, usuario: UsuarioLogado): Promise<string> {
  try {
    const quemRecebe = await lerQuemRecebeAvisos(ops.some(o => o.status_geral === 'Aguardando Cotacao Frete'));
    const quem = usuario?.nome || usuario?.email || 'Comercial';
    const agora = new Date().toISOString();
    const linhas: Livre[] = [];
    const semNinguem = new Set<string>();
    for (const o of ops) {
      const separaNoTelecom = setoresDaSeparacao(o as never).includes('Telecom' as never);
      const setor = setorComAOp(o.status_geral, separaNoTelecom);
      const alvos = alvosDoSetor(setor, { ...quemRecebe, autorId: usuario?.id });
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

/**
 * 3.4 do PLANO_COMERCIAL (24/12/2026): a pausa e a retomada chegam ao Compras quando a OP tem pedido aberto. Recebe o responsável do perfil Compras e, sem ele, quem é do
 * perfil (nunca só quem tem a aba, escolha do Matheus em 15/12/2026).
 * 27/12/2026: também o pedido que nasceu de uma reposição do Almoxarifado pedida para a OP. Ele não leva a ligação de propósito (compra ligada segura a conclusão da OP);
 * quem sabe da OP é a solicitação.
 */
export async function avisarCompras(ops: { id?: unknown; opl?: unknown }[], texto: string, usuario: UsuarioLogado): Promise<string> {
  const ids = ops.map(o => String(o.id)), numeros = ops.map(o => String(o.opl));
  const [ligados, doNumero, reposicoes] = await Promise.all([
    supabase.from('pcp_pedidos_compra').select('numero_pedido,status_compra,opl').eq('vinculo_tipo', 'op').in('vinculo_id', ids),
    supabase.from('pcp_pedidos_compra').select('numero_pedido,status_compra,opl').in('opl', numeros),
    bancoPcp.from('almoxarifado_solicitacoes_reposicao').select('pedido_compra_id').eq('vinculo_tipo', 'op').in('vinculo_id', ids).not('pedido_compra_id', 'is', null),
  ]);
  const daReposicao = (reposicoes.data || []).map(r => String(r.pedido_compra_id));
  const porReposicao = daReposicao.length ? await supabase.from('pcp_pedidos_compra').select('numero_pedido,status_compra,opl').in('id', daReposicao) : { data: [], error: null };
  const erro = ligados.error || doNumero.error || reposicoes.error || porReposicao.error;
  if (erro) return `Não foi possível conferir se há compra aberta (${erro.message}). Avise o Compras.`;
  const abertos = [...new Set([...(ligados.data || []), ...(doNumero.data || []), ...(porReposicao.data || [])].filter(p => !COMPRA_ENCERRADA.includes(String(p.status_compra))).map(p => String(p.numero_pedido)))];
  if (!abertos.length) return '';
  try {
    const { usuarios, responsaveis } = await lerQuemRecebeAvisos(false);
    const doPerfil = responsaveis.filter(r => r.perfil === 'Compras').map(r => String(r.usuario_id));
    const alvos = usuarios.filter(u => (doPerfil.length ? doPerfil.includes(String(u.id)) : u.perfil === 'Compras') && String(u.id) !== String(usuario?.id) && !/@teste\.acn\.invalid$/i.test(String(u.email || '')));
    if (!alvos.length) return `Há compra aberta (${abertos.join(', ')}), mas ninguém do Compras está no cadastro para ser avisado.`;
    const { error } = await supabase.from('mencoes').insert(alvos.map(u => ({
      mencionado_id: String(u.id), mencionado_nome: String(u.nome), mencionante_id: String(usuario?.id || ''), mencionante_nome: usuario?.nome || 'Comercial',
      contexto: 'op', contexto_id: String(ops[0].opl), contexto_descricao: `OP ${ops[0].opl}`, campo: 'acompanhamento',
      texto_trecho: `${texto} Compras abertas: ${abertos.join(', ')}.`, aba_destino: 'compras', lida: false, criado_em: new Date().toISOString(),
    })));
    return error ? `Não foi possível avisar o Compras (${error.message}).` : '';
  } catch (e: unknown) {
    return `Não foi possível avisar o Compras (${e instanceof Error ? e.message : String(e)}).`;
  }
}

export async function pausarOps(ops: Livre[], motivo: string, usuario: UsuarioLogado): Promise<{ erro: string; semAviso: string }> {
  const { error } = await supabase.rpc('op_pausar', { p_ids: ops.map(o => o.id), p_motivo: motivo.trim() });
  if (error) return { erro: explicarErroDoBanco(error), semAviso: '' };
  const texto = `OP PAUSADA pelo Comercial — não seguir até a retomada. Justificativa: ${motivo.trim()}`;
  const falhas = [await avisarSetor(ops, texto, usuario), await avisarCompras(ops, texto, usuario)];
  return { erro: '', semAviso: falhas.filter(Boolean).join(' ') };
}

export async function retomarOps(ops: Livre[], usuario: UsuarioLogado, somarNaPrometida = false): Promise<{ erro: string; semAviso: string }> {
  // D27: os dias parados só entram na data prometida ao cliente quando quem retoma diz que sim (a função de antes não tinha esse parâmetro)
  const { error } = await supabase.rpc('op_retomar', somarNaPrometida ? { p_ids: ops.map(o => o.id), p_somar_prometida: true } : { p_ids: ops.map(o => o.id) });
  if (error) return { erro: explicarErroDoBanco(error), semAviso: '' };
  const falhas = [await avisarSetor(ops, 'OP RETOMADA pelo Comercial — pode seguir.', usuario), await avisarCompras(ops, 'OP RETOMADA pelo Comercial — pode comprar.', usuario)];
  return { erro: '', semAviso: falhas.filter(Boolean).join(' ') };
}
