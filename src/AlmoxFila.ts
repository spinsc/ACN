// A fila do Almoxarifado (Onda 1 do PLANO_ALMOXARIFADO.md, 14/12/2026): prazo, há quantos dias espera, ordem e filtros. Regras puras, sem banco e sem tela.
// Decisão D2 do Matheus (11/12/2026): vencidas primeiro e depois por prazo, com "mais antigas" a um clique.

/** O que as regras olham de uma OP da fila. */
export type OpNaFila = {
  data_liberacao_almox?: string | null;
  data_liberacao_pcp?: string | null;
  data_entrada?: string | null;
  data_prevista_entrega?: string | null;
  pausa_comercial_em?: string | null;
};

export const ORDENS_DA_FILA = [{ id: 'prazo', rotulo: 'Por prazo' }, { id: 'antigas', rotulo: 'Mais antigas na fila' }] as const;
export const FILTROS_DA_FILA = [
  { id: 'todas', rotulo: 'Todas' },
  { id: 'posso', rotulo: 'Posso fechar agora' },
  { id: 'esperando', rotulo: 'Esperando material' },
  { id: 'falta', rotulo: 'Com falta' },
  { id: 'envio', rotulo: 'Envio' },
  { id: 'adaptacao', rotulo: 'Adaptação' },
] as const;
export type FiltroDaFila = typeof FILTROS_DA_FILA[number]['id'];
export const ehFiltroDaFila = (v: string): boolean => FILTROS_DA_FILA.some((f) => f.id === v);
export const ehOrdemDaFila = (v: string): boolean => ORDENS_DA_FILA.some((o) => o.id === v);

const dois = (n: number) => String(n).padStart(2, '0');
/** O dia (AAAA-MM-DD) no horário daqui. Data pura fica como está; carimbo com hora é convertido (o banco grava em UTC). */
export function diaDe(valor: string | null | undefined): string | null {
  if (!valor) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) return valor;
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? null : `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}
const numeroDoDia = (dia: string) => Date.UTC(Number(dia.slice(0, 4)), Number(dia.slice(5, 7)) - 1, Number(dia.slice(8, 10))) / 86400000;
/** Dias corridos de um dia a outro (negativo quando `ate` vem antes). */
export const diasEntre = (de: string, ate: string): number => numeroDoDia(ate) - numeroDoDia(de);

/** Quando a OP entrou na fila desta vez: o que o PCP grava ao liberar; antes disso (ou na OP que nasce direto na fila), a data de entrada dela. */
export const entradaNaFila = (o: OpNaFila): string | null => o.data_liberacao_almox || o.data_liberacao_pcp || o.data_entrada || null;

export function textoNaFila(o: OpNaFila, hoje: string): string {
  const dia = diaDe(entradaNaFila(o));
  if (!dia) return '—';
  const n = Math.max(0, diasEntre(dia, hoje));
  return n === 0 ? 'hoje' : n === 1 ? '1 dia' : `${n} dias`;
}

export type SituacaoDoPrazo = { dia: string | null; tom: 'erro' | 'atencao' | 'neutro'; aviso: string };
/** Vermelho quando venceu ou vence hoje; âmbar quando faltam até 3 dias. */
export function situacaoDoPrazo(prazo: string | null | undefined, hoje: string): SituacaoDoPrazo {
  const dia = diaDe(prazo);
  if (!dia) return { dia: null, tom: 'neutro', aviso: 'sem prazo' };
  const falta = diasEntre(hoje, dia);
  if (falta < 0) return { dia, tom: 'erro', aviso: falta === -1 ? 'atrasada 1 dia' : `atrasada ${-falta} dias` };
  if (falta === 0) return { dia, tom: 'erro', aviso: 'vence hoje' };
  if (falta <= 3) return { dia, tom: 'atencao', aviso: falta === 1 ? 'vence amanhã' : `vence em ${falta} dias` };
  return { dia, tom: 'neutro', aviso: '' };
}

const menor = (valores: (string | null)[]): string | null => valores.reduce<string | null>((m, v) => (v && (!m || v < m) ? v : m), null);
/** Sem data vai para o fim. */
const porData = (a: string | null, b: string | null): number => (a === b ? 0 : a === null ? 1 : b === null ? -1 : a < b ? -1 : 1);

/**
 * Ordena os itens da fila (cada item é uma OP ou um lote). "Por prazo": o prazo mais antigo primeiro (as vencidas saem na frente sozinhas); "antigas": quem espera há mais tempo.
 * O que o Comercial pausou vai para o fim, porque não dá para mexer. No lote vale a unidade mais apertada.
 */
export function ordenarFila<T>(itens: readonly T[], unidadesDe: (item: T) => readonly OpNaFila[], ordem: string): T[] {
  const chaves = new Map(itens.map((item) => {
    const todas = unidadesDe(item);
    const ativas = todas.filter((o) => !o.pausa_comercial_em);
    const unidades = ativas.length ? ativas : todas;
    return [item, { pausada: ativas.length ? 0 : 1, prazo: menor(unidades.map((o) => diaDe(o.data_prevista_entrega))), entrada: menor(unidades.map((o) => diaDe(entradaNaFila(o)))) }];
  }));
  return [...itens].sort((a, b) => {
    const x = chaves.get(a)!, y = chaves.get(b)!;
    if (x.pausada !== y.pausada) return x.pausada - y.pausada;
    return ordem === 'antigas' ? porData(x.entrada, y.entrada) || porData(x.prazo, y.prazo) : porData(x.prazo, y.prazo) || porData(x.entrada, y.entrada);
  });
}

/** O que a tela já sabe de cada OP, para os filtros. */
export type SinaisDaOp = { pausada: boolean; esperandoMaterial: boolean; statusAlmox: string | null | undefined; envio: boolean; semBom: boolean; feita: boolean; semEstoque?: boolean };

export function passaNoFiltro(filtro: string, s: SinaisDaOp): boolean {
  const comFalta = s.statusAlmox === 'Falta de Material' || s.statusAlmox === 'Liberado com Pendencia';
  // semEstoque (Onda 2, 2.4, 15/12/2026): o estoque não cobre a lista de material, então a trava do Kit 100% não deixaria fechar
  if (filtro === 'posso') return !s.pausada && !s.esperandoMaterial && !s.semBom && !s.feita && !s.semEstoque && s.statusAlmox !== 'Falta de Material';
  if (filtro === 'esperando') return s.esperandoMaterial;
  if (filtro === 'falta') return comFalta;
  if (filtro === 'envio') return s.envio;
  if (filtro === 'adaptacao') return !s.envio;
  return true;
}

/** Serial que aparece mais de uma vez na janela (sem olhar maiúscula nem espaço sobrando): aviso na hora, porque o leitor de código de barras repete fácil. */
export function seriaisRepetidos(seriais: readonly string[]): Set<string> {
  const vistos = new Set<string>(), repetidos = new Set<string>();
  for (const bruto of seriais) {
    const s = String(bruto || '').trim().toUpperCase();
    if (!s) continue;
    if (vistos.has(s)) repetidos.add(s); else vistos.add(s);
  }
  return repetidos;
}
export const estaRepetido = (serial: string, repetidos: ReadonlySet<string>): boolean => repetidos.has(String(serial || '').trim().toUpperCase());

// ── Medir a espera (Onda 3, 14/12/2026) ──
// Por que o kit está parado: lista fixa escolhida pelo Matheus em 14/12/2026 (o que não couber vai em "Outro", escrito).
export const MOTIVOS_DE_ESPERA = [
  { id: 'material', rotulo: 'Falta de material' },
  { id: 'pcp', rotulo: 'Aguardando o PCP (BOM)' },
  { id: 'comercial', rotulo: 'Aguardando Comercial ou cliente' },
  { id: 'lote', rotulo: 'Aguardando o lote' },
  { id: 'veiculo', rotulo: 'Aguardando o veículo' },
  { id: 'outro', rotulo: 'Outro' },
] as const;

export function textoDoMotivo(codigo: string | null | undefined, obs: string | null | undefined): string {
  const m = MOTIVOS_DE_ESPERA.find((x) => x.id === codigo);
  if (!m) return '';
  const detalhe = String(obs || '').trim();
  return m.id === 'outro' ? detalhe || m.rotulo : detalhe ? `${m.rotulo} — ${detalhe}` : m.rotulo;
}
/** As colunas da OP que o motivo da espera grava (`codigo` nulo = tirar o motivo; o detalhe vai junto). */
export const camposDoMotivo = (codigo: string | null, obs: string) => ({ almox_motivo_espera: codigo, almox_motivo_obs: codigo === null ? null : obs || null });
/** A linha do histórico da OP (o `texto` é o de `textoDoMotivo`). */
export const eventoDoMotivo = (codigo: string | null, texto: string): string => (codigo === null ? 'Motivo da espera do kit retirado' : `Motivo da espera do kit: ${texto}`);
/** Item 1.6: a atualização sozinha não mexe na lista debaixo do mouse; a OP que chegou espera o clique ("Atualizar a lista"). Sem nenhuma linha antiga para proteger, mostra tudo de uma vez. */
export function separarOpsNovas<T extends { id: unknown }>(daFila: T[], naTela: ReadonlySet<string>, segurarNovas: boolean): { mostrar: T[]; novas: T[] } {
  const chegaram = segurarNovas ? daFila.filter((o) => !naTela.has(String(o.id))) : [];
  const segura = chegaram.length > 0 && chegaram.length < daFila.length;
  return { mostrar: segura ? daFila.filter((o) => naTela.has(String(o.id))) : daFila, novas: segura ? chegaram : [] };
}
export function erroDoMotivo(codigo: string, obs: string): string {
  if (!MOTIVOS_DE_ESPERA.some((m) => m.id === codigo)) return 'Escolha o motivo da espera.';
  if (codigo === 'outro' && obs.trim().length < 3) return 'Em "Outro", escreva o que está segurando o kit.';
  return '';
}

export function mediana(valores: readonly number[]): number | null {
  const v = valores.filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  if (!v.length) return null;
  const meio = Math.floor(v.length / 2);
  return v.length % 2 ? v[meio] : (v[meio - 1] + v[meio]) / 2;
}

// ── Indicador do Almoxarifado (escolhas do Matheus em 14/12/2026): a MEDIANA das horas úteis dos kits fechados nos últimos 30 dias. O mesmo número no painel da tela, no
// Dashboard e nas Metas KPI do Admin; o tempo é anotado pelo banco (gatilho oples_medir_almoxarifado). Kit com 0 h (fechado fora do expediente) conta.
export const DIAS_DO_INDICADOR_DO_ALMOX = 30;
export const desdeDoIndicadorDoAlmox = (agora: Date = new Date()): string => new Date(agora.getTime() - DIAS_DO_INDICADOR_DO_ALMOX * 86400000).toISOString();
export function medianaDosKits(linhas: readonly { tempo_almoxarifado_horas?: number | string | null }[]): { mediana: number | null; n: number } {
  const horas = linhas.flatMap((l) => (l.tempo_almoxarifado_horas === null || l.tempo_almoxarifado_horas === undefined || l.tempo_almoxarifado_horas === '' ? [] : [Number(l.tempo_almoxarifado_horas)])).filter(Number.isFinite);
  return { mediana: mediana(horas), n: horas.length };
}

export type ResumoDaFila = { total: number; atrasadas: number; esperaMediana: number | null; maisAntiga: { opl: string; dias: number } | null };
/** O painel "Almoxarifado hoje" (item 3.4): o que está na fila agora. */
export function resumoDaFila(ops: readonly (OpNaFila & { opl?: string | null })[], hoje: string): ResumoDaFila {
  const esperas = ops.flatMap((o) => { const dia = diaDe(entradaNaFila(o)); return dia ? [{ opl: String(o.opl || ''), dias: Math.max(0, diasEntre(dia, hoje)) }] : []; });
  const maisAntiga = esperas.reduce<{ opl: string; dias: number } | null>((m, e) => (!m || e.dias > m.dias ? e : m), null);
  return {
    total: ops.length,
    atrasadas: ops.filter((o) => { const d = diaDe(o.data_prevista_entrega); return !!d && d < hoje; }).length,
    esperaMediana: mediana(esperas.map((e) => e.dias)),
    maisAntiga,
  };
}
