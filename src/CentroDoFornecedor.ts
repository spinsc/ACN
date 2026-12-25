// ─────────────────────────────────────────────────────────────────────────────
// CENTRO DE CUSTO NAS CONTAS DE NOTA, por fornecedor (25/12/2026, decisão do Matheus: "marcar por fornecedor")
//
// A pessoa marca UMA vez, por fornecedor, o centro de custo e se as compras dele passam pelo Compras. Só a nota de quem NÃO passa soma no painel dos centros
// (a de quem passa já soma pelo pedido). O banco grava o rateio nas contas de nota dos meses abertos (supabase/sql/financeiro_centro_do_fornecedor.sql).
// Aqui ficam as regras puras: ler o que o banco respondeu, filtrar e conferir o formulário.
// ─────────────────────────────────────────────────────────────────────────────

export type FornecedorDasNotas = {
  documento: string; nome: string; contas: number; total: number; com_pedido: number;
  centro_custo_id: string | null; passa_pelo_compras: boolean | null; atualizado_em: string | null; atualizado_por_nome: string | null;
};
export type CentroDeCusto = { id: string; codigo: string; nome: string };
export type LeituraDosFornecedores = { fornecedores: FornecedorDasNotas[]; centros: CentroDeCusto[] };

const ehObjeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const texto = (v: unknown): string | null => (typeof v === 'string' && v ? v : null);
const numero = (v: unknown): number => (typeof v === 'number' ? v : typeof v === 'string' && v !== '' ? Number(v) : NaN);

/** O que o banco respondeu, conferido. Fora do formato = nulo (a tela diz que não leu), nunca "nenhum fornecedor". */
export function lerResposta(data: unknown): LeituraDosFornecedores | null {
  if (!ehObjeto(data) || !Array.isArray(data.fornecedores) || !Array.isArray(data.centros)) return null;
  const fornecedores: FornecedorDasNotas[] = [];
  for (const f of data.fornecedores) {
    if (!ehObjeto(f) || typeof f.documento !== 'string' || !f.documento) return null;
    const contas = numero(f.contas), total = numero(f.total), com = numero(f.com_pedido ?? 0);
    if (![contas, total, com].every(Number.isFinite)) return null;
    fornecedores.push({
      documento: f.documento, nome: texto(f.nome) ?? f.documento, contas, total, com_pedido: com, centro_custo_id: texto(f.centro_custo_id),
      passa_pelo_compras: typeof f.passa_pelo_compras === 'boolean' ? f.passa_pelo_compras : null,
      atualizado_em: texto(f.atualizado_em), atualizado_por_nome: texto(f.atualizado_por_nome),
    });
  }
  const centros: CentroDeCusto[] = [];
  for (const c of data.centros) {
    if (!ehObjeto(c) || typeof c.id !== 'string') return null;
    centros.push({ id: c.id, codigo: String(c.codigo ?? ''), nome: String(c.nome ?? '') });
  }
  return { fornecedores, centros };
}

/** Sem marca = ninguém respondeu (ou a marca foi retirada): não soma em centro nenhum. */
export type Situacao = 'sem_marca' | 'compras' | 'centro';
export function situacaoDoFornecedor(f: Pick<FornecedorDasNotas, 'passa_pelo_compras' | 'centro_custo_id'>): Situacao {
  if (f.passa_pelo_compras === true) return 'compras';
  return f.centro_custo_id ? 'centro' : 'sem_marca';
}

export const FILTROS_DOS_FORNECEDORES = [
  { id: 'sem_marca', rotulo: 'Sem marca' }, { id: 'centro', rotulo: 'Somam no centro' }, { id: 'compras', rotulo: 'Passam pelo Compras' }, { id: 'todos', rotulo: 'Todos' },
] as const;
export type FiltroDosFornecedores = typeof FILTROS_DOS_FORNECEDORES[number]['id'];

const limpar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

export function filtrarFornecedores(lista: FornecedorDasNotas[], filtro: FiltroDosFornecedores, busca: string): FornecedorDasNotas[] {
  const q = limpar(busca);
  const digitos = busca.replace(/\D/g, '');
  return lista.filter(f => (filtro === 'todos' || situacaoDoFornecedor(f) === filtro)
    && (!q || limpar(f.nome).includes(q) || (digitos.length >= 3 && f.documento.includes(digitos))));
}

export function contarPorSituacao(lista: FornecedorDasNotas[]): Record<Situacao, number> {
  const c: Record<Situacao, number> = { sem_marca: 0, compras: 0, centro: 0 };
  for (const f of lista) c[situacaoDoFornecedor(f)]++;
  return c;
}

export type MarcaDigitada = { centro_custo_id: string; passa: boolean };
export const marcaDoFornecedor = (f: Pick<FornecedorDasNotas, 'centro_custo_id' | 'passa_pelo_compras'>): MarcaDigitada => ({
  centro_custo_id: f.centro_custo_id ?? '', passa: f.passa_pelo_compras === true,
});

export const marcaMudou = (f: FornecedorDasNotas, m: MarcaDigitada): boolean => {
  const atual = marcaDoFornecedor(f);
  return atual.passa !== m.passa || (!m.passa && atual.centro_custo_id !== m.centro_custo_id);
};

/** O que se manda ao banco. Retirar a marca (nem Compras, nem centro) vai com `remover` para não ser confundido com esquecimento. */
export function pedidoDaMarca(f: Pick<FornecedorDasNotas, 'documento' | 'nome' | 'atualizado_em'>, m: MarcaDigitada) {
  return {
    documento: f.documento, fornecedor_nome: f.nome, atualizado_em: f.atualizado_em, passa_pelo_compras: m.passa,
    centro_custo_id: m.passa ? null : (m.centro_custo_id || null), remover: !m.passa && !m.centro_custo_id,
  };
}

/** A frase de depois de gravar: diz quantas contas mudaram e, se houver, quantas ficaram por serem de mês fechado. */
export function fraseDaGravacao(nome: string, r: { contas_mudadas: number; contas_de_mes_fechado: number }): string {
  const mudadas = r.contas_mudadas === 1 ? '1 conta de nota atualizada' : `${r.contas_mudadas} contas de nota atualizadas`;
  const fechadas = r.contas_de_mes_fechado ? `; ${r.contas_de_mes_fechado} de mês fechado ${r.contas_de_mes_fechado === 1 ? 'ficou como estava' : 'ficaram como estavam'}` : '';
  return `${nome}: ${mudadas}${fechadas}.`;
}
