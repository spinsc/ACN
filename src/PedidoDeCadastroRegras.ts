// Regras do "Pedir cadastro do item" (PLANO_COMERCIAL 6.4). Puro.
import { normalizarBusca } from './SearchUtils';

export const chaveDoPedido = (nome: string): string => normalizarBusca(nome).replace(/\s+/g, ' ').trim().slice(0, 200);

/** Os Admins ativos, menos quem pede e a conta de teste. */
export function alvosDoPedidoDeCadastro(pessoas: { id: unknown; nome: unknown; ativo?: boolean | null }[], autorId: string | null): { id: string; nome: string }[] {
  return pessoas
    .filter((p) => p.ativo !== false && String(p.id) !== String(autorId || '') && !/zzteste/i.test(String(p.nome || '')))
    .map((p) => ({ id: String(p.id), nome: String(p.nome) }));
}

export const textoDoPedidoDeCadastro = (nome: string, onde: string, quem: string): string =>
  `Cadastrar o item "${nome}" (pedido${quem ? ' por ' + quem : ''}${onde ? ' para ' + onde : ''}). A OP não é criada sem o código.`;
