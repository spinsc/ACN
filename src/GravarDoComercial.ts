// Gravações do Comercial que conferem o que está no banco antes de mudar (Onda 0 do PLANO_COMERCIAL.md, 0.7). O banco responde "ok, 0 linhas" a quem não acha a linha, e a tela
// dizia que salvou; e uma janela antiga passava por cima de quem mexeu depois. Duas regras: o card só muda se ainda está no estágio que a tela mostrava, e a lista de itens
// vendidos só é regravada se ninguém a mudou desde a leitura. Testado nos dois sentidos em src/__tests__/regras/gravar_do_comercial.test.ts.
import { bancoCrm, bancoOp } from './banco';
import { kitFechado } from './MudancaDeVenda';
import type { Database as BancoDoCrm } from './banco/tipos.crm';
import type { Database as BancoDaOp } from './banco/tipos.op';

export const FRASE_CARD_MUDOU = 'O card mudou de lugar (ou foi excluído) desde que esta tela foi aberta. Nada foi gravado: atualize e tente de novo.';
export const FRASE_ITENS_MUDARAM = 'Os itens vendidos desta OP foram mudados por outra pessoa enquanto a janela estava aberta. Nada foi gravado: feche, confira e tente de novo.';

type MudancaDoCard = BancoDoCrm['public']['Tables']['crm_oportunidades']['Update'];

/** Muda o card só se ele ainda está no estágio `estagioEsperado` (o que a tela mostrava). `erro` vazio = gravou. */
export async function gravarCardNoEstagio(card: { id: string; estagio_id?: string | null }, mudanca: MudancaDoCard): Promise<{ erro: string }> {
  let consulta = bancoCrm.from('crm_oportunidades').update(mudanca).eq('id', card.id);
  consulta = card.estagio_id ? consulta.eq('estagio_id', card.estagio_id) : consulta.is('estagio_id', null);
  const { data, error } = await consulta.select('id');
  if (error) return { erro: error.message };
  return { erro: data?.length ? '' : FRASE_CARD_MUDOU };
}

/** Mesmos itens, na mesma ordem (chave ausente e `undefined` são a mesma coisa; a ordem das chaves não conta). */
export function itensIguais(a: unknown, b: unknown): boolean {
  const normal = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(normal);
    if (v && typeof v === 'object') {
      return Object.fromEntries(Object.entries(v as Record<string, unknown>).filter(([, x]) => x !== undefined && x !== null).sort(([x], [y]) => x.localeCompare(y)).map(([k, x]) => [k, normal(x)]));
    }
    return v;
  };
  return JSON.stringify(normal(a ?? [])) === JSON.stringify(normal(b ?? []));
}

type ItensDaOp = BancoDaOp['public']['Tables']['oples']['Update']['itens_vendidos'];

/** Grava `novos` só se a lista no banco ainda é `antes` (a que a tela leu). Leitura recusada não grava. `erro` vazio = gravou. */
export async function gravarItensVendidos(oplId: string, antes: unknown, novos: unknown[], { travarNoKit = false }: { travarNoKit?: boolean } = {}): Promise<{ erro: string }> {
  const { data: atual, error: erroLer } = await bancoOp.from('oples').select('itens_vendidos,status_geral,envio_partes').eq('id', oplId).maybeSingle();
  if (erroLer) return { erro: `Não consegui conferir os itens antes de gravar (${erroLer.message}). Nada foi gravado.` };
  if (!atual) return { erro: 'A OP não foi encontrada (pode ter sido excluída). Nada foi gravado.' };
  if (!itensIguais(atual.itens_vendidos, antes)) return { erro: FRASE_ITENS_MUDARAM };
  // Onda 3 do Comercial (D21): o Almoxarifado pode ter fechado o kit enquanto a pessoa editava
  if (travarNoKit && kitFechado(atual)) return { erro: 'O kit desta OP foi fechado enquanto você editava: os itens só mudam por pedido ("Pedir mudança"). Nada foi gravado.' };
  const { data, error } = await bancoOp.from('oples').update({ itens_vendidos: novos as ItensDaOp }).eq('id', oplId).select('id');
  if (error) return { erro: error.message };
  return { erro: data?.length ? '' : 'A OP não foi alterada (sem permissão ou excluída). Nada foi gravado.' };
}
