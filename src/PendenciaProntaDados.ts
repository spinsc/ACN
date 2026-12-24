// A compra chegou: lê a OP e, se há pendência a liberar, manda a Menção ao PCP (item 4.5 do PLANO_PCP.md, 23/12/2026). As regras estão em PendenciaPronta.ts.
// Chamada pela Logística DEPOIS de o recebimento estar gravado; nunca desfaz nem trava o recebimento: o que não deu certo volta como frase em `erro`, para a tela mostrar.
import { bancoOp as supabase } from './banco';
import { mencionarNaOp, alvosDoPcp } from './MencaoDaOp';
import { explicarErroDoBanco } from './ErroDoBanco';
import { ehCompraDeOp, semAvisoAoPcp, textoDoAvisoDaCompra, type PedidoQueChegou, type SemAviso, type OpDaCompra } from './PendenciaPronta';
import type { UsuarioLogado } from './UsuarioLogado';
import type { Opl } from './OpTipo';

export type ResultadoDoAvisoDaCompra = {
  /** quem recebeu a Menção (vazio quando não havia o que avisar ou deu erro) */
  avisados: string[];
  /** por que NÃO se avisou, quando não é erro (não é compra de OP, a OP já foi liberada…) */
  semAviso?: SemAviso;
  /** o que deu errado, em português; leitura recusada nunca vale como "nada a avisar" */
  erro?: string;
  /** a Menção saiu, mas a linha no andamento da OP não */
  semHistorico?: string;
};

/**
 * Avisa o PCP de que a compra chegou e a pendência da OP está pronta para ele liberar. Só avisa quando o pedido é de uma OP ainda viva e o PCP ainda não liberou
 * aquela pendência. Chamar quando o pedido VIROU "Recebido" (todos os fornecedores recebidos); recebimento parcial de um fornecedor não avisa.
 */
export async function avisarPcpQueACompraChegou(pedido: PedidoQueChegou, usuario: UsuarioLogado): Promise<ResultadoDoAvisoDaCompra> {
  if (!ehCompraDeOp(pedido)) return { avisados: [], semAviso: 'nao_e_de_op' };
  const { data, error } = await supabase.from('oples').select('id,opl,cliente_nome,status_geral,excluida_em,pendencias_kit').eq('id', String(pedido.vinculo_id)).maybeSingle();
  if (error) return { avisados: [], erro: `Não consegui ler a OP da compra (${explicarErroDoBanco(error)}).` };
  const op = (data || null) as OpDaCompra & { cliente_nome?: string | null };
  const motivo = semAvisoAoPcp(pedido, op);
  if (motivo) return { avisados: [], semAviso: motivo };
  const { alvos, erro } = await alvosDoPcp(usuario);
  if (erro) return { avisados: [], erro };
  const r = await mencionarNaOp({ op: op as unknown as Opl, alvos, texto: textoDoAvisoDaCompra(pedido), usuario, setorOrigem: 'Logística' });
  return { avisados: r.avisados, erro: r.erro, semHistorico: r.semHistorico };
}
