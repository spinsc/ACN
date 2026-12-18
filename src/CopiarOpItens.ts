// ─────────────────────────────────────────────────────────────────────────────
// COPIAR OP — copiar ou não os ITENS VENDIDOS (pedido do usuário em 11/12/2026)
//
// Por que existe: o vendedor copiou uma OP para um lote de carros que não levam os mesmos itens; a cópia trouxe os itens vendidos da OP de origem para todos e ficou tudo confuso
// (as OPs 1897.2612 e 1898.2612 foram excluídas). A janela "Copiar OP" passa a perguntar: copiar os itens vendidos ou não.
//
// O que "itens vendidos" arrasta junto (decisão tomada aqui, sem consultar, porque tudo isto SAI dos itens): a lista de material (BOM) é montada do que foi vendido, o kit é o conjunto
// vendido e as respostas sobre o carro (outra tabela, op_configuracao_respostas) respondem às perguntas dos itens da venda. Copiar a BOM e as respostas de itens que não vieram
// deixaria na OP material e respostas de um item que ela não tem. Quem não copia os itens lança os dados da OP depois, em "Editar OP".
// O VALOR da OP e a quantidade NÃO saem junto: são da venda, não da lista de itens (a pessoa corrige na edição, se for outro).
//
// Arquivo só de regras puras (sem banco nem tela) para o teste ler direto: teste_copiar_op_itens_regras.mjs.
// ─────────────────────────────────────────────────────────────────────────────

/** As colunas da OP que nascem dos itens vendidos e por isso só vêm quando os itens vêm. */
export const CAMPOS_DOS_ITENS_VENDIDOS = ['itens_vendidos', 'bom_itens', 'composicao_comercial', 'kit_produto_id', 'kit_nome', 'kit_itens', 'bom_estrutura'];

/** O que fica em cada uma quando a OP nasce sem itens: o mesmo que o banco assume para uma OP sem item lançado (as listas vazias; o kit, nulo). Uma lista nova a cada chamada: as OPs de um lote não dividem a mesma lista. */
export const vazioDosItensVendidos = (): Record<string, unknown> => ({
  itens_vendidos: [], bom_itens: [], composicao_comercial: [], kit_produto_id: null, kit_nome: null, kit_itens: null, bom_estrutura: null,
});

/** Tira dos dados da cópia o que vem dos itens vendidos (e põe o vazio no lugar, sem deixar o banco decidir). `copiarItens` ausente vale "copiar", como sempre foi. */
export function semItensSeForOCaso<T extends Record<string, unknown>>(dados: T, copiarItens: boolean | undefined): T {
  if (copiarItens !== false) return dados;
  return { ...dados, ...vazioDosItensVendidos() } as T;
}

/** As respostas sobre o carro só vão junto com os itens. */
export const copiaAsRespostas = (copiarItens: boolean | undefined): boolean => copiarItens !== false;

/** Quantas linhas de itens vendidos a OP de origem tem (a janela só pergunta quando há o que copiar). */
export function quantosItensVendidos(origem: unknown): number {
  const lista = (origem as { itens_vendidos?: unknown } | null | undefined)?.itens_vendidos;
  return Array.isArray(lista) ? lista.length : 0;
}

/** O que a cópia leva, escrito para a janela. Sem os itens, saem também a lista de material e as respostas sobre o carro. */
export function levaDaOp(copiarItens: boolean | undefined): string[] {
  const comItens = copiarItens !== false;
  return [
    'cliente, empresa, tipo de projeto, fluxo de entrega, origem da venda, responsável comercial e vínculo com o card do CRM ou a licitação',
    comItens
      ? 'itens vendidos (com quem separa cada linha), resumo dos serviços, especificações, serviço de terceiro e observações'
      : 'resumo dos serviços, especificações, serviço de terceiro e observações',
    ...(comItens ? ['lista de material (BOM) e as respostas sobre o carro'] : []),
    'quantidade, valores, prazo de entrega, garantia, frete, endereço de entrega e dados de faturamento',
    'o veículo do catálogo (o modelo) e os documentos anexados (proposta, orçamento e outros arquivos)',
  ];
}

/** O que a cópia não leva, escrito para a janela. */
export function naoLevaDaOp(copiarItens: boolean | undefined): string[] {
  return [
    ...(copiarItens === false ? ['os itens vendidos, a lista de material (BOM) e as respostas sobre o carro — a OP nasce sem eles, e quem copia lança os itens de cada OP em "Editar OP"'] : []),
    'chassi, placa, seriais dos itens e a data de chegada do veículo',
    'as fotos do veículo e as fotos e o checklist anexados',
    'o andamento: status, liberações, kit separado, embalagem, qualidade, nota fiscal, equipe da produção, notas e histórico — a cópia nasce como OP nova, "Em Espera PCP" (a OP "Somente serviço de terceiro" nasce em "Aguardando serviço de terceiro", com os serviços já abertos, e a de Rádio sem veículo em envio de material nasce direto na fila do Telecom, sem passar pelo PCP)',
  ];
}

/** A frase do histórico da OP nova: diz de onde veio e, quando é o caso, que os itens ficaram para trás. */
export function eventoDaCopia(numeroDaOrigem: string, copiarItens: boolean | undefined): string {
  return `OP criada como cópia da OP ${numeroDaOrigem}${copiarItens === false ? ' (sem os itens vendidos: lançar os itens desta OP)' : ''}`;
}
