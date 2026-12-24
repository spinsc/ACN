// Carga das contas em aberto do Focco por planilha (24/12/2026; plano local MODULO_FISCAL/PLANO_CARGA_FOCCO.md). Regras puras: nada aqui fala com o banco.
// Decisões do Matheus: entram as contas em aberto a pagar e a receber; a que já está no sistema não entra (quem decide é o banco); só vencimento de 01/12/2026
// em diante. Como o relatório do Focco ainda não chegou, a pessoa diz qual coluna é qual (o sistema sugere pelos títulos).
// Data ou valor que não se entende NUNCA vale como zero nem como "hoje": a linha fica de fora, com o motivo.
import { lerValorDigitado } from './LerValor';

export const INICIO_DA_CARGA = '2026-12-01';
export const LIMITE_DA_CARGA = 2000;

export type TipoDaCarga = 'pagar' | 'receber';
export type Campo = 'nome' | 'doc' | 'numero' | 'parcela' | 'emissao' | 'vencimento' | 'valor';
/** Em que coluna está cada informação (-1 = não há). */
export type Mapa = Record<Campo, number>;

export const CAMPOS: { id: Campo; rotulo: (t: TipoDaCarga) => string; obrigatorio: boolean }[] = [
  { id: 'nome', rotulo: t => (t === 'pagar' ? 'Fornecedor' : 'Cliente'), obrigatorio: true },
  { id: 'vencimento', rotulo: () => 'Vencimento', obrigatorio: true },
  { id: 'valor', rotulo: () => 'Valor em aberto', obrigatorio: true },
  { id: 'doc', rotulo: () => 'CNPJ ou CPF', obrigatorio: false },
  { id: 'numero', rotulo: () => 'Número da nota ou do título', obrigatorio: false },
  { id: 'parcela', rotulo: () => 'Parcela', obrigatorio: false },
  { id: 'emissao', rotulo: () => 'Emissão', obrigatorio: false },
];

export const semMapa = (): Mapa => ({ nome: -1, doc: -1, numero: -1, parcela: -1, emissao: -1, vencimento: -1, valor: -1 });

const semAcento = (t: unknown): string => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const celula = (v: unknown): string => String(v ?? '').replace(/\s+/g, ' ').trim();

/** A linha dos títulos: a primeira, entre as 30 primeiras, que fala de vencimento e de valor. -1 = a planilha não tem títulos. */
export function acharCabecalho(celulas: unknown[][]): number {
  for (let i = 0; i < Math.min(celulas.length, 30); i++) {
    const t = (celulas[i] || []).map(semAcento);
    if (t.some(c => /venc|vcto/.test(c) && c.length < 40) && t.some(c => /valor|saldo|aberto|vlr/.test(c) && c.length < 40)) return i;
  }
  return -1;
}

/** Sugere a coluna de cada informação pelos títulos; a pessoa confere e troca. */
export function sugerirMapa(titulos: unknown[], tipo: TipoDaCarga): Mapa {
  const t = titulos.map(semAcento);
  const usadas = new Set<number>();
  const achar = (...padroes: RegExp[]): number => {
    for (const re of padroes) {
      const i = t.findIndex((c, n) => !usadas.has(n) && re.test(c));
      if (i >= 0) { usadas.add(i); return i; }
    }
    return -1;
  };
  const m = semMapa();
  m.vencimento = achar(/venc|vcto/);
  m.emissao = achar(/emiss/, /dt\.? ?emi/);
  m.doc = achar(/cnpj|cpf/);
  m.valor = achar(/saldo/, /aberto/, /^(valor|vlr)\b.*(liq|pagar|receber)/, /^(valor|vlr)/, /valor|vlr/);
  m.parcela = achar(/^parc/, /parcela/);
  m.nome = tipo === 'pagar'
    ? achar(/fornec/, /favorecido|credor|cedente/, /raz[a]?o social/, /^nome/)
    : achar(/cliente/, /sacado|devedor/, /raz[a]?o social/, /^nome/);
  m.numero = achar(/(n|nr|num|numero)[\s.ºo°]*(da )?(nota|nf|titulo|doc)/, /^(nota|nf|titulo|documento|doc)\b/, /nota fiscal|duplicata/);
  return m;
}

/** AAAA-MM-DD de uma célula de data: número do Excel, dd/mm/aaaa (ou aa) ou aaaa-mm-dd. Nulo = não é uma data. */
export function lerDia(v: unknown): string | null {
  const montar = (a: number, m: number, d: number): string | null => {
    const x = new Date(Date.UTC(a, m - 1, d));
    if (x.getUTCFullYear() !== a || x.getUTCMonth() !== m - 1 || x.getUTCDate() !== d || a < 2000 || a > 2100) return null;
    return `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  };
  if (typeof v === 'number') {
    if (!Number.isFinite(v) || v < 36526 || v > 73415) return null;   // 2000 a 2100 em número do Excel
    const x = new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 86400000);
    return montar(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate());
  }
  const t = celula(v);
  const br = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})(\s.*)?$/.exec(t);
  if (br) return montar(br[3].length === 2 ? 2000 + Number(br[3]) : Number(br[3]), Number(br[2]), Number(br[1]));
  const iso = /^(\d{4})-(\d{2})-(\d{2})([T\s].*)?$/.exec(t);
  return iso ? montar(Number(iso[1]), Number(iso[2]), Number(iso[3])) : null;
}

export type ValorDaCelula = { vazio: boolean; valor: number | null };
/** O valor da célula, com dois centavos. `valor` nulo e não vazio = não entendi. Negativo vem negativo (vira problema na linha). */
export function lerValorDaCelula(v: unknown): ValorDaCelula {
  const arredonda = (n: number) => Math.round(n * 100) / 100;
  if (typeof v === 'number') return { vazio: false, valor: Number.isFinite(v) ? arredonda(v) : null };
  let t = celula(v).replace(/R\$/gi, '').trim();
  if (!t || t === '-') return { vazio: true, valor: null };
  let sinal = 1;
  if (/^\(.*\)$/.test(t)) { sinal = -1; t = t.slice(1, -1); } else if (/^-|-$/.test(t)) { sinal = -1; t = t.replace(/^-|-$/g, ''); }
  const lido = lerValorDigitado(t);
  return { vazio: false, valor: lido.valor === undefined ? null : arredonda(lido.valor * sinal) };
}

/** CNPJ (14) ou CPF (11) só com dígitos; o que veio como número perde os zeros da frente, que voltam. Outra coisa = sem documento. */
export function lerDocumento(v: unknown): string {
  let d = String(v ?? '').replace(/\D/g, '');
  if (typeof v === 'number') {
    if (d.length >= 12 && d.length < 14) d = d.padStart(14, '0');
    else if (d.length >= 9 && d.length < 11) d = d.padStart(11, '0');
  }
  return d.length === 11 || d.length === 14 ? d : '';
}

export type NumeroEParcela = { numero: string; parcela: number | null; parcelaTexto: string };
/** O número da nota e a parcela. Sem coluna de parcela, "12345/2" ou "12345-02" viram nota 12345, parcela 2. */
export function lerNumeroEParcela(numeroBruto: unknown, parcelaBruta: unknown): NumeroEParcela {
  let n = celula(numeroBruto);
  let texto = celula(parcelaBruta);
  const junto = /^(.*\d)\s*[/-]\s*(\d{1,3})(?:\s*\/\s*\d{1,3})?$/.exec(n);
  if (junto) { n = junto[1]; if (!texto) texto = junto[2]; }
  const digitos = n.replace(/\D/g, '').replace(/^0+/, '');
  const p = /\d{1,3}/.exec(texto);
  return { numero: digitos.length > 12 ? '' : digitos, parcela: p && Number(p[0]) > 0 ? Number(p[0]) : null, parcelaTexto: texto.slice(0, 20) };
}

export type LinhaDaCarga = NumeroEParcela & {
  /** O número da linha na planilha (a primeira é 1). */
  linha: number; nome: string; doc: string; emissao: string | null; vencimento: string | null; valor: number | null;
  /** Por que a linha não pode entrar ('' = pode). */
  problema: string;
  /** Vence antes de 01/12/2026: aparece, mas não entra. */
  antes: boolean;
};
export type LinhasDaCarga = { linhas: LinhaDaCarga[]; ignoradas: number };

/**
 * Monta as contas a partir das células. Linha em branco, de título de grupo ou de total (sem vencimento e sem nome ou sem valor) fica de fora e só é contada.
 * `hoje` (AAAA-MM-DD) serve para recusar vencimento absurdo (mais de 5 anos à frente).
 */
export function montarLinhas(celulas: unknown[][], cabecalho: number, mapa: Mapa, hoje: string): LinhasDaCarga {
  const linhas: LinhaDaCarga[] = [];
  let ignoradas = 0;
  const limite = `${Number(hoje.slice(0, 4)) + 5}${hoje.slice(4)}`;
  for (let i = cabecalho + 1; i < celulas.length; i++) {
    const l = celulas[i] || [];
    if (l.every(c => celula(c) === '')) continue;
    const pega = (col: number): unknown => (col >= 0 ? l[col] : '');
    const nome = celula(pega(mapa.nome));
    const vencBruto = pega(mapa.vencimento);
    const vencimento = lerDia(vencBruto);
    const v = lerValorDaCelula(pega(mapa.valor));
    if (!vencimento && (v.vazio || !nome || /^(sub)?total/.test(semAcento(nome)))) { ignoradas++; continue; }
    let problema = '';
    if (!vencimento) problema = celula(vencBruto) ? `Não entendi o vencimento "${celula(vencBruto)}".` : 'Sem vencimento.';
    else if (v.vazio) problema = 'Sem valor.';
    else if (v.valor === null) problema = `Não entendi o valor "${celula(pega(mapa.valor))}".`;
    else if (v.valor <= 0) problema = 'Valor zero ou negativo (crédito ou estorno: não entra como conta).';
    else if (nome.length < 2) problema = 'Sem o nome.';
    else if (vencimento > limite) problema = 'Vencimento mais de 5 anos à frente: confira.';
    linhas.push({
      linha: i + 1, nome: nome.slice(0, 200), doc: lerDocumento(pega(mapa.doc)), ...lerNumeroEParcela(pega(mapa.numero), pega(mapa.parcela)),
      emissao: lerDia(pega(mapa.emissao)), vencimento, valor: v.valor, problema, antes: !problema && !!vencimento && vencimento < INICIO_DA_CARGA,
    });
  }
  return { linhas, ignoradas };
}

export const prontas = (linhas: LinhaDaCarga[]): LinhaDaCarga[] => linhas.filter(l => !l.problema && !l.antes);

/** O que impede de conferir: falta a coluna obrigatória, não há o que carregar ou a planilha é grande demais. '' = pode. */
export function erroDaCarga(empresa: string | null, mapa: Mapa, lidas: LinhasDaCarga, tipo: TipoDaCarga): string {
  if (!empresa) return 'Escolha a empresa desta planilha.';
  const falta = CAMPOS.filter(c => c.obrigatorio && mapa[c.id] < 0).map(c => c.rotulo(tipo));
  if (falta.length) return `Diga em que coluna está: ${falta.join(', ')}.`;
  const boas = prontas(lidas.linhas).length;
  if (!boas) return 'Nenhuma linha desta planilha pode entrar. Veja o motivo em cada uma e confira as colunas.';
  if (boas > LIMITE_DA_CARGA) return `São ${boas} contas. Carregue no máximo ${LIMITE_DA_CARGA} por vez: divida a planilha.`;
  return '';
}

/** O que vai ao banco (só as linhas que podem entrar). */
export const itensParaOBanco = (linhas: LinhaDaCarga[]) => prontas(linhas).map(l => ({
  linha: l.linha, nome: l.nome, doc: l.doc, numero: l.numero, parcela: l.parcela, parcela_texto: l.parcelaTexto, emissao: l.emissao, vencimento: l.vencimento, valor: l.valor,
}));

export type NoBanco = { situacao: 'entra' | 'repetida'; numero: string | null };
export type Conferido = { criadas: number; repetidas: number; porLinha: Record<number, NoBanco> };
/** A resposta da conferência do banco. Fora do formato = nulo (a tela diz que não conferiu), nunca "nada já existe". */
export function lerConferencia(data: unknown): Conferido | null {
  const d = data as { ok?: unknown; criadas?: unknown; repetidas?: unknown; linhas?: unknown } | null;
  if (!d || d.ok !== true || typeof d.criadas !== 'number' || typeof d.repetidas !== 'number' || !Array.isArray(d.linhas)) return null;
  const porLinha: Record<number, NoBanco> = {};
  for (const x of d.linhas as { linha?: unknown; situacao?: unknown; numero?: unknown }[]) {
    if (typeof x?.linha !== 'number' || (x.situacao !== 'entra' && x.situacao !== 'repetida')) return null;
    porLinha[x.linha] = { situacao: x.situacao, numero: typeof x.numero === 'string' ? x.numero : null };
  }
  return { criadas: d.criadas, repetidas: d.repetidas, porLinha };
}

export type SituacaoNaTela = 'entra' | 'repetida' | 'antes' | 'problema' | 'a_conferir';
export const situacaoNaTela = (l: LinhaDaCarga, c: Conferido | null): SituacaoNaTela =>
  l.problema ? 'problema' : l.antes ? 'antes' : (c?.porLinha[l.linha]?.situacao ?? 'a_conferir');

export type ResumoDaCarga = Record<SituacaoNaTela, { n: number; centavos: number }>;
export function resumoDaCarga(linhas: LinhaDaCarga[], c: Conferido | null): ResumoDaCarga {
  const r: ResumoDaCarga = { entra: { n: 0, centavos: 0 }, repetida: { n: 0, centavos: 0 }, antes: { n: 0, centavos: 0 }, problema: { n: 0, centavos: 0 }, a_conferir: { n: 0, centavos: 0 } };
  for (const l of linhas) {
    const s = situacaoNaTela(l, c);
    r[s].n++;
    r[s].centavos += Math.round((l.valor || 0) * 100);
  }
  return r;
}

const ORDEM: Record<SituacaoNaTela, number> = { problema: 0, repetida: 1, antes: 2, entra: 3, a_conferir: 3 };
/** Na tela, o que pede atenção vem primeiro; depois a ordem da planilha. */
export const emOrdemDeAtencao = (linhas: LinhaDaCarga[], c: Conferido | null): LinhaDaCarga[] =>
  [...linhas].sort((a, b) => ORDEM[situacaoNaTela(a, c)] - ORDEM[situacaoNaTela(b, c)] || a.linha - b.linha);

/** "A", "B"… "AA": o nome da coluna como no Excel, para planilha sem títulos. */
export function letraDaColuna(i: number): string {
  let s = '';
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}
