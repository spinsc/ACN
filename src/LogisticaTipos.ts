// Tipos de domínio da Logística (PLANO_TIPAGEM.md, leva 29, 01/12/2026). Só anotação: nada aqui muda o que o código faz.
// A linha de cada tabela vem dos tipos do banco (fatia logística); a assinatura de índice deixa como `any` o que a tela acrescenta ao
// registro depois de lido (nome da OP ligada, selos calculados), no mesmo padrão de `DominioTipos.ts` e `EstoqueTipos.ts`.
import type { Database } from './banco/tipos.logistica';

type Tabelas = Database['public']['Tables'];
type Linha<T extends keyof Tabelas> = Tabelas[T] extends { Row: infer R } ? R : never;

/** um frete (`pcp_fretes`) */
export interface FreteLog extends Linha<'pcp_fretes'> { [campo: string]: any } // any-ok: colunas que a tela acrescenta
/** uma cotação de frete (`pcp_cotacoes_fretes`) */
export interface CotacaoFrete extends Linha<'pcp_cotacoes_fretes'> { [campo: string]: any } // any-ok: colunas que a tela acrescenta
/** uma faixa de alçada de aprovação de frete (`fretes_alcadas_aprovacao`) */
export interface AlcadaFrete extends Linha<'fretes_alcadas_aprovacao'> { [campo: string]: any } // any-ok: colunas que a tela acrescenta
/** uma aprovação de frete (`pcp_aprovacoes_fretes`) */
export interface AprovacaoFrete extends Linha<'pcp_aprovacoes_fretes'> { [campo: string]: any } // any-ok: colunas que a tela acrescenta
/** um manifesto de recebimento (`logistica_manifestos`) */
export interface ManifestoLog extends Linha<'logistica_manifestos'> { [campo: string]: any } // any-ok: colunas que a tela acrescenta
/** objeto de resultado ou de formulário montado em tempo de execução, lido por nome */
export interface Livre { [campo: string]: any } // any-ok: objeto montado em tempo de execução, lido por nome
