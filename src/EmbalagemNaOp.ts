// O que a embalagem e o kit gravam NA OP e nas remessas (plano do Almoxarifado, 6.7, sexta parte, 18/12/2026): a etapa da OP, os dados que a OP recebe sem andar, a parte de cada setor
// (venda composta e OP mista), a linha da remessa e o cancelamento da remessa. Antes eram trechos dentro de AlmoxarifadoTab.tsx; as gravações, a ordem delas e as frases são as mesmas.
// Nada aqui mexe na tela: o que não deu certo volta como frase e a tela decide como mostrar (janela, aviso, atualizar a fila). O que cai fora da OP (recado, frete, endereço) está em EmbalagemDados.ts.
import { bancoAlmoxarifado as supabase } from './banco';
import type { Database as BancoAlmox, Json } from './banco/tipos.almoxarifado';
import { registrarMovimentoDaOp } from './AlmoxarifadoHistorico';
import { deveConferirEtapa, FRASE_OP_MUDOU } from './AlmoxarifadoSeguro';
import { gravarRecadoDaOp, type QuemGrava } from './EmbalagemDados';
import { explicarErroDoBanco } from './ErroDoBanco';
import { fraseDaRemessaNaoGravada, textoDosItensSeriais, type ItemSerial, type linhaDaRemessa, type ParteGravada } from './PlanoDaEmbalagem';
import { ehKitDividido } from './PlanoDoKit';
import { tirarSeriais } from './Remessas';
import type { Opl } from './OpTipo';

/** As colunas de `oples` que as regras puras montam em tempo de execução (conferência do kit, seriais, destino…): o formato é o das colunas da tabela. */
type AtualizacaoDaOp = BancoAlmox['public']['Tables']['oples']['Update'];

// ── A OP ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

export type ResultadoDaEtapa =
  | { ok: true; agora: string }
  | { ok: false; motivo: 'erro' | 'mudou'; frase: string };

/**
 * A OP muda de etapa (o miolo do que a tela chama de `setAlmox`). Onda 0, item 0.2 (11/12/2026): só grava se a OP ainda está na etapa que a tela mostrava, e confere a linha devolvida
 * (o banco responde "ok, 0 linhas" a uma gravação que não pegou). `motivo: 'mudou'` = alguém mexeu na OP antes: a tela atualiza a fila; `'erro'` = o banco recusou.
 */
export async function gravarEtapaDaOp(d: { opl: Opl; statusAlmox: string; statusGeral: string; obs: string; extra: Record<string, unknown>; responsavel: string | undefined }): Promise<ResultadoDaEtapa> {
  const agora = new Date().toISOString();
  let alterar = supabase.from('oples').update({
    status_almox: d.statusAlmox,
    status_geral: d.statusGeral,
    obs_almox: d.obs,
    data_kiting: agora,
    responsavel_almox: d.responsavel,
    ...(d.extra as AtualizacaoDaOp),
  }).eq('id', d.opl.id);
  if (deveConferirEtapa(d.opl.status_geral)) alterar = alterar.eq('status_geral', d.opl.status_geral);
  const { data, error } = await alterar.select('id');
  if (error) return { ok: false, motivo: 'erro', frase: `Não foi possível atualizar a OP ${d.opl.opl}: ${explicarErroDoBanco(error)}` };
  if (!data?.length) return { ok: false, motivo: 'mudou', frase: FRASE_OP_MUDOU(d.opl.opl) };
  return { ok: true, agora };
}

/** A OP recebe dados SEM mudar de etapa (a primeira parte da venda composta, a remessa parcial, os seriais que voltam ao saldo). Devolve o erro já explicado, ou nulo se gravou. */
export async function gravarDadosDaOp(opId: string, dados: Record<string, unknown>): Promise<string | null> {
  const { error } = await supabase.from('oples').update(dados as AtualizacaoDaOp).eq('id', opId);
  return error ? explicarErroDoBanco(error) : null;
}

// ── A parte de cada setor ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** O que a função do banco devolve depois de gravar: as partes de agora (é ela que diz quem é o ÚLTIMO a ficar pronto). `erro` é a frase do motivo. */
export type ResultadoDaParte<P> = { ok: true; partes: P } | { ok: false; erro: string };

/** Venda composta: a parte do setor entra em `oples.envio_partes` (uma gravação só, com a linha travada: os dois setores podem gravar ao mesmo tempo sem apagar a parte do outro). */
export async function gravarParteDeEnvio(opId: string, setor: string, parte: Json): Promise<ResultadoDaParte<Record<string, ParteGravada | undefined>>> {
  const { data, error } = await supabase.rpc('oples_gravar_parte_envio', { p_id: opId, p_setor: setor, p_parte: parte });
  if (error || !data) return { ok: false, erro: error ? explicarErroDoBanco(error) : 'sem resposta' };
  return { ok: true, partes: data };
}

/** OP mista em adaptação: a parte do setor na separação do kit entra em `oples.partes_adaptacao.kit`. Devolve as partes inteiras (kit e instalação); quem lê escolhe a fase. */
export async function gravarParteDeAdaptacao(opId: string, setor: string, parte: Json): Promise<ResultadoDaParte<unknown>> {
  const { data, error } = await supabase.rpc('oples_gravar_parte_adaptacao', { p_id: opId, p_fase: 'kit', p_setor: setor, p_parte: parte });
  if (error || !data) return { ok: false, erro: error ? explicarErroDoBanco(error) : 'sem resposta' };
  return { ok: true, partes: data };
}

/** "Refazer a parte": desfaz a parte já pronta deste setor (a OP volta à fila dele). Na OP mista em adaptação é a parte do kit; no envio, a embalada. Devolve o erro explicado, ou nulo. */
export async function reabrirMinhaParte(op: Opl, setor: string): Promise<string | null> {
  const { error } = ehKitDividido(op)
    ? await supabase.rpc('oples_gravar_parte_adaptacao', { p_id: op.id, p_fase: 'kit', p_setor: setor, p_parte: null })
    : await supabase.rpc('oples_gravar_parte_envio', { p_id: op.id, p_setor: setor, p_parte: null });
  return error ? explicarErroDoBanco(error) : null;
}

// ── A remessa ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

export type ResultadoDaRemessa = { ok: true; id: string } | { ok: false; frase: string };

/**
 * A linha de `op_remessas` é gravada ANTES de a OP andar: é ela que diz quantas unidades já saíram. O número é único por OP: janela desatualizada não grava a mesma remessa duas vezes
 * (o banco recusa com 23505 e a frase diz isso). Se a gravação falha, nada mais é mexido.
 */
export async function gravarRemessa(linha: ReturnType<typeof linhaDaRemessa>, numero: number): Promise<ResultadoDaRemessa> {
  const { data, error } = await supabase.from('op_remessas').insert([linha]).select('id');
  const id = data?.[0]?.id;
  if (error || !id) return { ok: false, frase: fraseDaRemessaNaoGravada({ numero, codigo: error?.code, erro: error ? explicarErroDoBanco(error) : null }) };
  return { ok: true, id };
}

/** O que sai da tela para cancelar a remessa (os valores da linha de `op_remessas` que a janela já tem). */
export type CancelamentoDeRemessa = {
  op: Opl; remessaId: string; numero: number | string; unidades: number | string; freteId: string | null | undefined; itens: ItemSerial[] | null | undefined; motivo: string; quem: QuemGrava;
};
export type ResultadoDoCancelamento = { ok: false; frase: string } | { ok: true; sobraram: ItemSerial[]; avisos: string[] };

/**
 * Cancelar uma remessa (fatia 5, 14/10/2026): cancela o frete dela se ainda não foi entregue, marca a remessa como cancelada (nada é apagado) e devolve as unidades — e os seriais — ao saldo da OP.
 * A ordem importa: o que impede o cancelamento (frete entregue, leitura ou gravação do frete que falham) é visto antes de a remessa ser tocada. Depois dela, o que falha vira aviso e não desfaz o cancelamento.
 */
export async function cancelarRemessaNoBanco(d: CancelamentoDeRemessa): Promise<ResultadoDoCancelamento> {
  const { op, remessaId, numero, unidades, freteId, itens, quem } = d;
  const motivo = String(d.motivo).trim();
  if (freteId) {
    const { data: fr, error: erroFr } = await supabase.from('pcp_fretes').select('id,status,observacoes').eq('id', freteId).maybeSingle();
    if (erroFr) return { ok: false, frase: 'Não consegui conferir o frete desta remessa: ' + explicarErroDoBanco(erroFr) };
    if (fr?.status === 'Entregue') return { ok: false, frase: `O frete da remessa ${numero} já foi entregue — não dá para cancelar a remessa.` };
    if (fr && fr.status !== 'Cancelado') {
      const { error: erroCf } = await supabase.from('pcp_fretes').update({ status: 'Cancelado', observacoes: [fr.observacoes, `Cancelado: remessa ${numero} cancelada no ${quem.setor} — ${motivo}`].filter(Boolean).join(' · ') }).eq('id', fr.id);
      if (erroCf) return { ok: false, frase: 'Não consegui cancelar o frete desta remessa: ' + explicarErroDoBanco(erroCf) + '\n\nNada foi cancelado.' };
    }
  }
  const { error: erroRm } = await supabase.from('op_remessas').update({ cancelada: true, cancelada_em: new Date().toISOString(), cancelada_por_nome: quem.usuario?.nome || null, motivo_cancelamento: motivo }).eq('id', remessaId);
  if (erroRm) return { ok: false, frase: 'Não foi possível cancelar a remessa: ' + explicarErroDoBanco(erroRm) };
  // os seriais da remessa voltam ao saldo (a OP deixa de listá-los como enviados)
  const sobraram = tirarSeriais(op.seriais_itens, itens || []);
  const avisos: string[] = [];
  const erroOp = await gravarDadosDaOp(op.id, { seriais_itens: sobraram, seriais_equipamentos: textoDosItensSeriais(sobraram) });
  if (erroOp) avisos.push(`A remessa foi cancelada, mas não consegui tirar os seriais dela da OP: ${erroOp}`);
  await registrarMovimentoDaOp({ op, setor: quem.setor, evento: `Remessa ${numero} cancelada (${unidades} unidade(s) voltam ao saldo) — ${motivo}`, usuario: quem.usuario });
  avisos.push(await gravarRecadoDaOp(op, `Remessa ${numero} cancelada (${unidades} unidade(s) voltam ao saldo): ${motivo}.`, quem));
  return { ok: true, sobraram, avisos: avisos.filter(Boolean) };
}
