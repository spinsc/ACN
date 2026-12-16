// A tela do PCP em abas (item 1.8 do PLANO_PCP, decisão D14 do Matheus em 16/12/2026). Regras puras: nada de banco nem de React aqui.
// Três coisas moram neste arquivo:
//  1) o que NÃO pede ação do PCP sai da triagem e vai para "Acompanhando" (Rádio e garantia que nunca passaram pelo PCP; as liberadas e ainda não iniciadas);
//  2) o bloco da Serralheria só leva a LIBERAÇÃO PARCIAL: a coluna oples.serralheria_status serve também à trilha "fabricação serralheria com envio" da Produção, e o "Sanar" do PCP não é para ela;
//  3) o número de cada aba.
import { diaDe, diasEntre } from './AlmoxFila';
import { ehOpDeGarantia, fluxoEfetivo, soEnvio } from './FluxoEntrega';
import { nasceuDiretoNoTelecom, type OpParaRadio } from './RadioSemVeiculo';
import { baseOplDe } from './OpLotes';

export const ABAS_DO_PCP = ['triagem', 'pendencias', 'reposicao', 'envio', 'demandas'] as const;

/** Liberadas pelo PCP e que ninguém começou: a Adaptação não iniciou, ou o Almoxarifado ainda não embalou. */
export const ETAPAS_LIBERADAS_SEM_INICIO = ['Aguardando Inicio Producao', 'Aguardando Embalagem'] as const;

export type OpDireta = OpParaRadio & { status_geral?: unknown; data_chegada_pcp?: unknown };

/** Foi ao Telecom ou ao Almoxarifado sem passar pelo PCP (Rádio sem veículo, OP de garantia): não há botão do PCP nela, então ela não ocupa a triagem. */
export function naoPassaPeloPcp(o: OpDireta): boolean {
  if (o.status_geral !== 'Aguardando Almox' || o.data_chegada_pcp) return false;
  return nasceuDiretoNoTelecom(o) || ehOpDeGarantia(o);
}

/**
 * Só as OPs cuja Serralheria foi pedida como LIBERAÇÃO PARCIAL (há demanda "liberacao_parcial_bom" com o número da OP).
 * Sem a demanda, a marca é da trilha de fabricação da Produção e o PCP não tem o que sanar nela.
 */
export function soDaLiberacaoParcial<T extends { opl?: unknown }>(opls: readonly T[], demandas: readonly { numero_opl?: unknown }[]): T[] {
  const numeros = new Set(demandas.map((d) => String(d.numero_opl ?? '')).filter(Boolean));
  return opls.filter((o) => numeros.has(String(o.opl ?? '')));
}

/** O número da aba: a quantidade que pede ação; sem nada e com leitura que falhou, "!" (o zero não é confiável); sem nada, sem número. */
export const numeroDaAba = (quantas: number, leituraFalhou: boolean): number | '!' | null => (quantas > 0 ? quantas : leituraFalhou ? '!' : null);

export type OpAcompanhada = {
  opl?: unknown;
  cliente_nome?: unknown;
  status_geral?: unknown;
  data_liberacao_pcp?: unknown;
  data_prevista_entrega?: unknown;
  veiculo_chegou_em?: unknown;
  data_chegada_veiculo?: unknown;
  tipo_projeto?: unknown;
  fluxo_entrega?: unknown;
};

export type GrupoAcompanhado<T> = {
  base: string;
  unidades: T[];
  clientes: string;
  /** o que falta começar, dito para a pessoa */
  situacao: string;
  liberadaHaDias: number | null;
  prazo: string | null;
  carro: string;
};

const texto = (v: unknown): string | null => (typeof v === 'string' && v ? v : null);
const ddmm = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;

const situacaoDe = (unidades: readonly OpAcompanhada[]): string => {
  const semInicio = unidades.filter((o) => o.status_geral === 'Aguardando Inicio Producao').length;
  const semEmbalar = unidades.filter((o) => o.status_geral === 'Aguardando Embalagem').length;
  const partes: string[] = [];
  if (semInicio) partes.push(`${semInicio} sem iniciar na Adaptação`);
  if (semEmbalar) partes.push(`${semEmbalar} sem embalar`);
  return partes.join(' · ');
};

/** O carro das unidades que esperam carro (o envio não espera): quantos chegaram e a próxima previsão. */
const carroDe = (unidades: readonly OpAcompanhada[], hoje: string): string => {
  const comCarro = unidades.filter((o) => !soEnvio(fluxoEfetivo(texto(o.tipo_projeto), texto(o.fluxo_entrega))));
  if (!comCarro.length) return 'envio';
  const chegaram = comCarro.filter((o) => o.veiculo_chegou_em).length;
  if (chegaram === comCarro.length) return comCarro.length === 1 ? 'carro aqui' : `${chegaram} carros aqui`;
  const proxima = comCarro.filter((o) => !o.veiculo_chegou_em).map((o) => diaDe(texto(o.data_chegada_veiculo))).filter((d): d is string => !!d).sort()[0];
  const contagem = comCarro.length === 1 ? 'carro não chegou' : `${chegaram} de ${comCarro.length} carros aqui`;
  if (!proxima) return `${contagem}, sem previsão`;
  return proxima < hoje ? `${contagem}, previsto para ${ddmm(proxima)} (passou)` : `${contagem}, previsto para ${ddmm(proxima)}`;
};

/** Uma linha por venda: os carros de um lote juntos. Ordem: o prazo mais apertado primeiro (sem prazo por último); no mesmo prazo, a que espera há mais tempo. */
export function agruparAcompanhadas<T extends OpAcompanhada>(ops: readonly T[], hoje: string): GrupoAcompanhado<T>[] {
  const porBase = new Map<string, T[]>();
  for (const o of ops) {
    const base = baseOplDe(o.opl);
    const lista = porBase.get(base);
    if (lista) lista.push(o); else porBase.set(base, [o]);
  }
  const grupos = [...porBase.entries()].map(([base, unidades]): GrupoAcompanhado<T> => {
    const prazo = unidades.map((o) => diaDe(texto(o.data_prevista_entrega))).filter((d): d is string => !!d).sort()[0] ?? null;
    const liberada = unidades.map((o) => diaDe(texto(o.data_liberacao_pcp))).filter((d): d is string => !!d).sort()[0] ?? null;
    const nomes = [...new Set(unidades.map((o) => String(o.cliente_nome ?? '').trim()).filter(Boolean))];
    return {
      base,
      unidades: [...unidades].sort((a, b) => String(a.opl ?? '').localeCompare(String(b.opl ?? ''), 'pt-BR', { numeric: true })),
      clientes: nomes.length > 1 ? 'vários clientes' : nomes[0] || '—',
      situacao: situacaoDe(unidades),
      liberadaHaDias: liberada ? Math.max(0, diasEntre(liberada, hoje)) : null,
      prazo,
      carro: carroDe(unidades, hoje),
    };
  });
  return grupos.sort((a, b) => (a.prazo ?? '9999-99-99').localeCompare(b.prazo ?? '9999-99-99') || (b.liberadaHaDias ?? -1) - (a.liberadaHaDias ?? -1) || a.base.localeCompare(b.base, 'pt-BR', { numeric: true }));
}
