// Tipos dos Relatórios (PLANO_TIPAGEM.md, leva 30, 01/12/2026). Só anotação: nada aqui muda o que o código faz.
/** linha de relatório montada pela tela (junção de tabelas, soma por vendedor, agrupamento): cada relatório acrescenta as chaves que precisa e lê por nome, por isso chave aberta de propósito */
export interface Livre { [campo: string]: any } // any-ok: objeto de resultado montado em tempo de execução, lido por nome
