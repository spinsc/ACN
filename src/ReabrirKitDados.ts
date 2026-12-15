// "Reabrir meu kit" (Onda 2, item 2.6, 15/12/2026): leitura da lista de kits fechados e a gravação da reabertura. As regras moram em ReabrirKit.ts.
// A gravação só vale se a OP ainda está na etapa e com o kit como a tela mostrava (o `.eq` vai no próprio UPDATE) e a linha devolvida é conferida; o que vem depois (histórico e aviso ao PCP) que falhar
// aparece em vermelho e NÃO desfaz a reabertura. A leitura recusada devolve `erro`, nunca "nenhum kit fechado".
import { bancoAlmoxarifado as supabase } from './banco';
import { barradaPorPausa } from './PausaDaOp';
import { FRASE_OP_MUDOU } from './AlmoxarifadoSeguro';
import { setoresDaSeparacao } from './SeparacaoEnvio';
import { alvosDoPcp, mencionarNaOp } from './MencaoDaOp';
import { ETAPAS_QUE_REABREM, KITS_FECHADOS, kitsReabriveis, motivoQueNaoReabre, erroDoMotivoDaReabertura, patchDaReabertura, textoDaReabertura, DIAS_DOS_KITS_FECHADOS } from './ReabrirKit';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

/** Os kits fechados deste setor que ainda dá para reabrir (`dias` = só os fechados nos últimos N dias; null = todos). */
export async function lerKitsFechados({ setor, dias = DIAS_DOS_KITS_FECHADOS }: { setor: string; dias?: number | null }): Promise<{ ops: Opl[]; erro: string }> {
  let consulta = supabase.from('oples').select('*').in('status_geral', [...ETAPAS_QUE_REABREM]).in('status_almox', [...KITS_FECHADOS]).order('data_kiting', { ascending: false }).limit(400);
  if (dias !== null) consulta = consulta.gte('data_kiting', new Date(Date.now() - dias * 86400000).toISOString());
  const { data, error } = await consulta;
  if (error) return { ops: [], erro: error.message };
  const doSetor = (data || []).filter(o => (setoresDaSeparacao(o) as string[]).includes(setor));
  return { ops: kitsReabriveis(doSetor, { dias }) as Opl[], erro: '' };
}

export type ResultadoDaReabertura = { erro: string | null; avisos: string[] };

export async function reabrirKit({ op, motivo, usuario, setor }: { op: Opl; motivo: string; usuario: UsuarioLogado; setor: string }): Promise<ResultadoDaReabertura> {
  const avisos: string[] = [];
  const porQueNao = motivoQueNaoReabre(op);
  if (porQueNao) return { erro: porQueNao, avisos };
  const erroMotivo = erroDoMotivoDaReabertura(motivo);
  if (erroMotivo) return { erro: erroMotivo, avisos };
  if (await barradaPorPausa([op])) return { erro: 'A OP está pausada pelo Comercial.', avisos };
  const nome = usuario?.nome || setor;
  const agora = new Date().toISOString();
  const patch = patchDaReabertura({ nome, motivo, agora });
  const { data: gravadas, error } = await supabase.from('oples').update(patch)
    .eq('id', op.id).eq('status_geral', String(op.status_geral)).eq('status_almox', String(op.status_almox)).is('pausa_comercial_em', null).select('id');
  if (error) return { erro: error.message, avisos };
  if (!gravadas?.length) return { erro: FRASE_OP_MUDOU(String(op.opl)), avisos };
  const texto = textoDaReabertura({ nome, motivo, etapaAntes: String(op.status_geral) });
  const { error: erroLog } = await supabase.from('logs_movimentacao_opl').insert([{
    opl_id: op.id, numero_opl: op.opl, setor, evento: texto, status_anterior: op.status_geral, status_novo: patch.status_geral, usuario_nome: usuario?.nome, data_hora: agora,
  }]);
  if (erroLog) avisos.push(`O histórico da OP não recebeu a linha da reabertura (${erroLog.message}).`);
  const pcp = await alvosDoPcp(usuario);
  if (pcp.erro) avisos.push(`A OP voltou à fila, mas o aviso ao PCP NÃO saiu: ${pcp.erro}`);
  else {
    const aviso = await mencionarNaOp({ op, alvos: pcp.alvos, texto: `OP ${op.opl} — ${texto}`, usuario, setorOrigem: setor });
    if (aviso.erro) avisos.push(`A OP voltou à fila, mas o aviso ao PCP NÃO saiu: ${aviso.erro}`);
    else if (aviso.semHistorico) avisos.push(`O aviso saiu, mas o andamento da OP não foi gravado (${aviso.semHistorico}).`);
  }
  return { erro: null, avisos };
}
