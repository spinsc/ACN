// Tipos de domínio do Estoque (PLANO_TIPAGEM.md, leva 27, 01/12/2026). Só anotação: nada aqui muda o que o código faz.
// A linha de cada tabela vem dos tipos do banco (fatia almoxarifado); a assinatura de índice deixa como `any` o que a tela acrescenta
// ao registro depois de lido (saldo calculado, nomes de ligações), no mesmo padrão de `DominioTipos.ts`.
import type { Database } from './banco/tipos.almoxarifado';
import type { ItemCadastro } from './DominioTipos';

type Tabelas = Database['public']['Tables'];
type Linha<T extends keyof Tabelas> = Tabelas[T] extends { Row: infer R } ? R : never;

/** quantidade ou saldo digitado ou lido do banco: a conta passa por `num()`, que aceita número, texto com vírgula ou vazio */
export type Qtd = number | string | null | undefined;

/** categoria do estoque (`estoque_categorias`) */
export interface CategoriaEstoque extends Linha<'estoque_categorias'> { [campo: string]: any } // any-ok: colunas que a tela acrescenta
/** movimento do extrato (`estoque_movimentos`), com o nome do item quando a tela o junta */
export interface MovimentoEstoque extends Linha<'estoque_movimentos'> { [campo: string]: any } // any-ok: colunas que a tela acrescenta
/** reserva de material de uma OP (`estoque_reservas`) */
export interface ReservaEstoque extends Linha<'estoque_reservas'> { [campo: string]: any } // any-ok: colunas que a tela acrescenta
/** material de um chicote (`chicote_materiais`) */
export interface MaterialDoChicote { id: string; quantidade: number; material_item_id: string; material: Pick<ItemCadastro, 'id' | 'codigo' | 'nome' | 'unidade' | 'controla_estoque' | 'estoque_atual'>; [campo: string]: any } // any-ok: a leitura traz só estas colunas e a conta de consumo acrescenta outras (aConsumir)
/** demanda de setor (`demandas_setoriais`), a fila de fabricação */
export interface DemandaDoSetor extends Linha<'demandas_setoriais'> { [campo: string]: any } // any-ok: colunas que a tela acrescenta
/** linha de uma lista de material (BOM ou kit): só o `item_id` é certo, o resto varia com a origem da lista */
export interface LinhaDeMaterial { item_id?: string | null; [campo: string]: any } // any-ok: a lista vem de BOM, kit ou conferência, cada uma com as suas colunas
/** resultado montado pela tela (pedido aberto, falha, linha do resumo): cada função devolve as chaves que precisa e quem lê escolhe, por isso chave aberta de propósito */
export interface Livre { [campo: string]: any } // any-ok: objeto de resultado montado em tempo de execução, lido por nome
