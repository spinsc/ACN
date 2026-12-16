// Leitura do filtro "Acompanhando" da triagem do PCP (item 1.8, 16/12/2026): as liberadas e ainda não iniciadas. A lista só é baixada com o filtro aberto; o número é uma contagem leve.
import { bancoPcp as supabase } from './banco';
import { ETAPAS_LIBERADAS_SEM_INICIO } from './PcpAbas';
import { lerPaginado } from './LerPaginado';
import { explicarErroDoBanco } from './ErroDoBanco';
import type { Opl } from './OpTipo';

const COLUNAS = 'id,opl,cliente_nome,status_geral,data_liberacao_pcp,data_prevista_entrega,veiculo_chegou_em,data_chegada_veiculo,tipo_projeto,fluxo_entrega,quantidade,modelo,chassi,placa,veiculo_id';

/** Quantas liberadas esperam alguém começar (contagem sem baixar as linhas); `null` = não deu para contar. */
export async function contarLiberadasSemInicio(): Promise<number | null> {
  const { count, error } = await supabase.from('oples').select('id', { count: 'exact', head: true }).in('status_geral', [...ETAPAS_LIBERADAS_SEM_INICIO]).not('data_liberacao_pcp', 'is', null);
  return error ? null : count ?? 0;
}

/** Leitura recusada devolve `erro`, nunca "nenhuma". */
export async function lerLiberadasSemInicio(): Promise<{ linhas: Opl[]; erro: string }> {
  try {
    const linhas = await lerPaginado<Opl>(() => supabase.from('oples').select(COLUNAS).in('status_geral', [...ETAPAS_LIBERADAS_SEM_INICIO]).not('data_liberacao_pcp', 'is', null).order('id') as never);
    return { linhas, erro: '' };
  } catch (e: unknown) {
    return { linhas: [], erro: explicarErroDoBanco(e) };
  }
}
