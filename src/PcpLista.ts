// PCP no visual novo (etapa 3 do PLANO_VISUAL_NOVO.md, 25/12/2026): as regras puras da lista ao lado do detalhe. Nada de banco nem de React.
// O que cada OP permite fazer continua na PCPTab (as mesmas condições servem à Tabela e ao detalhe); aqui só se escolhe O QUE DIZER na linha estreita da lista.
import { situacaoDoPrazo } from './AlmoxFila';
import type { TomVn } from './VisualNovoRegras';

export const VISOES_DO_PCP = [{ id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }, { id: 'historico', rotulo: 'Movimentações' }] as const;
export const ehVisaoDoPcp = (v: string): boolean => VISOES_DO_PCP.some((x) => x.id === v);
const CHAVE = 'acn_pcp_visao';
/** A visão com que a pessoa ficou da última vez, neste navegador (só Lista ou Tabela: o histórico é consulta de passagem). */
export function visaoLembrada(): string {
  try { return localStorage.getItem(CHAVE) === 'tabela' ? 'tabela' : 'lista'; } catch { return 'lista'; }
}
export function lembrarVisao(v: string): void {
  if (v !== 'lista' && v !== 'tabela') return;
  try { localStorage.setItem(CHAVE, v); } catch { /* sem armazenamento: abre na lista */ }
}

/** O selo do prazo na lista: o mesmo aviso e a mesma cor da coluna Prazo; no prazo, a data. */
export function seloDoPrazo(prazo: string | null | undefined, hoje: string): { tom: TomVn; texto: string } {
  const s = situacaoDoPrazo(prazo, hoje);
  if (!s.dia) return { tom: 'neutro', texto: 'Sem prazo' };
  if (s.tom !== 'neutro') return { tom: s.tom === 'erro' ? 'ruim' : 'atencao', texto: s.aviso.charAt(0).toUpperCase() + s.aviso.slice(1) };
  return { tom: 'prazo', texto: `${s.dia.slice(8, 10)}/${s.dia.slice(5, 7)}` };
}

/** O que a tela já calculou de cada OP. */
export type SituacaoNaLista = {
  pausada: boolean;
  /** o rótulo do que voltou, o mais importante primeiro ("Devolvida 1×", "Falta de material") */
  voltou: string | null;
  motivo: string | null;
  bomLiberada: boolean;
  statusGeral: string | null | undefined;
  /** a etapa como a coluna Situação a escreve */
  etapa: string;
  podeProducao: boolean;
  podeEmbalar: boolean;
};

/** A última parte da linha de apoio: o que a pessoa precisa saber para escolher por onde começar. */
export function resumoNaLista(s: SituacaoNaLista): string {
  if (s.pausada) return 'pausada pelo Comercial';
  if (s.voltou) return s.voltou.charAt(0).toLowerCase() + s.voltou.slice(1);
  if (s.motivo) return `espera: ${s.motivo}`;
  if (s.podeProducao) return 'pronta para a produção';
  if (s.podeEmbalar) return 'pronta para a embalagem';
  if (s.statusGeral === 'Em Espera PCP') return s.bomLiberada ? 'lista pronta, falta o kiting' : 'falta configurar';
  return s.etapa;
}

/** O resumo do lote: quantas unidades e quantas em cada ponto (só o que existe). */
export function resumoDoLoteNaLista(n: { total: number; espera: number; almox: number; producao: number; embalagem: number; outras: number }): string {
  const partes = [
    n.espera && `${n.espera} na triagem`, n.almox && `${n.almox} no Almoxarifado`, n.producao && `${n.producao} para a produção`,
    n.embalagem && `${n.embalagem} para a embalagem`, n.outras && `${n.outras} ${n.outras === 1 ? 'devolvida' : 'devolvidas'}`,
  ].filter(Boolean);
  return [`Lote de ${n.total}`, ...partes].join(' · ');
}

/** As linhas de um material (BOM ou itens vendidos) para o quadro de leitura do detalhe: sem linha em branco e com o código quando há. */
export function linhasDeMaterial(itens: unknown): { nome: string; codigo: string; quantidade: string }[] {
  if (!Array.isArray(itens)) return [];
  return itens.flatMap((i: { nome?: unknown; item?: unknown; codigo?: unknown; quantidade?: unknown; unidade?: unknown } | null) => {
    const nome = String(i?.nome ?? i?.item ?? '').trim();
    if (!nome) return [];
    const qtd = i?.quantidade === null || i?.quantidade === undefined || i.quantidade === '' ? '—' : String(i.quantidade).replace('.', ',');
    return [{ nome, codigo: String(i?.codigo ?? '').trim(), quantidade: [qtd, String(i?.unidade ?? '').trim()].filter(Boolean).join(' ') }];
  });
}
