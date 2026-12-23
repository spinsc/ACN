// PCP 3.4 (18/12/2026): depois de mudar a estrutura, a Engenharia vê quais OPs ficaram com a lista de material desatualizada, e onde estão.
// Só entram OPs que guardaram a foto da estrutura (`oples.bom_estrutura`); a conta é a mesma do selo "BOM defasada" da triagem.
import { bancoOp as supabase } from './banco';
import { lerPaginado } from './LerPaginado';
import { explicarErroDoBanco } from './ErroDoBanco';
import { lerSinaisDaEstrutura, esquecerSinaisDaEstrutura } from './SinaisDaEstruturaDados';
import type { OpDoSinal } from './SinaisDaEstrutura';

export type ContextoDaMudanca = { veiculoId?: string | null; itemId?: string | null };

const NO_PCP = ['Em Espera Engenharia', 'Devolvida para Engenharia', 'Em Analise Engenharia', 'Em Espera PCP', 'Devolvida PCP', 'Devolvida Comercial'];
const NO_ALMOX = ['Aguardando Almox'];
const DEPOIS_DO_KIT = ['Kit OK - Aguardando PCP', 'Aguardando Inicio Producao', 'Em Producao'];
export const ETAPAS_COM_LISTA_EM_USO = [...NO_PCP, ...NO_ALMOX, ...DEPOIS_DO_KIT];

type OpAfetada = { opl?: string | null; status_geral?: string | null };

/** A mudança pode alcançar esta OP? O carro escolhido na tela ou o item que ela vende; sem nenhum dos dois (pergunta da OP), todas. */
export function alcancadaPelaMudanca(o: { veiculo_id?: unknown; itens_vendidos?: unknown }, { veiculoId, itemId }: ContextoDaMudanca): boolean {
  if (!veiculoId && !itemId) return true;
  const itens = Array.isArray(o.itens_vendidos) ? (o.itens_vendidos as { item_id?: unknown }[]) : [];
  return (!!veiculoId && String(o.veiculo_id) === veiculoId) || (!!itemId && itens.some((i) => String(i.item_id) === itemId));
}

/** O aviso para quem mudou a estrutura. Vazio quando nenhuma OP ficou desatualizada. */
export function textoDasAfetadas(ops: readonly OpAfetada[]): string {
  if (!ops.length) return '';
  const nomes = (etapas: string[]) => ops.filter((o) => etapas.includes(String(o.status_geral))).map((o) => String(o.opl)).sort();
  const parte = (rotulo: string, lista: string[]) => (lista.length ? `${rotulo}: ${lista.slice(0, 12).join(', ')}${lista.length > 12 ? ` e mais ${lista.length - 12}` : ''}.` : '');
  const pcp = nomes(NO_PCP), almox = nomes(NO_ALMOX), feito = nomes(DEPOIS_DO_KIT);
  return [
    `A estrutura mudou e ${ops.length === 1 ? '1 OP ficou' : `${ops.length} OPs ficaram`} com a lista de material desatualizada.`,
    parte('Na fila do PCP (ele vê "BOM defasada")', pcp),
    parte('No Almoxarifado', almox),
    parte('Com o kit já separado', feito),
    almox.length || feito.length ? 'Fale com o PCP: ele puxa a OP de volta se o kit não começou.' : '',
  ].filter(Boolean).join(' ');
}

export async function lerOpsAfetadas(contexto: ContextoDaMudanca): Promise<{ texto: string; erro: string }> {
  try {
    const todas = await lerPaginado<OpDoSinal & OpAfetada>(() => supabase.from('oples')
      .select('id,opl,status_geral,veiculo_id,tipo_projeto,itens_vendidos,bom_itens,bom_estrutura')
      .not('bom_estrutura', 'is', null).in('status_geral', ETAPAS_COM_LISTA_EM_USO).order('id'));
    const alvo = todas.filter((o) => alcancadaPelaMudanca(o, contexto));
    if (!alvo.length) return { texto: '', erro: '' };
    esquecerSinaisDaEstrutura();   // a base guardada é de antes da mudança
    const { sinais, erro } = await lerSinaisDaEstrutura(alvo);
    if (erro) return { texto: '', erro };
    return { texto: textoDasAfetadas(alvo.filter((o) => sinais.get(String(o.id))?.mudou)), erro: '' };
  } catch (e: unknown) {
    return { texto: '', erro: explicarErroDoBanco(e) };
  }
}
