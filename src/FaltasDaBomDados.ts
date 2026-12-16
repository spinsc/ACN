// A parte da porteira da BOM (Onda 2 do PCP, 16/12/2026) que lê o banco. Leitura recusada NUNCA vale como "tudo certo": barra, com a frase do porquê.
import { bancoOp as supabase } from './banco';
import { itensConjunto } from './ConfigEstrutura';
import { explicarErroDoBanco } from './ErroDoBanco';
import { bloqueiosDaBom, fraseDosBloqueios, type LinhaDaEstrutura } from './FaltasDaBom';

/** Quais destes itens estão desativados no cadastro. */
export async function lerDesativados(idsDosItens: string[]): Promise<{ ids: Set<string>; erro: string }> {
  if (!idsDosItens.length) return { ids: new Set(), erro: '' };
  const { data, error } = await supabase.from('cadastro_itens').select('id').in('id', idsDosItens).eq('ativo', false);
  if (error) return { ids: new Set(), erro: explicarErroDoBanco(error) };
  return { ids: new Set((data || []).map((x) => String(x.id))), erro: '' };
}

export const idsDosItensDaLista = (linhas: readonly LinhaDaEstrutura[]): string[] => [...new Set(linhas.map((l) => String(l.item_id || '')).filter(Boolean))].sort();

/** A BOM GRAVADA destas OPs passa na porteira? Devolve a frase vermelha, ou null se passa. A OP que a leitura não devolveu fica para a gravação conferida dizer que mudou. */
export async function bomGravadaBarra(idsDasOps: string[]): Promise<string | null> {
  const naoConferida = (porque: string) => `Não foi possível conferir a BOM gravada antes de liberar o kiting (${porque}). Nada foi liberado: tente de novo.`;
  try {
    const { data, error } = await supabase.from('oples').select('id,opl,bom_itens').in('id', idsDasOps);
    if (error) return naoConferida(explicarErroDoBanco(error));
    const ops = (data || []) as { id: string; opl: string | null; bom_itens: unknown }[];
    const listaDe = (o: { bom_itens: unknown }) => (Array.isArray(o.bom_itens) ? (o.bom_itens as LinhaDaEstrutura[]) : []);
    const conj = (await itensConjunto()).map((c) => String(c.id));
    const des = await lerDesativados(idsDosItensDaLista(ops.flatMap(listaDe)));
    if (des.erro) return naoConferida(des.erro);
    const ruins = ops.map((o) => ({ o, b: bloqueiosDaBom(listaDe(o), { idsConjunto: conj, desativados: des.ids }) })).filter((x) => x.b.length);
    if (!ruins.length) return null;
    const detalhes = ruins.slice(0, 5).map(({ o, b }) => ({ tipo: b[0].tipo, texto: `OP ${o.opl}: ${b.map((x) => x.texto).join('; ')}` }));
    const resto = ruins.length > 5 ? `\n… e mais ${ruins.length - 5} OP(s).` : '';
    return fraseDosBloqueios('liberar o kiting (acerte a BOM no botão CONFIGURAR)', detalhes) + resto;
  } catch (e: unknown) {
    return naoConferida(explicarErroDoBanco(e));
  }
}
