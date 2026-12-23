// As leituras da tela do PCP, num lugar só (PLANO_PCP 7.3, 23/12/2026; mesmo desenho do `FilaDoAlmoxarifadoDados.ts`): a triagem pela impressão digital, a falta, a Serralheria, as reposições,
// as OPs esperando o Comercial, a contagem das liberadas e as devoluções. Aqui só LÊ e devolve cada resposta como veio: quem decide o que mostrar (e descarta a resposta velha) é a tela.
// Leitura recusada vem em `error` de cada bloco: nunca vale como "nenhuma OP" (regra do projeto; a tela troca só o bloco que leu).
import { bancoPcp as supabase, bancoDemandas } from './banco';
import { idsQueMudaram, atualizarGuardadas, montarFila, type Guardadas } from './FilaLeve';
import { ETAPAS_DA_TRIAGEM } from './PcpSeguro';
import { lerAguardandoComercial } from './AguardandoComercial';
import { contarLiberadasSemInicio } from './PcpAcompanhandoDados';
import type { Opl } from './OpTipo';

/** Os blocos de baixo só trazem OP viva (a entregue ou cancelada que ficou com a marca antiga não volta à tela). */
export const OP_ENCERRADA = '("Faturado","Faturado e Disponivel para Entrega","Cancelado")';

/** As OPs da triagem chegam pela impressão digital (a mesma função da fila do Almoxarifado): só as novas ou mudadas são baixadas inteiras. Sem a função, lê tudo como antes. */
export async function lerTriagem(guardada: { current: Guardadas<Opl> }): Promise<{ linhas: Opl[]; erro: unknown }> {
  const { data: marcas, error: erroMarcas } = await supabase.rpc('almox_fila_marcas', { p_status: [...ETAPAS_DA_TRIAGEM] });
  if (erroMarcas || !marcas) {
    guardada.current = new Map();
    const { data, error } = await supabase.from('oples').select('*').in('status_geral', [...ETAPAS_DA_TRIAGEM]).order('data_entrada', { ascending: false });
    return { linhas: (data || []) as Opl[], erro: error };
  }
  const ids = idsQueMudaram(marcas, guardada.current);
  let baixadas: Opl[] = [];
  if (ids.length) {
    const { data, error } = await supabase.from('oples').select('*').in('id', ids);
    if (error) return { linhas: [], erro: error };
    baixadas = (data || []) as Opl[];
  }
  guardada.current = atualizarGuardadas(marcas, guardada.current, baixadas);
  return { linhas: montarFila(guardada.current, ETAPAS_DA_TRIAGEM), erro: null };
}

/** Tudo que um ciclo da tela lê, na mesma ordem e com as mesmas consultas de sempre. */
export async function lerFilaDoPcp(guardada: { current: Guardadas<Opl> }) {
  const [triagem, faltaRes, serralheriaRes, solicRes, comercialRes, liberadas] = await Promise.all([
    lerTriagem(guardada),
    supabase.from('oples').select('id,opl,chassi,modelo,placa,tipo_projeto,status_geral,status_almox,obs_almox,responsavel_almox,data_kiting,fluxo_entrega,quantidade')
      .in('status_almox', ['Falta de Material', 'Liberado com Pendencia']).not('status_geral', 'in', OP_ENCERRADA),
    supabase.from('oples').select('id,opl,chassi,modelo,cliente_nome,status_geral,serralheria_status,fluxo_entrega,quantidade,tipo_projeto,itens_vendidos,envio_partes')
      .in('serralheria_status', ['Pendente', 'Concluido']).not('status_geral', 'in', OP_ENCERRADA).order('data_entrada', { ascending: false }),
    supabase.from('almoxarifado_solicitacoes_reposicao').select('*')
      .eq('status', 'Aguardando Liberação PCP').order('criado_em', { ascending: false }),
    lerAguardandoComercial(),
    contarLiberadasSemInicio(),
  ]);
  // 1.8: a marca da Serralheria serve a duas trilhas; aqui só a da liberação parcial (a que tem demanda), senão o "Sanar" do PCP mexeria na trilha da Produção
  const comSerralheria = (serralheriaRes.data || []).map(o => String(o.opl));
  const parcialRes = comSerralheria.length
    ? await bancoDemandas.from('demandas_setoriais').select('numero_opl').eq('tipo_solicitacao', 'liberacao_parcial_bom').in('numero_opl', comSerralheria)
    : { data: [], error: null };
  // as devoluções só das OPs que estão na triagem (antes vinham todas, para sempre)
  const idsDaTriagem = triagem.linhas.map(o => String(o.id));
  const devolRes = idsDaTriagem.length
    ? await supabase.from('op_devolucoes').select('opl_id,opl,origem,destino,categoria,motivo,criado_em,criado_por_nome').eq('destino', 'pcp').in('opl_id', idsDaTriagem).order('criado_em', { ascending: false }).limit(2000)
    : { data: [], error: null };
  return { triagem, faltaRes, serralheriaRes, solicRes, comercialRes, liberadas, parcialRes, devolRes };
}
