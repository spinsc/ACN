// O pedido de compra da FALTA DE MATERIAL DE UMA OP (Onda 2 do Almoxarifado, item 2.3, decisão D4 do Matheus, 15/12/2026). Regras puras (sem banco), testadas em teste_pedido_da_falta_regras.mjs.
// O que mudou: o pedido automático que nasce quando o PCP libera a OP e o estoque não cobre o que ela leva (Estoque.tsx, `garantirRequisicaoReposicao`) saía SEM OP, SEM prazo e SEM prioridade
// (os 14 pedidos que existiam em 11/12/2026 não tinham OP). Por isso as duas travas contra pedido repetido que dependem do número da OP (`reposicaoEmAberto` e `quantidadeJaPedidaParaOps`) nunca o
// enxergavam, e o Compras via só "Reposição de estoque", como se fosse da prateleira. Agora o pedido leva a OP, o prazo da OP e a prioridade "OP parada".
// O pedido continua ligado ao ITEM (`vinculo_tipo = 'estoque'`): é por esse elo que as travas o acham. O número da OP vai na coluna `opl`.

/** A prioridade do pedido que nasce da falta de uma OP: a OP está esperando este material. É a quarta, acima da Alta (Compras: Alta, Média e Baixa). */
export const PRIORIDADE_OP_PARADA = 'OP parada';
export const PRIORIDADES_DO_PEDIDO = ['Alta', 'Média', 'Baixa', PRIORIDADE_OP_PARADA] as const;

/** Pedido de compra que já não está a caminho: recebido, concluído (nome antigo de "Recebido") ou descartado. As travas contra pedido repetido olham o que sobra. */
export const COMPRA_ENCERRADA = ['Recebido', 'Concluído', 'Descartada'];

/** A prioridade mora numa linha "Prioridade: X" das observações da compra (não há coluna). Devolve '' quando não há linha ou o valor não é um dos quatro. */
export function prioridadeDoPedido(observacoesCompra: unknown): string {
  const achou = /(?:^|\n)Prioridade:\s*(Alta|Média|Baixa|OP parada)/.exec(String(observacoesCompra ?? ''));
  return achou ? achou[1] : '';
}

/** As observações sem a linha da prioridade (a tela a mostra à parte). */
export const observacoesSemPrioridade = (observacoesCompra: unknown): string =>
  String(observacoesCompra ?? '').split('\n').filter((l) => !/^Prioridade:/.test(l)).join('\n').trim();

type Texto = string | null | undefined;
export type OpDaFalta = { opl?: Texto; cliente_nome?: Texto; data_prevista_entrega?: Texto; veiculo_chegou_em?: Texto; data_chegada_veiculo?: Texto };
export type ItemDaFalta = { nome?: Texto; codigo?: Texto };

/** O dia (AAAA-MM-DD) de uma data de coluna `date` ou de texto ISO; qualquer outra coisa (ou um dia que não existe) vira nulo. Nunca `new Date`: o dia do banco não pode andar com o fuso. */
export function diaDoPrazo(valor: unknown): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(valor ?? '').trim());
  if (!m) return null;
  const [, a, me, d] = m;
  const dt = new Date(Date.UTC(Number(a), Number(me) - 1, Number(d)));
  return dt.getUTCFullYear() === Number(a) && dt.getUTCMonth() === Number(me) - 1 && dt.getUTCDate() === Number(d) ? `${a}-${me}-${d}` : null;
}
const dataBR = (iso: string): string => iso.split('-').reverse().join('/');

/** PCP 5.2 (D11 do Matheus, 16/12/2026): a OP só é "parada" à espera do material quando há carro (chegou ou tem previsão) ou prazo de entrega. */
export const temCarroOuPrazo = (op: OpDaFalta | null | undefined): boolean =>
  !!(diaDoPrazo(op?.data_prevista_entrega) || String(op?.veiculo_chegou_em ?? '').trim() || diaDoPrazo(op?.data_chegada_veiculo));

/**
 * O que a requisição da falta da OP leva além do item: título que diz a OP, o número da OP (`opl`), o prazo (a data de entrega da OP; vazio se a OP ainda não tem, como a de adaptação que espera o
 * veículo), a prioridade "OP parada" (só com carro ou prazo) e a observação que o comprador lê. Quem monta o pedido passa tudo isto a `criarRequisicaoCompra`.
 */
export function dadosDaRequisicaoDaFalta({ op, item }: { op: OpDaFalta; item: ItemDaFalta }): { titulo: string; opl: string; prazo: string | null; prioridade: string; observacoes: string } {
  const opl = String(op?.opl ?? '').trim();
  const prazo = diaDoPrazo(op?.data_prevista_entrega);
  const cliente = String(op?.cliente_nome ?? '').trim();
  const parada = temCarroOuPrazo(op);
  const linhas = [
    'Requisição aberta automaticamente pelo controle de estoque — ninguém digitou.',
    `É o que falta para a OP ${opl}${cliente ? ` (${cliente})` : ''}: ` + (parada
      ? `a OP tem carro ou prazo, por isso a prioridade é "${PRIORIDADE_OP_PARADA}".`
      : `a OP ainda não tem carro nem prazo, por isso o pedido vai sem a prioridade "${PRIORIDADE_OP_PARADA}".`),
    prazo ? `O prazo do pedido é o dia da entrega da OP (${dataBR(prazo)}).` : 'A OP ainda não tem data de entrega: o pedido vai sem prazo.',
  ];
  return { titulo: `Falta para a OP ${opl} — ${String(item?.nome ?? '').trim()}`, opl, prazo, prioridade: parada ? PRIORIDADE_OP_PARADA : '', observacoes: linhas.join('\n') };
}

/** O pedido nasceu da falta de uma OP (e não da reposição da prateleira): está ligado a um item de estoque e leva o número de uma OP. */
export const ehPedidoDeFaltaDeOp = (p: { vinculo_tipo?: unknown; opl?: unknown } | null | undefined): boolean =>
  p?.vinculo_tipo === 'estoque' && String(p?.opl ?? '').trim() !== '';

// ── "aguardando PC-…, previsão" ──
export type PedidoParaAguardar = {
  id?: unknown; numero_pedido?: Texto; status_compra?: Texto; opl?: Texto; prazo_entrega?: Texto; data_prevista_recebimento?: Texto; itens?: unknown;
};
export type Aguardando = { id: string; numero: string; status: string; comprado: boolean; previsao: string | null; atrasado: boolean; itens: string };

const itensEmTexto = (itens: unknown): string => (Array.isArray(itens) ? itens : [])
  .filter((i: { nome?: unknown }) => String(i?.nome ?? '').trim())
  .map((i: { nome?: unknown; quantidade?: unknown }) => `${String(i.nome).trim()}${i.quantidade ? ` (${i.quantidade})` : ''}`).join(', ');

/**
 * O que a OP está esperando, pedido a pedido: só os pedidos de falta de OP ainda a caminho (nem recebidos nem descartados). A previsão é o dia em que o último fornecedor entrega, e só existe
 * depois da compra; pedido ainda em cotação ou aprovação fica "em compra". `atrasado`: a previsão já passou e o pedido ainda não foi recebido.
 */
export function aguardandoDaOp(pedidos: readonly PedidoParaAguardar[], opl: unknown, hoje: string): Aguardando[] {
  const alvo = String(opl ?? '').trim();
  if (!alvo) return [];
  return pedidos
    .filter((p) => ehPedidoDeFaltaDeOp({ vinculo_tipo: 'estoque', opl: p?.opl }) && String(p.opl).trim() === alvo && !COMPRA_ENCERRADA.includes(String(p?.status_compra ?? '')))
    .map((p) => {
      const comprado = p.status_compra === 'Comprado';
      const previsao = comprado ? diaDoPrazo(p.data_prevista_recebimento) : null;
      return { id: String(p.id ?? ''), numero: String(p.numero_pedido ?? '').trim() || 'pedido sem número', status: String(p.status_compra ?? 'Pendente'), comprado, previsao, atrasado: !!previsao && previsao < hoje, itens: itensEmTexto(p.itens) };
    })
    .sort((a, b) => a.numero.localeCompare(b.numero, 'pt-BR'));
}

/** O texto do selo ("Aguardando PC-00123 · prev. 20/12") e o detalhe que aparece ao passar o mouse. Vazio quando a OP não espera nenhum pedido. */
export function textoDoAguardando(lista: readonly Aguardando[]): { texto: string; title: string; atrasado: boolean } | null {
  if (!lista.length) return null;
  const atrasado = lista.some((a) => a.atrasado);
  const previsoes = lista.filter((a) => a.previsao).map((a) => a.previsao as string).sort();
  const emCompra = lista.filter((a) => !a.previsao).length;
  const ultima = previsoes.length ? previsoes[previsoes.length - 1] : null;
  // texto curto: a coluna da OP na fila é estreita; o detalhe de cada pedido vai no `title`. Com algum pedido ainda em compra não se promete data (a OP só anda quando o último chega).
  const prefixo = atrasado ? 'Atrasado:' : 'Aguardando';
  let texto: string;
  if (lista.length === 1) texto = `${prefixo} ${lista[0].numero} · ${ultima ? `prev. ${dataBR(ultima).slice(0, 5)}` : 'em compra'}`;
  else texto = `${prefixo} ${lista.length} pedidos · ${emCompra === lista.length ? 'em compra' : emCompra ? `${emCompra} ainda em compra` : `o último chega ${dataBR(ultima as string).slice(0, 5)}`}`;
  const linhas = lista.map((a) => `${a.numero}${a.itens ? `: ${a.itens}` : ''} — ${a.previsao ? `chega ${dataBR(a.previsao)}${a.atrasado ? ' (a previsão passou)' : ''}` : a.comprado ? 'comprado, sem data de chegada' : `ainda em compra (${a.status})`}`);
  return { texto, title: `Material desta OP já pedido ao Compras:\n${linhas.join('\n')}`, atrasado };
}
