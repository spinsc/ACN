// PCP 6.4 (D15, decidida pelo Matheus em 16/12/2026): "Carga por semana: SÓ CONTAR" — quantas OPs chegam ao PCP e quantas saem dele por semana, por tipo de projeto.
// A capacidade (quanto cabe numa semana) fica de fora de propósito: só sairia de BOX e equipes informados pela Produção, e o sistema não decide sozinho o que cabe.
// Regras puras, sem banco (teste em src/__tests__/regras/carga_do_pcp.test.ts); a leitura está em CargaDoPcpDados.ts e a tela em CargaDoPcpTela.tsx.
//
// O que cada coluna conta (todas já gravadas pelo banco, sem tela envolvida):
//  - "Chegaram": a OP entrou na fila do PCP (`oples.data_chegada_pcp`; a OP que nasce direto no Telecom, sem passar pelo PCP, não tem essa data e não conta);
//  - "Liberadas ao kiting": o PCP liberou a lista de material (`oples.pcp_kiting_em`, a última vez que o PCP a liberou);
//  - "Foram à produção": o PCP liberou a produção (`oples.pcp_producao_em`).
// O dia é sempre o de Brasília. A semana vai de segunda a domingo. A semana em curso aparece, mas é marcada "em curso" e fica fora da média.
// Unidades = a quantidade da OP; OP sem quantidade válida conta 1 (a OP existe, então é pelo menos uma unidade).
import { diaEmBrasilia, somarDias } from './BomCertaDePrimeira';

export type OpDaCarga = {
  id?: unknown; opl?: string | null; tipo_projeto?: string | null; quantidade?: unknown;
  data_chegada_pcp?: string | null; pcp_kiting_em?: string | null; pcp_producao_em?: string | null;
};

export type Semana = { inicio: string; fim: string; rotulo: string; emCurso: boolean };
export type Contagem = { ops: number; unidades: number; porTipo: Record<string, number> };
export type LinhaDaSemana = { semana: Semana; chegaram: Contagem; liberadas: Contagem; naProducao: Contagem };

export const SEM_TIPO = 'Sem tipo';
const DIA = /^\d{4}-\d{2}-\d{2}$/;

/** Quantas unidades a OP representa. */
export function unidadesDaOp(quantidade: unknown): number {
  const n = Number(quantidade);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

/** A segunda-feira da semana do dia (AAAA-MM-DD). Vazio se não for data. */
export function segundaDaSemana(dia: string): string {
  if (!DIA.test(dia)) return '';
  const [a, m, d] = dia.split('-').map(Number);
  const diaDaSemana = new Date(Date.UTC(a, m - 1, d)).getUTCDay();   // 0 = domingo
  return somarDias(dia, -((diaDaSemana + 6) % 7));
}

const ddmm = (dia: string): string => (DIA.test(dia) ? `${dia.slice(8, 10)}/${dia.slice(5, 7)}` : '');

/** As últimas `quantas` semanas, da mais antiga à atual (a última é a semana de `hoje`, em curso). */
export function ultimasSemanas(hoje: string, quantas = 12): Semana[] {
  const atual = segundaDaSemana(hoje);
  if (!atual || quantas < 1) return [];
  const semanas: Semana[] = [];
  for (let i = quantas - 1; i >= 0; i--) {
    const inicio = somarDias(atual, -7 * i);
    const fim = somarDias(inicio, 6);
    semanas.push({ inicio, fim, rotulo: `${ddmm(inicio)} a ${ddmm(fim)}`, emCurso: i === 0 });
  }
  return semanas;
}

const vazia = (): Contagem => ({ ops: 0, unidades: 0, porTipo: {} });

function somar(c: Contagem, op: OpDaCarga): void {
  c.ops += 1;
  c.unidades += unidadesDaOp(op.quantidade);
  const tipo = String(op.tipo_projeto || '').trim() || SEM_TIPO;
  c.porTipo[tipo] = (c.porTipo[tipo] || 0) + 1;
}

/** Conta as OPs em cada semana. A OP entra uma vez em cada coluna que tem data dentro da semana; data fora das semanas mostradas não entra. */
export function contarPorSemana(ops: readonly OpDaCarga[], semanas: readonly Semana[]): LinhaDaSemana[] {
  const linhas: LinhaDaSemana[] = semanas.map((semana) => ({ semana, chegaram: vazia(), liberadas: vazia(), naProducao: vazia() }));
  const achar = (dia: string): LinhaDaSemana | undefined => (dia ? linhas.find((l) => dia >= l.semana.inicio && dia <= l.semana.fim) : undefined);
  for (const op of ops || []) {
    const c = achar(diaEmBrasilia(op.data_chegada_pcp)); if (c) somar(c.chegaram, op);
    const k = achar(diaEmBrasilia(op.pcp_kiting_em)); if (k) somar(k.liberadas, op);
    const p = achar(diaEmBrasilia(op.pcp_producao_em)); if (p) somar(p.naProducao, op);
  }
  return linhas;
}

/** Os tipos que aparecem, do que mais apareceu (chegadas + liberações + produção) ao que menos; empate em ordem alfabética. */
export function tiposEncontrados(linhas: readonly LinhaDaSemana[]): string[] {
  const total: Record<string, number> = {};
  for (const l of linhas) for (const c of [l.chegaram, l.liberadas, l.naProducao]) for (const [t, n] of Object.entries(c.porTipo)) total[t] = (total[t] || 0) + n;
  return Object.keys(total).sort((a, b) => total[b] - total[a] || a.localeCompare(b, 'pt-BR'));
}

export type Media = { semanas: number; chegam: number; saemParaKiting: number; vaoParaProducao: number };

/** A média das semanas FECHADAS (a em curso não entra: ela ainda não terminou). `semanas` = quantas fecharam. */
export function mediaDasSemanasFechadas(linhas: readonly LinhaDaSemana[]): Media {
  const fechadas = linhas.filter((l) => !l.semana.emCurso);
  const n = fechadas.length;
  const media = (f: (l: LinhaDaSemana) => number): number => (n ? Math.round((fechadas.reduce((s, l) => s + f(l), 0) / n) * 10) / 10 : 0);
  return { semanas: n, chegam: media((l) => l.chegaram.ops), saemParaKiting: media((l) => l.liberadas.ops), vaoParaProducao: media((l) => l.naProducao.ops) };
}

/** Chegaram menos liberadas ao kiting na semana: positivo = entrou mais do que saiu (a fila cresceu); só uma conta de contagem, não diz o que cabe. */
export const saldoDaSemana = (l: LinhaDaSemana): number => l.chegaram.ops - l.liberadas.ops;

/** A frase do "mais": 1,5 vira "1,5"; inteiro não leva vírgula. */
export const textoDoNumero = (n: number): string => (Number.isInteger(n) ? String(n) : String(n).replace('.', ','));

/** O dia mais antigo que a leitura precisa cobrir (o começo da primeira semana mostrada). */
export const primeiroDiaDaCarga = (semanas: readonly Semana[]): string => semanas[0]?.inicio || '';
