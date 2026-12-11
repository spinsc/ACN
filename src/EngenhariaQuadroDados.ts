// Quadro da Engenharia (11/12/2026): a LEITURA das quatro fontes e a gravação do prazo da tarefa. As regras (coluna, selos, passos) estão em EngenhariaQuadro.ts; as ações de arrastar,
// em EngenhariaQuadroAcoes.ts.
// Cada fonte é lida sozinha: se uma for recusada, as outras aparecem e a tela diz QUAL não foi lida (leitura recusada nunca vale como "nada a fazer").
import { bancoOp as supabase, bancoDesenvolvimento } from './banco';
import { alertasDaDemanda } from './DesenvolvimentoModelo';
import type { DemandaDev } from './DesenvolvimentoDominio';
import { ehGestorEngenharia, nomesDoUsuarioComErro, mesmaPessoa } from './HorasExtras';
import { itemDaDemanda, itemDaOp, itemDaTarefa, itemDoProjeto, projetoEntraNoQuadro, DIAS_DAS_CONCLUIDAS } from './EngenhariaQuadro';
import type { ItemEng } from './EngenhariaQuadro';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';

export type LeituraDoQuadro = { itens: ItemEng[]; falhas: string[]; soAsMinhasTarefas: boolean };

const diaHaNDias = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString(); };

export async function lerQuadroDaEngenharia(currentUser: UsuarioLogado, hoje: string): Promise<LeituraDoQuadro> {
  const falhas: string[] = [];
  const corte = diaHaNDias(DIAS_DAS_CONCLUIDAS + 1);
  const gestor = ehGestorEngenharia(currentUser);
  const agora = new Date();
  const [proj, tar, dem, ops, nomes] = await Promise.all([
    supabase.from('engenharia_desenvolvimento').select('*').neq('situacao', 'cancelada').order('criado_em', { ascending: false }).limit(500),
    supabase.from('engenharia_horas_tarefas').select('*').or(`status.neq.concluida,data_conclusao.gte.${corte}`).order('criado_em', { ascending: false }).limit(1000),
    supabase.from('demandas_avulsas').select('*').eq('setor', 'Engenharia').neq('status', 'Cancelada').or(`status.neq.Concluída,data_fim.gte.${corte}`).order('criado_em', { ascending: false }).limit(1000),
    supabase.from('oples').select('id,opl,cliente_nome,status_geral,responsavel_engenharia,updated_at,created_at')
      .in('status_geral', ['Em Espera Engenharia', 'Em Analise Engenharia', 'Devolvida para Engenharia']).limit(500),
    // as tarefas seguem a regra de Horas/Tarefas: o gestor vê todas; quem não é gestor, só as em que é o responsável
    gestor ? Promise.resolve({ nomes: [] as string[], erro: '' }) : nomesDoUsuarioComErro(currentUser),
  ]);
  const itens: ItemEng[] = [];

  if (proj.error) falhas.push('os projetos do Desenvolvimento');
  else {
    const projetos = (proj.data || []) as unknown as DemandaDev[];
    // pedido do PCP: "em andamento" se algum item já começou
    const pcpAbertos = projetos.filter(d => d.origem === 'pcp' && !d.concluida).map(d => String(d.id));
    let iniciados = new Set<string>();
    if (pcpAbertos.length) {
      const r = await bancoDesenvolvimento.from('engenharia_desenvolvimento_itens').select('desenvolvimento_id,data_inicio,situacao').in('desenvolvimento_id', pcpAbertos);
      if (r.error) falhas.push('os itens dos pedidos do PCP');
      else iniciados = new Set((r.data || []).filter((x: Livre) => x.data_inicio).map((x: Livre) => String(x.desenvolvimento_id)));
    }
    for (const d of projetos) {
      if (!projetoEntraNoQuadro(d)) continue;
      itens.push(itemDoProjeto(d, alertasDaDemanda(d, currentUser, hoje, agora.getTime()), iniciados.has(String(d.id))));
    }
  }

  if (tar.error) falhas.push('as tarefas de Horas/Tarefas');
  else if (!gestor && nomes.erro) falhas.push('as tarefas de Horas/Tarefas (não deu para saber quais são suas)');
  else for (const t of (tar.data || []) as Livre[]) if (gestor || mesmaPessoa(t.responsavel_nome, nomes.nomes)) itens.push(itemDaTarefa(t));

  if (dem.error) falhas.push('as demandas gerais da Engenharia');
  else for (const d of (dem.data || []) as Livre[]) itens.push(itemDaDemanda(d, agora));

  if (ops.error) falhas.push('as OPs esperando a Engenharia');
  else for (const o of (ops.data || []) as Livre[]) itens.push(itemDaOp(o));

  return { itens, falhas, soAsMinhasTarefas: !gestor };
}

/** Grava (ou tira, com null) o prazo de uma tarefa. Devolve '' se gravou, ou o motivo da falha (0 linhas = falha: a tarefa pode ter sido excluída). */
export async function gravarPrazoDaTarefa(id: string, prazo: string | null): Promise<string> {
  const { data, error } = await supabase.from('engenharia_horas_tarefas').update({ prazo, atualizado_em: new Date().toISOString() }).eq('id', id).select('id');
  if (error) return error.message;
  return (data || []).length ? '' : 'o banco não atualizou a tarefa (ela pode ter sido excluída)';
}
