// Tipos de domínio do RH (tipagem, leva 22, 01/12/2026): as linhas vêm do banco (fatia rh) e a pessoa ganha, depois de lida, os
// departamentos e os cargos que a tela junta a ela (`anexarDepartamentos` e `anexarCargos`).
import type { Database } from './banco/tipos.rh';

type Tabelas = Database['public']['Tables'];

export type LinhaFuncionario = Tabelas['rh_funcionarios']['Row'];
/** A pessoa como a tela do RH a usa: a linha do banco mais os departamentos e cargos anexados depois da leitura. */
export type Funcionario = LinhaFuncionario & { departamentos?: string[]; departamento_ids?: string[]; cargos?: string[]; cargo_ids?: string[] };
export type Lancamento = Tabelas['rh_lancamentos']['Row'];
export type Autorizacao = Tabelas['rh_autorizacoes']['Row'];
export type FechamentoComissao = Tabelas['rh_comissoes_fechamento']['Row'];
