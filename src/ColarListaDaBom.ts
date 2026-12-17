// PCP 2.4 (PLANO_PCP.md, decisão D17 do Matheus, 16/12/2026): colar na BOM a lista "código;quantidade" que já está numa planilha.
// Mesmo molde da carga de saldo (CargaDeSaldo.ts): casa pelo CÓDIGO do cadastro e quantidade em branco NUNCA vale zero (a linha fica de fora).
// Regras puras: nada aqui fala com o banco.
import { celulasDoTexto, unidadeCanonica, type ItemDaCarga } from './CargaDeSaldo';
import { lerValorDigitado } from './LerValor';

export const LIMITE_DE_LINHAS_COLADAS = 500;

export type LinhaColada = { linha: number; codigo: string; quantidade: string; unidade: string };
export type ListaColada = { linhas: LinhaColada[]; erro: string };
/** Uma linha que vai para a BOM, no formato das linhas do editor. */
export type LinhaDaBomColada = { item_id: string; codigo: string; nome: string; unidade: string; quantidade: number; descricao: string; nao_cadastrado: false };
export type ColadaPronta = LinhaDaBomColada & { avisos: string[] };
export type ColadaComProblema = { linha: number; codigo: string; nome: string; motivo: string };
export type ListaConferida = { prontas: ColadaPronta[]; problemas: ColadaComProblema[]; semQuantidade: number };

const semAcento = (t: unknown) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const celula = (v: unknown) => String(v ?? '').replace(/\s+/g, ' ').trim();
const tresCasas = (n: number) => Math.round(n * 1000) / 1000;

/** Lê o texto colado. Com linha de títulos (Código, Quantidade) aceita outras colunas junto; sem ela, só as duas. */
export function lerColado(colado: string): ListaColada {
  const celulas = celulasDoTexto(colado);
  const vazia = (l: string[]) => l.every((c) => celula(c) === '');
  const inicio = celulas.findIndex((l) => !vazia(l));
  if (inicio < 0) return { linhas: [], erro: 'Não há nada para ler.' };
  const titulos = celulas[inicio].map(semAcento);
  const ehTituloDeCodigo = (t: string) => /^c.?d(igo)?\b|^c.digo/.test(t);
  const temTitulos = titulos.some(ehTituloDeCodigo);
  const achar = (re: RegExp) => titulos.findIndex((t) => re.test(t));
  const col = temTitulos
    ? { codigo: titulos.findIndex(ehTituloDeCodigo), quantidade: achar(/quant|^qtde?\b|contad/), unidade: achar(/^un(id|idade)?\.?$|^unid/) }
    : { codigo: 0, quantidade: 1, unidade: -1 };
  if (temTitulos && col.quantidade < 0) return { linhas: [], erro: 'Não achei a coluna da quantidade. O título dela deve ser "Quantidade".' };
  if (!temTitulos && celulas.some((l) => l.filter((c) => celula(c) !== '').length > 2)) {
    return { linhas: [], erro: 'Sem a linha de títulos só leio duas colunas: código e quantidade. Se a planilha tem mais colunas, copie também os títulos (Código, Quantidade).' };
  }
  const linhas: LinhaColada[] = [];
  for (let i = temTitulos ? inicio + 1 : inicio; i < celulas.length; i++) {
    const l = celulas[i];
    if (vazia(l)) continue;
    linhas.push({ linha: i + 1, codigo: celula(l[col.codigo]), quantidade: celula(l[col.quantidade]), unidade: col.unidade >= 0 ? celula(l[col.unidade]) : '' });
  }
  if (!linhas.length) return { linhas: [], erro: 'Só achei os títulos: não há nenhuma linha de item.' };
  if (linhas.length > LIMITE_DE_LINHAS_COLADAS) return { linhas: [], erro: `São ${linhas.length} linhas. Leio no máximo ${LIMITE_DE_LINHAS_COLADAS} por vez.` };
  return { linhas, erro: '' };
}

/** Cruza o que foi colado com o cadastro. Só o que está em `prontas` vai para a BOM; o mesmo código em duas linhas é somado. */
export function conferirColado(linhas: LinhaColada[], itens: ItemDaCarga[]): ListaConferida {
  const porCodigo = new Map<string, ItemDaCarga[]>();
  for (const i of itens) {
    const c = celula(i.codigo);
    if (c) porCodigo.set(c, [...(porCodigo.get(c) || []), i]);
  }
  const prontas = new Map<string, ColadaPronta & { vezes: number }>();
  const problemas: ColadaComProblema[] = [];
  let semQuantidade = 0;
  for (const l of linhas) {
    const achados = porCodigo.get(l.codigo) || [];
    const ativos = achados.filter((i) => i.ativo !== false);
    const item = ativos[0] || achados[0];
    const problema = (motivo: string) => problemas.push({ linha: l.linha, codigo: l.codigo, nome: item?.nome || '', motivo });
    if (l.quantidade === '') { semQuantidade++; continue; }
    if (!l.codigo) { problema('Linha sem código.'); continue; }
    const lida = lerValorDigitado(l.quantidade);
    if (lida.valor === undefined) { problema(`Quantidade inválida: "${l.quantidade}".`); continue; }
    const quantidade = tresCasas(lida.valor);
    if (quantidade <= 0) { problema('Quantidade zero: informe a quantidade ou tire a linha.'); continue; }
    if (!item) { problema('Código não encontrado no cadastro de itens (kit ou produto se busca pelo nome).'); continue; }
    if (!ativos.length) { problema('Item desativado no cadastro.'); continue; }
    if (ativos.length > 1) { problema(`Há ${ativos.length} itens com este código no cadastro: busque pelo nome.`); continue; }
    if (item.eh_conjunto_instalacao) { problema('O Conjunto Elétrico não é material: não entra na BOM.'); continue; }
    const unidade = item.unidade || 'UN';
    if (l.unidade && unidadeCanonica(l.unidade) !== unidadeCanonica(unidade)) { problema(`Unidade diferente: a planilha diz ${l.unidade} e o cadastro diz ${unidade}.`); continue; }
    const ja = prontas.get(item.id);
    if (ja) { ja.quantidade = tresCasas(ja.quantidade + quantidade); ja.vezes++; continue; }
    const avisos: string[] = [];
    if (celula(item.categoria).toUpperCase() === 'GENERICO') avisos.push('serviço (categoria GENERICO): o Almoxarifado não separa');
    prontas.set(item.id, { item_id: item.id, codigo: item.codigo || l.codigo, nome: item.nome, unidade, quantidade, descricao: '', nao_cadastrado: false, avisos, vezes: 1 });
  }
  return {
    prontas: [...prontas.values()].map(({ vezes, avisos, ...p }) => ({ ...p, avisos: vezes > 1 ? [...avisos, `somei as ${vezes} linhas deste código`] : avisos })),
    problemas,
    semQuantidade,
  };
}

/** Marca, nas linhas prontas, o item que a BOM da janela já tem (mesmo sob outro pai): somar dobra o material. */
export function avisarOQueJaEsta(conferida: ListaConferida, bomAtual: { item_id?: unknown; quantidade?: unknown }[]): ListaConferida {
  const jaTem = new Map<string, number>();
  for (const l of bomAtual || []) if (l?.item_id) jaTem.set(String(l.item_id), (jaTem.get(String(l.item_id)) || 0) + (Number(l.quantidade) || 0));
  return {
    ...conferida,
    prontas: conferida.prontas.map((p) => (jaTem.has(p.item_id)
      ? { ...p, avisos: [...p.avisos, `a BOM já tem ${String(tresCasas(jaTem.get(p.item_id)!)).replace('.', ',')} deste item: somar aumenta a quantidade`] }
      : p)),
  };
}

/** A linha que vai para a BOM (sem os avisos da conferência). */
export const paraABom = (prontas: ColadaPronta[]): LinhaDaBomColada[] => prontas.map(({ avisos: _avisos, ...l }) => l);

export function resumoDoColado(c: ListaConferida): string {
  const partes = [c.prontas.length === 1 ? '1 item pronto' : `${c.prontas.length} itens prontos`];
  if (c.problemas.length) partes.push(c.problemas.length === 1 ? '1 linha com problema' : `${c.problemas.length} linhas com problema`);
  if (c.semQuantidade) partes.push(c.semQuantidade === 1 ? '1 linha sem quantidade (fica de fora)' : `${c.semQuantidade} linhas sem quantidade (ficam de fora)`);
  return partes.join(' · ');
}
