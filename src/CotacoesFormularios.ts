// Tipos da tela de Cotações (PLANO_TIPAGEM.md, leva 31, 01/12/2026). Só anotação: nada aqui muda o que o código faz.
/** item de uma formação, proposta, aprovação ou linha de busca montada pela tela: cada parte lê por nome as chaves que precisa, por isso chave aberta de propósito */
export interface Livre { [campo: string]: any } // any-ok: objeto lido de coluna jsonb ou montado em tempo de execução
