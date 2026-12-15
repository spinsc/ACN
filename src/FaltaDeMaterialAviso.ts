// Aviso da falta de material e da liberação com pendência (Onda 2 do Almoxarifado, itens 2.1 e 2.2, 15/12/2026): o PCP e o Compras recebem na caixa de Menções, com os itens e a quantidade que falta,
// e o andamento da OP guarda o mesmo texto. Quem recebe é a regra de FaltaDeMaterial.ts (escolha do Matheus: responsável do PCP e do Compras; sem responsável no Compras, o perfil Compras).
// Falha nunca é silenciosa e nunca desfaz o que o Almoxarifado já gravou na OP.
import { bancoLogistica as supabase } from './banco';
import { destinatariosDaFalta, textoDoAvisoDeFalta, type TipoDaFalta } from './FaltaDeMaterial';
import { mencionarNaOp, type ResultadoDaMencao } from './MencaoDaOp';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

export async function avisarDaFalta({ op, tipo, texto, setorOrigem, usuario }: { op: Opl; tipo: TipoDaFalta; texto: string; setorOrigem: string; usuario: UsuarioLogado }): Promise<ResultadoDaMencao> {
  try {
    const [usuariosRes, respRes] = await Promise.all([
      supabase.from('auth_usuarios').select('id,nome,ativo,perfil,abas_permitidas').eq('ativo', true),
      supabase.from('notificacoes_responsaveis').select('perfil, usuario_id').in('perfil', ['PCP', 'Compras']),
    ]);
    if (usuariosRes.error) return { avisados: [], erro: `Não consegui ler quem recebe o aviso (${usuariosRes.error.message}).` };
    if (respRes.error) return { avisados: [], erro: `Não consegui ler os responsáveis do PCP e do Compras (${respRes.error.message}).` };
    const alvos = destinatariosDaFalta({
      usuarios: (usuariosRes.data || []).map(u => ({ id: String(u.id), nome: String(u.nome), ativo: u.ativo, perfil: u.perfil, abas_permitidas: u.abas_permitidas })),
      responsaveis: (respRes.data || []).map(r => ({ perfil: String(r.perfil), usuario_id: String(r.usuario_id) })),
      autorId: usuario?.id ? String(usuario.id) : null,
    });
    if (!alvos.length) return { avisados: [], erro: 'Não achei ninguém para avisar no PCP nem no Compras (nenhum responsável cadastrado, nem usuário do perfil Compras ou com a aba PCP).' };
    return await mencionarNaOp({ op, alvos: alvos.map(a => ({ id: a.id, nome: a.nome, aba: a.aba })), texto: textoDoAvisoDeFalta({ opl: String(op?.opl || ''), tipo, texto, origem: setorOrigem }), usuario, setorOrigem });
  // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
  } catch (e: any) {
    return { avisados: [], erro: `Não consegui avisar o PCP e o Compras (${String(e?.message || e)}).` };
  }
}
