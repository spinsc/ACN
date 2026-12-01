// O `Livre` comum das telas (PLANO_TIPAGEM.md, leva 33, 01/12/2026). Só anotação: nada aqui muda o que o código faz.
/** objeto lido de coluna jsonb ou montado pela tela em tempo de execução (resumo, linha de relatório, formulário): cada parte lê por nome as chaves que precisa, por isso chave aberta de propósito */
export interface Livre { [campo: string]: any } // any-ok: objeto lido de coluna jsonb ou montado em tempo de execução
