// Leitura e marcação do roteiro de uma OP. Os itens são os MESMOS da estrutura de instalação (nome achado no cadastro, "Sem estrutura" fora, incluídos somados); na OP mista cada setor vê a sua
// parte. Gravar é só pela função roteiro_marcar; leitura recusada vira erro, nunca "sem roteiro".
import { bancoEngenharia as supabase } from './banco';
import { completarItensPeloNome, itensConjunto, itensInclusos, linhasParaEstrutura } from './ConfigEstrutura';
import { explicarErroDoBanco } from './ErroDoBanco';
import { lerPaginado } from './LerPaginado';
import { lerMateriais, type EtapaDoRoteiro } from './RoteiroMontagem';
import { avisoDaConclusao, linhasDoRoteiroNoSetor, montarRoteiroDaOp, textoDoRoteiroNoHistorico, type LinhaDoRoteiro, type MarcaDoRoteiro } from './RoteiroDaOp';
import type { Opl } from './OpTipo';

export type BaseDoRoteiroDaOp = { linhas: LinhaDoRoteiro[]; etapas: EtapaDoRoteiro[] };
const mensagem = (e: unknown) => (e instanceof Error ? e.message : String(e));

export async function lerMarcasDoRoteiro(oplId: string): Promise<{ marcas: MarcaDoRoteiro[]; erro: string }> {
  const { data, error } = await supabase.rpc('roteiro_marcas_da_op', { p_opl: oplId });
  if (error) return { marcas: [], erro: explicarErroDoBanco(error) };
  if (!Array.isArray(data)) return { marcas: [], erro: 'O banco não respondeu o que era esperado.' };
  return { marcas: (data as MarcaDoRoteiro[]).filter(m => m && typeof m.etapa_id === 'string'), erro: '' };
}

/** `setor` = 'Telecom' na instalação do Telecom; qualquer outro = Adaptação. OP sem veículo do catálogo não tem roteiro (base nula). O roteiro do carro é lido PRIMEIRO: carro sem nenhuma etapa custa
 *  uma consulta só (concluir em lote passa por aqui uma vez por OP). */
export async function lerBaseDoRoteiroDaOp(op: Opl, setor: string): Promise<{ base: BaseDoRoteiroDaOp | null; erro: string }> {
  if (!op?.veiculo_id) return { base: null, erro: '' };
  try {
    const doCarro = await lerPaginado(() => supabase.from('roteiro_etapas').select('id,veiculo_id,item_id,ordem,texto,foto,materiais,tempo_min,atualizado_em')
      .eq('veiculo_id', op.veiculo_id as string).is('removida_em', null).order('id')) as unknown as (Omit<EtapaDoRoteiro, 'materiais'> & { materiais: unknown })[];
    if (!doCarro.length) return { base: { linhas: [], etapas: [] }, erro: '' };
    const vendidos = await completarItensPeloNome(op.itens_vendidos || []);
    const conj = await itensConjunto();
    let linhas = linhasDoRoteiroNoSetor(linhasParaEstrutura(vendidos, conj.map(c => c.id)), op, setor);
    linhas = [...linhas, ...(await itensInclusos(linhas))];
    const ids = new Set(linhas.map(l => l?.item_id).filter(Boolean).map(String));
    const etapas = doCarro.filter(l => ids.has(l.item_id)).map(l => ({ ...l, materiais: lerMateriais(l.materiais), tempo_min: l.tempo_min == null ? null : Number(l.tempo_min) }));
    return { base: { linhas, etapas }, erro: '' };
  } catch (e: unknown) { return { base: null, erro: mensagem(e) }; }
}

/** O que dizer antes de concluir e o que escrever no histórico. Falha na leitura avisa e não trava (D2). */
export async function situacaoDoRoteiro(op: Opl, setor: string): Promise<{ aviso: string; historico: string }> {
  const b = await lerBaseDoRoteiroDaOp(op, setor);
  if (!b.base && !b.erro) return { aviso: '', historico: '' };
  const m = b.base && b.base.etapas.length ? await lerMarcasDoRoteiro(String(op.id)) : { marcas: [], erro: '' };
  if (b.erro || m.erro) return { aviso: `Não foi possível conferir o roteiro de montagem (${b.erro || m.erro}).`, historico: 'Roteiro: não conferido.' };
  const r = montarRoteiroDaOp(b.base!.linhas, b.base!.etapas, m.marcas);
  return { aviso: avisoDaConclusao(r), historico: textoDoRoteiroNoHistorico(r) };
}

export async function marcarEtapaDoRoteiro(oplId: string, etapaId: string, marcar: boolean): Promise<{ erro: string; reler?: boolean }> {
  const { data, error } = await supabase.rpc('roteiro_marcar', { p: { opl_id: oplId, etapa_id: etapaId, marcar } });
  if (error) {
    const nosso = /^RM\d{3}$/.test(String(error.code || ''));
    return { erro: nosso ? error.message : explicarErroDoBanco(error), reler: ['RM003', 'RM023'].includes(String(error.code)) };
  }
  if ((data as { ok?: unknown } | null)?.ok !== true) return { erro: 'O banco não confirmou a marcação. Leia de novo.', reler: true };
  return { erro: '' };
}
