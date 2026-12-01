// Tipos de domínio da Garantia (tipagem, leva 25, 01/12/2026). A ficha é a linha de `garantia_atendimentos`; avaliação, custos, peças, apontamentos,
// autorizações e histórico moram em colunas jsonb que o modelo (GarantiaModelo.ts) lê e reescreve por nome de campo, então os objetos de dentro
// ficam com chave aberta DE PROPÓSITO.
import type { Database } from './banco/tipos.garantia';

type Tabelas = Database['public']['Tables'];

/** A ficha de garantia: a linha do banco, com as colunas jsonb abertas. */
export type FichaG = Tabelas['garantia_atendimentos']['Row'] & { [outros: string]: any }; // any-ok: campos que o modelo lê por nome (jsonb)
/** Uma linha de lista dentro da ficha (custo, peça, apontamento, autorização, evento do histórico…). */
export type ItemG = { [campo: string]: any }; // any-ok: o formato muda com a lista
/** Os campos que uma operação do modelo recebe da tela (parecer, motivo, valores…): o formato muda com a operação. */
export type RegistroG = { [campo: string]: any }; // any-ok: o formato muda com a operação
