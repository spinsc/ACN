// "Envio direto" pelo TIPO da OP (PLANO_PCP 7.2, 23/12/2026): a OP que não passa pela produção porque o que se vende é um envio de material ou de produto, ou uma demanda direta à Engenharia.
// Havia três cópias desta conta (PCP, Engenharia e Configurar OP). O critério pelo FLUXO de entrega (`ehEnvio`, o que vale hoje) continua sendo de quem o usa; este é o critério antigo,
// por texto do tipo e pela marca `item_envio`, que fica como reserva para as OPs anteriores à regra do fluxo.
export const TIPOS_ENVIO_DIRETO = ['Envio de Material para Terceiro', 'Envio de Produto Vendido', 'Demanda Direta para Engenharia'];

export const ehEnvioDiretoDoTipo = (op: object | null | undefined): boolean => {
  const o = op as { item_envio?: unknown; tipo_projeto?: unknown } | null | undefined;
  return o?.item_envio === true || TIPOS_ENVIO_DIRETO.some((t) => String(o?.tipo_projeto || '').includes(t));
};
