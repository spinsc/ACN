// Almoxarifado (e Telecom › Separação e envio) no visual novo (etapa 4 do PLANO_VISUAL_NOVO.md, 25/12/2026): as regras puras da fila em lista e detalhe. Nada de banco nem de React.
// O que cada OP permite fazer continua na AlmoxarifadoTab (as mesmas condições servem à Tabela e ao detalhe); aqui só se escolhe O QUE DIZER na linha estreita da lista.
import { baseOplDe } from './BaseDoLote';
import type { Opl } from './OpTipo';

export const VISOES_DO_ALMOX = [{ id: 'lista', rotulo: 'Lista' }, { id: 'tabela', rotulo: 'Tabela' }, { id: 'fechados', rotulo: 'Já fechei' }] as const;
export const ehVisaoDoAlmox = (v: string): boolean => VISOES_DO_ALMOX.some((x) => x.id === v);
/** A do Telecom é lembrada à parte: são pessoas e filas diferentes. */
const chaveDaVisao = (telecom: boolean) => (telecom ? 'acn_telecom_separacao_visao' : 'acn_almox_visao');
/** A visão com que a pessoa ficou da última vez, neste navegador (só Lista ou Tabela: "Já fechei" é consulta de passagem). */
export function visaoLembrada(telecom: boolean): string {
  try { return localStorage.getItem(chaveDaVisao(telecom)) === 'tabela' ? 'tabela' : 'lista'; } catch { return 'lista'; }
}
export function lembrarVisao(v: string, telecom: boolean): void {
  if (v !== 'lista' && v !== 'tabela') return;
  try { localStorage.setItem(chaveDaVisao(telecom), v); } catch { /* sem armazenamento: abre na lista */ }
}

/** O que a Tabela e a Lista mostram: uma OP, ou o lote com todas as unidades que estão na fila. */
export type ItemDaFila = { tipo: 'op'; o: Opl; doLote?: string } | { tipo: 'lote'; base: string; irmaos: Opl[] };
export const idDoItem = (i: ItemDaFila): string => (i.tipo === 'lote' ? `lote:${i.base}` : `op:${i.o.id}`);
export const unidadesDoItem = (i: ItemDaFila): Opl[] => (i.tipo === 'lote' ? i.irmaos : [i.o]);

/** O número da unidade (/03 = 3); sem unidade, zero. */
export const numeroDaUnidade = (opl: string | null | undefined): number => { const m = (opl || '').match(/\/(\d+)$/); return m ? parseInt(m[1], 10) : 0; };
export const unidadesDoLote = (fila: readonly Opl[], base: string): Opl[] => fila.filter((x) => baseOplDe(x.opl) === base).sort((a, b) => numeroDaUnidade(a.opl) - numeroDaUnidade(b.opl));

/** Junta as unidades de um mesmo lote numa linha só. `filtradas` diz o que aparece; o lote traz todas as unidades que estão na fila, mesmo as que o filtro esconde (como sempre foi). */
export function agruparAFila(filtradas: readonly Opl[], fila: readonly Opl[]): ItemDaFila[] {
  const jaForam = new Set<string>();
  const itens: ItemDaFila[] = [];
  for (const o of filtradas) {
    const base = baseOplDe(o.opl);
    const irmaos = unidadesDoLote(fila, base);
    if (irmaos.length <= 1) { itens.push({ tipo: 'op', o }); continue; }
    if (jaForam.has(base)) continue;
    jaForam.add(base);
    itens.push({ tipo: 'lote', base, irmaos });
  }
  return itens;
}

/** O que a tela já calculou de cada OP. */
export type SituacaoNaFila = {
  pausada: boolean; esperaOGrupo: boolean; /** kit fechado e parte de uma saída conjunta: falta o aviso ao grupo */ naSaidaConjunta: boolean; soComplemento: boolean; embalar: boolean; envio: boolean;
  statusAlmox: string | null | undefined; motivo: string; esperandoMaterial: boolean; semBom: boolean;
  /** itens da lista já marcados e o total (0 = ninguém começou) */
  separados: number; itens: number;
};

/** A última parte da linha de apoio: o que a pessoa precisa saber para escolher por onde começar. */
export function resumoNaFila(s: SituacaoNaFila): string {
  if (s.pausada) return 'pausada pelo Comercial';
  if (s.esperaOGrupo) return 'embalada, espera o grupo';
  if (s.soComplemento) return 'falta enviar o complemento';
  if (s.embalar) return 'a embalar';
  if (s.statusAlmox === 'Kit OK') return s.naSaidaConjunta ? 'falta concluir na saída conjunta' : 'kit pronto';
  if (s.statusAlmox === 'Falta de Material') return 'falta material';
  if (s.statusAlmox === 'Liberado com Pendencia') return 'com pendência';
  if (s.motivo) return `espera: ${s.motivo.charAt(0).toLowerCase()}${s.motivo.slice(1)}`;
  if (s.esperandoMaterial) return 'esperando material';
  if (s.semBom) return 'aguarda a lista do PCP';
  if (s.separados > 0) return `separando: ${s.separados} de ${s.itens} itens`;
  return s.envio ? 'a separar e embalar' : 'a separar';
}

/** O resumo do lote: quantas unidades e quantas em cada ponto (só o que existe). */
export function resumoDoLoteNaFila(n: { total: number; pendente: number; kitOk: number; falta: number; comPendencia: number; envio: number }): string {
  const partes = [n.pendente && `${n.pendente} a separar`, n.kitOk && `${n.kitOk} com kit`, n.falta && `${n.falta} com falta`, n.comPendencia && `${n.comPendencia} com pendência`, n.envio && `${n.envio} de envio`].filter(Boolean);
  return [`Lote de ${n.total}`, ...partes].join(' · ');
}

/** Uma linha da separação no quadro de leitura do detalhe. */
export type LinhaSeparada = { nome: string; codigo: string; pedido: string; separado: string; situacao: 'separado' | 'parcial' | 'a_separar' | 'a_mais' };
const numero = (v: unknown): number => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const qtd = (n: number): string => n.toLocaleString('pt-BR', { maximumFractionDigits: 4 });
/** O que já foi salvo da separação, item a item (`linhas` = conferenciaPorItem). */
export function linhasDaSeparacao(linhas: readonly { nome?: unknown; codigo?: unknown; unidade?: unknown; planejado?: unknown; separado?: unknown }[]): LinhaSeparada[] {
  return linhas.flatMap((l) => {
    const nome = String(l.nome ?? '').trim();
    if (!nome) return [];
    const planejado = numero(l.planejado), separado = numero(l.separado);
    return [{
      nome, codigo: String(l.codigo ?? '').trim(), pedido: [qtd(planejado), String(l.unidade ?? '').trim()].filter(Boolean).join(' '), separado: qtd(separado),
      situacao: separado === 0 ? 'a_separar' : separado > planejado ? 'a_mais' : separado < planejado ? 'parcial' : 'separado',
    }];
  });
}
/** Quantos itens já estão com a quantidade completa. */
export const quantosSeparados = (linhas: readonly LinhaSeparada[]): number => linhas.filter((l) => l.situacao === 'separado' || l.situacao === 'a_mais').length;
