// Onda 2 do PLANO_PCP.md (16/12/2026), itens 2.1 e 2.2: a BOM não dobra ao "Jogar na BOM" e a porteira da BOM barra o erro certo e avisa o resto (decisão D2 do Matheus).
// Regras puras, sem banco e sem React: a janela Configurar OP e o "Liberar kiting" usam a MESMA conta, e o teste das regras exercita cada uma.
import { chaveLinha, temConteudo } from './PcpSeguro';

export type LinhaDaEstrutura = { item_id?: string | null; nome?: string | null; codigo?: string | null; unidade?: string | null; quantidade?: unknown; pai_item_id?: string | null; pai_nome?: string | null; descricao?: string | null };

const num = (v: unknown): number => { const n = Number(String(v ?? '').trim().replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const arred = (n: number) => Math.round(n * 10000) / 10000;
const chaveDoItem = (l: LinhaDaEstrutura): string => l.item_id ? String(l.item_id) : `txt:${l.nome}`;

/** A quantidade vale? Vazio, texto, zero e negativo não (antes viravam 1 em silêncio). */
export const quantidadeValida = (v: unknown): boolean => String(v ?? '').trim() !== '' && num(v) > 0;

// ── 2.1 Conferir a BOM com a estrutura (sem dobrar) ──────────────────────────
export type ConferenciaDaBom = {
  /** O que entra na BOM: as linhas da estrutura, só com a quantidade que ainda falta. */
  faltam: LinhaDaEstrutura[];
  /** Quantas linhas da estrutura a BOM já cobre por inteiro. */
  cobertas: number;
  /** Itens da estrutura com mais na BOM do que o cálculo pede (pode ser dobra antiga ou ajuste à mão). */
  aMais: { nome: string; excesso: number }[];
};

/**
 * Compara a BOM da janela com o material calculado. Primeiro a linha do mesmo item sob o mesmo pai; depois o que SOBRA do mesmo item em qualquer outra linha (BOM antiga sem
 * pai, ou montada de outra conta): o Almoxarifado separa pelo TOTAL do item, então acrescentar o que o total já cobre dobraria. A linha do item vendido (sem pai) não conta: a
 * barra vendida não é o material que instala. O Conjunto Elétrico fica de fora: ele não é separado.
 */
export function conferirBomComEstrutura(bom: readonly LinhaDaEstrutura[], calculado: readonly LinhaDaEstrutura[], idsConjunto: readonly string[] = [], idsVendidos: readonly string[] = []): ConferenciaDaBom {
  const conj = new Set(idsConjunto.map(String)), vendidos = new Set(idsVendidos.map(String));
  const lista = (bom || []).filter((l) => temConteudo(l) && !conj.has(String(l.item_id)));
  const sobra = lista.map((l) => num(l.quantidade));
  const pedidas = (calculado || []).filter((c) => !conj.has(String(c.item_id)));
  const falta = pedidas.map((c) => num(c.quantidade));
  const tirar = (c: number, serve: (l: LinhaDaEstrutura) => boolean) => {
    lista.forEach((l, i) => {
      if (falta[c] <= 0 || sobra[i] <= 0 || !serve(l)) return;
      const usa = Math.min(falta[c], sobra[i]);
      falta[c] = arred(falta[c] - usa); sobra[i] = arred(sobra[i] - usa);
    });
  };
  pedidas.forEach((c, k) => tirar(k, (l) => chaveLinha(l) === chaveLinha(c)));
  pedidas.forEach((c, k) => tirar(k, (l) => chaveDoItem(l) === chaveDoItem(c) && !(!l.pai_item_id && vendidos.has(String(l.item_id)))));

  const daEstrutura = new Set(pedidas.map(chaveDoItem));
  const excesso = new Map<string, { nome: string; excesso: number }>();
  lista.forEach((l, i) => {
    const k = chaveDoItem(l);
    if (sobra[i] <= 0 || !daEstrutura.has(k) || (!l.pai_item_id && vendidos.has(String(l.item_id)))) return;
    const e = excesso.get(k) || { nome: String(l.nome || ''), excesso: 0 };
    e.excesso = arred(e.excesso + sobra[i]);
    excesso.set(k, e);
  });
  return {
    faltam: pedidas.map((c, k) => ({ ...c, quantidade: falta[k] })).filter((c) => (c.quantidade as number) > 0),
    cobertas: falta.filter((f) => f <= 0).length,
    aMais: [...excesso.values()],
  };
}

// ── 2.2 A porteira (D2): o que barra e o que só avisa ────────────────────────
export type BloqueioDaBom = { tipo: 'vazia' | 'quantidade' | 'desativado' | 'conjunto'; texto: string };

const nomes = (ls: readonly LinhaDaEstrutura[]) => ls.slice(0, 4).map((l) => String(l.nome || '').trim()).join(', ') + (ls.length > 4 ? ` e mais ${ls.length - 4}` : '');

/** O que impede salvar a BOM ou liberar o kiting. */
export function bloqueiosDaBom(linhas: readonly LinhaDaEstrutura[] | null | undefined, { idsConjunto = [], desativados = new Set<string>() }: { idsConjunto?: readonly string[]; desativados?: ReadonlySet<string> } = {}): BloqueioDaBom[] {
  const lista = (linhas || []).filter(temConteudo);
  if (!lista.length) return [{ tipo: 'vazia', texto: 'a lista de material está vazia' }];
  const conj = new Set(idsConjunto.map(String));
  const ruins = lista.filter((l) => !quantidadeValida(l.quantidade));
  const parados = lista.filter((l) => !!l.item_id && desativados.has(String(l.item_id)));
  const doConjunto = lista.filter((l) => !!l.item_id && conj.has(String(l.item_id)));
  const saida: BloqueioDaBom[] = [];
  if (ruins.length) saida.push({ tipo: 'quantidade', texto: `quantidade em branco ou zero: ${nomes(ruins)}` });
  if (parados.length) saida.push({ tipo: 'desativado', texto: `item desativado no cadastro: ${nomes(parados)}` });
  if (doConjunto.length) saida.push({ tipo: 'conjunto', texto: 'o Conjunto Elétrico não é peça de separar: tire a linha (o material dele entra pelo "Jogar na BOM")' });
  return saida;
}

export type SituacaoDaEstrutura = {
  pendentes?: number; semRegra?: number; nunca?: number; semVeiculo?: boolean;
  /** PCP 2.3: o material que a estrutura calculou para a OP de referência; o que dele não está na BOM só avisa. */
  calculado?: { linhas: readonly LinhaDaEstrutura[]; idsConj: readonly string[]; vendidosIds: readonly string[] };
  /** PCP 3.4: o que a estrutura passou a pedir depois que a lista foi montada e a lista ainda não acompanhou ("sai …; entra …"). */
  mudouDepois?: string;
};

/** O que só se avisa (e a pessoa decide salvar assim mesmo). */
export function avisosDaBom(linhas: readonly LinhaDaEstrutura[] | null | undefined, situacao: SituacaoDaEstrutura = {}): string[] {
  const semCodigo = (linhas || []).filter((l) => temConteudo(l) && !l.item_id);
  const s: string[] = [];
  const c = situacao.calculado;
  if (c?.linhas.length) {
    const { faltam } = conferirBomComEstrutura(linhas || [], c.linhas, c.idsConj, c.vendidosIds);
    if (faltam.length) s.push(`material calculado fora da BOM (${faltam.length}): ${nomes(faltam)} — use "Jogar na BOM"`);
  }
  if (situacao.mudouDepois) s.push(`a estrutura mudou depois que a lista foi montada: ${situacao.mudouDepois}`);
  if (situacao.semVeiculo) s.push('a venda leva Conjunto Elétrico e a OP não tem veículo do catálogo: o material de instalação não foi calculado');
  if (situacao.pendentes) s.push(`${situacao.pendentes} pergunta(s) sobre o carro sem resposta`);
  if (situacao.semRegra) s.push(`chicote ou suporte a definir (${situacao.semRegra} resposta(s) sem regra neste veículo)`);
  if (situacao.nunca) s.push(`${situacao.nunca} item(ns) nunca adaptados neste carro`);
  if (semCodigo.length) s.push(`item sem código do cadastro: ${nomes(semCodigo)}`);
  return s;
}

/** A frase vermelha quando a porteira barra: "Não foi possível …" a deixa parada na tela. */
export const fraseDosBloqueios = (oQue: string, bloqueios: readonly BloqueioDaBom[]): string =>
  `Não foi possível ${oQue}. Falta acertar:\n${bloqueios.map((b) => '• ' + b.texto).join('\n')}`;

export const fraseDosAvisos = (avisos: readonly string[]): string =>
  `A BOM tem pontos em aberto:\n${avisos.map((a) => '• ' + a).join('\n')}\n\nSalvar mesmo assim?`;
