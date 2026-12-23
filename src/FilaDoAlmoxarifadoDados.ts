// As leituras da fila do Almoxarifado e do Telecom (plano do Almoxarifado, 6.7, oitava parte, 18/12/2026): a fila (só baixa o que mudou), o tempo do kit, as pendências sanadas que já
// saíram da fila, as que esperam o "Recebi" e as baixas de estoque por refazer. Antes eram trechos dentro de AlmoxarifadoTab.tsx; as consultas são as mesmas.
// Sem estado e sem tela: quem guarda, ordena no tempo e mostra é o gancho useFilaDoAlmoxarifado.ts. Toda leitura recusada volta como `erro`, nunca como lista vazia.
import { bancoAlmoxarifado as supabase } from './banco';
import { desdeDoIndicadorDoAlmox, medianaDosKits } from './AlmoxFila';
import { baixaPendenteDaOp } from './AlmoxarifadoSeguro';
import { explicarErroDoBanco } from './ErroDoBanco';
import { atualizarGuardadas, idsQueMudaram, montarFila, type Guardadas } from './FilaLeve';
import { ETAPAS_SEM_KIT, foiAvisado, MARCA_DO_PCP, PENDENCIAS_DO_KIT } from './PendenciaSanadaPeloPcp';
import { STATUS_DE_SEPARACAO, setoresDaSeparacao } from './SeparacaoEnvio';
import type { Opl } from './OpTipo';

export type OpsLidas = { erro: string; ops: Opl[] };

/**
 * A fila (Almoxarifado 6.1, 14/12/2026): pergunta ao banco a impressão digital de cada OP e baixa só as que mudaram; o que já veio fica em `guardadas` (uma referência, porque duas
 * leituras podem correr ao mesmo tempo). Se a função do banco não responder, lê a fila inteira como antes. 'Aguardando Embalagem' = OP que já foi produzida e voltou só para ser
 * pesada, medida e embalada (ver FluxoEntrega.ts).
 */
export async function lerFilaDoSetor(guardadas: { current: Guardadas<Opl> }): Promise<{ linhas: Opl[]; erro: string }> {
  const { data: marcas, error: erroMarcas } = await supabase.rpc('almox_fila_marcas', { p_status: [...STATUS_DE_SEPARACAO] });
  if (erroMarcas || !marcas) {
    guardadas.current = new Map();
    const { data, error } = await supabase.from('oples').select('*').in('status_geral', STATUS_DE_SEPARACAO).order('data_entrada', { ascending: false });
    return { linhas: (data || []) as Opl[], erro: error ? error.message : '' };
  }
  const ids = idsQueMudaram(marcas, guardadas.current);
  let baixadas: Opl[] = [];
  if (ids.length) {
    const { data, error } = await supabase.from('oples').select('*').in('id', ids);
    if (error) return { linhas: [], erro: error.message };
    baixadas = (data || []) as Opl[];
  }
  guardadas.current = atualizarGuardadas(marcas, guardadas.current, baixadas);
  return { linhas: montarFila(guardadas.current, STATUS_DE_SEPARACAO), erro: '' };
}

/** Item 3.4: metade dos kits dos últimos 30 dias fechou em até tantas horas úteis (o banco anota o tempo de cada um). Leitura que falha devolve nulo (o painel mostra "—"). */
export async function lerTempoDoKit(): Promise<ReturnType<typeof medianaDosKits> | null> {
  const { data, error } = await supabase.from('oples').select('tempo_almoxarifado_horas').gte('data_recebimento_almox', desdeDoIndicadorDoAlmox()).not('tempo_almoxarifado_horas', 'is', null).limit(1000);
  if (error) return null;
  return medianaDosKits(data || []);
}

/** 14/12/2026: o PCP avisou que a pendência foi sanada, mas a OP já saiu da fila (está na produção ou adiante): o kit ainda precisa ser conferido para o estoque baixar. */
export async function lerSanadasForaDaFila(setor: string): Promise<OpsLidas> {
  const { data, error } = await supabase.from('oples').select('*')
    .in('status_almox', PENDENCIAS_DO_KIT).like('obs_almox', MARCA_DO_PCP + '%')
    .not('status_geral', 'in', '(' + [...STATUS_DE_SEPARACAO, ...ETAPAS_SEM_KIT].map(s => '"' + s + '"').join(',') + ')');
  if (error) return { erro: explicarErroDoBanco(error), ops: [] };
  return { erro: '', ops: ((data || []) as Opl[]).filter(o => foiAvisado(o) && (setoresDaSeparacao(o) as string[]).includes(setor)) };
}

/** As OPs vivas que têm pendência no índice: quem decide se ainda há o que receber é a regra de `OpPendencias` (o gancho filtra). */
export async function lerOpsComPendencia(ids: string[]): Promise<OpsLidas> {
  const { data, error } = await supabase.from('oples')
    .select('id,opl,cliente_nome,modelo,status_geral,pendencias_kit')
    .in('id', ids)
    .not('status_geral', 'in', '("Faturado","Faturado e Disponivel para Entrega","Cancelado")');
  if (error) return { erro: error.message, ops: [] };
  return { erro: '', ops: (data || []) as unknown as Opl[] };
}

/** Onda 0, item 0.6: OPs cujo kit fechou com a baixa do estoque falhando (a marca fica em kit_conferencia.baixa_pendente). A tabela é pequena; a consulta roda junto da fila. */
export async function lerBaixasPendentes(): Promise<OpsLidas> {
  const { data, error } = await supabase.from('oples').select('id,opl,cliente_nome,status_geral,kit_conferencia')
    .not('kit_conferencia->baixa_pendente', 'is', null)
    .not('status_geral', 'in', '("Faturado","Faturado e Disponivel para Entrega","Cancelado")');
  if (error) return { erro: explicarErroDoBanco(error), ops: [] };
  return { erro: '', ops: ((data || []) as unknown as Opl[]).filter(o => baixaPendenteDaOp(o)) };
}
