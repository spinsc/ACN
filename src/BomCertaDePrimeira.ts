// PCP 3.5 (Matheus, 23/12/2026): "BOM certa de primeira" — de cada 100 OPs que o PCP libera ao kiting, quantas NÃO voltam ao PCP por erro da lista. É o retorno ao dono da estrutura:
// por categoria, por mês, por veículo e por item. Regras puras (sem banco), testadas em src/__tests__/regras/bom_certa_de_primeira.test.ts; a leitura está em BomCertaDePrimeiraDados.ts.
//
// Decisões do Matheus (23/12/2026, janela):
//  1. Conta como "BOM errada" só o que é erro da lista: quantidade, item faltando, item a mais, chicote, regra do veículo, peça não instala e "outro" (mais as devoluções antigas, sem categoria,
//     que eram todas "rever a BOM"). NÃO contam: venda (erro do Comercial), rádio do Telecom, carro que não chegou e "O PCP corrigiu"; elas aparecem à parte, "fora da conta".
//  2. A taxa é por OP: das OPs liberadas ao kiting no período, quantas voltaram ao PCP ao menos uma vez. A OP que volta duas vezes conta uma.
//  3. O cartão fica no relatório (Relatórios › BOM certa) e no Dashboard.
//
// Como a conta fecha: "liberadas" = as OPs com a liberação ao kiting no período (`oples.pcp_kiting_em`, a última vez que o PCP a liberou) MAIS as que voltaram no período mesmo que a liberação
// delas seja de antes (senão a OP que foi liberada em novembro e voltou em dezembro entraria no numerador sem entrar no denominador, e a taxa podia passar de 100%). A taxa é
// (liberadas − voltaram) ÷ liberadas. Quem nunca teve liberação medida (OP anterior à medição do PCP, de 18/09/2026) não entra no denominador.
import { TODAS_AS_CATEGORIAS, type LinhaDeDevolucao } from './Devolucao';
import { rotuloDoItem, type ItemDaDevolucao } from './DevolucaoItens';

/** Os erros da lista: o que o dono da estrutura pode corrigir. O que não está aqui (venda, rádio, carro que não chegou, "o PCP corrigiu") fica fora da conta. */
export const CATEGORIAS_QUE_CONTAM: readonly string[] = ['quantidade', 'item_faltando', 'item_a_mais', 'chicote', 'regra_veiculo', 'peca_nao_instala', 'outro'];

/** A devolução entra na conta? Só as que voltaram ao PCP; sem categoria (de antes de 15/12/2026, "Devolvida ao PCP para rever a BOM") entra, porque eram todas de BOM. */
export function contaComoBomErrada(l: Pick<LinhaDeDevolucao, 'destino' | 'categoria'>): boolean {
  if (l.destino && l.destino !== 'pcp') return false;
  const cat = String(l.categoria || '');
  if (!cat) return true;
  return CATEGORIAS_QUE_CONTAM.includes(cat);
}

/** Uma OP que o PCP liberou ao kiting. `liberada_em` é a data (e hora) da última liberação. */
export type OpLiberada = { opl_id: string; opl?: string | null; veiculo_id?: string | null; veiculo?: string | null; liberada_em: string };

// ── dias e períodos ──
export type Periodo = { id: string; rotulo: string; de: string; ate: string };   // dias AAAA-MM-DD; `de` entra e `ate` NÃO entra

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** O dia (no horário de Brasília) de um instante guardado em UTC. Vazio quando o texto não é uma data. */
export function diaEmBrasilia(iso: string | null | undefined): string {
  const t = Date.parse(String(iso || ''));
  if (Number.isNaN(t)) return '';
  // sv-SE devolve AAAA-MM-DD; o fuso evita o dia de Londres que `toISOString` daria depois das 21h
  return new Date(t).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
}

/** Soma dias a um dia AAAA-MM-DD (conta em UTC, sem horário de verão). */
export function somarDias(dia: string, n: number): string {
  if (!DIA.test(dia)) return '';
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Quantos dias há de `de` até `ate` (os dois AAAA-MM-DD); 0 se algum não for data. */
export function diasEntre(de: string, ate: string): number {
  if (!DIA.test(de) || !DIA.test(ate)) return 0;
  const t = (d: string) => { const [a, m, dd] = d.split('-').map(Number); return Date.UTC(a, m - 1, dd); };
  return Math.round((t(ate) - t(de)) / 86400000);
}

/** Os últimos N dias, contando hoje (hoje entra): "últimos 30 dias" = de hoje − 29 até hoje. */
export function ultimosDias(hoje: string, dias = 30): Periodo {
  return { id: `ult${dias}`, rotulo: `Últimos ${dias} dias`, de: somarDias(hoje, -(dias - 1)), ate: somarDias(hoje, 1) };
}

/** Os últimos meses do calendário, o mais novo primeiro; o do mês corrente vai "até hoje". */
export function mesesDoRelatorio(hoje: string, quantos = 6): Periodo[] {
  if (!DIA.test(hoje)) return [];
  let [a, m] = hoje.split('-').map(Number);
  const saida: Periodo[] = [];
  for (let i = 0; i < quantos; i++) {
    const de = `${a}-${String(m).padStart(2, '0')}-01`;
    const proximo = m === 12 ? `${a + 1}-01-01` : `${a}-${String(m + 1).padStart(2, '0')}-01`;
    saida.push({ id: `${a}-${String(m).padStart(2, '0')}`, rotulo: `${MESES[m - 1]}/${a}${i === 0 ? ' (até hoje)' : ''}`, de, ate: i === 0 ? somarDias(hoje, 1) : proximo });
    if (m === 1) { a -= 1; m = 12; } else m -= 1;
  }
  return saida;
}

export const noPeriodo = (dia: string, p: Periodo): boolean => !!dia && dia >= p.de && dia < p.ate;

/** O dia mais antigo que a leitura precisa buscar para cobrir os períodos. */
export const primeiroDia = (periodos: readonly Periodo[]): string => periodos.reduce((menor, p) => (!menor || p.de < menor ? p.de : menor), '');

// ── a taxa ──
/** (liberadas − voltaram) ÷ liberadas, em %, com uma casa; sem liberada nenhuma não há taxa (nunca "100%" nem "0%" por falta de dado). */
export function taxaDeBomCerta(liberadas: number, voltaram: number): number | null {
  if (!(liberadas > 0)) return null;
  const certas = Math.max(0, liberadas - voltaram);
  return Math.round((certas / liberadas) * 1000) / 10;
}
export const textoDaTaxa = (taxa: number | null): string => (taxa === null ? '—' : `${taxa.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`);

export type Resumo = {
  liberadas: number;                         // as OPs do universo da conta (ver o cabeçalho)
  voltaram: number;                          // as que voltaram ao PCP por erro da lista, uma vez cada
  taxa: number | null;
  devolucoes: number;                        // as devoluções que contam (uma OP pode ter mais de uma)
  porCategoria: Record<string, number>;      // devoluções que contam, por categoria
  semCategoria: number;                      // as que contam e são de antes da categoria
  foraDaConta: Record<string, number>;       // devoluções que NÃO contam, por categoria (venda, rádio do Telecom, carro que não chegou…)
  foraDaContaTotal: number;
};

const ehCategoriaConhecida = (c: string) => TODAS_AS_CATEGORIAS.some((x) => x.id === c);

/** A conta de um período, com as OPs liberadas (que podem ser de um período maior) e as devoluções. */
export function resumoDoPeriodo(liberadas: readonly OpLiberada[], devolucoes: readonly LinhaDeDevolucao[], p: Periodo): Resumo {
  const universo = new Set<string>();
  for (const o of liberadas) if (noPeriodo(diaEmBrasilia(o.liberada_em), p)) universo.add(o.opl_id);
  const voltaram = new Set<string>();
  const porCategoria: Record<string, number> = {};
  const foraDaConta: Record<string, number> = {};
  let semCategoria = 0, devolucoesQueContam = 0, foraDaContaTotal = 0;
  for (const l of devolucoes) {
    if (!noPeriodo(diaEmBrasilia(l.criado_em), p)) continue;
    if (!contaComoBomErrada(l)) {
      // só as devolvidas ao PCP têm o que contar "fora da conta"; a do PCP ao Comercial é outro assunto
      if (l.destino && l.destino !== 'pcp') continue;
      const cat = String(l.categoria || '');
      foraDaConta[cat] = (foraDaConta[cat] || 0) + 1;
      foraDaContaTotal += 1;
      continue;
    }
    devolucoesQueContam += 1;
    voltaram.add(l.opl_id);
    universo.add(l.opl_id);
    const cat = String(l.categoria || '');
    if (cat && ehCategoriaConhecida(cat)) porCategoria[cat] = (porCategoria[cat] || 0) + 1; else semCategoria += 1;
  }
  return { liberadas: universo.size, voltaram: voltaram.size, taxa: taxaDeBomCerta(universo.size, voltaram.size), devolucoes: devolucoesQueContam, porCategoria, semCategoria, foraDaConta, foraDaContaTotal };
}

/** Mês a mês (ou período a período): o resumo de cada um, na ordem dada. */
export const porPeriodo = (liberadas: readonly OpLiberada[], devolucoes: readonly LinhaDeDevolucao[], periodos: readonly Periodo[]): { periodo: Periodo; resumo: Resumo }[] =>
  periodos.map((periodo) => ({ periodo, resumo: resumoDoPeriodo(liberadas, devolucoes, periodo) }));

// ── por veículo ──
export const SEM_VEICULO_NA_CONTA = 'Sem veículo do catálogo';
export const chaveDoVeiculo = (veiculoId: string | null | undefined, nome: string | null | undefined): string => {
  const n = String(nome || '').trim();
  return veiculoId ? `id:${veiculoId}` : n ? `txt:${n.toLowerCase()}` : 'sem';
};

export type LinhaPorVeiculo = { chave: string; veiculo: string; liberadas: number; voltaram: number; taxa: number | null; devolucoes: number; porCategoria: Record<string, number>; semCategoria: number };

/** Por veículo, no período: das OPs liberadas dele, quantas voltaram. Quem mais volta vem primeiro (depois, a menor taxa, depois as que mais saíram). */
export function porVeiculo(liberadas: readonly OpLiberada[], devolucoes: readonly LinhaDeDevolucao[], p: Periodo): LinhaPorVeiculo[] {
  type Acc = { chave: string; veiculo: string; universo: Set<string>; voltaram: Set<string>; devolucoes: number; porCategoria: Record<string, number>; semCategoria: number };
  const grupos = new Map<string, Acc>();
  const grupo = (id: string | null | undefined, nome: string | null | undefined): Acc => {
    const chave = chaveDoVeiculo(id, nome);
    let g = grupos.get(chave);
    if (!g) { g = { chave, veiculo: String(nome || '').trim() || SEM_VEICULO_NA_CONTA, universo: new Set(), voltaram: new Set(), devolucoes: 0, porCategoria: {}, semCategoria: 0 }; grupos.set(chave, g); }
    else if (g.veiculo === SEM_VEICULO_NA_CONTA && String(nome || '').trim()) g.veiculo = String(nome).trim();
    return g;
  };
  for (const o of liberadas) if (noPeriodo(diaEmBrasilia(o.liberada_em), p)) grupo(o.veiculo_id, o.veiculo).universo.add(o.opl_id);
  for (const l of devolucoes) {
    if (!noPeriodo(diaEmBrasilia(l.criado_em), p) || !contaComoBomErrada(l)) continue;
    const g = grupo(l.veiculo_id, l.veiculo);
    g.devolucoes += 1; g.voltaram.add(l.opl_id); g.universo.add(l.opl_id);
    const cat = String(l.categoria || '');
    if (cat && ehCategoriaConhecida(cat)) g.porCategoria[cat] = (g.porCategoria[cat] || 0) + 1; else g.semCategoria += 1;
  }
  return [...grupos.values()]
    .map((g) => ({ chave: g.chave, veiculo: g.veiculo, liberadas: g.universo.size, voltaram: g.voltaram.size, taxa: taxaDeBomCerta(g.universo.size, g.voltaram.size), devolucoes: g.devolucoes, porCategoria: g.porCategoria, semCategoria: g.semCategoria }))
    .sort((a, b) => b.voltaram - a.voltaram || (a.taxa ?? 101) - (b.taxa ?? 101) || b.liberadas - a.liberadas || a.veiculo.localeCompare(b.veiculo));
}

// ── por item ──
export type LinhaPorItem = { chave: string; nome: string; codigo: string | null; vezes: number; ops: number; veiculos: string[]; porCategoria: Record<string, number> };
export type ResumoPorItem = { itens: LinhaPorItem[]; devolucoesSemItem: number; devolucoesComItem: number };

/** Os itens que mais aparecem nas devoluções que contam. Devolução sem item informado (as de antes da coluna e as em que a pessoa não marcou) não entra na lista, só na contagem de "sem item". */
export function porItem(devolucoes: readonly LinhaDeDevolucao[], p: Periodo): ResumoPorItem {
  type Acc = { item: ItemDaDevolucao; vezes: number; ops: Set<string>; veiculos: Set<string>; porCategoria: Record<string, number> };
  const itens = new Map<string, Acc>();
  let semItem = 0, comItem = 0;
  for (const l of devolucoes) {
    if (!noPeriodo(diaEmBrasilia(l.criado_em), p) || !contaComoBomErrada(l)) continue;
    const lista = l.itens || [];
    if (!lista.length) { semItem += 1; continue; }
    comItem += 1;
    for (const item of lista) {
      let a = itens.get(item.chave);
      if (!a) { a = { item, vezes: 0, ops: new Set(), veiculos: new Set(), porCategoria: {} }; itens.set(item.chave, a); }
      a.vezes += 1; a.ops.add(l.opl_id);
      const v = String(l.veiculo || '').trim();
      if (v) a.veiculos.add(v);
      const cat = String(l.categoria || '');
      if (cat) a.porCategoria[cat] = (a.porCategoria[cat] || 0) + 1;
    }
  }
  const saida = [...itens.values()]
    .map((a) => ({ chave: a.item.chave, nome: a.item.nome, codigo: a.item.codigo, vezes: a.vezes, ops: a.ops.size, veiculos: [...a.veiculos].sort((x, y) => x.localeCompare(y)), porCategoria: a.porCategoria }))
    .sort((x, y) => y.vezes - x.vezes || y.ops - x.ops || x.nome.localeCompare(y.nome));
  return { itens: saida, devolucoesSemItem: semItem, devolucoesComItem: comItem };
}

export const textoDoItem = (i: Pick<LinhaPorItem, 'nome' | 'codigo'>): string => rotuloDoItem({ chave: '', item_id: null, nome: i.nome, codigo: i.codigo });

/** Frase curta do cartão: "84 de 87 OPs liberadas não voltaram". */
export const fraseDoCartao = (r: Pick<Resumo, 'liberadas' | 'voltaram'>): string =>
  r.liberadas === 0 ? 'Nenhuma OP foi liberada ao kiting neste período.' : `${r.liberadas - r.voltaram} de ${r.liberadas} OPs liberadas não voltaram ao PCP.`;
