// Tipos de domínio da estrutura de instalação (tipagem, leva 26, 01/12/2026): perguntas e respostas do item ou da OP, regras do veículo e o material
// de cada uma. As linhas vêm do banco com colunas e ligações (`cadastro_itens`, `opcoes`, `condicoes`…) que cada tela lê por nome, então a chave fica
// aberta de propósito, mas os campos que TODA tela usa estão declarados.
/** Uma resposta possível de uma pergunta. */
export type OpcaoE = { id: string; rotulo: string; [outros: string]: any }; // any-ok: colunas e ligações lidas por nome
/** Uma pergunta (da OP ou de um item), com as respostas dentro. */
export type PerguntaE = { id: string; texto?: string; tipo?: string; item_id?: string | null; opcao_pai_id?: string | null; opcoes?: OpcaoE[]; [outros: string]: any }; // any-ok: colunas e ligações lidas por nome
/** Uma regra do veículo com as condições e o material dela. */
export type RegraE = { id: string; condicoes: ItemE[]; materiais: ItemE[]; [outros: string]: any }; // any-ok: colunas e ligações lidas por nome
/** Uma linha de material (fixa, por resposta ou por regra). */
export type MaterialE = { id?: string; [outros: string]: any }; // any-ok: colunas e ligações lidas por nome
/** Um item do catálogo (código, nome, marcas) ou qualquer registro solto da tela. */
export type ItemE = { [campo: string]: any }; // any-ok: o formato muda com o registro
