// Leitura e gravação da conferência do "Liberar Fiscal" (pedido do Matheus Spinelli em 09/12/2026; regras em LiberarFiscal.ts e FreteCobrado.ts).
// Toda gravação confere a etapa da OP ("ok, 0 linhas" é falha: alguém mexeu antes) e o histórico da OP nunca leva valores em reais.
import { bancoGeral as supabase, bancoOp } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import { STATUS_AGUARDANDO_LIBERACAO_COMERCIAL } from './FluxoEntrega';
import { CAMPOS_DA_CONFERENCIA, ROTULO_DO_CAMPO, mudancasDaConferencia, type OpDaConferencia, type FormDaConferencia, type CampoDaConferencia } from './LiberarFiscal';
import { lerComposicaoDosValores, lerFretesDasOps, gravarValoresDoFaturamento } from './FreteCobradoDados';
import type { ComposicaoDoValor } from './FreteCobrado';
import { outrasDaVenda, clienteParaGravar, type OpIrma } from './LiberarFiscalVenda';
import { chaveDaVenda } from './VendasEsperando';
import { soDigitos, documentoValido } from './FiscalRegras';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Database as BancoGeral } from './banco/tipos.geral';

export const STATUS_DEPOIS_DA_LIBERACAO = 'Aguarda Emissao NF';
export const STATUS_DEVOLVIDA_AO_COMERCIAL = 'Devolvida Comercial';

const COLUNAS = ['id', 'opl', 'status_geral', 'obs_devolucao', 'fluxo_entrega', 'tipo_projeto', 'itens_vendidos', 'quantidade', 'crm_oportunidade_id', 'modelo', 'veiculo', 'chassi', 'placa',
  'frete_responsavel', 'numero_nf', 'numero_nf_servico', 'data_emissao_nf', 'excluida_em', 'seriais_equipamentos', ...CAMPOS_DA_CONFERENCIA].join(',');

export type LeituraDaConferencia = {
  ops: OpDaConferencia[];
  /** id da OP → composição do valor (vazio para quem não vê valores). */
  valores: Map<string, ComposicaoDoValor>;
  /** id da OP → fretes de saída (sem valores). */
  fretes: Map<string, { total: number; abertos: number; transportadoras: string[] }>;
  /** As outras OPs das mesmas vendas (para "usar em todas"). */
  irmas: OpIrma[];
  /** id do cliente do cadastro → CPF/CNPJ (só das OPs ligadas e sem documento). */
  documentos: Map<string, string>;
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
  const irmas = await lerIrmas(ops);
  if (irmas.erro) falhas.push(`as outras OPs da venda (${irmas.erro})`);
  const documentos = new Map<string, string>();
  const semDoc = [...new Set(ops.filter(o => o.cliente_id && !soDigitos(o.cliente_documento as string)).map(o => String(o.cliente_id)))];
  if (semDoc.length) {
    const { data: clientes, error: erroCli } = await bancoOp.from('clientes').select('id,documento').in('id', semDoc);
    if (erroCli) falhas.push(`o CPF/CNPJ do cadastro (${erroCli.message})`);
    else (clientes || []).forEach(c => { const d = soDigitos(c.documento); if (d) documentos.set(String(c.id), d); });
  }
  return { ops, valores: valores.mapa, fretes: fretes.mapa, falhas, irmas: irmas.lista, documentos };
}

const COLUNAS_DA_IRMA = 'id,opl,status_geral,crm_oportunidade_id,numero_nf,numero_nf_servico,data_emissao_nf,excluida_em,cliente_id,cliente_nome,cliente_documento,razao_social_faturamento,cnpj_faturamento';
/** As OPs das mesmas vendas (mesmo card ou mesmo número sem /NN). Duas leituras, para não montar filtro com vírgula. */
async function lerIrmas(ops: OpDaConferencia[]): Promise<{ lista: OpIrma[]; erro: string }> {
  const cards = [...new Set(ops.map(o => String(o.crm_oportunidade_id || '')).filter(Boolean))];
  const numeros = [...new Set(ops.map(o => chaveDaVenda({ opl: o.opl })).filter(n => /^[A-Za-z0-9.-]+$/.test(n)))];
  const respostas = await Promise.all([
    cards.length ? supabase.from('oples').select(COLUNAS_DA_IRMA).in('crm_oportunidade_id', cards).neq('status_geral', 'Cancelado') : null,
    numeros.length ? supabase.from('oples').select(COLUNAS_DA_IRMA).or(numeros.map(n => `opl.eq.${n},opl.like.${n}/*`).join(',')).neq('status_geral', 'Cancelado') : null,
  ]);
  const erro = respostas.find(r => r?.error)?.error?.message || '';
  if (erro) return { lista: [], erro };
  const porId = new Map<string, OpIrma>();
  for (const r of respostas) for (const o of (r?.data || []) as unknown as OpIrma[]) porId.set(o.id, o);
  return { lista: [...porId.values()], erro: '' };
}

/**
 * Leva o cliente e o CPF/CNPJ escolhidos numa OP às outras OPs da venda que ainda não têm nota (decisão do Matheus, 24/12/2026).
 * A gravação recusa quem ganhou nota enquanto a janela estava aberta; o que não gravou é dito. Devolve '' ou a frase do que faltou.
 */
export async function gravarClienteNaVenda(origem: OpDaConferencia, f: FormDaConferencia, irmas: OpIrma[], usuario: UsuarioLogado, naJanela: ReadonlySet<string>): Promise<string> {
  const alvos = outrasDaVenda(origem as unknown as OpIrma, irmas).filter(o => !naJanela.has(o.id));
  if (!alvos.length) return '';
  const campos = clienteParaGravar(f);
  const { data, error } = await supabase.from('oples').update(campos as BancoGeral['public']['Tables']['oples']['Update'])
    .in('id', alvos.map(o => o.id)).is('numero_nf', null).is('numero_nf_servico', null).is('excluida_em', null).select('id,opl');
  if (error) return `Venda da OP ${origem.opl}: o cliente não foi levado às outras OPs (${explicarErroDoBanco(error)}).`;
  const gravadas = data || [];
  const agora = new Date().toISOString();
  if (campos.cliente_id && gravadas.length) {   // o gatilho do nome desfaz a ligação de quem já era este cliente com outro nome escrito
    const { error: erroLigar } = await supabase.from('oples').update({ cliente_id: campos.cliente_id }).in('id', gravadas.map(o => String(o.id))).select('id');
    if (erroLigar) return `Venda da OP ${origem.opl}: o cliente foi levado às outras OPs, mas a ligação com o cadastro não (${explicarErroDoBanco(erroLigar)}).`;
  }
  for (const o of gravadas) {
    const antes = (alvos.find(a => a.id === String(o.id)) || {}) as Record<string, unknown>;
    logChange({ module: 'comercial', entityType: 'oples', entityId: String(o.id), changeType: 'UPDATE', oldRow: Object.fromEntries(Object.keys(campos).map(k => [k, antes[k] ?? null])), newRow: campos, user: usuario });
  }
  if (gravadas.length) {
    const { error: erroLog } = await supabase.from('logs_movimentacao_opl').insert(gravadas.map(o => ({
      opl_id: String(o.id), numero_opl: String(o.opl), setor: 'Comercial', evento: `Cliente e CPF/CNPJ da venda copiados da OP ${origem.opl} (Liberar Fiscal).`,
      usuario_nome: (usuario?.nome || null) as string, data_hora: agora,
    })));
    if (erroLog) return `Venda da OP ${origem.opl}: o cliente foi levado às outras OPs, mas o histórico delas não gravou (${erroLog.message}).`;
  }
  return gravadas.length < alvos.length ? `Venda da OP ${origem.opl}: ${alvos.length - gravadas.length} OP(s) não receberam o cliente (ganharam nota ou mudaram enquanto a janela estava aberta).` : '';
}

/** Completa o CPF/CNPJ no cadastro do cliente, só se ele está vazio e o número foi digitado nesta janela. A falha não desfaz nada, mas é dita. */
export async function completarDocumentoNoCadastro(clienteId: string, documento: string, usuario: UsuarioLogado): Promise<string> {
  const doc = soDigitos(documento);
  if (!clienteId || !documentoValido(doc)) return '';
  const { data, error } = await bancoOp.from('clientes').update({ documento: doc }).eq('id', clienteId).or('documento.is.null,documento.eq.').select('id');
  if (error) return `O CPF/CNPJ não foi completado no cadastro do cliente (${error.message}).`;
  if (data?.length) logChange({ module: 'comercial', entityType: 'clientes', entityId: clienteId, changeType: 'UPDATE', oldRow: { documento: null }, newRow: { documento: doc }, user: usuario });
  return '';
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
    // o banco desfaz a ligação quando o nome muda e o cliente é o mesmo (gatilho oples_cliente_id_acompanha_o_nome): regrava só a ligação
    if ('cliente_nome' in mudou && !('cliente_id' in mudou) && f.cliente_id) {
      const { data: ligou, error: erroLigar } = await supabase.from('oples').update({ cliente_id: f.cliente_id }).eq('id', op.id).select('id');
      if (erroLigar || !ligou?.length) return `OP ${op.opl}: os dados foram salvos, mas a ligação com o cadastro não (${erroLigar ? explicarErroDoBanco(erroLigar) : 'a OP não foi encontrada'}).`;
    }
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
