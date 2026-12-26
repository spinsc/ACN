// ─────────────────────────────────────────────────────────────────────────────
// KitEstrutura — a composição de um kit (produto), com os sub-kits abertos
//
// Cada linha da estrutura é um item do catálogo OU outro kit (produto_filho_id).
// O sub-kit fica VINCULADO, não copiado: a composição lida é sempre a atual, então
// mudou no kit de origem, mudou em quem o usa e nas formações de preço feitas a
// partir dele. O kit responde pela COMPOSIÇÃO; custo, markup e demais valores são
// de cada formação de preço.
// ─────────────────────────────────────────────────────────────────────────────
import { bancoCotacoes as supabase } from './banco';
import { anexarValoresAoItemEmbutido, anexarValoresAosItens } from './CadastroItensValores';
import type { Livre } from './LivreTipos';
import type { FichaDaFormacao } from './FormacaoTipos';

export type LinhaKit = {
  item: Livre;          // registro de cadastro_itens
  quantidade: number; // já multiplicada pelas quantidades dos kits acima
  observacoes: string;
  origem: string[];   // kits por onde passou (vazio = item direto do kit)
};

const SELECT_LINHAS =
  'id, produto_id, item_id, item_nome, item_codigo, quantidade, unidade, observacoes, ordem, produto_filho_id, ' +
  'cadastro_itens(*), filho:cadastro_produtos!produto_filho_id(id, codigo, nome, categoria)';

/** Linhas do kit como estão gravadas (sub-kit continua uma linha só) */
export async function linhasDoKit(produtoId: string) {
  if (!produtoId) return [];
  const { data } = await supabase.from('cadastro_produtos_itens')
    .select(SELECT_LINHAS).eq('produto_id', produtoId).order('ordem');
  return data || [];
}

/** Igual a `linhasDoKit`, mas DIZ quando a leitura falhou. Quem vai regravar a estrutura precisa
 *  saber a diferença entre "kit sem itens" e "não consegui ler": lista vazia por falha, salva por
 *  cima, apagava a estrutura (29/09/2026). */
export async function linhasDoKitComErro(produtoId: string, comValores = false): Promise<{ linhas: Livre[]; erro: string }> {
  if (!produtoId) return { linhas: [], erro: '' };
  const { data, error } = await supabase.from('cadastro_produtos_itens')
    .select(SELECT_LINHAS).eq('produto_id', produtoId).order('ordem');
  if (error || !comValores) return { linhas: data || [], erro: error?.message || '' };
  // custo e markup do item moram em `cadastro_itens_valores` (V1 do "ver valores no banco", 24/11/2026); quem calcula custo pede `comValores`
  const v = await anexarValoresAoItemEmbutido(data || []);
  return { linhas: v.linhas, erro: v.erro ? 'não foi possível ler os custos dos itens (' + v.erro + ')' : '' };
}

/** Estrutura do kit com os sub-kits abertos, item a item (protegida contra ciclo) */
export async function estruturaDoKit(produtoId: string, quantidade = 1, caminho: string[] = [], vistos: string[] = []): Promise<LinhaKit[]> {
  if (!produtoId || vistos.includes(produtoId)) return [];
  const linhas = await linhasDoKit(produtoId);
  const saida: LinhaKit[] = [];
  for (const l of linhas as Livre[]) {
    const qt = (Number(l.quantidade) || 1) * quantidade;
    if (l.produto_filho_id) {
      const nome = l.filho?.nome || l.item_nome || 'Kit';
      saida.push(...await estruturaDoKit(l.produto_filho_id, qt, [...caminho, nome], [...vistos, produtoId]));
    } else if (l.cadastro_itens) {
      saida.push({ item: l.cadastro_itens, quantidade: qt, observacoes: l.observacoes || '', origem: caminho });
    }
  }
  return saida;
}

/** A estrutura do kit com custo e markup de cada item (a tabela-irmã de valores); `erro` diz se a leitura dos valores foi recusada. */
export async function estruturaDoKitComValores(produtoId: string): Promise<{ linhas: LinhaKit[]; erro: string }> {
  const linhas = await estruturaDoKit(produtoId);
  const v = await anexarValoresAosItens(linhas.map(l => l.item));
  return { linhas: linhas.map((l, i) => ({ ...l, item: v.itens[i] })), erro: v.erro };
}

/** Custo de uma linha do catálogo, com IPI e ST do item */
export function custoDoItem(item: Livre) {
  return (Number(item?.custo_unit) || 0)
    * (1 + (Number(item?.ipi_pct) || 0) / 100)
    * (1 + (Number(item?.st_pct) || 0) / 100);
}

/** Custo do kit inteiro (itens diretos + sub-kits) */
export async function custoDoKit(produtoId: string) {
  const { linhas } = await estruturaDoKitComValores(produtoId);
  return linhas.reduce((s, l) => s + custoDoItem(l.item) * l.quantidade, 0);
}

/** Igual a `custoDoKit`, mas diz quando alguma leitura falhou: com a leitura recusada o custo saía MENOR (sub-kit valendo zero) e o preço sugerido era gravado assim (7.x, 23/10/2026). */
export async function custoDoKitComErro(produtoId: string): Promise<{ custo: number; erro: string }> {
  let erro = '';
  const visitar = async (id: string, quantidade: number, vistos: string[]): Promise<number> => {
    if (!id || vistos.includes(id)) return 0;
    const { linhas, erro: e } = await linhasDoKitComErro(id, true);
    if (e) { erro = erro || e; return 0; }
    let soma = 0;
    for (const l of linhas as Livre[]) {
      const qt = (Number(l.quantidade) || 1) * quantidade;
      if (l.produto_filho_id) soma += await visitar(l.produto_filho_id, qt, [...vistos, id]);
      else if (l.cadastro_itens) soma += custoDoItem(l.cadastro_itens) * qt;
    }
    return soma;
  };
  const custo = await visitar(produtoId, 1, []);
  return { custo, erro };
}

/** Kits que usam este kit dentro deles */
export async function kitsQueUsam(produtoId: string) {
  const { data } = await supabase.from('cadastro_produtos_itens')
    .select('pai:cadastro_produtos!produto_id(id, codigo, nome)')
    .eq('produto_filho_id', produtoId);
  const porId = new Map<string, Livre>();
  (data || []).forEach((l) => { if (l.pai) porId.set(l.pai.id, l.pai); });
  return [...porId.values()];
}

export type FormacaoDoKit = Pick<FichaDaFormacao, 'id' | 'nome' | 'numero_cotacao' | 'status'>;

/** Formações de preço feitas a partir deste kit (o vínculo fica na linha da formação) */
export async function formacoesQueUsam(produtoId: string) {
  // onda 6e: pela função do banco, que conta TODAS as formações (cada um só vê as do seu setor, e um kit em uso não pode parecer livre)
  const { data } = await supabase.rpc('formacao_que_usam_kit', { p_kit: produtoId });
  return (data || []) as FormacaoDoKit[];
}

/** Igual a `usosDoKit`, mas diz quando a leitura falhou: sem saber se o produto está em uso ele não pode ser apagado (a ligação com a formação de preço fica dentro do texto da formação,
 *  o banco não impede). Antes, leitura recusada valia como "não está em uso" (7.x, 23/10/2026). */
export async function usosDoKitComErro(produtoId: string) {
  const [a, b] = await Promise.all([
    supabase.from('cadastro_produtos_itens').select('pai:cadastro_produtos!produto_id(id, codigo, nome)').eq('produto_filho_id', produtoId),
    supabase.rpc('formacao_que_usam_kit', { p_kit: produtoId }),
  ]);
  const porId = new Map<string, Livre>();
  (a.data || []).forEach((l) => { if (l.pai) porId.set(l.pai.id, l.pai); });
  const kits = [...porId.values()];
  const formacoes = (b.data || []) as FormacaoDoKit[];
  return { kits, formacoes, bloqueado: kits.length > 0 || formacoes.length > 0, erro: a.error?.message || b.error?.message || '' };
}

/** Quem impede apagar o produto: kits que o usam e formações de preço feitas com ele */
export async function usosDoKit(produtoId: string) {
  const [kits, formacoes] = await Promise.all([kitsQueUsam(produtoId), formacoesQueUsam(produtoId)]);
  return { kits, formacoes, bloqueado: kits.length > 0 || formacoes.length > 0 };
}
