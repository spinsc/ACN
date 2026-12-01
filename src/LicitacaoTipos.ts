// Tipos da janela da licitação (PLANO_TIPAGEM.md, leva 30, 01/12/2026). Só anotação: nada aqui muda o que o código faz.
/** registro montado ou lido pela janela (contato, parceiro, documento, formulário de edição): cada parte acrescenta as chaves que precisa e lê por nome, por isso chave aberta de propósito */
export interface Livre { [campo: string]: any } // any-ok: objeto de formulário e linha de lista lidos por nome
/** as áreas livres da licitação (`licitacoes.areas_livres`): o texto de cada aba, pela chave dela */
export type AreasLivres = Record<string, string>;
