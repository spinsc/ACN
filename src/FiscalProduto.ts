// As regras PURAS do de-para do produto das notas de entrada (09/12/2026, fatia E4 de `MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md`): o produto do fornecedor (CNPJ + código dele + unidade)
// aponta para um item nosso, com o fator de conversão. O levantamento mostrou que NÃO existe chave certa (o cadastro não tem código de barras e a referência do Focco está vazia) e que a
// semelhança de nome erra feio (silicone preto com branco, parafuso 8x30 com 6x20). Por isso: o sistema só SUGERE, a medida, a cor ou o lado diferente DESCARTA a sugestão, e quem liga é
// sempre uma pessoa. Sem importar nada do projeto (roda direto no Node nos testes). Gravação: função do banco `fiscal_produto_ligar` (supabase/sql/fiscal_produtos_fornecedor.sql).

export type Grupo = 'material' | 'outros' | 'remessa' | 'sem_tipo';
export type ProdutoDaNota = {
  cnpj: string; codigo: string; unidade: string; fornecedor: string | null; descricao: string | null; ncm: string | null; ultima_quantidade: number | null;
  notas: number; numeros: number[]; quantidade: number | null; valor: number | null; ultima: string | null; grupo: Grupo;
};
export type Ligacao = {
  cnpj: string; codigo: string; unidade: string; situacao: 'ligado' | 'nao_e_item' | 'desligado'; item_id: string | null; fator: number | null; descricao: string | null; ligado_em: string; quem: string | null;
  item_codigo: string | null; item_nome: string | null; item_unidade: string | null; item_ativo: boolean | null;
};
export type CompraDoFornecedor = { cnpj: string; item_id: string; pedido: string; nfs: string[] };
export type ItemDoCadastro = { id: string; codigo: string; nome: string; unidade: string | null; ncm: string | null };

export const chaveDoProduto = (p: { cnpj: string; codigo: string; unidade: string }): string => `${p.cnpj}|${p.codigo}|${p.unidade}`;

const semAcento = (s: unknown): string => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

// ═══ As palavras de uma descrição ═══════════════════════════════════════════════════════════
const SEM_PESO = new Set(['DE', 'DA', 'DO', 'COM', 'PARA', 'EM', 'SEM', 'CAB', 'MA', 'POL', 'PECA', 'PECAS', 'UN', 'UNI']);
// Parafusos, porcas e arruelas (NCM 7318): o fornecedor abrevia e o cadastro escreve por extenso. Só vale para eles ("AR" e "CH" noutro produto querem dizer outra coisa).
const DOS_FIXADORES: Record<string, string> = {
  PA: 'PARAFUSO', PARAF: 'PARAFUSO', PO: 'PORCA', AR: 'ARRUELA', SX: 'SEXT', SEXTAVADO: 'SEXT', SEXTAVADA: 'SEXT', FL: 'FLANG', FLANGEADO: 'FLANG', PHILLIPS: 'PH', PHILIPS: 'PH',
  PANELA: 'PAN', PN: 'PAN', CH: 'CHATA', AB: 'ABAUL', ABAULADO: 'ABAUL', TRAVA: 'TRAV', TRAVADA: 'TRAV', NY: 'TRAV', PB: 'BROCA', FR: 'FRANCES', PR: 'PRESSAO', LI: 'LISA', TROMBETA: 'TROMB', ABA: 'ABAUL', AG: 'AGULHA',
};
// fora dos fixadores (neles "BC" é bicromatizado), as abreviações que os fornecedores usam para a cor e para "flexível"
const DAS_CORES_ABREVIADAS: Record<string, string> = { PT: 'PRETO', PTO: 'PRETO', VM: 'VERMELHO', VERMEL: 'VERMELHO', AMAREL: 'AMARELO', AZ: 'AZUL', VD: 'VERDE', BC: 'BRANCO', BCO: 'BRANCO', FLEXIVEL: 'FLEX' };
// "AR LI MM 8" é a arruela de 8 mm
const milimetroDepois = (s: string) => s.replace(/\bMM\s+(\d+(\.\d+)?)\b/g, '$1MM');
// "CHV 13" é o tamanho da chave e "C.8" a classe do aço: nenhum dos dois é a medida da peça (sem isto a porca M6, de chave 10, casava com a M10)
const semChaveEClasse = (s: string) => s.replace(/\bCHV\s*\d+(\.\d+)?/g, ' ').replace(/\bC\.\d+(\.\d+)?/g, ' ');
export const ehFixador = (ncm: string | null | undefined, descricao: unknown): boolean => String(ncm || '').startsWith('7318') || /^(PARAFUSO|PORCA|ARRUELA|PARAF)\b/.test(semAcento(descricao));

export function palavras(descricao: unknown, fixador = false): string[] {
  let s = semAcento(descricao).replace(/(\d),(\d)/g, '$1.$2');
  if (fixador) s = milimetroDepois(semChaveEClasse(s));
  s = s.replace(/"|''|\bPOL\b/g, ' ').replace(/(\d)\s*(?:MM|CM)?\s*X\s*(?=[M\d])/g, '$1X').replace(/(\d)\s+(MM|CM|MT|KG|ML|MAH|V|W|G|L|M)\b/g, '$1$2');
  const saida: string[] = [];
  for (let t of s.replace(/[^A-Z0-9./]+/g, ' ').split(' ')) {
    t = t.replace(/^[./]+|[./]+$/g, '');
    if (fixador) { t = DOS_FIXADORES[t] || t; t = t.replace(/^M(?=\d+(\.\d+)?(X|$))/, ''); }
    else t = DAS_CORES_ABREVIADAS[t] || t;
    if (!t || SEM_PESO.has(t) || (t.length < 2 && !/\d/.test(t))) continue;
    if (!saida.includes(t)) saida.push(t);
  }
  return saida;
}

/** Número de lote comprido (10 ou mais, com letras e números) não descreve o produto. */
const semLote = (tk: string[]) => tk.filter(t => !(t.length >= 10 && /[A-Z]/.test(t) && /\d/.test(t)));

// ═══ Medida, cor, lado e formato: o que descarta uma sugestão ═════════════════════════════════════════
export type Medidas = { cadeia: number[] | null; rosca: number | null; porUnidade: Record<string, number[]>; cores: string[]; lados: string[]; posicoes: string[]; arruela: string[]; cabeca: string[]; acionamento: string[]; material: string[]; fixador: boolean };

const CORES: Record<string, string> = {
  PRETO: 'preto', PRETA: 'preto', PTO: 'preto', BRANCO: 'branco', BRANCA: 'branco', BCO: 'branco', VERMELHO: 'vermelho', VERMELHA: 'vermelho', VM: 'vermelho', VERM: 'vermelho', AZUL: 'azul',
  AMARELO: 'amarelo', AMARELA: 'amarelo', AMAREL: 'amarelo', VERMEL: 'vermelho', VERMELH: 'vermelho', BRANC: 'branco', AZ: 'azul', VD: 'verde', PT: 'preto', CINZ: 'cinza', VERDE: 'verde', CINZA: 'cinza', CZ: 'cinza', AMBAR: 'ambar', CROMADO: 'cromado', CROMADA: 'cromado', CROMO: 'cromado', CRISTAL: 'cristal', FUME: 'fume', MARROM: 'marrom',
};
const LADOS: Record<string, string> = { DIREITO: 'direito', DIREITA: 'direito', LD: 'direito', ESQUERDO: 'esquerdo', ESQUERDA: 'esquerdo', LE: 'esquerdo' };
const POSICOES: Record<string, string> = { DIANTEIRO: 'dianteiro', DIANTEIRA: 'dianteiro', DIANT: 'dianteiro', TRASEIRO: 'traseiro', TRASEIRA: 'traseiro', TRAS: 'traseiro' };

// o formato de arruelas e parafusos, só lido nos fixadores
const DA_ARRUELA: Record<string, string> = { LISA: 'lisa', PRESSAO: 'de pressão' };
const DA_CABECA: Record<string, string> = { CHATA: 'chata', PAN: 'panela', ABAUL: 'abaulada', CIL: 'cilíndrica', TROMB: 'trombeta' };
const DO_ACIONAMENTO: Record<string, string> = { ALLEN: 'allen', FRANCES: 'francês', PH: 'phillips', SEXT: 'sextavado' };

// inox não é aço zincado nem galvanizado (os acabamentos do aço comum entre si não descartam: o fornecedor troca)
const DO_MATERIAL: Record<string, string> = { INOX: 'inox', GALVANIZADO: 'zincado', GALVANIZADA: 'zincado', GALV: 'zincado', ZINCADO: 'zincado', ZINCADA: 'zincado', ZB: 'zincado', ZP: 'zincado' };

export function medidas(descricao: unknown, fixador = ehFixador(null, descricao)): Medidas {
  let s = semAcento(descricao).replace(/(\d),(\d)/g, '$1.$2');
  if (fixador) s = milimetroDepois(semChaveEClasse(s));
  s = s.replace(/"|''|\bPOL\b/g, ' ');   // 1/4"X1/2" é a mesma cadeia que 1/4X1/2
  const polegadas: number[] = [];
  const pol = (v: number) => { polegadas.push(v); return String(v); };
  // frações de polegada viram número: "1.1/2" = 1.5, "7/8" = 0.875
  s = s.replace(/(\d+)[.\- ](\d+)\/(2|4|8|16|32|64)\b/g, (_m, i, n, d) => pol(Number(i) + Number(n) / Number(d)));
  s = s.replace(/(?<![\d.])(\d+)\/(2|4|8|16|32|64)(?![\d])/g, (_m, n, d) => pol(Number(n) / Number(d)));
  const num = '(\\d+(?:\\.\\d+)?)';
  const c = new RegExp(`(?:\\bM|N\\.)?${num}\\s*(?:MM|CM)?\\s*X\\s*M?${num}(?:\\s*(?:MM|CM)?\\s*X\\s*${num})?`).exec(s);
  const cadeia = c ? [c[1], c[2], c[3]].filter(Boolean).map(Number) : null;
  const r = /\bM(\d{1,2})(?![\d.])/.exec(s) || (fixador ? /\bMA\s+(\d{1,2})(?![\d.X])/.exec(s) : null);   // "MA 6" = métrica de 6
  const porUnidade: Record<string, number[]> = {};
  const re = new RegExp(`${num}\\s*(MM|CM|MT|KG|ML|MAH|AH|W|V|G|L|M)(?![A-Z0-9²])`, 'g');
  for (let m = re.exec(s); m; m = re.exec(s)) { const u = m[2] === 'MT' ? 'M' : m[2]; (porUnidade[u] ||= []).push(Number(m[1])); }
  if (polegadas.length) porUnidade.POL = polegadas;
  const soltas = s.replace(/[^A-Z]+/g, ' ').split(' ');
  const das = (mapa: Record<string, string>) => [...new Set(soltas.map(p => mapa[p]).filter(Boolean))];
  const formas = fixador ? palavras(descricao, true) : [];
  const dasFormas = (mapa: Record<string, string>) => [...new Set(formas.map(p => mapa[p]).filter(Boolean))];
  return { cadeia, rosca: r ? Number(r[1]) : null, porUnidade, cores: das(fixador ? CORES : { ...CORES, BC: 'branco' }), lados: das(LADOS), posicoes: das(POSICOES), arruela: dasFormas(DA_ARRUELA), cabeca: dasFormas(DA_CABECA), acionamento: dasFormas(DO_ACIONAMENTO), material: das(DO_MATERIAL), fixador };
}

const quase = (a: number, b: number) => Math.abs(a - b) <= Math.max(a, b) * 0.03;
const semNadaEmComum = (a: string[], b: string[]) => a.length > 0 && b.length > 0 && !a.some(x => b.includes(x));

/** O motivo de duas descrições NÃO serem o mesmo material (para descartar a sugestão), ou null. Só acusa quando as DUAS dizem a mesma coisa de jeitos diferentes. */
export function conflito(a: Medidas, b: Medidas): string | null {
  if (semNadaEmComum(a.cores, b.cores)) return `cor diferente (${a.cores.join('/')} × ${b.cores.join('/')})`;
  if (semNadaEmComum(a.lados, b.lados)) return 'lado diferente';
  if (semNadaEmComum(a.posicoes, b.posicoes)) return 'um é dianteiro e o outro traseiro';
  if (semNadaEmComum(a.material, b.material)) return `material diferente (${a.material.join('/')} × ${b.material.join('/')})`;
  if (semNadaEmComum(a.arruela, b.arruela)) return `arruela diferente (${a.arruela.join('/')} × ${b.arruela.join('/')})`;
  if (semNadaEmComum(a.cabeca, b.cabeca)) return `cabeça diferente (${a.cabeca.join('/')} × ${b.cabeca.join('/')})`;
  if (semNadaEmComum(a.acionamento, b.acionamento)) return `tipo de parafuso diferente (${a.acionamento.join('/')} × ${b.acionamento.join('/')})`;
  if (a.cadeia && b.cadeia) {
    const [a0, a1] = a.cadeia, [b0, b1] = b.cadeia;
    if (!((quase(a0, b0) && quase(a1, b1)) || (quase(a0, b1) && quase(a1, b0)))) return `medida diferente (${a0}x${a1} × ${b0}x${b1})`;
  }
  const soMetrico = (m: Medidas) => !m.porUnidade.POL && (!!m.porUnidade.MM || m.rosca != null);
  const soPolegada = (m: Medidas) => !!m.porUnidade.POL && !m.porUnidade.MM && m.rosca == null;
  if (a.fixador && b.fixador && ((soMetrico(a) && soPolegada(b)) || (soPolegada(a) && soMetrico(b)))) return 'um é em milímetros e o outro em polegadas';
  if (a.rosca != null && b.rosca != null && a.rosca !== b.rosca) return `rosca diferente (M${a.rosca} × M${b.rosca})`;
  if (a.rosca != null && b.rosca == null && b.cadeia && !quase(a.rosca, b.cadeia[0])) return `rosca diferente (M${a.rosca} × ${b.cadeia[0]})`;
  if (b.rosca != null && a.rosca == null && a.cadeia && !quase(b.rosca, a.cadeia[0])) return `rosca diferente (${a.cadeia[0]} × M${b.rosca})`;
  for (const u of Object.keys(a.porUnidade)) {
    const va = a.porUnidade[u], vb = b.porUnidade[u];
    if (vb && !va.some(x => vb.some(y => quase(x, y)))) return `medida diferente (${va[0]} × ${vb[0]} ${u === 'POL' ? 'pol' : u.toLowerCase()})`;
  }
  return null;
}

/** A descrição que a nota traz agora ainda é a mesma que a pessoa viu quando respondeu? */
export function descricaoMudou(antes: unknown, agora: unknown): boolean {
  const a = semLote(palavras(antes)), b = semLote(palavras(agora));
  if (!a.length || !b.length) return false;
  if (conflito(medidas(antes), medidas(agora))) return true;
  const comum = a.filter(t => b.includes(t)).length;
  return comum / new Set([...a, ...b]).size < 0.6;
}

// ═══ Unidade e fator ═════════════════════════════════════════════════════════════════════════
const UNIDADES: Record<string, string[]> = {
  UN: ['UN', 'UND', 'UNID', 'UNIDADE', 'PC', 'PCS', 'PCA', 'PECA', '1'], M: ['M', 'MT', 'MTS', 'METRO'], KG: ['KG', 'KGS', 'QUILO'], L: ['L', 'LT', 'LTS', 'LITRO'],
  CENTO: ['CE', 'CT', 'CTO', 'CEN', 'CENTO'], MILHEIRO: ['MI', 'MIL', 'MILH', 'MILHEIRO'], DUZIA: ['DZ', 'DUZIA'], PAR: ['PAR', 'PR'], CJ: ['CJ', 'CONJ', 'CJT'], JG: ['JG', 'JOGO'], KIT: ['KIT', 'KT'],
  CX: ['CX', 'CAIXA'], PCT: ['PCT', 'PAC', 'PT'], RL: ['RL', 'ROLO'], BR: ['BR', 'BARRA'], SC: ['SC', 'SACO'], FD: ['FD', 'FARDO'],
};
export function unidadeCanonica(u: unknown): string {
  const s = semAcento(u).replace(/[^A-Z0-9]/g, '');
  return Object.keys(UNIDADES).find(k => UNIDADES[k].includes(s)) || s;
}

export type FatorSugerido = { fator: number | null; origem: 'mesma' | 'conhecida' | 'descricao' | 'duvida' | null; pacote?: number };
/** Quantas unidades do NOSSO item vêm em 1 unidade do fornecedor. Só sugere quando a conta é certa; caixa, kit, par, quilo × metro ficam em branco para a pessoa dizer. */
export function fatorSugerido(doFornecedor: unknown, nossa: unknown, descricao: unknown): FatorSugerido {
  const f = unidadeCanonica(doFornecedor), n = unidadeCanonica(nossa);
  if (!n) return { fator: null, origem: null };
  if (n === 'UN') {
    const s = semAcento(descricao);
    const m = /(?:\bC\/|\bCOM |\bKIT |\bPCT |\bCX |\bCAIXA |\bPACOTE )\s*(\d{2,5})\s*(?:UN|UND|UNID|PCS|PC|PECAS)\b/.exec(s) || /\b(\d{2,5})\s*(?:UNIDADES|PCS|PECAS)\b/.exec(s);
    // "1 UN" com a descrição falando em 100 peças pode ser o pacote ou a peça: não se chuta, a pessoa diz
    if (m) return f === n ? { fator: null, origem: 'duvida', pacote: Number(m[1]) } : { fator: Number(m[1]), origem: 'descricao' };
  }
  if (f === n) return { fator: 1, origem: 'mesma' };
  const conhecidas: Record<string, number> = { CENTO: 100, MILHEIRO: 1000, DUZIA: 12 };
  if (n === 'UN' && conhecidas[f]) return { fator: conhecidas[f], origem: 'conhecida' };
  return { fator: null, origem: null };
}

// ═══ Sugerir o item ══════════════════════════════════════════════════════════════════════════
type ItemIndexado = { item: ItemDoCadastro; tk: string[]; med: Medidas; peso: number };
export type Indice = { itens: ItemIndexado[]; porId: Map<string, ItemIndexado>; porPalavra: Map<string, ItemIndexado[]>; pesoDe: (t: string) => number };

export function indiceDoCadastro(itens: ItemDoCadastro[]): Indice {
  const base = itens.map(item => ({ item, tk: palavras(item.nome, ehFixador(item.ncm, item.nome)), med: medidas(item.nome, ehFixador(item.ncm, item.nome)), peso: 0 }));
  const porPalavra = new Map<string, ItemIndexado[]>();
  for (const b of base) for (const t of b.tk) { const l = porPalavra.get(t); if (l) l.push(b); else porPalavra.set(t, [b]); }
  const pesoDe = (t: string) => Math.log((base.length + 1) / ((porPalavra.get(t)?.length || 0) + 1));
  for (const b of base) b.peso = b.tk.reduce((s, t) => s + pesoDe(t), 0);
  return { itens: base, porId: new Map(base.map(b => [b.item.id, b])), porPalavra, pesoDe };
}

export type Sugestao = {
  item: ItemDoCadastro; pontos: number; nome: number; motivos: string[]; conflito: string | null;
  /** tão certa que a janela já a traz marcada (nome praticamente igual, ou o mesmo código já ligado noutra filial) */
  certa: boolean;
};

/** Os itens do pedido de compra que recebeu uma das notas deste produto (casa pelo número da nota). */
export function itensDoPedidoDaNota(p: ProdutoDaNota, compras: CompraDoFornecedor[]): { item_id: string; pedido: string }[] {
  const numeros = new Set(p.numeros.map(String));
  return compras.filter(c => c.cnpj === p.cnpj && (c.nfs || []).some(n => numeros.has(String(n)))).map(c => ({ item_id: c.item_id, pedido: c.pedido }));
}

export function medirItem(p: ProdutoDaNota, id: string, indice: Indice): Sugestao | null {
  const b = indice.porId.get(id);
  if (!b) return null;
  const fix = ehFixador(p.ncm, p.descricao);
  const tk = semLote(palavras(p.descricao, fix));
  const peso = tk.reduce((s, t) => s + indice.pesoDe(t), 0);
  const nome = tk.filter(t => b.tk.includes(t)).reduce((s, t) => s + indice.pesoDe(t), 0) * 2 / ((peso + b.peso) || 1);
  return { item: b.item, nome, pontos: nome, motivos: [], conflito: conflito(medidas(p.descricao, fix), b.med), certa: false };
}

/**
 * As sugestões para um produto, da melhor para a pior. Entram: nome parecido, item que já se comprou deste fornecedor, item do pedido desta nota e o que já foi ligado ao mesmo código noutra
 * filial (mesma raiz de CNPJ) ou à mesma descrição noutro fornecedor. Medida, cor ou lado diferente DESCARTA, venha de onde vier.
 */
export function sugerir(p: ProdutoDaNota, indice: Indice, compras: CompraDoFornecedor[], ligacoes: Ligacao[], limite = 5): Sugestao[] {
  const fix = ehFixador(p.ncm, p.descricao);
  const tk = semLote(palavras(p.descricao, fix));
  const med = medidas(p.descricao, fix);
  const peso = tk.reduce((s, t) => s + indice.pesoDe(t), 0);
  const jaComprado = new Map(compras.filter(c => c.cnpj === p.cnpj).map(c => [c.item_id, c.pedido]));
  const doPedido = new Map(itensDoPedidoDaNota(p, compras).map(c => [c.item_id, c.pedido]));
  const igual = tk.slice().sort().join(' ');
  const emOutraFilial = new Set<string>(), mesmaDescricao = new Set<string>();
  for (const l of ligacoes) {
    if (l.situacao !== 'ligado' || !l.item_id || chaveDoProduto(l) === chaveDoProduto(p)) continue;
    if (l.codigo === p.codigo && l.cnpj.slice(0, 8) === p.cnpj.slice(0, 8)) emOutraFilial.add(l.item_id);
    if (igual && semLote(palavras(l.descricao, fix)).sort().join(' ') === igual) mesmaDescricao.add(l.item_id);
  }
  const candidatos = new Set<ItemIndexado>();
  for (const t of tk) { const l = indice.porPalavra.get(t); if (l && l.length < 600) for (const b of l) candidatos.add(b); }
  for (const id of [...jaComprado.keys(), ...emOutraFilial, ...mesmaDescricao]) { const b = indice.porId.get(id); if (b) candidatos.add(b); }

  const saida: Sugestao[] = [];
  for (const b of candidatos) {
    const nome = tk.filter(t => b.tk.includes(t)).reduce((s, t) => s + indice.pesoDe(t), 0) * 2 / ((peso + b.peso) || 1);
    const id = b.item.id;
    const filial = emOutraFilial.has(id), repetida = mesmaDescricao.has(id), pedido = doPedido.get(id), comprado = jaComprado.get(id);
    // nos fixadores o nome vem abreviado, mas a medida que bate vale muito
    const medidaBate = fix && b.med.fixador && ((!!med.cadeia && !!b.med.cadeia) || (med.rosca != null && med.rosca === b.med.rosca));
    if (!(nome >= (medidaBate ? 0.3 : 0.45) || ((comprado || pedido) && nome >= 0.25) || filial || repetida)) continue;
    if (conflito(med, b.med)) continue;
    const mesmoNcm = !!p.ncm && b.item.ncm === p.ncm;
    const motivos: string[] = [];
    if (filial) motivos.push('mesmo código ligado em outra filial');
    if (repetida) motivos.push('mesma descrição já ligada');
    if (pedido) motivos.push(`no pedido desta nota (${pedido})`);
    else if (comprado) motivos.push(`já comprado deste fornecedor (${comprado})`);
    if (nome >= 0.999) motivos.push('nome igual'); else if (nome >= 0.45) motivos.push('nome parecido'); else if (medidaBate) motivos.push('mesma medida');
    if (mesmoNcm) motivos.push('mesma NCM');
    const pontos = nome + (mesmoNcm ? 0.12 : 0) + (pedido ? 0.3 : comprado ? 0.2 : 0) + (filial ? 0.6 : 0) + (repetida ? 0.4 : 0);
    saida.push({ item: b.item, pontos, nome, motivos, conflito: null, certa: filial || nome >= 0.999 });
  }
  saida.sort((x, y) => y.pontos - x.pontos || x.item.codigo.localeCompare(y.item.codigo, 'pt-BR', { numeric: true }));
  return saida.slice(0, limite);
}

// ═══ A fila ══════════════════════════════════════════════════════════════════════════════════
export type Situacao = 'a_ligar' | 'conferir' | 'ligado' | 'nao_e_item';
export const ROTULO_DA_SITUACAO_DO_PRODUTO: Record<Situacao, string> = { a_ligar: 'A ligar', conferir: 'Conferir de novo', ligado: 'Ligado', nao_e_item: 'Não é item nosso' };
export type Linha = ProdutoDaNota & { situacao: Situacao; motivo: string; ligacao: Ligacao | null };

export function situacaoDoProduto(p: ProdutoDaNota, l: Ligacao | null | undefined): { situacao: Situacao; motivo: string } {
  if (!l || l.situacao === 'desligado') return { situacao: 'a_ligar', motivo: '' };
  if (l.situacao === 'nao_e_item') return { situacao: 'nao_e_item', motivo: '' };
  if (l.item_ativo === false || !l.item_codigo) return { situacao: 'conferir', motivo: 'o item foi desativado no cadastro' };
  if (descricaoMudou(l.descricao, p.descricao)) return { situacao: 'conferir', motivo: `a descrição na nota mudou (antes: ${l.descricao})` };
  return { situacao: 'ligado', motivo: '' };
}

export function montarLinhas(produtos: ProdutoDaNota[], ligacoes: Ligacao[]): Linha[] {
  const mapa = new Map(ligacoes.map(l => [chaveDoProduto(l), l]));
  return produtos.filter(p => p.grupo !== 'remessa').map(p => { const l = mapa.get(chaveDoProduto(p)) || null; return { ...p, ...situacaoDoProduto(p, l), ligacao: l && l.situacao !== 'desligado' ? l : null }; });
}

export type Filtro = { busca: string; situacao: Situacao | 'todos'; grupo: 'material' | 'outros' | 'todos' };
export const FILTRO_DE_PARTIDA: Filtro = { busca: '', situacao: 'a_ligar', grupo: 'material' };

export function filtrarLinhas(linhas: Linha[], f: Filtro): Linha[] {
  const termos = semAcento(f.busca).split(/\s+/).filter(Boolean);
  const digitos = f.busca.replace(/\D/g, '');
  return linhas.filter(l => {
    if (f.grupo !== 'todos' && l.grupo !== f.grupo) return false;
    if (f.situacao !== 'todos' && l.situacao !== f.situacao) return false;
    if (!termos.length) return true;
    const texto = semAcento([l.fornecedor, l.descricao, l.codigo, l.ncm, l.numeros.join(' '), l.ligacao?.item_codigo, l.ligacao?.item_nome].join(' '));
    return termos.every(t => texto.includes(t)) || (digitos.length >= 8 && l.cnpj.includes(digitos));
  });
}

export type GrupoDeFornecedor = { cnpj: string; nome: string; linhas: Linha[]; valor: number };
/** Por fornecedor, do que vale mais para o que vale menos (sem ver valores, do que tem mais produtos); dentro dele, a mesma ordem. */
export function agruparPorFornecedor(linhas: Linha[]): GrupoDeFornecedor[] {
  const mapa = new Map<string, Linha[]>();
  for (const l of linhas) { const g = mapa.get(l.cnpj); if (g) g.push(l); else mapa.set(l.cnpj, [l]); }
  const grupos = [...mapa].map(([cnpj, ls]) => ({
    cnpj, nome: ls[0].fornecedor || cnpj, valor: ls.reduce((s, l) => s + Math.round((Number(l.valor) || 0) * 100), 0) / 100,
    linhas: ls.slice().sort((a, b) => (Number(b.valor) || 0) - (Number(a.valor) || 0) || b.notas - a.notas || String(a.descricao || '').localeCompare(String(b.descricao || ''), 'pt-BR')),
  }));
  return grupos.sort((a, b) => b.valor - a.valor || b.linhas.length - a.linhas.length || a.nome.localeCompare(b.nome, 'pt-BR'));
}

export type Resumo = { aLigar: number; conferir: number; ligados: number; naoEItem: number; total: number; semTipo: number; valorTotal: number | null; valorResolvido: number | null };
/** Os números do alto, do grupo escolhido. Sem valores (quem não vê, ou leitura sem eles) os dois totais são nulos, nunca zero. */
export function resumoDosProdutos(linhas: Linha[], grupo: Filtro['grupo'], verValores: boolean): Resumo {
  const doGrupo = linhas.filter(l => (grupo === 'todos' ? true : l.grupo === grupo));
  const conta = (s: Situacao) => doGrupo.filter(l => l.situacao === s).length;
  const temValor = verValores && doGrupo.some(l => l.valor != null);
  const soma = (ls: Linha[]) => ls.reduce((s, l) => s + Math.round((Number(l.valor) || 0) * 100), 0) / 100;
  return {
    aLigar: conta('a_ligar'), conferir: conta('conferir'), ligados: conta('ligado'), naoEItem: conta('nao_e_item'), total: doGrupo.length, semTipo: linhas.filter(l => l.grupo === 'sem_tipo').length,
    valorTotal: temValor ? soma(doGrupo) : null, valorResolvido: temValor ? soma(doGrupo.filter(l => l.situacao === 'ligado' || l.situacao === 'nao_e_item')) : null,
  };
}

/** "1 CE = 100 UN". */
export const fraseDoFator = (doFornecedor: string, fator: number | null | undefined, nossa: string | null | undefined): string =>
  fator == null ? '' : `1 ${doFornecedor || 'un. do fornecedor'} = ${Number(fator).toLocaleString('pt-BR', { maximumFractionDigits: 6 })} ${nossa || 'UN'}`;
