// Tipos de domínio dos registros que as telas passam de mão em mão (PLANO_TIPAGEM.md, etapa 5, leva 14, 30/11/2026).
// Cada um é a LINHA da tabela, com os tipos que o banco gera (fatia do módulo: mudou a tabela, regera-se e o `tsc` acusa o que
// quebrou) mais a assinatura de índice, que deixa como `any` o que a tela acrescenta ao registro depois de lido. É interface, e não
// `Row & Record<string, any>`, porque na interseção o `any` do índice apagaria o tipo de cada campo conhecido.
// A OP e o pedido de compra têm arquivo próprio (`OpTipo.ts`, `PedidoCompraTipo.ts`).
import type { Database as BancoAlmoxarifado } from './banco/tipos.almoxarifado';
import type { Database as BancoCrm } from './banco/tipos.crm';
import type { Database as BancoLicitacoes } from './banco/tipos.licitacoes';

type LinhaDeItem = BancoAlmoxarifado['public']['Tables']['cadastro_itens']['Row'];
type LinhaDeCliente = BancoCrm['public']['Tables']['clientes']['Row'];
type LinhaDeCard = BancoCrm['public']['Tables']['crm_oportunidades']['Row'];
type LinhaDeLicitacao = BancoLicitacoes['public']['Tables']['licitacoes']['Row'];
type LinhaDeFormacao = BancoLicitacoes['public']['Tables']['cotacoes_precos']['Row'];

/** um item do Cadastro de itens (`cadastro_itens`) */
export interface ItemCadastro extends LinhaDeItem { [campo: string]: any } // any-ok: chave aberta de propósito, as telas leem colunas por nome
/** um cliente (`clientes`) */
// any-ok: chave aberta de propósito, as telas leem colunas por nome
export interface Cliente extends LinhaDeCliente { [campo: string]: any }
/** um card do CRM (`crm_oportunidades`; a visão `crm_oportunidades_basico` não traz tudo: leitura da visão volta como `any`) */
export interface CardCrm extends LinhaDeCard { [campo: string]: any } // any-ok: chave aberta de propósito, as telas leem colunas por nome
/** uma licitação (`licitacoes`) */
export interface Licitacao extends LinhaDeLicitacao { [campo: string]: any } // any-ok: chave aberta de propósito, as telas leem colunas por nome
/** uma formação de preços (`cotacoes_precos`) */
export interface Formacao extends LinhaDeFormacao { [campo: string]: any } // any-ok: chave aberta de propósito, as telas leem colunas por nome
