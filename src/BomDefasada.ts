// PCP 3.4 (18/12/2026): "BOM × estrutura de hoje". Decidido com o Matheus: só avisa quando a estrutura MUDA DEPOIS de a lista ser montada.
// Para isso a OP guarda (`oples.bom_estrutura`) o que a estrutura do carro pedia quando a lista foi montada; o ajuste que o PCP faz à mão não gera aviso,
// e lista montada antes disso (sem a foto) não é avisada. Regras puras; quem lê o banco é `SinaisDaEstruturaDados.ts`.
import { diferencaDeMaterial, type DiferencaDeMaterial } from './CalculoDaEstrutura';

export type LinhaDaFoto = { item_id: string | null; nome: string; codigo?: string; unidade?: string; quantidade: number; pai_item_id?: string; pai_nome?: string };
export type FotoDaEstrutura = { em: string; veiculo_id: string | null; linhas: LinhaDaFoto[] };

type Linha = { item_id?: unknown; nome?: unknown; quantidade?: unknown };
/** A linha do cálculo da estrutura, no que a foto aproveita. */
type LinhaCalculada = Linha & { id?: unknown; codigo?: unknown; unidade?: unknown; pai_item_id?: unknown; pai_nome?: unknown };
type Calculo = Parameters<typeof diferencaDeMaterial>[0];
const num = (v: unknown): number => Number(v) || 0;
const doItem = (l: Linha): string => (l.item_id ? String(l.item_id) : `txt:${String(l.nome || '')}`);
const temConteudo = (l: Linha): boolean => !!(l.item_id || String(l.nome || '').trim());

/** O que foi guardado na OP. Qualquer outro formato (ou nada) = ninguém guardou. */
export function lerFoto(v: unknown): FotoDaEstrutura | null {
  const f = v as Partial<FotoDaEstrutura> | null | undefined;
  return f && typeof f === 'object' && Array.isArray(f.linhas) ? { em: String(f.em || ''), veiculo_id: f.veiculo_id || null, linhas: f.linhas } : null;
}

/** A foto a gravar junto da lista: só o que a comparação e a tela usam. */
export function novaFoto(veiculoId: unknown, calculado: readonly LinhaCalculada[], agora: Date = new Date()): FotoDaEstrutura {
  return {
    em: agora.toISOString(), veiculo_id: veiculoId ? String(veiculoId) : null,
    linhas: (calculado || []).map((l) => ({
      item_id: l.item_id ? String(l.item_id) : null, nome: String(l.nome || ''), codigo: String(l.codigo || ''), unidade: String(l.unidade || 'UN'), quantidade: num(l.quantidade),
      ...(l.pai_item_id ? { pai_item_id: String(l.pai_item_id), pai_nome: String(l.pai_nome || '') } : {}),
    })),
  };
}

/**
 * Da diferença entre dois cálculos, o que ainda não está na lista: não manda pôr o que o PCP já pôs à mão (soma não dobra) nem tirar o que a lista já não tem.
 * A conta é pelo item, não pelo pai: a lista antiga ou mexida à mão pode ter o item sem pai. Lista vazia não está desatualizada (não há lista).
 */
export function diferencaPendente(dif: readonly DiferencaDeMaterial[], bom: readonly Linha[] | null | undefined, calculado: readonly Linha[]): DiferencaDeMaterial[] {
  const lista = (bom || []).filter(temConteudo);
  if (!lista.length) return [];
  const somar = (linhas: readonly Linha[]) => linhas.reduce((m, l) => m.set(doItem(l), (m.get(doItem(l)) || 0) + num(l.quantidade)), new Map<string, number>());
  const naLista = somar(lista), pedido = somar((calculado || []) as readonly Linha[]);
  const falta = new Map<string, number>(), disponivel = new Map(naLista);
  const saida: DiferencaDeMaterial[] = [];
  for (const d of dif) {
    const k = doItem(d);
    if (d.delta > 0) {
      const resta = falta.has(k) ? falta.get(k)! : Math.max(0, (pedido.get(k) || 0) - (naLista.get(k) || 0));
      const poe = Math.min(d.delta, resta);
      falta.set(k, resta - poe);
      if (poe > 0.0001) saida.push({ ...d, delta: poe });
    } else {
      const tem = disponivel.get(k) || 0, tira = Math.min(-d.delta, tem);
      disponivel.set(k, tem - tira);
      if (tira > 0.0001) saida.push({ ...d, delta: -tira });
    }
  }
  return saida;
}

/** O que mudou na estrutura desde que a lista foi montada e a lista ainda não acompanhou. Sem foto: nada a dizer. */
export function mudancaDesdeAFoto(foto: unknown, calculado: readonly LinhaCalculada[], bom: readonly Linha[] | null | undefined): DiferencaDeMaterial[] {
  const f = lerFoto(foto);
  return f ? diferencaPendente(diferencaDeMaterial(f.linhas, calculado as Calculo), bom, calculado) : [];
}
