// Aviso à Logística quando nasce um pedido de frete: leitura de quem recebe e envio na caixa de Menções (Onda 4 do Almoxarifado, item 4.5, 15/12/2026). As regras — quem recebe e o texto — são de
// FreteNovoAviso.ts. O aviso NÃO escreve no andamento da OP (o Almoxarifado já grava lá o recado "Solicitação de frete aberta para a Logística cotar"); só a caixa de Menções ganha a linha.
// Falha nunca é silenciosa e nunca desfaz o pedido de frete: quem chama mostra o erro. Leitura recusada devolve `erro`, nunca "ninguém para avisar".
import { bancoLogistica as supabase } from './banco';
import { DIAS_DE_QUEM_COTOU, PERFIL_DA_LOGISTICA, destinatariosDaLogistica, textoDoAvisoDeFrete } from './FreteNovoAviso';
import { mencionarNaOp, type ResultadoDaMencao } from './MencaoDaOp';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

/** O que o pedido de frete sabe da carga e do destino: o texto do aviso só leva o que veio preenchido. */
export type CargaDoPedidoDeFrete = { volumes?: unknown; pesoKg?: unknown; destino?: unknown; dataPrevista?: unknown; remessa?: unknown };

export async function avisarLogisticaDoFrete({ op, carga, usuario, setorOrigem }: { op: Opl; carga: CargaDoPedidoDeFrete; usuario: UsuarioLogado; setorOrigem: string }): Promise<ResultadoDaMencao> {
  try {
    const [usuariosRes, respRes] = await Promise.all([
      supabase.from('auth_usuarios').select('id,nome,ativo').eq('ativo', true),
      supabase.from('notificacoes_responsaveis').select('perfil, usuario_id').eq('perfil', PERFIL_DA_LOGISTICA),
    ]);
    if (usuariosRes.error) return { avisados: [], erro: `Não consegui ler quem recebe o aviso (${usuariosRes.error.message}).` };
    if (respRes.error) return { avisados: [], erro: `Não consegui ler os responsáveis da Logística (${respRes.error.message}).` };
    const usuarios = (usuariosRes.data || []).map(u => ({ id: String(u.id), nome: String(u.nome), ativo: u.ativo }));
    const responsaveis = (respRes.data || []).map(r => ({ perfil: String(r.perfil), usuario_id: String(r.usuario_id) }));
    const autorId = usuario?.id ? String(usuario.id) : null;
    let alvos = destinatariosDaLogistica({ usuarios, responsaveis, cotadores: [], autorId });
    if (!alvos.length) {
      // sem responsável cadastrado para a Logística: quem cotou frete nos últimos 90 dias (a mesma regra do aviso de pausa da OP)
      const desde = new Date(Date.now() - DIAS_DE_QUEM_COTOU * 86400000).toISOString();
      const cot = await supabase.from('pcp_cotacoes_fretes').select('criado_por_nome').gte('criado_em', desde).limit(500);
      if (cot.error) return { avisados: [], erro: `Não consegui ler quem cotou frete (${cot.error.message}).` };
      alvos = destinatariosDaLogistica({ usuarios, responsaveis, cotadores: (cot.data || []).map(c => String(c.criado_por_nome || '')), autorId });
    }
    if (!alvos.length) return { avisados: [], erro: `Não achei ninguém da Logística para avisar: nenhum responsável cadastrado para o perfil ${PERFIL_DA_LOGISTICA} (Admin › Responsáveis por perfil) e ninguém cotou frete nos últimos ${DIAS_DE_QUEM_COTOU} dias.` };
    return await mencionarNaOp({
      op, alvos: alvos.map(a => ({ id: a.id, nome: a.nome, aba: 'logistica' })), texto: textoDoAvisoDeFrete({ opl: String(op?.opl || ''), ...carga }), usuario, setorOrigem, semAndamento: true,
    });
  // any-ok: erro capturado no catch, sem forma fixa (lido por .message)
  } catch (e: any) {
    return { avisados: [], erro: `Não consegui avisar a Logística (${String(e?.message || e)}).` };
  }
}
