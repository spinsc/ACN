// ─────────────────────────────────────────────────────────────────────────────
// FRETE COTADO × CONHECIMENTO DE FRETE (25/12/2026): o sistema SUGERE o frete da Logística, uma pessoa LIGA, e a diferença só AVISA.
// Regras puras: ler o que o banco respondeu, pontuar as sugestões e comparar o cobrado com o cotado.
// ─────────────────────────────────────────────────────────────────────────────

export type FreteDaLogistica = {
  id: string; status: string; direcao: string | null; descricao: string | null; destino: string | null; origem: string | null; transportadora: string | null;
  numero_cte: string | null; data_coleta: string | null; data_entrega: string | null; criado_em: string; referente: string | null; valor: number | null;
};
export type Ligacao = { chave: string; frete_id: string; ligado_em: string; por: string | null };
export type LeituraDoFrete = { tolerancia: number | null; ligacoes: Ligacao[]; fretes: FreteDaLogistica[] };

/** O que interessa do conhecimento para comparar. */
export type CteParaFrete = {
  chave: string; numero: number; emissao_dia: string | null; emitente_nome: string | null; destino: string | null; valor_receber: number | null; valor_prestacao: number | null;
};

const ehObjeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const txt = (v: unknown): string | null => (typeof v === 'string' && v ? v : null);
const num = (v: unknown): number | null => { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };

export function lerLeituraDoFrete(data: unknown): LeituraDoFrete | null {
  if (!ehObjeto(data) || !Array.isArray(data.ligacoes) || !Array.isArray(data.fretes)) return null;
  const ligacoes: Ligacao[] = [];
  for (const l of data.ligacoes) {
    if (!ehObjeto(l) || typeof l.chave !== 'string' || typeof l.frete_id !== 'string') return null;
    ligacoes.push({ chave: l.chave, frete_id: l.frete_id, ligado_em: String(l.ligado_em ?? ''), por: txt(l.por) });
  }
  const fretes: FreteDaLogistica[] = [];
  for (const f of data.fretes) {
    if (!ehObjeto(f) || typeof f.id !== 'string') return null;
    fretes.push({
      id: f.id, status: String(f.status ?? ''), direcao: txt(f.direcao), descricao: txt(f.descricao), destino: txt(f.destino), origem: txt(f.origem),
      transportadora: txt(f.transportadora), numero_cte: txt(f.numero_cte), data_coleta: txt(f.data_coleta), data_entrega: txt(f.data_entrega),
      criado_em: String(f.criado_em ?? ''), referente: txt(f.referente), valor: num(f.valor),
    });
  }
  return { tolerancia: num(data.tolerancia), ligacoes, fretes };
}

const limpar = (t: string | null | undefined) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/** Palavras que não dizem de quem é o nome (quase toda transportadora as tem). */
const VAZIAS = new Set(['transportes', 'transportadora', 'transporte', 'logistica', 'ltda', 'cargas', 'express', 'expresso', 'eireli', 'sa', 'me', 'de', 'do', 'da', 'e']);
const palavras = (t: string | null) => limpar(t).split(/[^a-z0-9]+/).filter(p => p.length >= 2 && !VAZIAS.has(p));

export function mesmaTransportadora(a: string | null, b: string | null): boolean {
  const pa = palavras(a), pb = new Set(palavras(b));
  return pa.length > 0 && pa.some(p => pb.has(p));
}

const dia = (s: string | null) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s ?? '')); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
export const diasEntre = (a: string | null, b: string | null): number => { const x = dia(a), y = dia(b); return Number.isFinite(x) && Number.isFinite(y) ? Math.abs(Math.round((x - y) / 86400000)) : NaN; };

export const valorDoCte = (c: Pick<CteParaFrete, 'valor_receber' | 'valor_prestacao'>): number | null => c.valor_receber ?? c.valor_prestacao;

export type Sugestao = { frete: FreteDaLogistica; pontos: number; motivos: string[] };
export const PONTOS_PARA_SUGERIR = 3;

/** Os fretes que parecem ser deste conhecimento, do mais provável ao menos. Nunca liga sozinho. */
export function sugerirFretes(c: CteParaFrete, fretes: FreteDaLogistica[], tolerancia: number | null): Sugestao[] {
  const valor = valorDoCte(c);
  return fretes.map(f => {
    let pontos = 0; const motivos: string[] = [];
    const n = String(f.numero_cte ?? '').replace(/\D/g, '');
    if (n && Number(n) === c.numero) { pontos += 5; motivos.push('mesmo número de CT-e'); }
    if (mesmaTransportadora(c.emitente_nome, f.transportadora)) { pontos += 3; motivos.push('mesma transportadora'); }
    const d = diasEntre(c.emissao_dia, f.data_coleta || f.data_entrega || f.criado_em);
    if (d <= 3) { pontos += 2; motivos.push('mesma semana'); } else if (d <= 10) { pontos += 1; motivos.push('data próxima'); }
    const cidade = limpar(c.destino).split(/[/-]/)[0].trim();
    if (cidade.length >= 4 && limpar(f.destino).includes(cidade)) { pontos += 1; motivos.push('mesmo destino'); }
    if (valor != null && f.valor != null && f.valor > 0 && compararValores(f.valor, valor, tolerancia).situacao === 'dentro') { pontos += 1; motivos.push('valor parecido'); }
    return { frete: f, pontos, motivos };
  }).filter(s => s.pontos >= PONTOS_PARA_SUGERIR).sort((a, b) => b.pontos - a.pontos || b.frete.criado_em.localeCompare(a.frete.criado_em));
}

export type Comparacao = { cotado: number | null; cobrado: number | null; diferenca: number | null; pct: number | null; situacao: 'dentro' | 'fora' | 'nao_confere' };

/** `tolerancia` em % (nula = não foi lida: nada é julgado). A conta é em centavos e o julgamento é no valor arredondado em duas casas. */
export function compararValores(cotado: number | null, cobrado: number | null, tolerancia: number | null): Comparacao {
  if (cotado == null || cotado <= 0 || cobrado == null || tolerancia == null) return { cotado, cobrado, diferenca: null, pct: null, situacao: 'nao_confere' };
  const dif = (Math.round(cobrado * 100) - Math.round(cotado * 100)) / 100;
  const pct = Math.round((dif / cotado) * 10000) / 100;
  return { cotado, cobrado, diferenca: dif, pct, situacao: Math.abs(pct) <= tolerancia ? 'dentro' : 'fora' };
}

/** Um frete pode ter mais de um conhecimento (redespacho, complemento): o cobrado é a soma deles. Conhecimento cancelado não entra. */
export function comparacaoDoFrete(freteId: string, lido: LeituraDoFrete, ctes: CteParaFrete[], canceladas: Set<string>): Comparacao {
  const chaves = new Set(lido.ligacoes.filter(l => l.frete_id === freteId).map(l => l.chave));
  const meus = ctes.filter(c => chaves.has(c.chave) && !canceladas.has(c.chave));
  const semValor = meus.some(c => valorDoCte(c) == null);
  const cobrado = !meus.length || semValor ? null : meus.reduce((s, c) => s + Math.round((valorDoCte(c) as number) * 100), 0) / 100;
  const f = lido.fretes.find(x => x.id === freteId);
  return compararValores(f?.valor ?? null, cobrado, lido.tolerancia);
}

export const nomeDoFrete = (f: FreteDaLogistica): string => [f.transportadora || 'sem transportadora', f.destino, f.referente || f.descricao].filter(Boolean).join(' · ');
