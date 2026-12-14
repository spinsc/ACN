// Tipo do pedido de compra (a linha de `pcp_pedidos_compra`) que as telas e as funções do Compras passam de mão em mão.
// PLANO_TIPAGEM.md, etapa 5 (30/11/2026): `pedido: any` aparecia em 36 lugares. Os campos conhecidos vêm dos tipos que o banco gera
// (fatia `compras`: mudou a tabela, regera-se e o `tsc` acusa o que quebrou); a assinatura de índice deixa passar o que a tela
// acrescenta ao pedido depois de lido (`valor_total` vindo de `comValorDoPedido`, listas montadas na hora, campos de tela),
// que continua valendo como `any`. É interface, e não `Row & Record<string, any>`, porque na interseção o `any` do índice
// apagaria o tipo de cada campo conhecido.
import type { Database } from './banco/tipos.compras';
import type { Livre } from './LivreTipos';

type LinhaDoPedido = Database['public']['Tables']['pcp_pedidos_compra']['Row'];

export interface PedidoCompra extends LinhaDoPedido {
  // as duas colunas jsonb são listas que a tela lê item a item: com o tipo `Json` cada uso pediria um cast
  itens: any;   // any-ok: lista montada pelas telas (jsonb do pedido), lida campo a campo; tipar aqui obriga a converter em todo lugar que a usa
  vencedoras: Livre | null;
  // any-ok: chave aberta de propósito, as telas leem colunas por nome
  [campo: string]: any;
}
