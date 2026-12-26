// Quadro da Engenharia (11/12/2026): o que acontece quando o cartão é solto noutra coluna e a regra do item deixa GRAVAR (decisão do Matheus: "arrastar grava a situação").
// Cada ação repete a gravação que a tela dona do item já faz, com as mesmas regras, e relê a linha antes de gravar (a tela pode estar velha). Nada aqui inventa regra nova:
//  - tarefa: o horário de contagem e a hora extra são os de Horas/Tarefas (fora do horário não grava: a pessoa pede a hora extra pela tarefa); pausar pede o motivo, como lá;
//  - demanda geral simples: o relógio da demanda avulsa (expediente 8:00–17:48, hora extra até 22:00, pausa sem motivo), igual ao `DemandaAvulsaPanel`;
//  - projeto: iniciar a etapa, pausar e retomar pelas operações do modelo do Desenvolvimento (`gravarDemanda`, que confere quem mexeu antes e avisa sozinho quando recusa).
// A resposta diz se gravou; `abrir` = em vez de gravar, a tela abre o item (o caso do horário da tarefa).
import { bancoOp as supabase } from './banco';
import { confirmar, pedirTexto } from './Feedback';
import { iniciarTarefa, retomarTarefa, type TarefaEng } from './HorasTarefasTab';
import { carregarContextoHorario, extrasAprovadas } from './HorasExtras';
import { janelaNoInstante, segundosContados } from './HorarioContagem';
import { abrirTrecho, fecharTrecho, situacaoDoRelogio, dentroDoExpediente } from './HorarioDemanda';
import { confirmarAbertura, entradaDoRelogio } from './PausaDaDemanda';
import { resolverMencoesDeTodos } from './MencaoTextarea';
import { gravarDemanda } from './DesenvolvimentoPorta';
import { iniciarEtapa, pausarDemanda, retomarDemanda } from './DesenvolvimentoModelo';
import type { AcaoDoPasso, ItemEng } from './EngenhariaQuadro';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Livre } from './LivreTipos';
import type { Database as BancoOp } from './banco/tipos.op';

type DemandaUpd = BancoOp['public']['Tables']['demandas_avulsas']['Update'];
export type ResultadoDaAcao = { gravou: boolean; erro?: string; abrir?: string; cancelou?: boolean };
const NADA: ResultadoDaAcao = { gravou: false, cancelou: true };

// ── tarefa ─────────────────────────────────────────────────────────────────────────────────────────────────────────
async function lerTarefa(id: string): Promise<{ t?: Livre; erro?: string }> {
  const { data, error } = await supabase.from('engenharia_horas_tarefas').select('*').eq('id', id).maybeSingle();
  if (error) return { erro: error.message };
  if (!data) return { erro: 'a tarefa não foi encontrada (pode ter sido excluída)' };
  return { t: data as Livre };
}

async function acaoDaTarefa(it: ItemEng, acao: AcaoDoPasso): Promise<ResultadoDaAcao> {
  const lida = await lerTarefa(it.id);
  if (lida.erro) return { gravou: false, erro: `Não foi possível ler a tarefa antes de gravar: ${lida.erro}. Nada foi alterado.` };
  const t = lida.t!;
  const esperado: Record<string, string[]> = { iniciar: ['nao_iniciada'], retomar: ['pausada'], pausar: ['em_andamento'], concluir: ['em_andamento', 'pausada'] };
  if (!(esperado[acao] || []).includes(String(t.status))) return { gravou: false, erro: 'A tarefa mudou desde que o quadro foi lido. O quadro foi atualizado; confira e tente de novo.' };

  if (acao === 'iniciar' || acao === 'retomar' || acao === 'concluir') {
    const ctx = await carregarContextoHorario();
    const extras = extrasAprovadas(ctx, t.responsavel_nome || '');
    if (acao !== 'concluir' && !janelaNoInstante(Date.now(), ctx.feriados, extras))
      return { gravou: false, abrir: `Agora está fora do horário de contagem (segunda a sexta, no expediente) e a pessoa não tem hora extra aprovada: ${acao === 'iniciar' ? 'iniciar' : 'retomar'} fica para o horário, ou peça a hora extra pela tarefa em Horas/Tarefas.` };
    if (acao === 'iniciar' || acao === 'retomar') {
      const erro = acao === 'iniciar' ? await iniciarTarefa(t as TarefaEng) : await retomarTarefa(t as TarefaEng);
      return erro ? { gravou: false, erro: `Não foi possível ${acao} a tarefa: ${erro}.` } : { gravou: true };
    }
    if (!await confirmar(`Concluir a tarefa "${t.titulo}"?`)) return NADA;
    const total = segundosContados(t, Date.now(), ctx.feriados, extras);
    const { data, error } = await supabase.from('engenharia_horas_tarefas').update({ status: 'concluida', data_conclusao: new Date().toISOString(), tempo_total_segundos: total })
      .eq('id', t.id).in('status', ['em_andamento', 'pausada']).select('id');
    if (error || !(data || []).length) return { gravou: false, erro: 'Não foi possível concluir a tarefa: ' + (error?.message || 'ela mudou desde que o quadro foi lido') + '.' };
    return { gravou: true };
  }
  // pausar: o motivo é obrigatório, como na tela de Horas/Tarefas
  const motivo = await pedirTexto(`Motivo da pausa — ${t.titulo}`);
  if (motivo === null) return NADA;
  if (!motivo.trim()) return { gravou: false, erro: 'Informe o motivo da pausa. Nada foi alterado.' };
  const pausas = [...(t.pausas || []), { motivo: motivo.trim(), pausado_em: new Date().toISOString(), retomado_em: null }];
  const { data, error } = await supabase.from('engenharia_horas_tarefas').update({ status: 'pausada', pausas, atualizado_em: new Date().toISOString() })
    .eq('id', t.id).eq('status', 'em_andamento').select('id');
  if (error || !(data || []).length) return { gravou: false, erro: 'Não foi possível pausar a tarefa: ' + (error?.message || 'ela mudou desde que o quadro foi lido') + '.' };
  return { gravou: true };
}

// ── demanda geral simples ──────────────────────────────────────────────────────────────────────────────────────────
async function acaoDaDemanda(it: ItemEng, acao: AcaoDoPasso, u: UsuarioLogado): Promise<ResultadoDaAcao> {
  const ag = new Date();
  if (acao === 'iniciar' && !await confirmarAbertura('Marcar início da execução agora?', 'iniciar a execução', ag)) return NADA;
  if (acao === 'retomar' && !await confirmarAbertura('Retomar a execução agora?', 'retomar a execução', ag)) return NADA;
  if (acao === 'concluir' && !await confirmar(`Concluir a demanda "${it.titulo}"? Ela sai da lista de ativas.`)) return NADA;
  const { data: d, error: erroLer } = await supabase.from('demandas_avulsas').select('id,status,etapas,trechos,data_inicio,data_fim,informacoes').eq('id', it.id).maybeSingle();
  if (erroLer || !d) return { gravou: false, erro: `Não foi possível ler a demanda antes de gravar: ${erroLer?.message || 'ela não foi encontrada'}. Nada foi alterado.` };
  if (Array.isArray(d.etapas) && d.etapas.length) return { gravou: false, abrir: 'Esta demanda tem etapas: cada etapa anda dentro dela.' };
  const nome = u?.nome || '';
  const trechos = Array.isArray(d.trechos) ? d.trechos : [];
  let campos: DemandaUpd; let statusAntes: string;
  if (acao === 'iniciar') {
    if (d.status !== 'Pendente') return { gravou: false, erro: 'A demanda já não está pendente. O quadro foi atualizado.' };
    statusAntes = 'Pendente';
    campos = { status: 'Em Andamento', data_inicio: ag.toISOString(), atualizado_em: ag.toISOString(), trechos: abrirTrecho({ trechos }, ag, nome) as unknown as DemandaUpd['trechos'],
      ...(dentroDoExpediente(ag) ? {} : { informacoes: [...((d.informacoes as Livre[]) || []), entradaDoRelogio('inicio', nome, ag)] as unknown as DemandaUpd['informacoes'] }) };
  } else if (acao === 'pausar' || acao === 'retomar') {
    if (d.status !== 'Em Andamento') return { gravou: false, erro: 'A demanda não está mais em andamento. O quadro foi atualizado.' };
    const rodando = situacaoDoRelogio(d as Livre, ag) === 'rodando';
    if ((acao === 'pausar') !== rodando) return { gravou: true };   // outra pessoa já tinha feito: só atualiza a tela
    statusAntes = 'Em Andamento';
    campos = {
      trechos: (acao === 'pausar' ? fecharTrecho(d as Livre, ag) : abrirTrecho(d as Livre, ag, nome)) as unknown as DemandaUpd['trechos'],
      ...(acao === 'retomar' && !d.data_inicio ? { data_inicio: ag.toISOString() } : {}),
      informacoes: [...((d.informacoes as Livre[]) || []), entradaDoRelogio(acao === 'pausar' ? 'pausa' : 'retomada', nome, ag)] as unknown as DemandaUpd['informacoes'],
      atualizado_em: ag.toISOString(),
    };
  } else {
    if (d.status !== 'Pendente' && d.status !== 'Em Andamento') return { gravou: false, erro: 'A demanda já foi concluída ou cancelada. O quadro foi atualizado.' };
    statusAntes = String(d.status);
    campos = { status: 'Concluída', data_fim: ag.toISOString(), atualizado_em: ag.toISOString(), ...(d.data_inicio ? { trechos: fecharTrecho(d as Livre, ag) as unknown as DemandaUpd['trechos'] } : {}) };
  }
  const { data: gravadas, error } = await supabase.from('demandas_avulsas').update(campos).eq('id', it.id).eq('status', statusAntes).select('id');
  if (error || !(gravadas || []).length) return { gravou: false, erro: `Não foi possível ${acao} a demanda: ${error?.message || 'ela mudou desde que o quadro foi lido'}.` };
  if (acao === 'concluir') {
    // demanda concluída = assunto encerrado para todos os mencionados (a mesma regra da tela da demanda, 22/10/2026)
    await resolverMencoesDeTodos({ contexto: 'demanda_avulsa', contextoId: String(it.id), porNome: u?.nome || u?.email || '',
      aoFalhar: (msg) => alert(`A demanda foi concluída, mas as menções dela não foram marcadas como resolvidas (${msg}). Elas continuam na caixa de quem foi mencionado.`) });
  }
  return { gravou: true };
}

// ── projeto do Desenvolvimento ─────────────────────────────────────────────────────────────────────────────────────
export type DadosDoInicioDaEtapa = { idx: number; responsavel: string; data_prevista: string; qualidade_nome: string };

export async function iniciarEtapaDoProjeto(it: ItemEng, dados: DadosDoInicioDaEtapa, u: UsuarioLogado): Promise<ResultadoDaAcao> {
  const r = await gravarDemanda(it.id, (d, agora) => iniciarEtapa(d, dados.idx, u, { responsavel: dados.responsavel, data_prevista: dados.data_prevista || null, qualidade_nome: dados.qualidade_nome }, agora));
  return r ? { gravou: true } : { gravou: false, cancelou: true };   // a recusa já foi dita pelo `gravarDemanda`
}

async function acaoDoProjeto(it: ItemEng, acao: AcaoDoPasso, u: UsuarioLogado): Promise<ResultadoDaAcao> {
  if (acao === 'pausar_projeto') {
    const motivo = await pedirTexto(`Motivo para pausar o projeto "${it.titulo}" (nada avança até um gerente retomar)`);
    if (motivo === null) return NADA;
    if (!motivo.trim()) return { gravou: false, erro: 'Escreva o motivo. Nada foi alterado.' };
    const r = await gravarDemanda(it.id, (d, agora) => pausarDemanda(d, u, motivo, agora));
    return r ? { gravou: true } : { gravou: false, cancelou: true };
  }
  if (!await confirmar(`Retomar o projeto "${it.titulo}"?`)) return NADA;
  const r = await gravarDemanda(it.id, (d, agora) => retomarDemanda(d, u, agora));
  return r ? { gravou: true } : { gravou: false, cancelou: true };
}

/** Executa a ação do passo (menos `iniciar_etapa`, que pede os dados numa janela da tela e chama `iniciarEtapaDoProjeto`). */
export async function executarAcao(it: ItemEng, acao: AcaoDoPasso, u: UsuarioLogado): Promise<ResultadoDaAcao> {
  if (it.tipo === 'tarefa') return acaoDaTarefa(it, acao);
  if (it.tipo === 'demanda') return acaoDaDemanda(it, acao, u);
  if (it.tipo === 'projeto' && (acao === 'pausar_projeto' || acao === 'retomar_projeto')) return acaoDoProjeto(it, acao, u);
  return { gravou: false, erro: 'Esta ação não se faz pelo quadro.' };
}
