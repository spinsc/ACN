// A formação de preço de uma licitação (01/12/2026, pedido do setor de Licitações): qual delas vale e os itens do edital que ela traz.
// Era uma função privada da importação antiga do "Contrato e Entregas" (`LicitacaoEntregas.tsx`); passou para cá para a MESMA regra servir também ao botão "Puxar da formação de preço"
// da aba "Itens e saldo" da ata ou do contrato (`ContratosItensDados.ts`): quem ler a formação de uma licitação usa esta função, nunca refaz a escolha.
// Leitura recusada devolve `erro`, nunca "a licitação não tem formação": as duas coisas são diferentes e a tela diz qual.
import { bancoLicitacoes as supabase } from './banco';
import type { FormacaoDaVenda } from './FormacaoTipos';

export type FormacaoDaLicitacao = {
  id: string; nome: string | null; versao: number | null; vencedora: boolean | null; status: string | null; criado_em: string | null;
  /** As linhas de produto da formação (Lote › Item › Subgrupo › Produto); `quantidadesDosItens` (FormacaoCalculo.ts) as junta nos itens do edital. */
  itens: FormacaoDaVenda['itens'];
  parametros_globais: FormacaoDaVenda['parametros_globais'];
};

/**
 * A formação de preço de onde sair os itens do edital: a vencedora (a oficial); senão a finalizada mais recente; senão a mais recente.
 * A ligação com a licitação vale de dois jeitos (a tabela de vínculos e a coluna `licitacao_id` da própria formação); a formação excluída o banco já esconde.
 * Etapa 17, onda 6e: vem pela função `formacao_itens_da_venda`, SEM preço, e por isso vale também para a formação que a pessoa não pode abrir.
 */
export async function formacaoDaLicitacao(licitacaoId: string): Promise<{ formacao: FormacaoDaLicitacao | null; erro: { message?: string } | null }> {
  const { data, error } = await supabase.rpc('formacao_itens_da_venda', { p_licitacao: licitacaoId });
  if (error) return { formacao: null, erro: error };
  const lista = (data || []) as FormacaoDaVenda[];   // da mais nova para a mais antiga
  const c = lista.find(x => x.vencedora) || lista.find(x => x.status === 'finalizada') || lista[0] || null;
  if (!c) return { formacao: null, erro: null };
  return {
    formacao: {
      id: c.id, nome: c.nome ?? null, versao: c.versao ?? null, vencedora: c.vencedora ?? null, status: c.status ?? null, criado_em: c.criado_em ?? null,
      itens: Array.isArray(c.itens) ? c.itens : [],
      parametros_globais: c.parametros_globais && typeof c.parametros_globais === 'object' ? c.parametros_globais : {},
    },
    erro: null,
  };
}
