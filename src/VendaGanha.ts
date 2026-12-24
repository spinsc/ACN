// Fechar a venda (Onda 1 do PLANO_COMERCIAL.md, decisão D1 e as três do Matheus em 24/12/2026): ganhar a venda abre a Nova OP já preenchida (o sistema não cria mais a OP sozinho);
// fechando sem salvar, o card fica "Sem OP" e o vendedor e o gerente são avisados por Menção. O PV é obrigatório para ir a Empenhado. A formação de preços guarda a quantidade TOTAL
// da venda e a OP é por carro: divide quando dá conta exata e avisa o que não dá. Puro, sem banco: src/__tests__/regras/venda_ganha.test.ts.
import { numeroOuNulo } from './LerValor';

/** O que a pessoa digitou como PV. '' = vale. Vazio, zero, letra ou mais de 4 dígitos não valem (a janela de enviar proposta aceitava vazio e gravava "0000"). */
export function erroDoPv(texto: unknown): string {
  const t = String(texto ?? '').trim();
  if (!t) return 'Informe o número do PV (até 4 dígitos).';
  if (!/^\d{1,4}$/.test(t)) return 'O PV é só número, com até 4 dígitos.';
  if (/^0+$/.test(t)) return 'PV zero não existe: informe o número do pedido de venda.';
  return '';
}
export const temPvValido = (pv: unknown): boolean => !erroDoPv(pv);
export const pvParaGravar = (texto: unknown): string => String(texto ?? '').trim().padStart(4, '0');

/** A linha que vai à Nova OP (as demais chaves seguem junto). */
export type ItemDaVenda = { nome?: string | null; quantidade?: number | string | null; descricao?: string | null; item_id?: string | null; setor?: string | null };

const semAcento = (v: unknown) => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
const qtdDe = (v: unknown): number => numeroOuNulo(v) ?? 1;

/** O mesmo item em duas linhas vira uma, com a quantidade somada (a conta do material usa uma linha só por item: a segunda era perdida). Quem separa diferente continua separado. */
export function somarRepetidos<T extends ItemDaVenda>(itens: readonly T[]): T[] {
  const porChave = new Map<string, T & { quantidade: number }>();
  for (const i of itens) {
    const chave = `${i.item_id ? `id:${i.item_id}` : `nome:${semAcento(i.nome)}`}|${i.setor || ''}`;
    const atual = porChave.get(chave);
    if (!atual) { porChave.set(chave, { ...i, quantidade: qtdDe(i.quantidade) }); continue; }
    atual.quantidade = Math.round((atual.quantidade + qtdDe(i.quantidade)) * 1000) / 1000;
    const descricoes = [...new Set([atual.descricao, i.descricao].flatMap(d => String(d || '').split(' · ')).filter(Boolean))];
    atual.descricao = descricoes.join(' · ');
  }
  return [...porChave.values()];
}

/** A formação tem o total da venda; a OP é por carro. Divide o que dá exato em número inteiro por carro; o resto fica com o total e volta em `naoDividem`. */
export function dividirPorCarro<T extends ItemDaVenda>(itens: readonly T[], carros: number): { itens: T[]; naoDividem: { nome: string; quantidade: number }[] } {
  if (!(carros > 1)) return { itens: [...itens], naoDividem: [] };
  const naoDividem: { nome: string; quantidade: number }[] = [];
  const divididos = itens.map(i => {
    const q = qtdDe(i.quantidade);
    if (Number.isInteger(q / carros)) return { ...i, quantidade: q / carros };
    naoDividem.push({ nome: String(i.nome || 'item sem nome').trim(), quantidade: q });
    return i;
  });
  return { itens: divididos, naoDividem };
}

/** O que a janela já dividiu (nome → quantidade por carro): não se acusa como "parece o total do lote" nem se divide de novo. Editada a quantidade, volta a valer a regra de sempre. */
export function quantidadesJaPorCarro(totais: readonly ItemDaVenda[], carros: number): Record<string, number> {
  if (!(carros > 1)) return {};
  const { itens, naoDividem } = dividirPorCarro(totais, carros);
  const fora = new Set(naoDividem.map(i => i.nome));
  return Object.fromEntries(itens.map(i => [String(i.nome || '').trim(), qtdDe(i.quantidade)] as const).filter(([nome]) => !fora.has(nome)));
}
export const jaEstaPorCarro = (mapa: Record<string, number> | undefined, item: ItemDaVenda): boolean => !!mapa && mapa[String(item.nome || '').trim()] === qtdDe(item.quantidade);

export type FormacaoUsada = { nome?: string | null; versao?: number | null; vencedora?: boolean | null };

/** O que a Nova OP diz sobre os itens que trouxe sozinha. `erro` = tem o que conferir (fica em vermelho). */
export function avisoDosItensDaFormacao(f: FormacaoUsada, carros: number, naoDividem: readonly { nome: string; quantidade: number }[]): { texto: string; erro: boolean } {
  let texto = `Itens trazidos da formação de preços "${f.nome || 'formação'}" v${f.versao || 1}${f.vencedora ? '' : ' (a mais recente: nenhuma está marcada como oficial)'}. Confira.`;
  if (carros > 1) texto += ` A formação guarda o total da venda: dividi pelos ${carros} carros.`;
  if (naoDividem.length) texto += ` Não dividem exato e ficaram com o total, corrija: ${naoDividem.map(i => `${i.nome} (${i.quantidade})`).join(', ')}.`;
  return { texto, erro: naoDividem.length > 0 };
}

/** O selo "Sem OP" do card: só em venda ganha, só quando as OPs e as OS foram lidas (leitura que falha nunca vira "Sem OP") e não há nenhuma viva. */
export const mostraSemOp = ({ ganho, lidas, temOpOuOs }: { ganho: boolean; lidas: boolean; temOpOuOs: boolean }): boolean => ganho && lidas && !temOpOuOs;

/** O texto da Menção ao vendedor e ao gerente. */
export function textoDaVendaSemOp(card: { titulo?: string | null; numero_pv?: string | null }): string {
  return `Venda ganha sem OP: "${String(card.titulo || 'sem título').trim()}"${temPvValido(card.numero_pv) ? ` (PV ${card.numero_pv})` : ''} está em Empenhado e ninguém lançou a OP. Abra o card e use "Lançar OP".`;
}
