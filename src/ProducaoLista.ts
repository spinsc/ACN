// Adaptação no visual novo (etapa 5 do PLANO_VISUAL_NOVO.md, 25/12/2026): as regras puras do quadro e da lista. Nada de banco nem de React.
// As colunas são por URGÊNCIA DE DATA, não por etapa: as datas são contratuais (licitações), então o que o gerente precisa ver primeiro é o que vence antes. A etapa aparece no cartão.
// A prioridade é só DESEMPATE entre OPs do mesmo dia, como definido pelo usuário.
import { baseOplDe } from './BaseDoLote';
import { diaISO, hojeISO } from './Interface';
import { textoDosBoxes, boxesDaOp } from './ProducaoBoxes';
import type { GrupoVn, TomVn } from './VisualNovoRegras';
import type { Opl } from './OpTipo';

export const VISOES_DA_PRODUCAO = [{ id: 'quadro', rotulo: 'Quadro' }, { id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }, { id: 'demandas', rotulo: 'Demandas e histórico' }] as const;
export const ehVisaoDaProducao = (v: string): boolean => VISOES_DA_PRODUCAO.some((x) => x.id === v);
/** a Adaptação e a Instalação do Telecom lembram cada uma a sua */
const chaveDa = (doTelecom: boolean) => 'acn_producao_visao' + (doTelecom ? '_telecom' : '');
/** A visão com que a pessoa ficou da última vez, neste navegador (demandas e histórico é consulta de passagem: não se lembra). */
export function visaoLembrada(doTelecom = false): string {
  try { const v = localStorage.getItem(chaveDa(doTelecom)); return v === 'lista' || v === 'tabela' ? v : 'quadro'; } catch { return 'quadro'; }
}
export function lembrarVisao(v: string, doTelecom = false): void {
  if (v === 'demandas' || !ehVisaoDaProducao(v)) return;
  try { localStorage.setItem(chaveDa(doTelecom), v); } catch { /* sem armazenamento: abre no quadro */ }
}

export const COLUNAS: (GrupoVn & { cor: string })[] = [
  { id: 'atrasadas', rotulo: 'Atrasadas', tom: 'ruim', cor: '#dc2626' },
  { id: 'hoje', rotulo: 'Vencem hoje', tom: 'atencao', cor: '#ea580c' },
  { id: 'amanha', rotulo: 'Vencem amanhã', cor: '#ca8a04' },
  { id: 'semana', rotulo: 'Esta semana', cor: '#0891b2' },
  { id: 'depois', rotulo: 'Depois', cor: '#4f46e5' },
  { id: 'sem_prazo', rotulo: 'Sem prazo', cor: '#64748b' },
];

/** Dias que faltam para a entrega (negativo = passou); `null` = sem data, ou data que não se lê. */
export function diasAteAEntrega(prazo: string | null | undefined, hoje = hojeISO()): number | null {
  const d = prazo ? Math.round((new Date(prazo + 'T12:00').getTime() - new Date(hoje + 'T12:00').getTime()) / 86400000) : NaN;
  return Number.isNaN(d) ? null : d;
}

const maisDias = (hoje: string, n: number) => { const d = new Date(hoje + 'T12:00'); d.setDate(d.getDate() + n); return diaISO(d); };

export function colunaDe(o: Opl, hoje = hojeISO()): string {
  const d = o?.data_prevista_entrega;
  if (!d) return 'sem_prazo';
  if (d < hoje) return 'atrasadas';
  if (d === hoje) return 'hoje';
  if (d === maisDias(hoje, 1)) return 'amanha';
  return d <= maisDias(hoje, 7) ? 'semana' : 'depois';
}

/** Data primeiro (contratual), prioridade só desempata o mesmo dia. Sem prioridade vai depois das priorizadas daquele dia. */
export function ordenar(a: Opl, b: Opl): number {
  const da = a.data_prevista_entrega || '9999-12-31', db = b.data_prevista_entrega || '9999-12-31';
  if (da !== db) return da < db ? -1 : 1;
  const pa = a.prioridade_dia ?? 999, pb = b.prioridade_dia ?? 999;
  return pa !== pb ? pa - pb : (a.opl || '').localeCompare(b.opl || '');
}

export const sufixoNum = (opl: string | null | undefined): number => { const m = (opl || '').match(/\/(\d+)$/); return m ? parseInt(m[1], 10) : 0; };

export type ItemDaProducao = { tipo: 'op'; o: Opl; coluna: string; doLote?: boolean } | { tipo: 'lote'; base: string; irmaos: Opl[]; coluna: string };
export const idDoItem = (i: ItemDaProducao): string => (i.tipo === 'op' ? 'op:' + i.o.id : `lote:${i.coluna}:${i.base}`);

/** As OPs de uma coluna, em ordem; as unidades do mesmo lote (/01, /02…) viram UM item, senão um lote de 18 encheria a coluna com 18 cartões. */
export function itensDaColuna(opls: Opl[], coluna: string, hoje = hojeISO()): ItemDaProducao[] {
  const lista = opls.filter((o) => colunaDe(o, hoje) === coluna).sort(ordenar);
  const feitos = new Set<string>();
  return lista.flatMap((o): ItemDaProducao[] => {
    const base = baseOplDe(o.opl);
    if (feitos.has(base)) return [];
    const irmaos = /\/\d+$/.test(o.opl || '') ? lista.filter((x) => baseOplDe(x.opl) === base) : [o];
    if (irmaos.length < 2) return [{ tipo: 'op', o, coluna }];
    feitos.add(base);
    return [{ tipo: 'lote', base, coluna, irmaos: [...irmaos].sort((a, b) => sufixoNum(a.opl) - sufixoNum(b.opl)) }];
  });
}

/** A fila inteira para a lista: as colunas do quadro viram grupos, na mesma ordem, e o lote aberto mostra as unidades logo abaixo dele. */
export function itensDaLista(opls: Opl[], abertos: Record<string, boolean>, hoje = hojeISO()): ItemDaProducao[] {
  return COLUNAS.flatMap((c) => itensDaColuna(opls, c.id, hoje).flatMap((i): ItemDaProducao[] =>
    i.tipo === 'lote' && abertos[idDoItem(i)] ? [i, ...i.irmaos.map((o) => ({ tipo: 'op' as const, o, coluna: c.id, doLote: true }))] : [i]));
}

export const etapaDe = (o: Opl) => ({
  aguardando: o.status_geral === 'Aguardando Inicio Producao', emProd: o.status_geral === 'Em Producao',
  retrabalho: o.status_geral === 'Retrabalho', emRetrab: o.status_geral === 'Em Retrabalho',
});

/** Quem executa: o nome (ou a equipe) e a segunda linha. `null` = ninguém pegou. */
export function quemExecuta(o: Opl): { nome: string; apoio: string } | null {
  if (o.modo_execucao === 'equipe') return o.equipe_nome ? { nome: o.equipe_nome, apoio: 'Equipe' } : null;
  if (!o.responsavel_producao) return null;
  return { nome: o.responsavel_producao, apoio: o.modo_execucao === 'dupla' && o.tecnico_producao_2_nome ? '+ ' + o.tecnico_producao_2_nome : '' };
}

/** O mesmo, numa linha só. */
export const nomeDeQuemExecuta = (o: Opl): string | null => { const q = quemExecuta(o); return q && (q.apoio === 'Equipe' ? q.nome + ' (equipe)' : [q.nome, q.apoio].filter(Boolean).join(' ')); };

/** A cor do cartão: vermelho só para o que pede ação (vencida ou reprovada), âmbar para o que vence hoje. */
export function tomDaOp(o: Opl, hoje = hojeISO()): TomVn {
  const { retrabalho, emRetrab } = etapaDe(o), c = colunaDe(o, hoje);
  return retrabalho || emRetrab || c === 'atrasadas' ? 'ruim' : c === 'hoje' ? 'atencao' : 'neutro';
}

/** A última parte da linha da lista: em que pé está. `carro` = a frase da chegada do carro, quando ela vale. */
export function resumoDaOp(o: Opl, carro?: string | null): string {
  const e = etapaDe(o);
  if (e.retrabalho) return 'retrabalho para iniciar';
  const box = textoDosBoxes(boxesDaOp(o));
  if (e.emProd || e.emRetrab) return [o.pausado ? 'pausada' : e.emRetrab ? 'em retrabalho' : 'em produção', box || 'sem BOX'].join(' · ');
  return carro ? carro.charAt(0).toLowerCase() + carro.slice(1) : 'para iniciar';
}

export function contarLote(irmaos: Opl[]) {
  const n = { aguardando: 0, emProducao: 0, retrabalho: 0, semDono: 0 };
  for (const o of irmaos) {
    const e = etapaDe(o);
    if (e.aguardando) n.aguardando++; else if (e.emProd) n.emProducao++; else if (e.retrabalho || e.emRetrab) n.retrabalho++;
    if (!o.responsavel_producao && !o.equipe_nome) n.semDono++;
  }
  return n;
}
export function resumoDoLote(irmaos: Opl[]): string {
  const n = contarLote(irmaos);
  return [`Lote de ${irmaos.length}`, n.aguardando && `${n.aguardando} para iniciar`, n.emProducao && `${n.emProducao} em produção`, n.retrabalho && `${n.retrabalho} em retrabalho`, n.semDono && `${n.semDono} sem responsável`].filter(Boolean).join(' · ');
}

/** A Tabela, na ordem em que a fila foi lida: unidades de mesmo número-base juntas, qualquer que seja a data delas. */
export function itensDaTabela(opls: Opl[]): { base: string; irmaos: Opl[] }[] {
  const grupos = new Map<string, Opl[]>();
  for (const o of opls) { const base = baseOplDe(o.opl), g = grupos.get(base); if (g) g.push(o); else grupos.set(base, [o]); }
  return [...grupos].map(([base, irmaos]) => ({ base, irmaos: [...irmaos].sort((a, b) => sufixoNum(a.opl) - sufixoNum(b.opl)) }));
}
