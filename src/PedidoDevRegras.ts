// PCP 3.3 (D10 do Matheus, 16/12/2026): regras puras do pedido de desenvolvimento do PCP — quem da Engenharia é avisado, os textos dos avisos e o resumo que a triagem mostra. Sem banco.
export type UsuarioDaLista = { id: string; nome: string; ativo?: boolean | null; perfil?: string | null; abas_permitidas?: unknown };
export type Pessoa = { id: string; nome: string };

const ehContaDeTeste = (u: UsuarioDaLista) => /^ZZTESTE/i.test(String(u?.nome || ''));
const abasDe = (u: UsuarioDaLista): string[] => (Array.isArray(u.abas_permitidas) ? (u.abas_permitidas as string[]) : []);

/** Quem é da Engenharia, para escolher o responsável e para o aviso: o perfil "Engenharia"; sem ninguém nele, quem tem a aba (fora o Admin). Nunca desativado nem a conta de teste. */
export function pessoasDaEngenharia(usuarios: readonly UsuarioDaLista[]): Pessoa[] {
  const validos = usuarios.filter(u => u && u.ativo !== false && !ehContaDeTeste(u));
  let daqui = validos.filter(u => u.perfil === 'Engenharia');
  if (!daqui.length) daqui = validos.filter(u => u.perfil !== 'Admin' && abasDe(u).includes('engenharia'));
  return daqui.map(u => ({ id: String(u.id), nome: u.nome })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

const dataBR = (iso: string | null | undefined) => (/^\d{4}-\d{2}-\d{2}/.test(String(iso || '')) ? String(iso).slice(0, 10).split('-').reverse().join('/') : '');

export function textoDoPedidoDeDesenvolvimento({ opl, itens, precisoPara, prioridade, resumo }: { opl: string; itens: number; precisoPara?: string | null; prioridade?: string | null; resumo: string }): string {
  return `PCP pediu desenvolvimento para a OP ${opl} (${itens} ${itens === 1 ? 'item' : 'itens'})${precisoPara ? `, preciso para ${dataBR(precisoPara)}` : ''}${prioridade ? ` — ${prioridade}` : ''}.\n${resumo}`;
}

export function textoDaEntregaDoItem({ opl, item, entregues, total, lista = '' }: { opl: string; item: string; entregues: number; total: number; lista?: string }): string {
  return `Engenharia entregou "${item}" do pedido de desenvolvimento da OP ${opl} (${entregues} de ${total}).${entregues === total ? ' Todos os itens entregues: o PCP pode liberar a pendência.' : ''}${lista ? ` ${lista}` : ''}`;
}

/** PCP 3.4: o que o aviso de entrega diz sobre a lista de material já montada (uma frase por OP desatualizada). */
export function fraseDaListaNaEntrega(desatualizadas: readonly { opl: string; mudou: string }[], naoConferiu = false): string {
  if (naoConferiu) return 'Não foi possível conferir se a lista de material ficou desatualizada: confira em Configurar OP.';
  if (!desatualizadas.length) return '';
  const partes = desatualizadas.slice(0, 3).map((d) => `${d.opl} (${d.mudou})`).join('; ');
  return `A lista de material ficou desatualizada em ${partes}${desatualizadas.length > 3 ? ` e mais ${desatualizadas.length - 3} ${desatualizadas.length === 4 ? 'OP' : 'OPs'}` : ''}. Abra Configurar OP para ajustar.`;
}

export type PedidoDaTriagem = { id: string; opl_id?: string | null; opl_ids?: string[] | null; preciso_para?: string | null; previsao_entrega?: string | null; prioridade?: string | null };
export type ItemDaTriagem = { desenvolvimento_id: string; situacao: string; descricao?: string | null };
export type ResumoDoDesenvolvimento = { texto: string; title: string; atrasado: boolean };

const SITUACOES: Record<string, string> = { pendente: 'pendente', em_andamento: 'em andamento', entregue: 'entregue', cancelado: 'cancelado' };

/** A linha da triagem: "Desenv.: 1 de 2 · prev. 20/12" (itens cancelados não contam). Atrasado = previsão (ou, sem ela, o "preciso para") já passou. null sem pedido aberto com itens. */
export function resumoDoDesenvolvimento(pedidos: readonly PedidoDaTriagem[], itens: readonly ItemDaTriagem[], opId: string, hoje: string): ResumoDoDesenvolvimento | null {
  const daOp = pedidos.filter(p => p.opl_id === opId || (p.opl_ids || []).includes(opId));
  if (!daOp.length) return null;
  const ids = new Set(daOp.map(p => p.id));
  const meus = itens.filter(i => ids.has(i.desenvolvimento_id) && i.situacao !== 'cancelado');
  if (!meus.length) return null;
  const entregues = meus.filter(i => i.situacao === 'entregue').length;
  const previsoes = daOp.map(p => String(p.previsao_entrega || '').slice(0, 10)).filter(Boolean).sort();
  const precisos = daOp.map(p => String(p.preciso_para || '').slice(0, 10)).filter(Boolean).sort();
  const previsao = previsoes.length ? previsoes[previsoes.length - 1] : '';
  const preciso = precisos[0] || '';
  const limite = previsao || preciso;
  const atrasado = entregues < meus.length && !!limite && limite < hoje;
  const depois = !!previsao && !!preciso && previsao > preciso && entregues < meus.length;
  const texto = `Desenv.: ${entregues} de ${meus.length}${previsao ? ` · prev. ${dataBR(previsao).slice(0, 5)}` : preciso ? ` · preciso ${dataBR(preciso).slice(0, 5)}` : ''}`;
  const title = [
    preciso ? `Preciso para ${dataBR(preciso)}` : 'Sem data de "preciso para"',
    previsao ? `previsão da Engenharia ${dataBR(previsao)}${depois ? ' (depois do que o PCP precisa)' : ''}` : 'a Engenharia ainda não deu previsão',
    ...meus.map(i => `• ${String(i.descricao || '').trim()}: ${SITUACOES[i.situacao] || i.situacao}`),
  ].join('\n');
  return { texto, title, atrasado: atrasado || depois };
}
