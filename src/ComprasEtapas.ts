// As etapas do pedido de compra, num lugar só e sem importar nada de tela (25/12/2026): ComprasFluxo.tsx as reexporta com os nomes de sempre.
export const ETAPAS_COMPRA = ['Pendente', 'Em Andamento', 'Aguardando Aprovação', 'Aprovado', 'Comprado', 'Recebido'];
export const DESCARTADA = 'Descartada';
/** As etapas do fluxo e as duas saídas: as colunas do quadro, os grupos da lista e o filtro de status. */
export const ETAPAS_DA_COMPRA = [...ETAPAS_COMPRA, 'Devolvida', DESCARTADA];
