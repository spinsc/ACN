// LICITAÇÕES — as regras puras da lista (visual novo, etapa 16, 26/12/2026). A tela é LicitacoesTab.tsx; as peças, LicitacoesVn.tsx.
// Nada de banco nem de React. Teste: src/__tests__/regras/licitacoes_lista.test.ts
import { diasRestantes, isDiaDisputa } from './LicitacoesComum';
import type { Licitacao } from './DominioTipos';
import type { TomVn } from './VisualNovoRegras';

export const VISOES_DE_PROCESSOS = [{ id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }, { id: 'numeros', rotulo: 'Agenda e números' }];
/** Nas Últimas visualizadas não há agenda nem números: só as duas formas de ver a lista. */
export const VISOES_DAS_RECENTES = VISOES_DE_PROCESSOS.slice(0, 2);
const CHAVE = 'acn_licitacoes_visao';
export const VISOES_DOS_CONTRATOS = [{ id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }, { id: 'numeros', rotulo: 'Números e avisos' }];
export const CHAVE_DOS_CONTRATOS = 'acn_contratos_visao';
/** Lista ou Tabela, lembrada neste navegador ("Agenda e números" é passageira). */
export const visaoLembrada = (chave = CHAVE): string => { try { return localStorage.getItem(chave) === 'tabela' ? 'tabela' : 'lista'; } catch { return 'lista'; } };
export const lembrarVisao = (v: string, chave = CHAVE): void => { if (v !== 'lista' && v !== 'tabela') return; try { localStorage.setItem(chave, v); } catch { /* sem armazenamento: abre na lista */ } };

/** Vermelho só para alerta (R14): a perdida já foi decidida e não pede ação. */
const TOM_DO_STATUS: Record<string, TomVn> = { 'Aberta': 'info', 'Em Andamento': 'info', 'Vencida': 'bom', 'Finalizada': 'bom', 'Suspenso': 'atencao' };
export const tomDoStatus = (status: string): TomVn => TOM_DO_STATUS[status] ?? 'neutro';

const TOM_DO_MARCADOR: Record<string, TomVn> = { 'Cadastrado': 'neutro', 'Esclarecimento': 'info', 'Arrematado': 'bom' };
/** O marcador que pede atenção fica âmbar (recurso, defesa, impugnado, pendente, pegar ata, perdendo no lance); os outros só informam. */
export const tomDoMarcador = (marcador: string): TomVn => TOM_DO_MARCADOR[marcador] ?? 'atencao';

export const marcadoresDe = (l: Pick<Licitacao, 'marcadores'>): string[] => (Array.isArray(l.marcadores) ? l.marcadores : []);

type ComDisputa = { data_disputa: string | null; status: string };
/** A disputa passou e a licitação continua Aberta ou Em Andamento: alguém precisa atualizar. */
export const disputaPassou = (l: ComDisputa): boolean => {
  // pelo dia: a de ontem à tarde já passou (contando 24 horas ela ainda apareceria como "em 0 dias"); a de hoje é "Disputa hoje" até o dia acabar
  return !!l.data_disputa && !isDiaDisputa(l.data_disputa) && new Date(l.data_disputa) < new Date() && ['Aberta', 'Em Andamento'].includes(l.status);
};
/** O que a linha diz da disputa; nulo = sem data, ou já passou e a licitação já foi decidida (não há o que avisar). */
export function seloDaDisputa(l: ComDisputa): { tom: TomVn; texto: string } | null {
  if (!l.data_disputa) return null;
  if (disputaPassou(l)) return { tom: 'ruim', texto: 'Disputa passou' };
  if (isDiaDisputa(l.data_disputa)) return { tom: 'atencao', texto: 'Disputa hoje' };
  const dias = diasRestantes(l.data_disputa);
  return dias === null || dias <= 0 ? null : { tom: 'prazo', texto: `Em ${dias} ${dias === 1 ? 'dia' : 'dias'}` };
}

/** O portal escrito como endereço vira link; o resto é só o nome. */
export const portalEhLink = (orgao: string | null | undefined): boolean => !!orgao && /^https?:\/\//i.test(orgao.trim());

/** Quantos filtros do quadro "Mais filtros" estão ligados. */
export const filtrosLigados = (f: { temp: string; markup: string; analise: string; de: string; ate: string; agrupar: string }): number =>
  [f.temp, f.markup, f.analise !== 'todas' && f.analise, f.de, f.ate, f.agrupar].filter(Boolean).length;
