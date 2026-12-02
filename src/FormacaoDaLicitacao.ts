// A formação de preço de uma licitação (01/12/2026, pedido do setor de Licitações): qual delas vale e os itens do edital que ela traz.
// Era uma função privada da importação antiga do "Contrato e Entregas" (`LicitacaoEntregas.tsx`); passou para cá para a MESMA regra servir também ao botão "Puxar da formação de preço"
// da aba "Itens e saldo" da ata ou do contrato (`ContratosItensDados.ts`): quem ler a formação de uma licitação usa esta função, nunca refaz a escolha.
// Leitura recusada devolve `erro`, nunca "a licitação não tem formação": as duas coisas são diferentes e a tela diz qual.
import { bancoLicitacoes as supabase } from './banco';
import type { ItemDaFormacao, ParamsDaFormacao } from './FormacaoTipos';

export type FormacaoDaLicitacao = {
  id: string; nome: string | null; versao: number | null; vencedora: boolean | null; status: string | null; criado_em: string | null;
  /** As linhas de produto da formação (Lote › Item › Subgrupo › Produto); `quantidadesDosItens` (FormacaoCalculo.ts) as junta nos itens do edital. */
  itens: Partial<ItemDaFormacao>[];
  parametros_globais: Partial<ParamsDaFormacao>;
};

/**
 * A formação de preço de onde sair os itens do edital: a vencedora (a oficial); senão a finalizada mais recente; senão a mais recente.
 * A ligação com a licitação vale de dois jeitos (a tabela de vínculos e a coluna `licitacao_id` da própria formação); a formação excluída o banco já esconde.
 */
export async function formacaoDaLicitacao(licitacaoId: string): Promise<{ formacao: FormacaoDaLicitacao | null; erro: { message?: string } | null }> {
  const { data: vinc, error: erroVinc } = await supabase.from('cotacoes_precos_vinculos').select('cotacao_id')
    .eq('tipo', 'licitacao').eq('processo_id', licitacaoId);
  if (erroVinc) return { formacao: null, erro: erroVinc };
  const ids = (vinc || []).map(v => v.cotacao_id);
  let q = supabase.from('cotacoes_precos').select('id,nome,versao,vencedora,status,itens,parametros_globais,criado_em');
  q = ids.length ? q.or(`licitacao_id.eq.${licitacaoId},id.in.(${ids.join(',')})`) : q.eq('licitacao_id', licitacaoId);
  const { data, error } = await q.order('criado_em', { ascending: false });
  if (error) return { formacao: null, erro: error };
  const lista = data || [];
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
