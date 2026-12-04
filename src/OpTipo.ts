// Tipo da OP (a linha de `oples`) que as telas passam de mão em mão.
// PLANO_TIPAGEM.md, etapa 5 (30/11/2026): `op: any` e `opl: any` aparecem em ~160 lugares. Aqui só entram as colunas que o
// banco declara NOT NULL (conferido em `information_schema` na mesma data): são as únicas que se pode afirmar que existem em
// toda OP lida com `select('*')`. Toda outra coluna (são mais de 200) continua valendo como `any` pela assinatura de índice,
// de propósito: a leitura costuma pedir só algumas colunas (`select('id,opl,status_geral')`) e declarar as outras como
// obrigatórias seria mentir. **Coluna que várias telas leem e que a leitura sempre traz pode entrar na lista.**
export type Opl = {
  id: string;
  /** o número da OP, ex.: "A1801.2610" ou "A1801.2610/02" */
  opl: string;
  data_entrada?: string;
  // any-ok: chave aberta de propósito, as telas leem colunas por nome
  [coluna: string]: any;
};
