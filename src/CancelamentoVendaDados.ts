// Gravação e avisos do cancelamento (Onda 3 do PLANO_COMERCIAL.md, 3.2). Quem grava é o banco (op_pedir_cancelamento, op_cancelar_venda, op_negar_cancelamento); aqui saem os
// avisos a quem está com a OP, ao Compras e ao gerente. Aviso que não sai volta como frase: o que o banco gravou não se desfaz.
import { bancoLogistica as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { avisarSetores } from './MudancaDeVendaDados';
import { avisarCompras } from './PausaDaOp';
import { setoresDaMudanca } from './MudancaDeVenda';
import { quemAvisarDaVolta, type OpDaVolta } from './VoltaAoComercial';
import { opsQueVaoAoPedido, textoAoSetor, textoAoGerente, textoDoCancelado, textoDoNegado, type Conferencia } from './CancelamentoVenda';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

const COLUNAS = 'id,opl,status_geral,status_bom,cliente_nome,tipo_projeto,fluxo_entrega,itens_vendidos,veiculo_id,data_chegada_pcp,envio_partes,crm_oportunidade_id,licitacao_id,responsavel_comercial,vendedor,criado_por,criado_por_nome';

/** As OPs do card (e da licitação dele, a mesma venda) que entrariam no pedido. Leitura recusada devolve erro, nunca "sem OP". */
export async function lerOpsParaCancelar(card: { id?: unknown; licitacao_processo_id?: unknown }): Promise<{ ops: Opl[]; erro: string }> {
  const consulta = supabase.from('oples').select(`${COLUNAS},cancel_pedido_em`).neq('status_geral', 'Cancelado');
  const lic = card.licitacao_processo_id;
  // a OP da licitação só entra se não é de outro card (uma licitação pode ter dois)
  const { data, error } = await (lic ? consulta.or(`crm_oportunidade_id.eq.${card.id},and(licitacao_id.eq.${lic},crm_oportunidade_id.is.null)`) : consulta.eq('crm_oportunidade_id', String(card.id))).order('opl').limit(100);
  if (error) return { ops: [], erro: `Não foi possível conferir as OPs deste card (${error.message}).` };
  return { ops: opsQueVaoAoPedido((data || []) as unknown as Opl[]), erro: '' };
}

async function mencionarPessoas(alvos: { id: string; nome: string }[], op: Opl, texto: string, usuario: UsuarioLogado): Promise<string> {
  if (!alvos.length) return '';
  const { error } = await supabase.from('mencoes').insert(alvos.map(a => ({
    mencionado_id: a.id, mencionado_nome: a.nome, mencionante_id: String(usuario?.id || ''), mencionante_nome: usuario?.nome || 'Comercial',
    contexto: 'op', contexto_id: String(op.opl), contexto_descricao: `OP ${op.opl}${op.cliente_nome ? ' — ' + op.cliente_nome : ''}`,
    campo: 'acompanhamento', texto_trecho: texto, aba_destino: 'crm', lida: false, criado_em: new Date().toISOString(),
  })));
  return error ? `Não foi possível avisar nas Menções (${error.message}).` : '';
}

/** Vendedor, responsável e gerentes deles; sem gerente nenhum, os Admins. */
async function donosEGerentes(op: Opl, usuario: UsuarioLogado): Promise<{ alvos: { id: string; nome: string }[]; erro: string }> {
  const { data, error } = await supabase.from('auth_usuarios').select('id,nome,email,perfil,ativo').eq('ativo', true);
  if (error) return { alvos: [], erro: `Não foi possível ler quem avisar (${error.message}).` };
  const alvos = quemAvisarDaVolta({ op: op as OpDaVolta, usuarios: data || [], autorId: usuario?.id ? String(usuario.id) : null });
  if (!(data || []).some(u => /^gerente/i.test(String(u.perfil || '')) && alvos.some(a => a.id === String(u.id)))) {
    for (const u of data || []) if (u.perfil === 'Admin' && String(u.id) !== String(usuario?.id) && !/^zzteste/i.test(String(u.nome)) && !alvos.some(a => a.id === String(u.id))) alvos.push({ id: String(u.id), nome: String(u.nome) });
  }
  return { alvos, erro: '' };
}

export async function pedirCancelamento({ ops, motivo, titulo, usuario }: { ops: Opl[]; motivo: string; titulo: unknown; usuario: UsuarioLogado }): Promise<{ erro: string; avisos: string[] }> {
  const { data, error } = await supabase.rpc('op_pedir_cancelamento', { p_ids: ops.map(o => String(o.id)), p_motivo: motivo.trim() });
  if (error) return { erro: explicarErroDoBanco(error), avisos: [] };
  const r = (data || {}) as { pedidos?: string[]; sem_pausa?: string[] };
  const pedidas = ops.filter(o => (r.pedidos || []).includes(String(o.opl)));
  if (!pedidas.length) return { erro: '', avisos: ['Nenhuma OP entrou no pedido: já havia um pedido ou elas já terminaram.'] };
  const avisos: string[] = [];
  if (r.sem_pausa?.length) avisos.push(`Não foram pausadas: ${r.sem_pausa.join(', ')}.`);
  const texto = textoAoSetor(pedidas[0].opl, motivo.trim());
  avisos.push(await avisarSetores(pedidas, setoresDaMudanca, texto, usuario), await avisarCompras(pedidas, texto, usuario));
  const quem = await donosEGerentes(pedidas[0], usuario);
  avisos.push(quem.erro || await mencionarPessoas(quem.alvos, pedidas[0], textoAoGerente(titulo, pedidas, motivo.trim()), usuario));
  return { erro: '', avisos: avisos.filter(Boolean) };
}

export type Pedido = Opl & { cancel_pedido_em?: string; cancel_pedido_motivo?: string; cancel_pedido_por_id?: string; quemPediu: string };
export type LeituraDosPedidos = { lista: Pedido[]; erro: string };

export async function lerPedidosDeCancelamento(): Promise<LeituraDosPedidos> {
  const { data, error } = await supabase.from('oples').select(`${COLUNAS},cancel_pedido_em,cancel_pedido_motivo,cancel_pedido_por_id`)
    .not('cancel_pedido_em', 'is', null).neq('status_geral', 'Cancelado').order('cancel_pedido_em');
  if (error) return { lista: [], erro: `Não foi possível ler os pedidos de cancelamento (${error.message}).` };
  const linhas = (data || []) as unknown as Pedido[];
  const ids = [...new Set(linhas.map(l => l.cancel_pedido_por_id).filter(Boolean))] as string[];
  const nomes = new Map<string, string>();
  if (ids.length) {
    const { data: pessoas } = await supabase.from('auth_usuarios').select('id,nome').in('id', ids);
    for (const p of pessoas || []) nomes.set(String(p.id), String(p.nome));
  }
  return { lista: linhas.map(l => ({ ...l, quemPediu: nomes.get(String(l.cancel_pedido_por_id)) || 'Comercial' })), erro: '' };
}

/** O card voltou ao funil: o pedido de cancelamento sai e quem tinha sido avisado fica sabendo. Devolve o que a tela deve dizer (vazio = não havia pedido). */
export async function retirarPedidos(card: { id?: unknown; licitacao_processo_id?: unknown }, usuario: UsuarioLogado): Promise<string> {
  const lic = card.licitacao_processo_id;
  const consulta = supabase.from('oples').select(COLUNAS).not('cancel_pedido_em', 'is', null).neq('status_geral', 'Cancelado');
  const { data, error } = await (lic ? consulta.or(`crm_oportunidade_id.eq.${card.id},and(licitacao_id.eq.${lic},crm_oportunidade_id.is.null)`) : consulta.eq('crm_oportunidade_id', String(card.id))).limit(100);
  if (error) return `Não foi possível conferir se havia pedido de cancelamento (${error.message}). Confira em "Responder".`;
  const ops = (data || []) as unknown as Opl[];
  if (!ops.length) return '';
  const { data: r, error: erroRetirar } = await supabase.rpc('op_retirar_cancelamento', { p_ids: ops.map(o => String(o.id)), p_motivo: 'O card voltou ao funil.' });
  if (erroRetirar) return `O card voltou, mas o pedido de cancelamento continua: ${explicarErroDoBanco(erroRetirar)} Peça ao gerente para negar.`;
  const pausadas = ((r || {}) as { sem_retomar?: string[] }).sem_retomar || [];
  const texto = `O cancelamento foi retirado (o cliente voltou): a OP ${ops[0].opl} pode seguir.`;
  const avisos = [await avisarSetores(ops, setoresDaMudanca, texto, usuario), await avisarCompras(ops, texto, usuario)].filter(Boolean);
  if (pausadas.length) avisos.push(`Continuam pausadas (peça ao Comercial para retomar): ${pausadas.join(', ')}.`);
  return ['Pedido de cancelamento retirado.', ...avisos].join(' ');
}

export async function conferirCancelamento(id: string): Promise<Conferencia & { erro: string }> {
  const vazio = { bloqueios: [], desligados: [], avisos: [] };
  const { data, error } = await supabase.rpc('op_cancelar_conferir', { p_id: id });
  if (error) return { ...vazio, erro: explicarErroDoBanco(error) };
  const c = (data || {}) as Partial<Conferencia> & { erro?: string };
  if (c.erro) return { ...vazio, erro: c.erro };
  return { bloqueios: c.bloqueios || [], desligados: c.desligados || [], avisos: c.avisos || [], erro: '' };
}

export async function cancelarVenda(op: Pedido, motivo: string, conferencia: Conferencia, usuario: UsuarioLogado): Promise<{ erro: string; avisos: string[] }> {
  const { error } = await supabase.rpc('op_cancelar_venda', { p_id: String(op.id), p_motivo: motivo.trim(), p_status_esperado: String(op.status_geral) });
  if (error) return { erro: explicarErroDoBanco(error), avisos: [] };
  const texto = textoDoCancelado(op.opl, motivo.trim());
  const terceiros = conferencia.avisos.some(a => /terceiro/i.test(a));
  const setores = terceiros
    ? (o: Opl, telecom: boolean) => [...setoresDaMudanca(o, telecom), { rotulo: 'Serviços de terceiros', aba: 'terceiros', responsaveis: 'Produção' }]
    : setoresDaMudanca;
  const quem = await donosEGerentes(op, usuario);
  const avisos = [await avisarSetores([op], setores, texto, usuario), await avisarCompras([op], texto, usuario), quem.erro || await mencionarPessoas(quem.alvos, op, texto, usuario)];
  return { erro: '', avisos: avisos.filter(Boolean) };
}

export async function negarCancelamento(op: Pedido, motivo: string, usuario: UsuarioLogado): Promise<{ erro: string; avisos: string[] }> {
  const { error } = await supabase.rpc('op_negar_cancelamento', { p_id: String(op.id), p_motivo: motivo.trim() });
  if (error) return { erro: explicarErroDoBanco(error), avisos: [] };
  const texto = textoDoNegado(op.opl, motivo.trim());
  const quem = await donosEGerentes(op, usuario);
  // o card segue em Perdido: quem vendeu precisa reativá-lo
  const avisos = [await avisarSetores([op], setoresDaMudanca, texto, usuario), await avisarCompras([op], texto, usuario), quem.erro || await mencionarPessoas(quem.alvos, op, `${texto} O card continua em Perdido: se o cliente segue, reative o card.`, usuario)];
  return { erro: '', avisos: avisos.filter(Boolean) };
}
