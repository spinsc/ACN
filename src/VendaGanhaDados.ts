// As leituras e o aviso do fechamento da venda (Onda 1 do PLANO_COMERCIAL.md). Regras puras em VendaGanha.ts. Leitura que falha devolve `erro`: nunca vale como "não tem OP".
import { bancoMencoes as supabase } from './banco';
import { quemAvisarDaVolta } from './VoltaAoComercial';
import { textoDaVendaSemOp } from './VendaGanha';
import { lerPaginado } from './LerPaginado';
import type { UsuarioLogado } from './UsuarioLogado';

type LigacaoDoCard = { id: string; licitacao_processo_id?: string | null };

/** As OPs e a OS vivas da venda do card (a cancelada não conta; a OP excluída o banco já esconde). Card de licitação conta também as OPs lançadas pela licitação. */
export async function vivasDoCard(card: LigacaoDoCard): Promise<{ opls: string[]; os: boolean; erro?: string }> {
  const lic = card.licitacao_processo_id;
  const consulta = supabase.from('oples').select('opl').neq('status_geral', 'Cancelado');
  const [ops, oss] = await Promise.all([
    (lic ? consulta.or(`crm_oportunidade_id.eq.${card.id},licitacao_id.eq.${lic}`) : consulta.eq('crm_oportunidade_id', card.id)).order('opl').limit(100),
    supabase.from('sac_ordens_servico').select('id').eq('crm_oportunidade_id', card.id).neq('status', 'Cancelada').limit(1),
  ]);
  const erro = ops.error?.message || oss.error?.message;
  if (erro) return { opls: [], os: false, erro };
  return { opls: (ops.data || []).map(o => String(o.opl)), os: !!oss.data?.length };
}
export async function cardTemOpOuOs(card: LigacaoDoCard): Promise<{ tem: boolean; erro?: string }> {
  const r = await vivasDoCard(card);
  return r.erro ? { tem: false, erro: r.erro } : { tem: r.opls.length > 0 || r.os };
}

/** A OP (ou a OS) lançada encerra a Menção "venda sem OP" de todos os avisados. Devolve o erro, se houver. */
export async function resolverAvisoSemOp(cardId: string, porNome?: string | null): Promise<string | undefined> {
  const { error } = await supabase.rpc('mencoes_resolver_todos', { p_contexto: 'crm', p_contexto_id: cardId, p_campo: 'sem_op', p_por: porNome || undefined });
  return error?.message;
}

type CardDaVenda = { id: string; titulo?: string | null; numero_pv?: string | null; responsavel_nome?: string | null };

/** Menção ao vendedor (responsável do card) e ao gerente dele, uma por card (a pendente não se repete). Ninguém avisa a si mesmo. */
export async function avisarVendaSemOp({ card, usuario }: { card: CardDaVenda; usuario: UsuarioLogado }): Promise<{ avisados: string[]; erro?: string }> {
  try {
    const { data: usuarios, error } = await supabase.from('auth_usuarios').select('id,nome,email,ativo,perfil').eq('ativo', true);
    if (error) return { avisados: [], erro: `Não consegui ler quem avisar (${error.message}).` };
    const alvos = quemAvisarDaVolta({
      op: { responsavel_comercial: card.responsavel_nome || usuario?.nome },   // card sem responsável: avisa o gerente de quem ganhou
      usuarios: (usuarios || []).map(u => ({ id: String(u.id), nome: String(u.nome), email: u.email, perfil: u.perfil, ativo: u.ativo })),
      autorId: usuario?.id ? String(usuario.id) : null,
    });
    const novos: typeof alvos = [];
    for (const a of alvos) {
      const { data: jaTem, error: erroJa } = await supabase.rpc('mencoes_ja_pendente', { p_mencionado: a.id, p_contexto_id: card.id, p_campo: 'sem_op' });
      if (erroJa) return { avisados: [], erro: `Não consegui conferir se o aviso já foi dado (${erroJa.message}).` };
      if (jaTem !== true) novos.push(a);
    }
    if (!novos.length) return { avisados: [] };
    const quando = new Date().toISOString();
    const { error: erroMenc } = await supabase.from('mencoes').insert(novos.map(a => ({
      mencionado_id: a.id, mencionado_nome: a.nome, mencionante_id: String(usuario?.id || ''), mencionante_nome: usuario?.nome || 'CRM',
      contexto: 'crm', contexto_id: card.id, contexto_descricao: `Card ${String(card.titulo || '').trim()}`.slice(0, 200), campo: 'sem_op',
      texto_trecho: textoDaVendaSemOp(card), aba_destino: 'crm', lida: false, criado_em: quando,
    })));
    if (erroMenc) return { avisados: [], erro: `Não foi possível avisar (${erroMenc.message}).` };
    return { avisados: novos.map(a => a.nome) };
  // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
  } catch (e: any) {
    return { avisados: [], erro: `Não consegui avisar (${String(e?.message || e)}).` };
  }
}

/** Os cards com OP ou OS viva, para o selo "Sem OP" do quadro (chaves: id do card e "lic:<licitação>"). Leitura recusada devolve `erro`, nunca vazio. */
export async function lerCardsComOpOuOs(): Promise<{ chaves: Set<string>; erro?: string }> {
  try {
    const ops = await lerPaginado<{ crm_oportunidade_id: string | null; licitacao_id: string | null }>(() => supabase.from('oples').select('crm_oportunidade_id,licitacao_id')
      .neq('status_geral', 'Cancelado').or('crm_oportunidade_id.not.is.null,licitacao_id.not.is.null').order('id'));
    const oss = await lerPaginado<{ crm_oportunidade_id: string | null }>(() => supabase.from('sac_ordens_servico').select('crm_oportunidade_id')
      .not('crm_oportunidade_id', 'is', null).neq('status', 'Cancelada').order('id'));
    const chaves = new Set<string>();
    for (const o of [...ops, ...oss]) if (o.crm_oportunidade_id) chaves.add(String(o.crm_oportunidade_id));
    for (const o of ops) if (o.licitacao_id) chaves.add(`lic:${o.licitacao_id}`);
    return { chaves };
  // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
  } catch (e: any) {
    return { chaves: new Set(), erro: String(e?.message || e) };
  }
}
