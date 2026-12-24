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
export type MarcaDaFormacao = { total: number; carros: number; qtd: number };   // o total da venda, por quantos carros foi dividido e o que a janela escreveu
export type ItemDaVenda = { nome?: string | null; quantidade?: number | string | null; descricao?: string | null; item_id?: string | null; setor?: string | null; da_formacao?: MarcaDaFormacao | null };

const semAcento = (v: unknown) => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
const qtdDe = (v: unknown): number => numeroOuNulo(v) ?? 1;

export const chaveDoItemVendido = (i: ItemDaVenda): string => `${i.item_id ? `id:${i.item_id}` : `nome:${semAcento(i.nome)}`}|${i.setor || ''}`;

/** O mesmo item em duas linhas vira uma, com a quantidade somada (a conta do material usa uma linha só por item: a segunda era perdida). Quem separa diferente continua separado. */
export function somarRepetidos<T extends ItemDaVenda>(itens: readonly T[]): T[] {
  const porChave = new Map<string, T & { quantidade: number }>();
  for (const i of itens) {
    const chave = chaveDoItemVendido(i);
    const atual = porChave.get(chave);
    if (!atual) { porChave.set(chave, { ...i, quantidade: qtdDe(i.quantidade) }); continue; }
    atual.quantidade = Math.round((atual.quantidade + qtdDe(i.quantidade)) * 1000) / 1000;
    const descricoes = [...new Set([atual.descricao, i.descricao].flatMap(d => String(d || '').split(' · ')).filter(Boolean))];
    atual.descricao = descricoes.join(' · ');
  }
  return [...porChave.values()];
}

// A formação tem o total da venda e a OP é por carro. A divisão viaja DENTRO de cada linha (`da_formacao`): editar o nome, apontar o item do cadastro, montar o lote por grupos
// ou mudar a quantidade de carros não a perde, e ninguém a divide duas vezes. A marca sai antes de gravar (`semMarcaDaFormacao`).
const porCarroDe = (total: number, carros: number): number => (carros > 1 && Number.isInteger(total / carros) ? total / carros : total);
const comMarca = <T extends ItemDaVenda>(i: T, total: number, carros: number): T => {
  const n = Math.max(1, carros), qtd = porCarroDe(total, n);
  return { ...i, quantidade: qtd, da_formacao: { total, carros: n, qtd } };
};

/** As linhas da formação (total da venda) na quantidade por carro; o que não dá exato fica com o total. */
export const itensDaVendaPorCarro = <T extends ItemDaVenda>(totais: readonly T[], carros: number): T[] => totais.map(i => comMarca(i, qtdDe(i.quantidade), carros));

/** Mudou o número de carros: refaz as linhas da formação cuja quantidade a pessoa não mexeu. Devolve a MESMA lista quando nada muda. */
export function redividir<T extends ItemDaVenda>(itens: T[], carros: number): T[] {
  let mudou = false;
  const saida = itens.map(i => {
    const m = i.da_formacao;
    if (!m || m.carros === Math.max(1, carros) || qtdDe(i.quantidade) !== m.qtd) return i;
    mudou = true;
    return comMarca(i, m.total, carros);
  });
  return mudou ? saida : itens;
}

/** A linha já está na quantidade por carro (veio dividida e ninguém mexeu): não se acusa como "total do lote" nem se divide de novo. */
export const jaEstaPorCarro = (i: ItemDaVenda): boolean => {
  const m = i.da_formacao;
  return !!m && m.carros > 1 && qtdDe(i.quantidade) === m.qtd && Number.isInteger(m.total / m.carros);
};

/** As linhas que seguem com o TOTAL da venda porque não dividem exato. */
export function semDividir(itens: readonly ItemDaVenda[]): { nome: string; quantidade: number }[] {
  const vistos = new Set<string>();
  return itens.filter(i => { const m = i.da_formacao; return !!m && m.carros > 1 && qtdDe(i.quantidade) === m.qtd && !Number.isInteger(m.total / m.carros); })
    .map(i => ({ nome: String(i.nome || 'item sem nome').trim(), quantidade: qtdDe(i.quantidade) }))
    .filter(i => { const k = `${i.nome}|${i.quantidade}`; if (vistos.has(k)) return false; vistos.add(k); return true; });   // no lote por grupos a mesma linha se repete
}

/** O que vai ao banco não leva a marca. */
export const semMarcaDaFormacao = <T extends ItemDaVenda>(itens: readonly T[]): T[] => itens.map(i => {
  if (!i.da_formacao) return i;
  const { da_formacao: _marca, ...resto } = i;
  return resto as T;
});

/** "Carregar da formação" numa lista que já a recebeu: troca as linhas que vieram dela e mantém o que foi digitado à mão, sem repetir item. */
export function trocarItensDaFormacao<T extends ItemDaVenda>(atuais: readonly T[], daFormacao: readonly T[], carros: number): T[] {
  const aMao = atuais.filter(i => !i.da_formacao && String(i.nome || '').trim());
  const tem = new Set(aMao.map(chaveDoItemVendido));
  return [...aMao, ...itensDaVendaPorCarro(daFormacao.filter(i => !tem.has(chaveDoItemVendido(i))), carros)];
}

export type FormacaoUsada = { nome?: string | null; versao?: number | null; vencedora?: boolean | null; erroSetor?: string };

/** O que a Nova OP diz sobre os itens que trouxe sozinha. `erro` = tem o que conferir (fica em vermelho). */
export function avisoDosItensDaFormacao(f: FormacaoUsada, carros: number, naoDividem: readonly { nome: string; quantidade: number }[]): { texto: string; erro: boolean } {
  let texto = `Itens trazidos da formação de preços "${f.nome || 'formação'}" v${f.versao || 1}${f.vencedora ? '' : ' (a mais recente: nenhuma está marcada como oficial)'}. Confira.`;
  if (carros > 1) texto += ` A formação guarda o total da venda: dividi pelos ${carros} carros.`;
  if (naoDividem.length) texto += ` Não dividem exato e ficaram com o total, corrija: ${naoDividem.map(i => `${i.nome} (${i.quantidade})`).join(', ')}.`;
  if (f.erroSetor) texto += ` Não consegui ler quem separa cada item no cadastro (${f.erroSetor}): confira a coluna "Quem separa".`;
  return { texto, erro: naoDividem.length > 0 || !!f.erroSetor };
}

/** O selo "Sem OP" do card: só em venda ganha, só quando as OPs e as OS foram lidas (leitura que falha nunca vira "Sem OP") e não há nenhuma viva. */
export const mostraSemOp = ({ ganho, lidas, temOpOuOs }: { ganho: boolean; lidas: boolean; temOpOuOs: boolean }): boolean => ganho && lidas && !temOpOuOs;

/** `chaves` = os cards com OP ou OS viva, mais "lic:<id>" das licitações com OP: a OP lançada pela licitação também conta para o card dela. */
export const temOpNasChaves = (chaves: ReadonlySet<string>, card: { id: unknown; licitacao_processo_id?: unknown }): boolean =>
  chaves.has(String(card.id)) || (!!card.licitacao_processo_id && chaves.has(`lic:${card.licitacao_processo_id}`));

/** O texto da Menção ao vendedor e ao gerente. */
export function textoDaVendaSemOp(card: { titulo?: string | null; numero_pv?: string | null }): string {
  return `Venda ganha sem OP: "${String(card.titulo || 'sem título').trim()}"${temPvValido(card.numero_pv) ? ` (PV ${card.numero_pv})` : ''} está em Empenhado e ninguém lançou a OP. Abra o card e use "Lançar OP".`;
}
