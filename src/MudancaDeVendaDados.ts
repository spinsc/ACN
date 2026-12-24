// Gravação e avisos da Onda 3 do PLANO_COMERCIAL.md (3.1 e 3.3). Regras em MudancaDeVenda.ts. Chamado DEPOIS de a OP estar salva: nada aqui desfaz a mudança, e o que não sai
// volta como frase para a tela mostrar.
import { bancoLogistica as supabase } from './banco';
import { lerQuemRecebeAvisos } from './PausaDaOp';
import { alvosDoSetor, type SetorComAOp } from './PausaDaOpRegras';
import { setoresDaSeparacao } from './SeparacaoEnvio';
import { camposDaVenda, textoDaMudanca, saiuDoComercial, setoresDaMudanca, mudouOEndereco, destinoDoFrete, pedidosEmAberto, textoDoCorrigido, type QuemPediu } from './MudancaDeVenda';
import { faltasDoEndereco } from './EnderecoDoComercial';
import { documentoValido, soDigitos } from './FiscalRegras';
import { mencionarNaOp } from './MencaoDaOp';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

type SetoresDe = (o: Opl, noTelecom: boolean) => SetorComAOp[];
const PCP: SetorComAOp = { rotulo: 'PCP', aba: 'pcp', responsaveis: 'PCP' };
const LOGISTICA: SetorComAOp = { rotulo: 'Logística', aba: 'logistica', responsaveis: 'Logística' };
const noTelecom = (o: Opl) => setoresDaSeparacao(o as never).includes('Telecom' as never);
const lista = (ops: Opl[]) => ops.map(o => o.opl).join(', ');

/** Um aviso por pessoa (mesmo que ela esteja em dois setores ou a mudança alcance várias OPs do lote). */
export async function avisarSetores(ops: Opl[], setoresDe: SetoresDe, texto: string, usuario: UsuarioLogado): Promise<string> {
  const porSetor = new Map<string, { setor: SetorComAOp; ops: Opl[] }>();
  for (const o of ops) for (const setor of setoresDe(o, noTelecom(o))) {
    const grupo = porSetor.get(setor.rotulo) || { setor, ops: [] };
    grupo.ops.push(o); porSetor.set(setor.rotulo, grupo);
  }
  if (!porSetor.size) return '';
  try {
    const quemRecebe = await lerQuemRecebeAvisos([...porSetor.values()].some(g => g.setor.aba === 'logistica'));
    const quem = usuario?.nome || usuario?.email || 'Comercial';
    const agora = new Date().toISOString();
    const avisados = new Set<string>();
    const semNinguem: string[] = [];
    const linhas = [...porSetor.values()].flatMap(({ setor, ops: doSetor }) => {
      const alvos = alvosDoSetor(setor, { ...quemRecebe, autorId: usuario?.id });
      if (!alvos.length) semNinguem.push(setor.rotulo);
      return alvos.filter(u => !avisados.has(String(u.id))).map(u => {
        avisados.add(String(u.id));
        const o = doSetor[0];
        return {
          mencionado_id: String(u.id), mencionado_nome: String(u.nome), mencionante_id: String(usuario?.id || ''), mencionante_nome: quem,
          contexto: 'op', contexto_id: String(o.opl), contexto_descricao: `OP ${o.opl}${o.cliente_nome ? ' — ' + o.cliente_nome : ''}`,
          campo: 'acompanhamento', texto_trecho: doSetor.length > 1 ? `${texto} (vale para as OPs ${lista(doSetor)})` : texto, aba_destino: setor.aba, lida: false, criado_em: agora,
        };
      });
    });
    if (linhas.length) {
      const { error } = await supabase.from('mencoes').insert(linhas);
      if (error) throw new Error(error.message);
    }
    return semNinguem.length ? `Ninguém do setor ${semNinguem.join(', ')} está no cadastro para ser avisado.` : '';
  } catch (e: unknown) {
    return `Não foi possível avisar o setor nas Menções (${e instanceof Error ? e.message : String(e)}).`;
  }
}

export async function registrarNoHistorico(ops: Opl[], evento: string, usuario: UsuarioLogado): Promise<string> {
  const agora = new Date().toISOString();
  const { error } = await supabase.from('logs_movimentacao_opl').insert(ops.map(o => ({
    opl_id: String(o.id), numero_opl: String(o.opl), setor: usuario?.perfil || 'Comercial', evento,
    status_anterior: o.status_geral ?? null, status_novo: o.status_geral ?? null, usuario_nome: usuario?.nome || '', usuario_email: usuario?.email || null, data_hora: agora,
  })));
  return error ? `A mudança não ficou no histórico da OP (${error.message}).` : '';
}

/** O frete de saída ainda em cotação passa a usar o endereço novo; o que já tem transportadora não muda sozinho. A Logística é sempre chamada (pode já haver preço cotado). */
async function acompanharFrete(op: Opl, usuario: UsuarioLogado): Promise<string[]> {
  const { data, error } = await supabase.from('pcp_fretes').select('id,status').eq('vinculo_id', String(op.id)).in('vinculo_tipo', ['op_os', 'opl']).or('direcao.is.null,direcao.neq.inbound').not('status', 'in', '("Cancelado","Entregue")');
  if (error) return [`Não foi possível conferir o frete da OP ${op.opl} (${error.message}). Confira com a Logística.`];
  const avisos: string[] = [];
  let depoisDaCotacao = false;
  for (const f of data || []) {
    if (f.status !== 'Cotação') { depoisDaCotacao = true; continue; }
    const { data: gravado, error: erroGravar } = await supabase.from('pcp_fretes').update(destinoDoFrete(op)).eq('id', f.id).eq('status', 'Cotação').select('id');
    if (erroGravar || !gravado?.length) { avisos.push(`O frete da OP ${op.opl} não recebeu o endereço novo (${erroGravar?.message || 'mudou de etapa'}). Avise a Logística.`); continue; }
    const h = await registrarNoHistorico([op], 'O frete em cotação passou a usar o endereço de entrega novo.', usuario);
    if (h) avisos.push(h);
  }
  if ((data || []).length) {
    const e = await avisarSetores([op], () => [LOGISTICA], depoisDaCotacao
      ? `O endereço de entrega da OP ${op.opl} mudou depois de o frete ter sido cotado. Confira o frete antes de despachar.`
      : `O endereço de entrega da OP ${op.opl} mudou: o pedido de frete foi atualizado. Confira as cotações já recebidas.`, usuario);
    if (e) avisos.push(e);
    else if (depoisDaCotacao) avisos.push(`O frete da OP ${op.opl} já estava cotado: ele não mudou sozinho. A Logística foi avisada.`);
  }
  return avisos;
}

/** Responde a quem pediu a correção do endereço (Almoxarifado, Telecom) ou do CPF/CNPJ (Logística). */
async function avisarQuemPediu(op: Opl, mudados: object, usuario: UsuarioLogado): Promise<string> {
  const { data, error } = await supabase.from('op_acompanhamentos').select('texto,usuario_id,usuario_nome,criado_em').eq('referencia_tipo', 'op').eq('referencia_id', String(op.opl))
    .order('criado_em', { ascending: false }).limit(50);
  if (error) return `Não foi possível conferir quem pediu a correção (${error.message}).`;
  const pedidos = pedidosEmAberto(data || [], op.opl);
  const quem = usuario?.nome || 'Comercial';
  const responder: { para: QuemPediu; o: 'endereco' | 'documento'; aba: string }[] = [];
  if (pedidos.endereco && mudouOEndereco(mudados) && !faltasDoEndereco(op as never, op.tipo_projeto as string, op.fluxo_entrega as string).length) responder.push({ para: pedidos.endereco, o: 'endereco', aba: 'almoxarifado' });
  if (pedidos.documento && 'cliente_documento' in mudados && documentoValido(soDigitos(op.cliente_documento))) responder.push({ para: pedidos.documento, o: 'documento', aba: 'logistica' });
  for (const r of responder) {
    const res = await mencionarNaOp({ op, alvos: [{ ...r.para, aba: r.aba }], texto: textoDoCorrigido(op.opl, r.o, quem), usuario, setorOrigem: 'Comercial' });
    if (res.erro) return res.erro;
  }
  return '';
}

/** Uma OP e o que mudou NELA (no lote cada unidade pode receber um conjunto diferente: travadas pelo kit, de outro fluxo). */
export type UnidadeMudada = { antes: Opl; mudados: Record<string, unknown> };

/**
 * Depois de o Comercial salvar uma mudança: "de → para" no histórico e aviso a quem está com a OP (3.1); frete em cotação acompanhando o endereço e resposta a quem pediu a
 * correção (3.3). `outras` = as demais unidades do lote, cada uma com a mudança dela (o histórico delas já foi gravado pela edição em lote). Devolve o que a tela deve dizer.
 */
export async function depoisDaMudanca({ antes, mudados, outras = [], usuario, motivo = '', historicoJaGravado = false }: { antes: Opl; mudados: Record<string, unknown>; outras?: UnidadeMudada[]; usuario: UsuarioLogado; motivo?: string; historicoJaGravado?: boolean }): Promise<string[]> {
  const avisos: string[] = [];
  const unidades: UnidadeMudada[] = [{ antes, mudados }, ...outras].filter(u => Object.keys(u.mudados).length);
  // um aviso para cada conjunto de campos, para não dizer a uma unidade o que só mudou em outra
  const grupos = new Map<string, UnidadeMudada[]>();
  for (const u of unidades) {
    const campos = camposDaVenda(u.mudados);
    if (campos.length && saiuDoComercial(u.antes)) grupos.set(campos.join(), [...(grupos.get(campos.join()) || []), u]);
  }
  for (const grupo of grupos.values()) {
    const texto = `Mudança de venda pelo Comercial na OP ${grupo[0].antes.opl}: ${textoDaMudanca(grupo[0].antes, grupo[0].mudados)}${motivo ? `. Motivo: ${motivo}` : ''}`;
    if (!historicoJaGravado && grupo[0].antes.id === antes.id) { const h = await registrarNoHistorico([antes], texto, usuario); if (h) avisos.push(h); }
    const e = await avisarSetores(grupo.map(u => u.antes), setoresDaMudanca, texto, usuario);
    if (e) avisos.push(e);
  }
  for (const u of unidades) {
    const depois = { ...u.antes, ...u.mudados } as Opl;
    if (mudouOEndereco(u.mudados)) avisos.push(...await acompanharFrete(depois, usuario));
    if (mudouOEndereco(u.mudados) || 'cliente_documento' in u.mudados) { const e = await avisarQuemPediu(depois, u.mudados, usuario); if (e) avisos.push(e); }
  }
  return [...new Set(avisos)];
}

/** "Pedir mudança" (depois do kit fechado): vai a quem está com a OP e ao PCP, e fica no histórico. */
export async function pedirMudanca(op: Opl, pedido: string, usuario: UsuarioLogado): Promise<{ erro: string; avisos: string[] }> {
  const texto = `Pedido de mudança do Comercial na OP ${op.opl}: ${pedido.trim()}`;
  const h = await registrarNoHistorico([op], texto, usuario);
  if (h) return { erro: h, avisos: [] };
  const e = await avisarSetores([op], (o, telecom) => { const s = setoresDaMudanca(o, telecom); return s.some(x => x.aba === 'pcp') ? s : [...s, PCP]; }, texto, usuario);
  return { erro: '', avisos: e ? [e] : [] };
}

/** "O fluxo trocado por ali obedece à regra da troca de fluxo" (3.1): com remessa ou parte embalada ele não muda, nem pelo gerente. Vazio = pode. */
export async function motivoQueNaoTrocaOFluxo(op: Opl): Promise<string> {
  const { count, error } = await supabase.from('op_remessas').select('id', { count: 'exact', head: true }).eq('opl_id', String(op.id)).eq('cancelada', false);
  if (error) return `Não foi possível conferir as remessas da OP ${op.opl} (${error.message}): o fluxo não foi trocado.`;
  if (count) return `A OP ${op.opl} já tem remessa de envio registrada: cancele as remessas antes de trocar o fluxo.`;
  const partes = op.envio_partes;
  if (partes && typeof partes === 'object' && Object.keys(partes as object).length) return `A OP ${op.opl} já tem uma parte embalada: o fluxo não pode mais ser trocado.`;
  return '';
}
