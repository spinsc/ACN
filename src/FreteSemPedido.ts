// A OP que espera cotação de frete e NÃO tem pedido nenhum na Logística (sobra do item 0.4 do Almoxarifado, 16/12/2026). Regras puras; a leitura e a gravação estão em FreteSemPedidoDados.ts.
//
// Por quê: a embalagem anda a OP para "Aguardando Cotacao Frete" e só DEPOIS abre o pedido de frete. A faixa "Tentar de novo" (AlmoxarifadoSeguro.ts) guarda o pedido montado só enquanto a página está
// aberta: recarregou, a OP fica esperando uma cotação que ninguém vai ver. O mesmo acontece quando o pedido é cancelado e ninguém abre outro. Este aviso é lido do banco, então não some.
import { setorDaSeparacao } from './SeparacaoEnvio';
import { STATUS_COTACAO_FRETE, ehOpDeGarantia, fluxoLabel } from './FluxoEntrega';
import { enderecoEmLinha } from './EnderecoEntrega';
import { formatarCep } from './Cep';
import type { Opl } from './OpTipo';

/** O que se lê de `pcp_fretes` para saber se a OP tem pedido e, havendo um cancelado, de onde copiar o peso e as medidas. */
export type FreteLigado = {
  id: string; vinculo_id: string | null; status: string | null; criado_em?: string | null;
  quantidade_volumes?: number | null; peso_total?: number | null;
  medida_altura?: number | null; medida_largura?: number | null; medida_comprimento?: number | null;
  observacoes?: string | null;
};

export type SemPedido = { op: Opl; cancelado: FreteLigado | null };

const CANCELADO = 'Cancelado';
const texto = (v: unknown): string => String(v ?? '').trim();

/**
 * As OPs deste setor que esperam cotação e não têm nenhum pedido vivo (cancelado não conta). `naFaixa` = as que já estão na faixa "Tentar de novo" desta sessão (lá o pedido montado é mais completo).
 * A venda composta aparece só no Almoxarifado (setorDaSeparacao), para não pedir duas vezes.
 */
export function opsSemPedido(ops: readonly Opl[], fretes: readonly FreteLigado[], setor: string, naFaixa: ReadonlySet<string> = new Set()): SemPedido[] {
  const saida: SemPedido[] = [];
  for (const op of ops) {
    const id = String(op.id);
    if (op.status_geral !== STATUS_COTACAO_FRETE || naFaixa.has(id) || setorDaSeparacao(op) !== setor) continue;
    const ligados = fretes.filter(f => String(f.vinculo_id) === id);
    if (ligados.some(f => f.status !== CANCELADO)) continue;
    const cancelados = [...ligados].sort((a, b) => texto(b.criado_em).localeCompare(texto(a.criado_em)));
    saida.push({ op, cancelado: cancelados[0] || null });
  }
  return saida.sort((a, b) => texto(a.op.opl).localeCompare(texto(b.op.opl), 'pt-BR', { numeric: true }));
}

/** O motivo que a Logística (ou a remessa cancelada) escreveu ao cancelar: fica nas observações, depois de "Cancelado: ". */
export function motivoDoCancelamento(f: FreteLigado | null): string {
  const partes = texto(f?.observacoes).split(' · ').filter(p => p.startsWith('Cancelado: '));
  return partes.length ? partes[partes.length - 1].slice('Cancelado: '.length).trim() : '';
}

export function textoDoSemPedido(s: SemPedido): string {
  const cliente = texto(s.op.cliente_nome);
  const motivo = motivoDoCancelamento(s.cancelado);
  const porque = s.cancelado
    ? `o pedido de frete foi cancelado${motivo ? ` (${motivo})` : ''} e não há outro`
    : 'não há nenhum pedido de frete';
  return `A OP ${s.op.opl}${cliente ? ` (${cliente})` : ''} está esperando cotação de frete, mas ${porque}: a Logística não vai ver.`;
}

/** Por que a tela não oferece o botão. Vazio = pode abrir o pedido. */
export function motivoQueNaoAbre(s: SemPedido, temRemessa: boolean): string {
  if (s.op.frete_responsavel === 'FOB') return 'O frete desta OP é por conta do cliente, então não há o que cotar: peça ao PCP ou ao Admin para levá-la à liberação comercial.';
  if (temRemessa) return 'Esta OP foi enviada em remessas (um pedido por remessa): peça à Logística para abrir o frete em "Novo frete", ligado a esta OP.';
  return '';
}

export const AVISO_SEM_PESO = 'Pedido aberto depois da embalagem: o peso e as medidas não ficaram guardados. Confira a caixa.';

/** As observações do pedido cancelado, sem os recados de cancelamento. */
const observacoesDoCancelado = (f: FreteLigado): string => texto(f.observacoes).split(' · ').filter(p => p && !p.startsWith('Cancelado: ')).join(' · ');

/** O pedido que vai para a Logística, montado com o que a OP guardou (endereço e prazo). Peso, volumes e medidas vêm do pedido cancelado, quando há um. */
export function payloadDoPedido(s: SemPedido, por: { email?: string | null; nome?: string | null } | null | undefined) {
  const o = s.op;
  const c = s.cancelado;
  return {
    direcao: 'outbound',
    descricao: `${ehOpDeGarantia(o) ? 'GARANTIA — ' : ''}OP ${o.opl} — ${texto(o.cliente_nome)} (${fluxoLabel(o.fluxo_entrega)})`,
    destino: [texto(o.destino_cidade), texto(o.destino_uf)].filter(Boolean).join(' / ') || null,
    cep_destino: formatarCep(o.destino_cep) || null,
    destino_endereco: enderecoEmLinha(o) || null,
    destino_destinatario: texto(o.destino_destinatario) || null,
    destino_telefone: texto(o.destino_telefone) || null,
    data_prevista: o.data_prevista_entrega || null,
    quantidade_volumes: c?.quantidade_volumes ?? null,
    peso_total: c?.peso_total ?? null,
    medida_altura: c?.medida_altura ?? null,
    medida_largura: c?.medida_largura ?? null,
    medida_comprimento: c?.medida_comprimento ?? null,
    vinculo_tipo: 'op_os', vinculo_id: String(o.id), vinculo_desc: `OP ${o.opl}`,
    observacoes: (c ? observacoesDoCancelado(c) : AVISO_SEM_PESO) || null,
    criado_por: por?.email || null, criado_por_nome: por?.nome || null,
  };
}

export type PedidoQueFaltava = ReturnType<typeof payloadDoPedido>;

/** A pergunta antes de abrir. */
export function perguntaDoPedido(s: SemPedido): string {
  const destino = [texto(s.op.destino_cidade), texto(s.op.destino_uf)].filter(Boolean).join('/');
  const carga = s.cancelado && (s.cancelado.peso_total || s.cancelado.quantidade_volumes)
    ? 'com o peso e as medidas do pedido cancelado'
    : 'SEM peso nem medidas (o sistema não os guardou): confira a caixa e complete na Logística';
  return `Abrir o pedido de frete da OP ${s.op.opl}? Ele vai para a Logística ${destino ? `com destino ${destino}, ` : ''}${carga}.`;
}
