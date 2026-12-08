// "Copiar card" no menu ⋯ do Comercial (08/12/2026, pedido do Matheus). A cópia abre o card novo já preenchido; nada é gravado até salvar.
// Decidido com ele: vão só os DADOS do card (sem arquivos nem formação de preços) e a cópia entra na primeira coluna do funil.
// A lista do que vai é fechada de propósito: coluna nova de andamento nunca vem junto por esquecimento. Ficam de fora o nº do PV e da proposta,
// as datas do processo original (sessão, próximo contato, prazos, chegada), a temperatura, a perda, o processo vinculado, OPs, vendas e histórico.

/** Campos que a janela do card novo mostra (a pessoa confere e muda antes de salvar). */
export const CAMPOS_DA_JANELA = [
  'titulo', 'tipo_licitacao', 'numero_edital', 'orgao', 'carros_previstos', 'valor_registrado', 'valor_acn', 'faturamento_empresa',
  'cliente_id', 'responsavel_id', 'responsavel_nome', 'nome_contato', 'contato', 'contato_email', 'participantes',
] as const;

/** Campos que a janela do card novo não mostra e que são gravados junto ao salvar a cópia (aparecem no card aberto). */
export const CAMPOS_EXTRAS = [
  'setor_venda', 'tipo_negocio', 'classificacao', 'prioridade', 'marcadores', 'portal', 'uasg', 'objeto_principal',
  'cliente_final', 'veiculo_modelo', 'quantidade', 'local_instalacao', 'destino_cep', 'destino_cidade', 'destino_uf', 'fluxo_entrega',
  'ctrl_prazo_garantia', 'areas_livres',
] as const;

const escolher = (card: object, campos: readonly string[]): Record<string, unknown> => {
  const origem = card as Record<string, unknown>;
  const saida: Record<string, unknown> = {};
  for (const c of campos) if (origem[c] !== null && origem[c] !== undefined) saida[c] = origem[c];
  return saida;
};

export const tituloDaCopia = (titulo: unknown): string => `${String(titulo ?? '').trim().replace(/( \(cópia\))+$/, '')} (cópia)`;

export const dadosDaCopiaDoCard = (card: object): { janela: Record<string, unknown>; extras: Record<string, unknown> } => ({
  janela: { ...escolher(card, CAMPOS_DA_JANELA), titulo: tituloDaCopia((card as { titulo?: unknown }).titulo) },
  extras: escolher(card, CAMPOS_EXTRAS),
});
