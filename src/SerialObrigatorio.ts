// ─────────────────────────────────────────────────────────────────────────────
// SERIAL OBRIGATÓRIO NOS ITENS QUE O PCP MARCA (pedido do usuário em 16/12/2026)
//
// Decidido com o usuário no mesmo dia: (1) a marca é a caixinha "Serial" da BOM, que é do ITEM (vale para todas as OPs); (2) um serial por unidade separada (o que não foi
// separado não pede); (3) peça sem número: o Almoxarifado marca "sem número de série" na linha e escreve o porquê, o kit fecha e o motivo vai junto dos seriais; (4) OP sem item
// marcado fecha sem serial nenhum (o Telecom mantém a regra de antes, pelo menos um, porque o rádio não passa pela marca do PCP).
// Item contado em metro, quilo ou litro não tem um serial por unidade: pede um.
// ─────────────────────────────────────────────────────────────────────────────

/** Uma linha da conferência (ou da lista de seriais) no que interessa ao serial. `sem_serial` é o motivo de a peça não ter número (ausente = não foi marcado "sem número"). */
export type LinhaComSerial = { item_id?: unknown; nome?: unknown; unidade?: unknown; separado?: unknown; seriais?: unknown; sem_serial?: unknown };

export const MINIMO_DO_MOTIVO = 5;
export const motivoValido = (t: unknown) => String(t ?? '').trim().length >= MINIMO_DO_MOTIVO;

/** Unidades em que cada peça é uma unidade (e pode ter o seu serial): UN, PC, CJ, KIT, PAR. Metro, quilo e litro não têm um serial por unidade. */
export const ehUnidadeContada = (u: unknown) => /^(un|und|unid|unidade|pc|pç|pca|peça|peca|cj|conjunto|kit|par)s?\.?$/i.test(String(u ?? '').trim());

/** "SN1, SN2" ou um por linha → lista sem vazios nem repetidos */
export const listaDeSeriais = (t: unknown): string[] => [...new Set(String(t ?? '').split(/[\n,;]+/).map(s => s.trim()).filter(Boolean))];

// a mesma leitura de número da separação: "1.000,5" é mil e meio, "12,5" é doze e meio
const num = (v: unknown) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  let t = String(v ?? '').trim();
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  const n = Number(t);
  return Number.isFinite(n) ? n : 0;
};

/** Quantos seriais a linha precisa: nenhum se o item não é marcado ou nada foi separado; um por unidade separada; metro, quilo e litro, um. */
export function seriaisPrecisos(l: LinhaComSerial, marcados: ReadonlySet<string> | null | undefined): number {
  if (!l?.item_id || !marcados?.has(String(l.item_id))) return 0;
  const q = num(l.separado);
  if (q <= 0) return 0;
  return ehUnidadeContada(l.unidade) ? Math.max(1, Math.ceil(q - 1e-9)) : 1;
}

export type FaltaDeSerial = { indice: number; nome: string; precisa: number; tem: number };

/** As linhas que ainda não cumprem a regra. Quem marcou "sem número" com o motivo escrito está dispensado do que faltar. */
export function faltasDeSerial(linhas: readonly LinhaComSerial[] | null | undefined, marcados: ReadonlySet<string> | null | undefined): FaltaDeSerial[] {
  return (linhas || []).flatMap((l, indice) => {
    const precisa = seriaisPrecisos(l, marcados);
    const tem = listaDeSeriais(l.seriais).length;
    if (!precisa || tem >= precisa || motivoValido(l.sem_serial)) return [];
    return [{ indice, nome: String(l.nome ?? ''), precisa, tem }];
  });
}

/** A frase que barra o fechamento (vazia = pode fechar). */
export function fraseDaFaltaDeSerial(faltas: readonly FaltaDeSerial[]): string {
  if (!faltas.length) return '';
  const linhas = faltas.map(f => `• ${f.nome}: ${f.tem} de ${f.precisa}`).join('\n');
  return `Não foi possível fechar: falta o número de série em ${faltas.length} item(ns) que o PCP marcou como obrigatório.\n\n${linhas}\n\nInforme um número por unidade separada. Peça sem número: marque "sem número de série" na linha e escreva o motivo.`;
}

// ── Venda para Envio: uma linha por unidade (produto + serial), guardada em oples.seriais_itens e nas remessas ──

/** Uma linha da lista: `sem_serial` é o motivo de estar sem número e `chave` é o que a distingue das outras sem número (as remessas juntam e tiram linhas pela chave). */
export type ItemSerial = { produto: string; serial: string; sem_serial?: string; chave?: string };
type LinhaDigitada = { produto?: unknown; serial?: unknown; sem_serial?: unknown; chave?: unknown };

/** A linha está resolvida: tem o número, ou "sem número" com o motivo escrito. */
export const temSerialOuMotivo = (x: LinhaDigitada | null | undefined) => !!String(x?.serial ?? '').trim() || motivoValido(x?.sem_serial);

/** O que identifica a linha para juntar e tirar: o número ou, sem número, a chave própria. Vazio = linha em branco. */
export const chaveDaLinhaDeSerial = (x: LinhaDigitada | null | undefined) =>
  String(x?.serial ?? '').trim().toLowerCase() || (String(x?.sem_serial ?? '').trim() ? String(x?.chave ?? '') : '');

/** Como a linha é gravada (a sem número ganha a chave, uma vez só). `marca` distingue as linhas criadas na mesma hora. */
export function linhaDeSerialGuardada(x: LinhaDigitada, marca: string): ItemSerial {
  const produto = String(x.produto ?? '').trim();
  const serial = String(x.serial ?? '').trim();
  if (serial) return { produto, serial };
  return { produto, serial: '', sem_serial: String(x.sem_serial ?? '').trim(), chave: String(x.chave || marca) };
}

/** Uma linha do texto de `oples.seriais_equipamentos`: "ITEM: SN1, SN2", com o "sem número" e o motivo quando houver. Sem nada = vazio. */
export function textoDaLinhaDeSerial(nome: unknown, seriais: unknown, semSerial?: unknown): string {
  const n = String(nome ?? '').trim();
  const s = listaDeSeriais(seriais);
  const m = String(semSerial ?? '').trim();
  const com = n ? `${n}: ` : '';
  if (s.length) return com + s.join(', ') + (m ? ` (sem número: ${m})` : '');
  return m ? `${com}sem número — ${m}` : '';
}
