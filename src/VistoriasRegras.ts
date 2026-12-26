// VISTORIAS DE PÁTIO — as regras puras da lista (visual novo, etapa 13, 25/12/2026). A tela é VistoriasPatio.tsx; as peças, VistoriasVn.tsx.
// Teste: src/__tests__/regras/vistorias_lista.test.ts
import { combinaBusca } from './SearchUtils';
import type { GrupoVn, TomVn } from './VisualNovoRegras';
import type { Database } from './banco/tipos.vistoria';

export type Vistoria = Database['public']['Tables']['vistorias_patio']['Row'];

export const jaVoltou = (v: Pick<Vistoria, 'status'>): boolean => v.status === 'Retornou';
/** O dia previsto (AAAA-MM-DD), direto do texto da coluna "date": nunca new Date(texto), que no Brasil cai no dia anterior. */
const diaPrevisto = (v: Pick<Vistoria, 'previsao_retorno'>): string => String(v.previsao_retorno || '').slice(0, 10);
/** Atrasada = o dia previsto já passou; o próprio dia ainda está no prazo. Quem já voltou nunca está atrasada. */
export const estaAtrasada = (v: Pick<Vistoria, 'status' | 'previsao_retorno'>, hoje: string): boolean => !jaVoltou(v) && !!diaPrevisto(v) && diaPrevisto(v) < hoje;

export type GrupoDaVistoria = 'atrasada' | 'hoje' | 'campo' | 'sem' | 'voltou';
export function grupoDaVistoria(v: Pick<Vistoria, 'status' | 'previsao_retorno'>, hoje: string): GrupoDaVistoria {
  if (jaVoltou(v)) return 'voltou';
  if (!diaPrevisto(v)) return 'sem';
  if (estaAtrasada(v, hoje)) return 'atrasada';
  return diaPrevisto(v) === hoje ? 'hoje' : 'campo';
}
/** Os retornados começam recolhidos, menos quando a pessoa procura ou pede só eles: aí são outro grupo (id próprio), aberto mesmo que ela tenha recolhido o de sempre. */
export const grupoNaLista = (v: Pick<Vistoria, 'status' | 'previsao_retorno'>, hoje: string, abrirTodos: boolean): string => { const g = grupoDaVistoria(v, hoje); return g === 'voltou' && abrirTodos ? 'voltou-achados' : g; };
export const gruposDaLista = (abrirTodos: boolean): GrupoVn[] => [
  { id: 'atrasada', rotulo: 'Retorno atrasado', tom: 'ruim' }, { id: 'hoje', rotulo: 'Volta hoje', tom: 'atencao' }, { id: 'campo', rotulo: 'Em campo' },
  { id: 'sem', rotulo: 'Sem previsão de retorno' }, { id: abrirTodos ? 'voltou-achados' : 'voltou', rotulo: 'Retornados', fechado: !abrirTodos },
];

export function situacaoDaVistoria(v: Pick<Vistoria, 'status' | 'previsao_retorno'>, hoje: string): { tom: TomVn; texto: string } {
  const g = grupoDaVistoria(v, hoje);
  return g === 'voltou' ? { tom: 'bom', texto: 'Retornou' } : g === 'atrasada' ? { tom: 'ruim', texto: 'Retorno atrasado' } : g === 'hoje' ? { tom: 'atencao', texto: 'Volta hoje' } : { tom: 'neutro', texto: v.status || 'Saiu' };
}

export const FILTROS_DA_VISTORIA = [{ id: 'todas', rotulo: 'Todas' }, { id: 'campo', rotulo: 'Em campo' }, { id: 'atrasadas', rotulo: 'Atrasadas' }, { id: 'retornadas', rotulo: 'Retornadas' }];
export const ehFiltroDaVistoria = (v: string): boolean => FILTROS_DA_VISTORIA.some(f => f.id === v);
export function passaNoFiltro(v: Vistoria, filtro: string, hoje: string): boolean {
  return filtro === 'campo' ? !jaVoltou(v) : filtro === 'atrasadas' ? estaAtrasada(v, hoje) : filtro === 'retornadas' ? jaVoltou(v) : true;
}
export const passaNaBusca = (v: Vistoria, busca: string): boolean => !busca.trim()
  || combinaBusca([v.veiculo_placa, v.veiculo_modelo, v.tipo_servico, v.tipo_documento, v.numero_documento, v.solicitante, v.destino, v.responsavel_envio, v.responsavel_recebimento, v.observacoes, v.obs_retorno], busca);

/** Na Lista, quem devia voltar primeiro vem primeiro; sem previsão e os retornados ficam na ordem da leitura (a saída mais nova antes). */
export function ordenarDaLista(vistorias: Vistoria[]): Vistoria[] {
  const chave = (v: Vistoria) => (jaVoltou(v) ? '' : diaPrevisto(v)) || '9999';
  return vistorias.map((v, i) => ({ v, i })).sort((a, b) => chave(a.v).localeCompare(chave(b.v)) || a.i - b.i).map(x => x.v);
}

const CHAVE = 'acn_vistorias_visao';
/** Lista ou Tabela, lembrada neste navegador. */
export const visaoLembrada = (): 'lista' | 'tabela' => { try { return localStorage.getItem(CHAVE) === 'tabela' ? 'tabela' : 'lista'; } catch { return 'lista'; } };
export const lembrarVisao = (v: string): void => { try { localStorage.setItem(CHAVE, v); } catch { /* sem armazenamento: abre na lista */ } };
