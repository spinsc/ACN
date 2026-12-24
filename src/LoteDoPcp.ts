// PCP 2.6 (17/12/2026, "fazer as ações em lote"): as regras do lote no PCP. Puras, sem banco.
//
// Um lote são as unidades "/01, /02…" de uma venda. Na janela Configurar, a mesma lista de material vai para todas as marcadas:
// por isso as unidades com o mesmo carro e os mesmos itens vendidos formam um GRUPO, e configura-se um grupo de cada vez.
import { baseOplDe } from './BaseDoLote';

export type ItemVendidoDoLote = { item_id?: unknown; nome?: unknown; quantidade?: unknown; sem_estrutura?: unknown };
export type OpDoLote = { id?: unknown; opl?: unknown; veiculo_id?: unknown; modelo?: unknown; status_bom?: unknown; itens_vendidos?: ItemVendidoDoLote[] | null };
export type GrupoIgual<T> = { chave: string; ops: T[]; resumo: string };

const itensDe = (o: OpDoLote): ItemVendidoDoLote[] => (Array.isArray(o?.itens_vendidos) ? o.itens_vendidos : []);
const qtd = (v: ItemVendidoDoLote) => Number(v?.quantidade) || 1;

/** Duas OPs podem receber a mesma BOM quando têm o mesmo carro e os mesmos itens vendidos (a linha "Sem estrutura" muda a conta, por isso entra). */
export function chaveDoGrupo(o: OpDoLote): string {
  const itens = itensDe(o)
    .map((v) => `${v.item_id || String(v.nome || '').trim().toLowerCase()}x${qtd(v)}${v.sem_estrutura ? 's' : ''}`)
    .sort();
  return `${o?.veiculo_id || ''}|${itens.join(',')}`;
}

/** O que o grupo leva, curto: "ZZ Carro · 2× Sirene, 1× Barra (+1)". */
export function resumoDoGrupo(o: OpDoLote): string {
  const itens = itensDe(o);
  const tres = itens.slice(0, 3).map((v) => `${qtd(v).toLocaleString('pt-BR')}× ${String(v.nome || 'item sem nome')}${v.sem_estrutura ? ' (sem estrutura)' : ''}`);
  const lista = tres.length ? tres.join(', ') + (itens.length > 3 ? ` (+${itens.length - 3})` : '') : 'sem itens vendidos';
  const carro = String(o?.modelo || '').trim();
  return carro ? `${carro} · ${lista}` : lista;
}

/** Os grupos na ordem em que aparecem no lote. */
export function gruposIguais<T extends OpDoLote>(ops: T[]): GrupoIgual<T>[] {
  const grupos = new Map<string, GrupoIgual<T>>();
  for (const o of ops) {
    const chave = chaveDoGrupo(o);
    const g = grupos.get(chave) || { chave, ops: [] as T[], resumo: resumoDoGrupo(o) };
    g.ops.push(o);
    grupos.set(chave, g);
  }
  return [...grupos.values()];
}

/** Falta a BOM: não está liberada no que a janela recebeu, nem foi salva nesta janela. */
export const faltaABom = (o: OpDoLote, configuradas: ReadonlySet<string>): boolean => o.status_bom !== 'BOM Liberado' && !configuradas.has(String(o.id));

/** A janela abre marcando o primeiro grupo que ainda tem unidade sem BOM; com tudo configurado (rever), o primeiro. */
export function grupoDeAbertura<T extends OpDoLote>(grupos: GrupoIgual<T>[], configuradas: ReadonlySet<string> = new Set()): GrupoIgual<T> | null {
  return grupos.find((g) => g.ops.some((o) => faltaABom(o, configuradas))) || grupos[0] || null;
}

/** Depois de salvar: o próximo grupo com unidade sem BOM em que nada foi salvo nesta janela. Quem a pessoa desmarcou dentro do mesmo grupo não a segura. */
export function proximoGrupo<T extends OpDoLote>(grupos: GrupoIgual<T>[], configuradas: ReadonlySet<string>): GrupoIgual<T> | null {
  return grupos.find((g) => !g.ops.some((o) => configuradas.has(String(o.id))) && g.ops.some((o) => faltaABom(o, configuradas))) || null;
}

// ── liberar o kiting só das prontas ──
export function separarProntasDoKiting<T extends OpDoLote>(ops: T[]): { prontas: T[]; semBom: T[] } {
  return { prontas: ops.filter((o) => o.status_bom === 'BOM Liberado'), semBom: ops.filter((o) => o.status_bom !== 'BOM Liberado') };
}

export function perguntaSoAsProntas(prontas: OpDoLote[], semBom: OpDoLote[]): string {
  const lista = semBom.slice(0, 10).map((o) => '• ' + String(o.opl)).join('\n') + (semBom.length > 10 ? `\n… e mais ${semBom.length - 10}` : '');
  return `${semBom.length === 1 ? 'Uma unidade ainda não tem' : `${semBom.length} unidades ainda não têm`} BOM:\n\n${lista}\n\nLiberar o kiting só ${prontas.length === 1 ? 'da unidade que já tem' : `das ${prontas.length} que já têm`}? As outras continuam na triagem.`;
}

// ── devolver o lote ao Comercial ──
/** Os números de um grupo de unidades, curtos: "D0800.2610/01, /02 e /03". */
export function numerosCurtos(opls: string[]): string {
  if (opls.length < 2) return opls[0] || '';
  const base = baseOplDe(opls[0]);
  const curtos = opls.map((n, i) => (i && n.startsWith(`${base}/`) ? n.slice(base.length) : n));
  return `${curtos.slice(0, -1).join(', ')} e ${curtos[curtos.length - 1]}`;
}

/** Uma menção só para o lote (e não uma por unidade). `texto` é o motivo já com a categoria. */
export function textoDaDevolucaoDoLote(opls: string[], texto: string): string {
  const quantas = opls.length === 1 ? `OP ${opls[0]} devolvida` : `${opls.length} OPs devolvidas (${numerosCurtos(opls)})`;
  return `${quantas} ao Comercial pelo PCP: ${texto}`;
}
