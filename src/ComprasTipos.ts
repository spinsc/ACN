// Tipos de domínio do Compras (PLANO_TIPAGEM.md, leva 19, 30/11/2026: piloto do `ComprasTab`, que tinha 175 `any` explícitos).
// Os campos de linha de tabela vêm dos tipos que o banco gera (fatia `compras`: mudou a tabela, regera-se e o `tsc` acusa o que quebrou);
// só o que mora em coluna jsonb (os itens do pedido, as marcas da cotação, as vencedoras) é descrito aqui, à mão.
import type { Database } from './banco/tipos.compras';

type Tabelas = Database['public']['Tables'];

/** Uma linha da lista de itens de um pedido de compra (`pcp_pedidos_compra.itens`, jsonb). Só o nome é obrigatório. */
export type ItemDoPedido = {
  nome: string;
  quantidade?: number | string | null;
  quantidade_comprada?: number | string | null;
  unidade?: string | null;
  valor_unitario?: number | string | null;
  produto_codigo?: string | null;
  fornecedor_sugerido?: string | null;
  link_url?: string | null;
  observacao?: string | null;
  descricao?: string | null;
};

/** Item do pedido já numerado: `indice` é a POSIÇÃO na lista gravada (0-based), que a cotação e a vencedora usam para apontar o item. */
export type ItemNumerado = ItemDoPedido & { indice: number };

/** O que uma cotação diz de UM item do pedido (`pcp_cotacoes_fornecedores.itens`, jsonb). */
export type ItemCotado = { indice: number; nome: string; quantidade: number; valor_unitario: number | null };

export type ServicoDaCotacao = { descricao: string; valor: number };

/** Uma vencedora do pedido (`pcp_pedidos_compra.vencedoras`, jsonb): a cotação e os itens (posições) que ela vence. */
export type VencedoraDoPedido = { cotacao_id: string; itens: number[]; fornecedor?: string; valor?: number; [campo: string]: unknown };

/** A cotação de um fornecedor. O `valor` pode vir somado pela tela (`anexarValoresDosPedidos`), por isso é aberto. */
export interface CotacaoDoPedido extends Omit<Tabelas['pcp_cotacoes_fornecedores']['Row'], 'itens' | 'servicos'> {
  itens: ItemCotado[] | null;
  servicos: ServicoDaCotacao[] | null;
}

export type CentroDeCusto = Tabelas['centros_custo']['Row'];
export type Alcada = Tabelas['compras_alcadas_aprovacao']['Row'];
export type DepartamentoDeCompras = Tabelas['compras_departamentos']['Row'];
export type AprovacaoDoPedido = Tabelas['pcp_aprovacoes']['Row'];

/** Marca de linha do formulário de cotação por itens: o que a pessoa digitou (texto) de cada item do pedido. */
export type ItemDoFormDaCotacao = { indice: number; nome: string; marcado: boolean; quantidade: string; valor_unitario: string };
export type ServicoDoForm = { descricao: string; valor: string };

/** O formulário de cotação (nova ou em edição): tudo texto, como foi digitado. */
export type FormDaCotacao = {
  fornecedor_nome: string; fornecedor_id: string; valor_unitario: string; quantidade: string; condicao_pagamento: string; prazo_entrega: string;
  frete_tipo: string; frete_valor: string; servicos: ServicoDoForm[]; desconto_valor: string; outras_taxas: string; observacoes: string;
  itens_cot?: ItemDoFormDaCotacao[];
  legado?: boolean;
};

/** A linha de `compras_entregas`: a data e o recebimento de cada fornecedor de um pedido. */
export type LinhaDeEntrega = Tabelas['compras_entregas']['Row'];
/** A linha de `op_acompanhamentos` (o andamento escrito na OP ou no pedido). */
export type AcompanhamentoDaOp = Tabelas['op_acompanhamentos']['Row'];

/** O que se grava ao atualizar um pedido de compra (as colunas `itens` e `vencedoras` são jsonb, abertas). */
export type AtualizacaoDoPedido = Tabelas['pcp_pedidos_compra']['Update'];
/** O que se grava ao corrigir uma cotação já lançada. */
export type AtualizacaoDaCotacao = Tabelas['pcp_cotacoes_fornecedores']['Update'];
/** Quem pode aprovar compra (`auth_usuarios` com a marca): só o que as telas leem. */
export type AprovadorDeCompra = { id: string; nome: string; email: string };
/** Uma OP achada na busca do centro de custo. */
export type OpEncontrada = { id: string; opl: string; cliente_nome: string | null; tipo_projeto: string | null };
/** O que a janela de recebimento devolve ao fechar (a Logística recebe UM fornecedor por vez). */
// `nf` e `dia` (11/12/2026): o recebimento em sequência leva a NF e o dia do pedido recebido para o próximo da mesma nota
export type ResultadoDoRecebimentoNaTela = { confere?: boolean; fechou?: boolean; fornecedor?: string; varias?: boolean; faltam?: string[]; erro?: boolean; nf?: string; dia?: string };

/** objeto montado pela tela (alerta, histórico, anexo, formulário de edição): cada parte lê por nome as chaves que precisa, por isso chave aberta de propósito (leva 32, 01/12/2026) */
export interface Livre { [campo: string]: any } // any-ok: objeto lido de coluna jsonb ou montado em tempo de execução
