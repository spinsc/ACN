// Leitura e gravação da conferência do "Liberar Fiscal" (pedido do Matheus Spinelli em 09/12/2026; regras em LiberarFiscal.ts e FreteCobrado.ts).
// Toda gravação confere a etapa da OP ("ok, 0 linhas" é falha: alguém mexeu antes) e o histórico da OP nunca leva valores em reais.
import { bancoGeral as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import { STATUS_AGUARDANDO_LIBERACAO_COMERCIAL } from './FluxoEntrega';
import { CAMPOS_DA_CONFERENCIA, ROTULO_DO_CAMPO, mudancasDaConferencia, type OpDaConferencia, type FormDaConferencia, type CampoDaConferencia } from './LiberarFiscal';
import { lerComposicaoDosValores, lerFretesDasOps, gravarValoresDoFaturamento } from './FreteCobradoDados';
import type { ComposicaoDoValor } from './FreteCobrado';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Database as BancoGeral } from './banco/tipos.geral';

export const STATUS_DEPOIS_DA_LIBERACAO = 'Aguarda Emissao NF';
export const STATUS_DEVOLVIDA_AO_COMERCIAL = 'Devolvida Comercial';

const COLUNAS = ['id', 'opl', 'status_geral', 'obs_devolucao', 'fluxo_entrega', 'tipo_projeto', 'itens_vendidos', 'quantidade', 'cliente_id', 'modelo', 'veiculo', 'chassi', 'placa',
  'frete_responsavel', 'numero_nf', 'numero_nf_servico', 'data_emissao_nf', 'excluida_em', 'seriais_equipamentos', ...CAMPOS_DA_CONFERENCIA].join(',');

export type LeituraDaConferencia = {
  ops: OpDaConferencia[];
  /** id da OP → composição do valor (vazio para quem não vê valores). */
  valores: Map<string, ComposicaoDoValor>;
  /** id da OP → fretes de saída (sem valores). */
  fretes: Map<string, { total: number; abertos: number; transportadoras: string[] }>;
  /** Frases do que não deu para ler (a tela avisa em vermelho; leitura recusada nunca vira "sem frete" nem "valor zero"). */
  falhas: string[];
};

/** Lê as OPs de novo (a lista da tela não traz todos os campos), os valores e os fretes. Leitura das OPs recusada lança erro. */
export async function lerConferencia(ids: string[], verValores: boolean): Promise<LeituraDaConferencia> {
  const { data, error } = await supabase.from('oples').select(COLUNAS).in('id', ids);
  if (error) throw new Error(explicarErroDoBanco(error));
  const ops = ((data || []) as unknown as OpDaConferencia[]).sort((a, b) => String(a.opl).localeCompare(String(b.opl), 'pt-BR', { numeric: true }));
  const falhas: string[] = [];
  const [valores, fretes] = await Promise.all([
    verValores ? lerComposicaoDosValores(ids) : Promise.resolve({ mapa: new Map<string, ComposicaoDoValor>(), erro: '' }),
    lerFretesDasOps(ids),
  ]);
  if (valores.erro) falhas.push(`os valores (${valores.erro})`);
  if (fretes.erro) falhas.push(`os fretes (${fretes.erro})`);
  return { ops, valores: valores.mapa, fretes: fretes.mapa, falhas };
}

export type CorrecaoDosValores = { venda: number; frete: number; somar: boolean; carimbo: string | null };

/**
 * Grava as correções de UMA OP: os campos mudados (na etapa que a tela leu) e, se vier, a correção dos valores pela função do banco (que também troca a resposta "somar o frete").
 * Devolve o erro em português ou ''.
 */
export async function salvarCorrecoes(op: OpDaConferencia, f: FormDaConferencia, valores: CorrecaoDosValores | null, usuario: UsuarioLogado): Promise<string> {
  const mudou = mudancasDaConferencia(op, f);
  // com a correção dos valores, quem troca a resposta "somar o frete" é a função do banco (ela recalcula o frete antes de aplicar o que a pessoa digitou)
  if (valores) delete mudou.somar_frete;
  const campos = Object.keys(mudou) as CampoDaConferencia[];
  if (campos.length) {
    const { data, error } = await supabase.from('oples').update(mudou as BancoGeral['public']['Tables']['oples']['Update']).eq('id', op.id).eq('status_geral', String(op.status_geral ?? '')).select('id');
    if (error) return `OP ${op.opl}: ${explicarErroDoBanco(error)}`;
    if (!data?.length) return `OP ${op.opl}: ela mudou de etapa enquanto a janela estava aberta. Feche e abra de novo.`;
    logChange({ module: 'comercial', entityType: 'oples', entityId: op.id, changeType: 'UPDATE',
      oldRow: Object.fromEntries(campos.map(c => [c, op[c] ?? null])), newRow: mudou, user: usuario });
    await supabase.from('logs_movimentacao_opl').insert([{
      opl_id: op.id, numero_opl: op.opl, setor: 'Comercial',
      evento: `Dados de faturamento conferidos no Liberar Fiscal: ${campos.map(c => ROTULO_DO_CAMPO[c]).join(', ')} corrigido(s).`.slice(0, 200),
      status_anterior: op.status_geral ?? null, status_novo: op.status_geral ?? null,
      usuario_nome: (usuario?.nome || null) as string, data_hora: new Date().toISOString(),
    }]);
  }
  if (valores) {
    const r = await gravarValoresDoFaturamento(op.id, valores.venda, valores.frete, valores.somar, valores.carimbo);
    if (r.erro) return `OP ${op.opl}: ${r.erro}`;
  }
  return '';
}

/** Libera UMA OP ao Fiscal, só se ela ainda está na liberação comercial (no reenvio, só se ainda está devolvida). `ok` = liberou; `aviso` = o erro (ou, liberada, o histórico que não gravou). */
export async function liberarAoFiscal(op: OpDaConferencia, usuario: UsuarioLogado, { reenvio = false }: { reenvio?: boolean } = {}): Promise<{ ok: boolean; aviso: string }> {
  const agora = new Date().toISOString();
  const de = reenvio ? STATUS_DEVOLVIDA_AO_COMERCIAL : STATUS_AGUARDANDO_LIBERACAO_COMERCIAL;
  const { data, error } = await supabase.from('oples').update({ status_geral: STATUS_DEPOIS_DA_LIBERACAO, data_liberacao_comercial: agora })
    .eq('id', op.id).eq('status_geral', de).select('id');
  if (error) return { ok: false, aviso: `OP ${op.opl}: ${explicarErroDoBanco(error)}` };
  if (!data?.length) return { ok: false, aviso: `OP ${op.opl}: ${reenvio ? 'não está mais devolvida ao Comercial' : 'não está mais aguardando a liberação comercial'} (alguém mexeu antes).` };
  const { error: erroLog } = await supabase.from('logs_movimentacao_opl').insert([{
    opl_id: op.id, numero_opl: op.opl, setor: 'Comercial',
    evento: reenvio ? 'OP reenviada para o Fiscal após correção do Comercial.' : 'OP liberada para emissão de NF pelo Fiscal, depois da conferência dos dados de faturamento.',
    status_anterior: de, status_novo: STATUS_DEPOIS_DA_LIBERACAO,
    usuario_nome: (usuario?.nome || null) as string, data_hora: agora,
  }]);
  if (erroLog) return { ok: true, aviso: `OP ${op.opl}: liberada, mas o registro no histórico não foi gravado (${erroLog.message}).` };
  return { ok: true, aviso: '' };
}
