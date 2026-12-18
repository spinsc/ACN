// PCP 3.3 (D10, 16/12/2026): os avisos do pedido de desenvolvimento, pela caixa de Menções. À Engenharia quando o PCP pede (ao responsável escolhido ou a toda a Engenharia; o clique abre o pedido);
// ao PCP quando a Engenharia entrega um item (o clique abre a OP). Falha é sempre dita em frase, nunca calada, e nunca desfaz o que já foi gravado.
import { bancoLogistica as supabase } from './banco';
import { alvosDoPcp, mencionarNaOp } from './MencaoDaOp';
import { pessoasDaEngenharia, textoDaEntregaDoItem, type Pessoa } from './PedidoDevRegras';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

export async function lerPessoasDaEngenharia(): Promise<{ pessoas: Pessoa[]; erro: string }> {
  const { data, error } = await supabase.from('auth_usuarios').select('id,nome,ativo,perfil,abas_permitidas').eq('ativo', true);
  if (error) return { pessoas: [], erro: error.message };
  return { pessoas: pessoasDaEngenharia((data || []).map(u => ({ id: String(u.id), nome: String(u.nome), ativo: u.ativo, perfil: u.perfil, abas_permitidas: u.abas_permitidas }))), erro: '' };
}

/** Devolve a frase do que não saiu, ou ''. */
export async function avisarEngenhariaDoPedido({ pedidoId, titulo, texto, responsavelId, usuario }: { pedidoId: string; titulo: string; texto: string; responsavelId?: string | null; usuario: UsuarioLogado }): Promise<string> {
  const { pessoas, erro } = await lerPessoasDaEngenharia();
  if (erro) return `Não consegui ler quem é da Engenharia (${erro}).`;
  const escolhido = responsavelId ? pessoas.filter(p => p.id === responsavelId) : [];
  const alvos = (escolhido.length ? escolhido : pessoas).filter(p => p.id !== String(usuario?.id || ''));
  if (!alvos.length) return 'Não achei quem avisar na Engenharia (nenhum usuário do perfil ou com a aba).';
  const { error } = await supabase.from('mencoes').insert(alvos.map(a => ({
    mencionado_id: a.id, mencionado_nome: a.nome, mencionante_id: String(usuario?.id || ''), mencionante_nome: usuario?.nome || 'PCP',
    contexto: 'desenvolvimento', contexto_id: pedidoId, contexto_descricao: `Desenvolvimento: ${titulo}`, campo: 'acompanhamento', texto_trecho: texto, aba_destino: 'engenharia', lida: false, criado_em: new Date().toISOString(),
  })));
  return error ? `Não foi possível avisar a Engenharia (${error.message}).` : '';
}

/** A Engenharia entregou um item: o PCP é avisado (abre a OP). Devolve a frase do que não saiu, ou ''. */
export async function avisarPcpDaEntrega({ op, item, entregues, total, usuario, lista = '' }: { op: Opl; item: string; entregues: number; total: number; usuario: UsuarioLogado; lista?: string }): Promise<string> {
  const { alvos, erro } = await alvosDoPcp(usuario);
  if (erro) return erro;
  const r = await mencionarNaOp({ op, alvos, texto: textoDaEntregaDoItem({ opl: String(op?.opl || ''), item, entregues, total, lista }), usuario, setorOrigem: 'Engenharia' });
  if (r.erro) return r.erro;
  return r.semHistorico ? `O aviso saiu, mas o andamento da OP não foi gravado (${r.semHistorico}).` : '';
}
