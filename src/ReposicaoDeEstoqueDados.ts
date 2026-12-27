// A busca do item e a gravação do pedido de reposição de estoque (plano do Almoxarifado, 6.7, nona parte, 23/12/2026). Antes eram trechos dentro da janela, em AlmoxarifadoTab.tsx; a busca,
// o texto do erro e o que se grava são os mesmos. Sem estado e sem tela: quem guarda, valida e mostra é a janela (ReposicaoDeEstoqueTela.tsx).
import { bancoAlmoxarifado as supabase } from './banco';
import type { Database } from './banco/tipos.almoxarifado';
import { explicarErroDoBanco } from './ErroDoBanco';
import type { UsuarioLogado } from './UsuarioLogado';
import type { VinculoValue } from './VinculoPicker';

/** O que a busca traz de cada item do cadastro: o suficiente para escolher e para dizer se é fabricação interna. */
export type ItemDaReposicao = Pick<Database['public']['Tables']['cadastro_itens']['Row'], 'id' | 'codigo' | 'nome' | 'origem_producao' | 'setor_fabricante'>;

/** O código da OP a que a solicitação foi ligada, ou nulo (sem vínculo, ou ligada a OS, compra…). É por ele que o PCP confere se a OP está pausada pelo Comercial antes de liberar. */
export const opDaReposicao = (s: { vinculo_tipo?: string | null; vinculo_id?: string | null }): string | null => (s.vinculo_tipo === 'op' && s.vinculo_id ? s.vinculo_id : null);

/** Procura item ativo por código ou nome (até 8). Busca que falha volta como `erro`: nunca deve parecer "Nada encontrado." (7.50). */
export async function buscarItensParaReposicao(texto: string): Promise<{ itens: ItemDaReposicao[]; erro: string }> {
  const { data, error } = await supabase.from('cadastro_itens')
    .select('id,codigo,nome,origem_producao,setor_fabricante')
    .or(`codigo.ilike.%${texto}%,nome.ilike.%${texto}%`).eq('ativo', true).order('nome').limit(8);
  return { erro: error ? error.message : '', itens: error ? [] : (data || []) };
}

/**
 * Grava o pedido: fica "Aguardando Liberação PCP" até alguém do PCP liberar (ver PCPTab.tsx), que então roteia para uma OFI (fabricação interna) ou para Compras, conforme
 * cadastro_itens.origem_producao/setor_fabricante daquele item. Devolve a frase do erro ('' = gravou).
 */
export async function solicitarReposicao({ item, quantidade, motivo, vinculo, usuario }: {
  item: ItemDaReposicao; quantidade: string; motivo: string; vinculo: VinculoValue | null; usuario: UsuarioLogado;
}): Promise<string> {
  const { error } = await supabase.from('almoxarifado_solicitacoes_reposicao').insert([{
    item_id: item.id, item_codigo: item.codigo, item_nome: item.nome,
    quantidade: Number(quantidade), motivo: motivo || null,
    status: 'Aguardando Liberação PCP',
    vinculo_tipo: vinculo?.tipo || null, vinculo_id: vinculo?.id || null, vinculo_descricao: vinculo?.descricao || null,
    criado_por: usuario?.email, criado_por_nome: usuario?.nome,
  }]);
  return error ? explicarErroDoBanco(error) : '';
}
