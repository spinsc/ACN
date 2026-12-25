// Reenviar ao setor que devolveu a OP que o Comercial acabou de corrigir (PLANO_COMERCIAL 0/5.2/6.1). Um só lugar grava: a lista de OPs, a janela "Editar a OP" e a janela da OP chamam aqui.
// Ao Fiscal a OP NÃO volta por aqui: quem chama abre a conferência do "Liberar Fiscal" (que corrige, libera e avisa o Fiscal por e-mail).
import { bancoCrm as supabase } from './banco';
import type { Database } from './banco/tipos.crm';
import { logChange } from './AuditSystem';
import { avisarPcpDoReenvio, avisarPcpDoReenvioDoLote } from './DevolucaoAviso';
import { camposQueFaltam, listaEmTexto } from './OpObrigatorios';
import { barradaPorPausa } from './PausaDaOp';
import { confirmar } from './Feedback';
import { explicarErroDoBanco } from './ErroDoBanco';
import { COLUNAS_DO_REENVIO, destinoDaDevolucao, motivoDaDevolucao, perguntaDoReenvio, perguntaDoReenvioDoLote } from './ReenvioRegras';
import type { DevolucaoDaOp, OpDoReenvio, ProntaDoLote } from './ReenvioRegras';
import type { UsuarioLogado } from './UsuarioLogado';

/** Quem devolveu cada OP (a linha mais recente do histórico). `erro` = não leu; NUNCA vale como "ninguém devolveu" (o reenvio iria para o lugar errado). */
export async function lerDevolucoes(ids: string[]): Promise<{ porOp: Record<string, DevolucaoDaOp> | null; erro: string }> {
  if (!ids.length) return { porOp: {}, erro: '' };
  const { data, error } = await supabase.from('logs_movimentacao_opl').select('opl_id,setor,usuario_nome,data_hora')
    .in('opl_id', ids).eq('status_novo', 'Devolvida Comercial').order('data_hora', { ascending: false });
  if (error) return { porOp: null, erro: explicarErroDoBanco(error) };
  const porOp: Record<string, DevolucaoDaOp> = {};
  (data || []).forEach((l) => { if (l.opl_id && !porOp[l.opl_id]) porOp[l.opl_id] = l as DevolucaoDaOp; });
  return { porOp, erro: '' };
}

/** O que ainda falta para a OP poder seguir (lido do banco agora). */
export async function faltasDoReenvio(id: string): Promise<{ faltam: string[]; erro: string }> {
  const { data, error } = await supabase.from('oples').select(COLUNAS_DO_REENVIO).eq('id', id).maybeSingle();
  if (error || !data) return { faltam: [], erro: error ? explicarErroDoBanco(error) : 'OP não encontrada' };
  return { faltam: await camposQueFaltam(data), erro: '' };
}

async function gravar(op: OpDoReenvio, status: string, setor: string, usuario: UsuarioLogado, para: string): Promise<{ erro: string; mudou: boolean; aviso: string }> {
  const agora = new Date().toISOString();
  const novo: Database['public']['Tables']['oples']['Update'] = { status_geral: status };
  if (setor === 'PCP') novo.data_chegada_pcp = agora;   // o relógio do PCP recomeça quando a OP volta para ele
  // O .eq('status_geral', ...) vai junto: se outra pessoa já moveu a OP, não sobrescreve.
  const { data: mudou, error } = await supabase.from('oples').update(novo).eq('id', op.id).eq('status_geral', 'Devolvida Comercial').select('id');
  if (error) return { erro: explicarErroDoBanco(error), mudou: false, aviso: '' };
  if (!mudou?.length) return { erro: '', mudou: false, aviso: '' };
  const { error: errLog } = await supabase.from('logs_movimentacao_opl').insert([{
    opl_id: op.id, numero_opl: op.opl as string, setor: 'Comercial', evento: `OP reenviada para ${para} após correção do Comercial.`,
    status_anterior: 'Devolvida Comercial', status_novo: status, usuario_nome: (usuario?.nome || null) as string, data_hora: agora,
  }]);
  logChange({ module: 'comercial', entityType: 'oples', entityId: op.id, changeType: 'UPDATE', oldRow: { status_geral: op.status_geral }, newRow: novo, user: usuario });
  return { erro: '', mudou: true, aviso: errLog ? `o registro no histórico não foi gravado (${explicarErroDoBanco(errLog)})` : '' };
}

export type ResultadoDoReenvio =
  | { tipo: 'fiscal' }
  | { tipo: 'faltando'; para: string; faltam: string[] }
  | { tipo: 'desistiu' }
  | { tipo: 'mudou' }
  | { tipo: 'erro'; frase: string }
  | { tipo: 'feito'; para: string; avisos: string[] };

/** Uma OP. `perguntar: false` quando quem chama já confirmou (o botão "Salvar e reenviar"). */
export async function reenviarDevolvida({ op, devolucao, usuario, perguntar = true }: { op: OpDoReenvio; devolucao: DevolucaoDaOp | null | undefined; usuario: UsuarioLogado; perguntar?: boolean }): Promise<ResultadoDoReenvio> {
  const d = destinoDaDevolucao(op, devolucao);
  if (d.setor === 'Fiscal') return { tipo: 'fiscal' };
  if (await barradaPorPausa([op])) return { tipo: 'desistiu' };
  // R1 (13/10/2026): para o PCP e o Telecom a OP só segue com os campos obrigatórios preenchidos, lidos do banco agora
  const { faltam, erro } = await faltasDoReenvio(op.id);
  if (erro) return { tipo: 'erro', frase: `Não deu para conferir os dados da OP ${op.opl} antes de reenviar: ${erro}` };
  if (faltam.length) return { tipo: 'faltando', para: d.para, faltam };
  if (perguntar && !await confirmar(perguntaDoReenvio(op, d))) return { tipo: 'desistiu' };
  const r = await gravar(op, d.status, d.setor, usuario, d.para);
  if (r.erro) return { tipo: 'erro', frase: r.erro };
  if (!r.mudou) return { tipo: 'mudou' };
  const avisos = r.aviso ? [r.aviso] : [];
  // 4.3 (D8): quando foi o PCP quem devolveu, ele é avisado da volta
  if (d.setor === 'PCP' && devolucao?.setor === 'PCP') {
    const falhou = await avisarPcpDoReenvio({ op, motivo: motivoDaDevolucao(op), usuario });
    if (falhou) avisos.push(`o PCP não foi avisado (${falhou})`);
  }
  return { tipo: 'feito', para: d.para, avisos };
}

export type ResultadoDoLote<T extends OpDoReenvio> = {
  feitas: number; deFora: string[]; falhas: string[]; aoFiscal: T[];
  /** a pessoa disse não na pergunta, ou a conferência não pôde ser lida (a frase vai em `erro`) */
  parou: boolean; erro: string;
};

/** As devolvidas de um lote de uma vez: uma pergunta, um aviso só ao PCP. As do Fiscal voltam em `aoFiscal` para quem chama abrir a conferência. */
export async function reenviarDevolvidasDoLote<T extends OpDoReenvio>({ ops, devolucoes, usuario, perguntar = true }: {
  ops: T[]; devolucoes: Record<string, DevolucaoDaOp>; usuario: UsuarioLogado; perguntar?: boolean;
}): Promise<ResultadoDoLote<T>> {
  const vazio: ResultadoDoLote<T> = { feitas: 0, deFora: [], falhas: [], aoFiscal: [], parou: false, erro: '' };
  if (!ops.length) return vazio;
  // lidas do banco agora: pausa e cancelamento pedido barram o reenvio (a mesma conta do barradaPorPausa), e os campos obrigatórios também
  const { data: frescas, error } = await supabase.from('oples').select(COLUNAS_DO_REENVIO).in('id', ops.map(o => o.id));
  if (error || !frescas) return { ...vazio, parou: true, erro: `Não deu para conferir os dados das OPs antes de reenviar: ${error ? explicarErroDoBanco(error) : 'nada foi lido'}` };
  const deFora: string[] = [];
  const livres: T[] = [];
  for (const o of ops) {
    const f = frescas.find(r => r.id === o.id);
    if (!f) deFora.push(`${o.opl}: não encontrada`);
    else if (f.pausa_comercial_em) deFora.push(`${o.opl}: pausada`);
    else if (f.cancel_pedido_em) deFora.push(`${o.opl}: cancelamento pedido`);
    else livres.push(o);
  }
  const comDestino = livres.map(o => ({ o, d: destinoDaDevolucao(o, devolucoes[o.id]) }));
  const aoFiscal = comDestino.filter(x => x.d.setor === 'Fiscal').map(x => x.o);
  const prontas: ProntaDoLote<T>[] = [];
  for (const x of comDestino.filter(y => y.d.setor !== 'Fiscal')) {
    const fresca = frescas.find(r => r.id === x.o.id)!;
    const faltam = await camposQueFaltam(fresca);
    if (faltam.length) deFora.push(`${x.o.opl}: falta ${listaEmTexto(faltam)}`); else prontas.push(x);
  }
  if (!prontas.length) return { ...vazio, deFora, aoFiscal };
  if (perguntar && !await confirmar(perguntaDoReenvioDoLote({ prontas, deFora, aoFiscal: aoFiscal.length }))) return { ...vazio, deFora, parou: true };
  const falhas: string[] = [];
  const feitas: ProntaDoLote<T>[] = [];
  for (const x of prontas) {
    const r = await gravar(x.o, x.d.status, x.d.setor, usuario, x.d.para);
    if (r.erro) { falhas.push(`${x.o.opl}: ${r.erro}`); continue; }
    if (!r.mudou) { falhas.push(`${x.o.opl}: já tinha mudado de situação`); continue; }
    if (r.aviso) falhas.push(`${x.o.opl}: reenviada, mas ${r.aviso}`);
    feitas.push(x);
  }
  const aoPcp = feitas.filter(x => x.d.setor === 'PCP' && devolucoes[x.o.id]?.setor === 'PCP');
  const falhouAviso = await avisarPcpDoReenvioDoLote({ lista: aoPcp.map(x => ({ op: x.o, motivo: motivoDaDevolucao(x.o) })), usuario });
  if (falhouAviso) falhas.push(`O PCP não foi avisado: ${falhouAviso}`);
  return { feitas: feitas.length, deFora, falhas, aoFiscal, parou: false, erro: '' };
}
