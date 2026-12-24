// As leituras e o aviso do fechamento da venda (Onda 1 do PLANO_COMERCIAL.md). Regras puras em VendaGanha.ts. Leitura que falha devolve `erro`: nunca vale como "não tem OP".
import { bancoMencoes as supabase } from './banco';
import { quemAvisarDaVolta } from './VoltaAoComercial';
import { textoDaVendaSemOp } from './VendaGanha';
import type { UsuarioLogado } from './UsuarioLogado';

/** OP ou OS viva ligada ao card (a cancelada não conta; a OP excluída o banco já esconde). */
export async function cardTemOpOuOs(cardId: string): Promise<{ tem: boolean; erro?: string }> {
  const [ops, oss] = await Promise.all([
    supabase.from('oples').select('id').eq('crm_oportunidade_id', cardId).neq('status_geral', 'Cancelado').limit(1),
    supabase.from('sac_ordens_servico').select('id').eq('crm_oportunidade_id', cardId).neq('status', 'Cancelada').limit(1),
  ]);
  const erro = ops.error?.message || oss.error?.message;
  if (erro) return { tem: false, erro };
  return { tem: !!(ops.data?.length || oss.data?.length) };
}

type CardDaVenda = { id: string; titulo?: string | null; numero_pv?: string | null; responsavel_nome?: string | null };

/** Menção ao vendedor (responsável do card) e ao gerente dele, uma por card (a pendente não se repete). Ninguém avisa a si mesmo. */
export async function avisarVendaSemOp({ card, usuario }: { card: CardDaVenda; usuario: UsuarioLogado }): Promise<{ avisados: string[]; erro?: string }> {
  try {
    const { data: usuarios, error } = await supabase.from('auth_usuarios').select('id,nome,email,ativo,perfil').eq('ativo', true);
    if (error) return { avisados: [], erro: `Não consegui ler quem avisar (${error.message}).` };
    const alvos = quemAvisarDaVolta({
      op: { responsavel_comercial: card.responsavel_nome },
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

/** Os cards com OS viva (para o selo "Sem OP" do quadro). Leitura recusada devolve `erro`, nunca lista vazia. */
export async function lerCardsComOs(): Promise<{ ids: string[]; erro?: string }> {
  const { data, error } = await supabase.from('sac_ordens_servico').select('crm_oportunidade_id').not('crm_oportunidade_id', 'is', null).neq('status', 'Cancelada');
  if (error) return { ids: [], erro: error.message };
  return { ids: (data || []).map(o => String(o.crm_oportunidade_id)) };
}
