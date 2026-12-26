// Serviços de terceiros no visual novo (etapa 11, 25/12/2026): as quatro visões dos serviços (Quadro, Agenda, Lista e Tabela), a visão dos cadastros e das ordens (Lista ou Tabela), a cor do cartão
// e a escolha da Lista. Regras puras (fora o que se lembra no navegador). Teste: src/__tests__/regras/terceiros_visoes.test.ts
import { COLUNAS_TERCEIROS, COLUNA_CANCELADO, cartoesDaColuna, colunaDoQuadro, ehColunaDePagamento } from './TerceirosFluxo';
import type { CartaoDoQuadro, SeloDoServico, ServicoDeTerceiro, SituacaoDoServico } from './TerceirosFluxo';
import type { GrupoVn, TomVn } from './VisualNovoRegras';

export const VISOES_DOS_SERVICOS = [
  { id: 'quadro', rotulo: 'Quadro', titulo: 'Os serviços por etapa; arraste o cartão para passar de uma para outra' },
  { id: 'agenda', rotulo: 'Agenda', titulo: 'Quem está onde em cada dia: a semana e o mês, por prestador ou por tipo' },
  { id: 'lista', rotulo: 'Lista', titulo: 'Um serviço por vez, com tudo dele ao lado' },
  { id: 'tabela', rotulo: 'Tabela', titulo: 'Todas as colunas, um carro por linha' },
];
export const ehVisaoDosServicos = (v: string): boolean => VISOES_DOS_SERVICOS.some(x => x.id === v);

const CHAVE_DA_VISAO = 'acn_terceiros_visao_nova';
const CHAVE_DE_ANTES = 'acn_terceiros_visao';   // até 25/12/2026 "lista" era a tabela: quem a usava continua nela
/** A última visão que a pessoa usou; o módulo abre no Quadro quando não há nada guardado. O armazenamento pode falhar: aí vale o Quadro. */
export function visaoGuardada(): string {
  try {
    const v = localStorage.getItem(CHAVE_DA_VISAO) || '';
    if (ehVisaoDosServicos(v)) return v;
    const antes = localStorage.getItem(CHAVE_DE_ANTES) || '';
    return antes === 'lista' ? 'tabela' : ehVisaoDosServicos(antes) ? antes : 'quadro';
  } catch { return 'quadro'; }
}
export function guardarVisao(v: string): void {
  if (!ehVisaoDosServicos(v)) return;
  try { localStorage.setItem(CHAVE_DA_VISAO, v); } catch { /* sem armazenamento: na próxima vez abre no Quadro */ }
}

/** Lista ou Tabela nas abas Ordens de pintura, Prestadores e Tipos de serviço, lembrada por aba neste navegador. */
export type AbaComLista = 'ordens' | 'prestadores' | 'tipos';
export const VISOES_DOS_CADASTROS = [{ id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }];
export function visaoDoCadastro(aba: AbaComLista): string {
  try { return localStorage.getItem(`acn_terceiros_${aba}`) === 'tabela' ? 'tabela' : 'lista'; } catch { return 'lista'; }
}
export function guardarVisaoDoCadastro(aba: AbaComLista, v: string): void {
  try { localStorage.setItem(`acn_terceiros_${aba}`, v); } catch { /* sem armazenamento: abre na lista */ }
}

const TOM_DO_SELO: Record<SeloDoServico['familia'], TomVn> = { erro: 'ruim', atencao: 'atencao', marca: 'atencao', info: 'info', ok: 'bom', neutro: 'neutro' };
export const tomDoSelo = (s: Pick<SeloDoServico, 'familia'>): TomVn => TOM_DO_SELO[s.familia] ?? 'neutro';

// "Sem prestador" e "Sem data" são o normal de quem está em A definir: ficam no selo e não pintam o cartão, senão a coluna inteira seria âmbar
const PINTAM_DE_AMBAR = ['hoje', 'desejada_passou', 'ordem_montada'];
/** A cor da borda do cartão: vermelho só para alerta (atrasado, choque de data, retorno atrasado). */
export function tomDoCartao(selos: SeloDoServico[]): TomVn {
  if (selos.some(s => s.familia === 'erro')) return 'ruim';
  return selos.some(s => PINTAM_DE_AMBAR.includes(s.id)) ? 'atencao' : 'neutro';
}

/** Os cartões do Quadro, coluna por coluna, para a Lista: os mesmos grupos de carros, na mesma ordem. */
export function itensDaLista(servicos: ServicoDeTerceiro[]): CartaoDoQuadro[] {
  return [...COLUNAS_TERCEIROS, COLUNA_CANCELADO].flatMap(c => cartoesDaColuna(servicos, ehColunaDePagamento(c.id) ? 'realizado' : c.id as SituacaoDoServico, c.id));
}
export const servicosDoItem = (c: CartaoDoQuadro): ServicoDeTerceiro[] => (c.tipo === 'grupo' ? c.servicos : [c.servico]);
export const grupoDoItem = (c: CartaoDoQuadro): string => colunaDoQuadro(servicosDoItem(c)[0]);
/** As etapas na ordem do Quadro; Pago e Cancelado começam recolhidos (não pedem ação), a não ser que a pessoa tenha filtrado só os cancelados ou esteja buscando. */
export const gruposDaLista = (ver?: string, buscando = false): GrupoVn[] => [...COLUNAS_TERCEIROS, COLUNA_CANCELADO].map(c => ({ id: c.id, rotulo: c.rotulo, fechado: !buscando && (c.id === 'pago' || (c.id === 'cancelado' && ver !== 'cancelados')) }));

/** O cartão que a pessoa abriu, na lista de agora. A chave do grupo muda quando o serviço anda: vale a mesma chave e, sem ela, o cartão em que o serviço está agora.
 *  Se um filtro o esconde, segue valendo a última chave mostrada (`mostrada`), para o detalhe aberto não se perder. */
export type EscolhaDaLista = { chave: string; ids: string[] };
export function escolhaAgora(escolha: EscolhaDaLista | null, itens: CartaoDoQuadro[], mostrada: string | null = null): string | null {
  if (!escolha) return null;
  if (itens.some(c => c.chave === escolha.chave)) return escolha.chave;
  return itens.find(c => servicosDoItem(c).some(s => escolha.ids.includes(s.id)))?.chave ?? mostrada ?? escolha.chave;
}
