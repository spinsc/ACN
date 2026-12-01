// Tipos das peças compartilhadas das telas de OP (PLANO_TIPAGEM.md, leva 32, 01/12/2026). Só anotação: nada aqui muda o que o código faz.
/** registro lido ou montado pela tela (OP parcial, pendência, andamento, demanda): cada parte lê por nome as chaves que precisa, por isso chave aberta de propósito */
export interface Livre { [campo: string]: any } // any-ok: objeto lido de coluna jsonb ou montado em tempo de execução
