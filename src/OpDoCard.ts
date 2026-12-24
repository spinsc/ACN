// A OP que o sistema monta a partir do card ganho (Onda 0 do PLANO_COMERCIAL.md, 0.1 e 0.3). Antes a montagem morava dentro do CrmTab, não gravava a empresa que venceu (o banco
// punha "ACN" numa venda da DETECH) e mandava o valor do card como TEXTO formatado para a coluna numérica quando o card era salvo pela janela (a OP não era criada).
// Puro, sem banco: testado em src/__tests__/regras/op_do_card.test.ts.
import { textoDaEmpresaNaOp, type CodigoDeEmpresa } from './Empresas';
import { numeroOuNulo } from './LerValor';

/** O número da OP a partir do pedido de venda: A (ACN) ou D (DETECH) + PV de 4 dígitos + "." + ano (2) + mês (2). */
export function numeroDaOpDoPv(empresa: CodigoDeEmpresa, numeroPv: string, agora: Date = new Date()): string {
  const aa = String(agora.getFullYear()).slice(-2);
  const mm = String(agora.getMonth() + 1).padStart(2, '0');
  return `${empresa === 'ACN' ? 'A' : 'D'}${(numeroPv || '').padStart(4, '0')}.${aa}${mm}`;
}

/** O valor do card como NÚMERO: vem do banco como número e da janela como texto em português ("1.234,56"). Vazio ou ilegível é nulo, nunca zero nem texto. */
export function valorDoCard(valor: unknown): number | null {
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null;
  return numeroOuNulo(valor);
}

/** O que a montagem lê do card (a linha do banco ou o formulário da janela). */
export type CardParaOp = {
  id: string;
  valor_registrado?: unknown;
  orgao?: string | null;
  titulo?: string | null;
  responsavel_nome?: string | null;
  fluxo_entrega?: string | null;
  destino_cidade?: string | null;
  destino_uf?: string | null;
  destino_cep?: string | null;
};

export function moldeDaOpDoCard({ card, empresa, numero, itens, origemVenda, usuario, hoje }: {
  card: CardParaOp; empresa: CodigoDeEmpresa; numero: string; itens: unknown[]; origemVenda: string | null;
  usuario: { nome?: string | null; email?: string | null } | null | undefined; hoje: string;
}) {
  return {
    opl: numero,
    faturamento_empresa: textoDaEmpresaNaOp(empresa),
    itens_vendidos: itens,
    // 03/12/2026 (pedido do usuário): o modelo NÃO é o título do card; o carro entra pelo veículo do catálogo, escolhido em "Editar"
    modelo: null as string | null,
    valor_total: valorDoCard(card.valor_registrado),
    cliente_nome: card.orgao || card.titulo || null,
    responsavel_comercial: card.responsavel_nome || null,
    data_entrada: hoje,
    criado_por_nome: usuario?.nome ?? null,
    criado_por: usuario?.email ?? null,
    crm_oportunidade_id: card.id,
    origem_venda: origemVenda,
    fluxo_entrega: card.fluxo_entrega || null,
    destino_cidade: card.destino_cidade || null,
    destino_uf: card.destino_uf || null,
    destino_cep: card.destino_cep || null,
  };
}
