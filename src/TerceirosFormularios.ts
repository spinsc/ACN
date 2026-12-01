// Tipos dos formulários da janela do serviço de terceiros (PLANO_TIPAGEM.md, leva 31, 01/12/2026). Só anotação.
/** formulário de edição montado pela tela (texto digitado, peças, anexos): lido e trocado campo a campo por nome, por isso chave aberta de propósito */
export interface Livre { [campo: string]: any } // any-ok: objeto de formulário montado em tempo de execução
