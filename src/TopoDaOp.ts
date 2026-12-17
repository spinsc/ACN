// Onda 2 do PLANO_PCP.md, item 2.3 (17/12/2026): o topo fixo da janela Configurar OP — o que o PCP precisa ver enquanto monta a BOM (cliente, modelo, quantidade, prazo e os textos da venda).
// Regras puras, sem banco e sem React. Num lote o topo fala das unidades MARCADAS (as que vão receber a BOM).
import { diaDe } from './AlmoxFila';
import { soEnvio } from './FluxoEntrega';

export type OpDoTopo = {
  opl?: unknown; cliente_nome?: unknown; modelo?: unknown; veiculo?: unknown; tipo_projeto?: unknown; chassi?: unknown; placa?: unknown;
  quantidade?: unknown; fluxo_entrega?: unknown; data_prevista_entrega?: unknown;
};

export type FatosDoTopo = {
  cliente: string; modelo: string; quantidade: string; identificacao: string;
  prazo: { texto: string; atrasado: boolean; sem: boolean };
};

const limpo = (v: unknown): string => String(v ?? '').trim();
const unicos = (valores: readonly unknown[]): string[] => [...new Set(valores.map(limpo).filter(Boolean))];

/** "ZZ Cliente", ou "ZZ Cliente e mais 2" quando as unidades têm valores diferentes. */
const resumir = (valores: readonly unknown[], vazio: string): string => {
  const u = unicos(valores);
  return !u.length ? vazio : u.length === 1 ? u[0] : `${u[0]} e mais ${u.length - 1}`;
};

const diaBr = (dia: string): string => `${dia.slice(8, 10)}/${dia.slice(5, 7)}/${dia.slice(0, 4)}`;

function prazoDoTopo(ops: readonly OpDoTopo[], hoje: string): FatosDoTopo['prazo'] {
  const dias = ops.map((o) => diaDe(limpo(o.data_prevista_entrega) || null));
  const distintos = [...new Set(dias.filter((d): d is string => !!d))].sort();
  if (!distintos.length) return { texto: 'sem prazo de entrega', atrasado: false, sem: true };
  const primeiro = distintos[0];
  const atrasado = primeiro < hoje;
  const semPrazo = dias.filter((d) => !d).length;
  const extras = [
    distintos.length > 1 ? `a mais próxima de ${distintos.length} datas` : '',
    semPrazo ? `${semPrazo} sem prazo` : '',
  ].filter(Boolean);
  return { texto: `entrega ${diaBr(primeiro)}${atrasado ? ' (atrasada)' : ''}${extras.length ? ` — ${extras.join(', ')}` : ''}`, atrasado, sem: false };
}

function quantidadeDoTopo(ops: readonly OpDoTopo[]): string {
  const unidade = ops.every((o) => soEnvio(limpo(o.fluxo_entrega))) ? 'un' : 'veíc.';
  const soma = ops.reduce((t, o) => t + (Number(o.quantidade) || 1), 0);
  return ops.length === 1 ? `${soma} ${unidade}` : `${ops.length} OPs · ${soma} ${unidade}`;
}

export function fatosDoTopo(ops: readonly OpDoTopo[], hoje: string): FatosDoTopo {
  const tipo = unicos(ops.map((o) => o.tipo_projeto)).join(' / ') || '—';
  const chassi = ops.length === 1 ? ` · Chassi: ${limpo(ops[0].chassi) || '—'}${limpo(ops[0].placa) ? ` · Placa: ${limpo(ops[0].placa)}` : ''}` : '';
  return {
    cliente: resumir(ops.map((o) => o.cliente_nome), 'cliente não informado'),
    modelo: resumir(ops.map((o) => limpo(o.modelo) || limpo(o.veiculo)), 'sem modelo'),
    quantidade: quantidadeDoTopo(ops),
    identificacao: `Tipo: ${tipo}${chassi}`,
    prazo: prazoDoTopo(ops, hoje),
  };
}

/** Texto que não cabe em duas linhas curtas: o topo mostra recolhido e oferece "ver tudo". */
export const textoLongo = (textos: readonly string[]): boolean =>
  textos.length > 2 || textos.some((t) => t.length > 110 || t.split('\n').length > 2);
