// Tipos de domínio do Desenvolvimento de produto (tipagem, leva 25, 01/12/2026).
// A demanda é a linha de `engenharia_desenvolvimento`; as etapas, o histórico e os dados de cada entregável moram em colunas jsonb que o modelo
// (DesenvolvimentoModelo.ts) lê e reescreve por nome de campo, então os objetos de dentro ficam com chave aberta DE PROPÓSITO.
import type { Database } from './banco/tipos.desenvolvimento';

type Tabelas = Database['public']['Tables'];

/** A demanda de desenvolvimento: a linha do banco, com as colunas jsonb abertas (etapas, histórico, mudanças e espera de material). */
export type DemandaDev = Tabelas['engenharia_desenvolvimento']['Row'] & { [outros: string]: any }; // any-ok: campos que o modelo lê por nome (jsonb)
/** Uma etapa da demanda (status, responsável, entregáveis, porta de decisão…): objeto jsonb que o modelo reescreve campo a campo. */
export type EtapaDev = { [campo: string]: any }; // any-ok: jsonb com o formato do modelo
/** O que um entregável guarda em `dados`: o formato muda com o entregável (requisitos, riscos, testes…). */
export type DadosDev = { [campo: string]: any }; // any-ok: o formato muda com o entregável
/** Um item de lista dentro dos dados (requisito, risco, teste, protótipo…). */
export type ItemDev = { [campo: string]: any }; // any-ok: o formato muda com a lista
/** Uma decisão, uma ressalva, uma mudança, um evento do histórico: objetos pequenos de jsonb. */
export type RegistroDev = { [campo: string]: any }; // any-ok: jsonb com o formato do registro
export type EventoDev = { em: string; por: string; tipo: string; etapa: string | null; texto: string | null };
