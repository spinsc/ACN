// Valor total e mão de obra da OP moram numa tabela à parte (`oples_valores`) desde a onda V2 do "ver valores no banco"
// (decidido com o usuário em 24/11/2026; PLANO_VER_VALORES_NO_BANCO.md, seção 9). O banco só a entrega a quem tem a caixa "Ver valores" e ao Admin.
// Tela que mostra ou calcula com esses valores lê a OP e chama `anexarValoresDasOps`, que devolve a OP com os três campos de volta:
// OP sem linha na tabela (valor nunca informado, ou pessoa sem direito) volta com os três em NULO, nunca em zero.
// Leitura recusada devolve `erro` (nunca "sem valores"): quem calcula comissão ou relatório avisa em vez de contar com zero.
// A mão de obra também decide ROTA (fila da Serralheria, "falta apontar equipe"): para isso as telas usam as marcas
// `tem_mo_adaptacao` e `tem_mo_serralheria` da própria OP (não são valores, todos leem), nunca o valor.
import { bancoGeral as supabase } from './banco';
import type { Opl } from './OpTipo';
import type { Livre } from './LivreTipos';

export const CAMPOS_DE_VALOR_DA_OP = ['valor_total', 'valor_mao_de_obra', 'valor_mao_de_obra_serralheria'];

/** Lê os valores de uma lista de OPs (por id). Devolve `{ mapa, erro }`. */
export async function lerValoresDasOps(ids: string[]) {
  const unicos = [...new Set((ids || []).filter(Boolean).map(String))];
  const mapa = new Map<string, Livre>();
  for (let i = 0; i < unicos.length; i += 150) {
    const { data, error } = await supabase.from('oples_valores')
      // o frete cobrado vem junto só para leitura (não está em CAMPOS_DE_VALOR_DA_OP, que a edição da OP grava): a comissão o tira da base
      .select('op_id,frete_cobrado,' + CAMPOS_DE_VALOR_DA_OP.join(',')).in('op_id', unicos.slice(i, i + 150));
    if (error) return { mapa, erro: error.message || 'sem resposta' };
    // o select monta a lista de colunas em tempo de execução, então o tipo da linha não é conhecido pelo compilador
    for (const l of (data || []) as Livre[]) mapa.set(String(l.op_id), l);
  }
  return { mapa, erro: '' };
}

/** Devolve as OPs com os três valores preenchidos pela tabela nova (nulos se não houver linha). `erro` diz se a leitura foi recusada; nesse caso as OPs voltam como vieram. */
export async function anexarValoresDasOps<T extends Livre>(ops: T[]) {
  const lista = ops || [];
  const { mapa, erro } = await lerValoresDasOps(lista.map(o => o?.id));
  if (erro) return { ops: lista as (T & Livre)[], erro };
  return { ops: lista.map(o => {
    if (!o?.id) return o;
    const v = mapa.get(String(o.id));
    return { ...o, valor_total: v?.valor_total ?? null, valor_mao_de_obra: v?.valor_mao_de_obra ?? null, valor_mao_de_obra_serralheria: v?.valor_mao_de_obra_serralheria ?? null, frete_cobrado: v?.frete_cobrado ?? null };
  }) as (T & Livre)[], erro: '' };
}

// 10/12/2026: a base de toda comissão (o valor sem o frete cobrado) mora em FreteCobrado.ts, regra pura; daqui é só repassada
export { valorSemFrete } from './FreteCobrado';

/** O mesmo para UMA OP (ou nenhuma). */
export async function anexarValoresDaOp<T extends Livre>(op: T) {
  if (!op) return { op, erro: '' };
  const r = await anexarValoresDasOps([op]);
  return { op: r.ops[0], erro: r.erro };
}
