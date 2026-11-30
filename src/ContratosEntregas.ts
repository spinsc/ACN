// As entregas de cada empenho (L3b, 30/11/2026, PLANO_LICITACOES_CONTRATOS.md): as regras, todas puras (sem banco e sem tela).
// Uma entrega é o que o órgão recebeu num dia (parcial ou total) contra UM empenho. O que falta entregar de cada item do empenho é o que ele pediu menos o que as entregas ATIVAS já levaram:
// a entrega cancelada devolve o que tinha levado e nada se apaga. As regras de gravação repetem as das funções do banco `licitacao_entrega_gravar` (códigos LG010 a LG030) e
// `licitacao_entrega_cancelar` (LG040 e LG041): o banco não confia na tela, e a tela avisa antes de ir ao banco. O que a tela mostra pode estar velho (outra pessoa pode ter entregue depois que
// a janela abriu); quem decide é o banco, que trava a ata e confere de verdade (LG030). Quantidades como nos empenhos (até 3 casas, somadas em milésimos inteiros) e datas como texto
// AAAA-MM-DD (nunca `new Date(texto)` para o dia: devolve o dia de Londres).
import { dataBR, diaExiste, diasEntre } from './ContratosAtas';
import {
  deMilesimos, emMilesimos, lerQuantidade, nomeDoItem, ordenarItens, qtdBR, quantidadeParaGravar,
  type Empenho, type Entrega, type EntradaDoHistoricoDaEntrega, type ItemDoInstrumento, type ResumoDeEntregas, type ResumoDeSaldo,
} from './ContratosItens';

type FamiliaDoSelo = 'ok' | 'erro' | 'atencao' | 'neutro' | 'info';
const t = (v: unknown): string => (v === null || v === undefined ? '' : String(v));

/** As entregas que contam (a cancelada devolve o que tinha levado). Empenho lido sem a lista de entregas vale como "nenhuma". */
export const entregasAtivas = (e: { entregas?: Entrega[] }): Entrega[] => (e.entregas || []).filter(g => g.situacao === 'ativa');
export const rotuloDaEntrega = (g: Pick<Entrega, 'numero'>): string => `Entrega ${g.numero}`;

// ── o que falta entregar ──
export type FaltaDoItem = { item_id: string; pedido: number; entregue: number; falta: number };
/**
 * Item a item do empenho: o que ele pediu, o que as entregas ativas já levaram e o que falta (nunca abaixo de zero). `ignorarEntrega` tira da conta uma entrega (a que está sendo corrigida: o que ela
 * pode levar é o que sobra SEM ela). A mesma conta que o banco faz ao gravar.
 */
export function faltaDoEmpenho(e: { linhas: { item_id: string; quantidade: number }[]; entregas?: Entrega[] }, ignorarEntrega?: string | null): FaltaDoItem[] {
  const levou = new Map<string, number>();
  for (const g of e.entregas || []) {
    if (g.situacao !== 'ativa' || g.id === ignorarEntrega) continue;
    for (const l of g.linhas || []) levou.set(l.item_id, (levou.get(l.item_id) || 0) + emMilesimos(l.quantidade));
  }
  return e.linhas.map(l => {
    const pedido = emMilesimos(l.quantidade), entregue = levou.get(l.item_id) || 0;
    return { item_id: l.item_id, pedido: deMilesimos(pedido), entregue: deMilesimos(entregue), falta: deMilesimos(Math.max(pedido - entregue, 0)) };
  });
}

export type SituacaoDaEntrega = {
  /** Quantas linhas do empenho ainda têm o que entregar (a mesma conta de `licitacao_empenho_itens_a_entregar`, do banco). */
  faltam: number;
  linhas: number;
  /** O empenho está ativo e ainda tem item por entregar. */
  aberto: boolean;
  /** O empenho está ativo, pede alguma coisa e nada falta entregar. */
  completo: boolean;
  /** Nenhuma entrega ativa. */
  semEntrega: boolean;
  entregasAtivas: number;
  /** Aberto e a data limite já passou. */
  atrasado: boolean;
  /** Aberto e a data limite é hoje. */
  venceHoje: boolean;
  /** Dias até a data limite (negativo = já passou); `null` sem data limite válida. */
  dias: number | null;
};

/** Onde o empenho está na entrega. Só o empenho ATIVO fica "aberto" ou "completo"; o cancelado não deve nada. */
export function situacaoDaEntrega(e: Empenho, hoje: string): SituacaoDaEntrega {
  const faltas = faltaDoEmpenho(e);
  const faltam = faltas.filter(f => emMilesimos(f.pedido) > emMilesimos(f.entregue)).length;
  const ativo = e.situacao === 'ativo';
  const dias = e.data_limite && diaExiste(e.data_limite) ? diasEntre(hoje, e.data_limite) : null;
  const aberto = ativo && faltam > 0;
  const n = entregasAtivas(e).length;
  return {
    faltam, linhas: faltas.length, aberto, completo: ativo && faltas.length > 0 && faltam === 0, semEntrega: n === 0, entregasAtivas: n,
    atrasado: aberto && dias !== null && dias < 0, venceHoje: aberto && dias === 0, dias,
  };
}

/** O dia da entrega ativa mais recente do empenho (`''` se nenhuma). */
export function ultimaEntrega(e: { entregas?: Entrega[] }): string {
  let ultimo = '';
  for (const g of entregasAtivas(e)) if (diaExiste(g.data_entrega) && g.data_entrega > ultimo) ultimo = g.data_entrega;
  return ultimo;
}

export type TextoDaEntrega = { selo: string; familia: FamiliaDoSelo; detalhe: string };
/**
 * O que a coluna "Entrega" do empenho diz: o selo (Entregue, Parcial, Nada entregue; Atrasada ou Vence hoje, em vermelho, quando falta entregar e o prazo chegou) e, embaixo, quantos itens já estão
 * completos. O empenho cancelado não tem texto (a tela mostra "—"): ele não deve entrega.
 */
export function textoDaSituacaoDeEntrega(e: Empenho, s: SituacaoDaEntrega): TextoDaEntrega | null {
  if (e.situacao !== 'ativo' || s.linhas === 0) return null;
  const completos = s.linhas - s.faltam;
  if (s.completo) {
    const u = ultimaEntrega(e);
    return { selo: 'Entregue', familia: 'ok', detalhe: u ? `última entrega em ${dataBR(u)}` : 'tudo entregue' };
  }
  const detalhe = `${completos} de ${s.linhas} ${s.linhas === 1 ? 'item entregue' : 'itens entregues'}`;
  if (s.atrasado) return { selo: 'Atrasada', familia: 'erro', detalhe: `${detalhe} · prazo ${s.dias === -1 ? 'ontem' : `há ${-(s.dias as number)} dias`}` };
  if (s.venceHoje) return { selo: 'Vence hoje', familia: 'erro', detalhe };
  return s.semEntrega ? { selo: 'Nada entregue', familia: 'neutro', detalhe } : { selo: 'Parcial', familia: 'atencao', detalhe };
}

/** Por que não se registra entrega neste empenho (vazio = pode). */
export function motivoQueNaoRegistraEntrega(e: Empenho, s: SituacaoDaEntrega): string {
  if (e.situacao === 'cancelado') return `O empenho ${e.numero_ne} está cancelado e não recebe entrega.`;
  if (s.linhas === 0) return `O empenho ${e.numero_ne} não tem itens.`;
  if (s.completo) return 'Tudo o que o empenho pediu já foi entregue. Se uma entrega foi lançada por engano, cancele-a.';
  return '';
}

/** O empenho que já tem entrega ativa não se cancela (LE042 do banco): cancele as entregas antes. Vazio = pode cancelar. A frase é a mesma do banco. */
export function motivoQueNaoCancelaOEmpenho(e: Pick<Empenho, 'numero_ne' | 'entregas'>): string {
  return entregasAtivas(e).length
    ? `O empenho ${e.numero_ne} já tem entrega registrada. Cancele as entregas dele primeiro (cada uma com o motivo) e depois cancele o empenho.`
    : '';
}

// ── os totais da página e da lista ──
export type ResumoDasEntregasDosEmpenhos = { ativos: number; abertos: number; atrasados: number; completos: number; entregas: number };
/** A contagem dos empenhos ATIVOS por situação de entrega (a página mostra no alto; a lista de Contratos e Atas lê a mesma conta do banco). */
export function resumoDasEntregas(empenhos: Empenho[], hoje: string): ResumoDasEntregasDosEmpenhos {
  const r: ResumoDasEntregasDosEmpenhos = { ativos: 0, abertos: 0, atrasados: 0, completos: 0, entregas: 0 };
  for (const e of empenhos) {
    if (e.situacao !== 'ativo') continue;
    r.ativos++;
    const s = situacaoDaEntrega(e, hoje);
    if (s.aberto) r.abertos++;
    if (s.atrasado) r.atrasados++;
    if (s.completo) r.completos++;
    r.entregas += s.entregasAtivas;
  }
  return r;
}

export type EntregaDoItem = { entregue: number; aEntregar: number };
/**
 * Por item: o que as entregas ativas já levaram e o que ainda falta entregar, somando os empenhos ATIVOS (a adesão também: o órgão que aderiu também espera a entrega).
 * Item que nenhum empenho ativo pediu não aparece.
 */
export function entregasPorItem(empenhos: Empenho[]): Map<string, EntregaDoItem> {
  const soma = new Map<string, { entregue: number; falta: number }>();
  for (const e of empenhos) {
    if (e.situacao !== 'ativo') continue;
    for (const f of faltaDoEmpenho(e)) {
      const x = soma.get(f.item_id) || { entregue: 0, falta: 0 };
      x.entregue += emMilesimos(f.entregue); x.falta += emMilesimos(f.falta);
      soma.set(f.item_id, x);
    }
  }
  return new Map(Array.from(soma.entries()).map(([id, x]) => [id, { entregue: deMilesimos(x.entregue), aEntregar: deMilesimos(x.falta) }]));
}

export type FiltroDeEntrega = 'todas' | 'abertas' | 'atrasadas';
export const FILTROS_DE_ENTREGA: { id: FiltroDeEntrega; rotulo: string; ajuda: string }[] = [
  { id: 'todas', rotulo: 'Todas', ajuda: 'Atas e contratos com ou sem entrega pendente.' },
  { id: 'abertas', rotulo: 'Com entrega em aberto', ajuda: 'Têm algum empenho ativo com item ainda por entregar.' },
  { id: 'atrasadas', rotulo: 'Entrega atrasada', ajuda: 'Têm algum empenho ativo com item por entregar e a data limite já passou.' },
];
/** O instrumento passa neste filtro? Sem a leitura das entregas ele não passa em "abertas" nem em "atrasadas" (a lista avisa que ainda está lendo). */
export function passaNoFiltroDeEntrega(r: ResumoDeEntregas | undefined, f: FiltroDeEntrega): boolean {
  if (f === 'todas') return true;
  if (!r) return false;
  return f === 'abertas' ? r.abertas > 0 : r.atrasadas > 0;
}

export type TextoDasEntregasNaLista = { principal: string; detalhe: string; familia: FamiliaDoSelo | null };
/** A coluna "Entregas" da lista de Contratos e Atas: sem empenho, tudo entregue, em aberto (e quantos atrasados, com o prazo mais antigo). */
export function textoDasEntregasNaLista(saldo: ResumoDeSaldo | undefined, r: ResumoDeEntregas | undefined, hoje: string): TextoDasEntregasNaLista {
  if (!saldo || saldo.itens <= 0) return { principal: '—', detalhe: '', familia: null };
  if (saldo.empenhos <= 0) return { principal: 'Sem empenho', detalhe: '', familia: null };
  if (!r) return { principal: '—', detalhe: '', familia: null };   // o resumo das entregas não veio: a falta de dado nunca vira "tudo entregue"
  if (r.abertas <= 0) return { principal: 'Tudo entregue', detalhe: '', familia: 'ok' };
  const abertas = `${r.abertas} ${r.abertas === 1 ? 'empenho' : 'empenhos'} em aberto`;
  const prazo = r.proxima && diaExiste(r.proxima) ? ` · prazo ${dataBR(r.proxima)}` : '';
  if (r.atrasadas > 0) return { principal: `${r.atrasadas} ${r.atrasadas === 1 ? 'atrasada' : 'atrasadas'}`, detalhe: `${abertas}${prazo}`, familia: 'erro' };
  return { principal: abertas, detalhe: r.proxima && diaExiste(r.proxima) ? `próximo prazo ${dataBR(r.proxima)}` : 'sem data limite', familia: 'atencao' };
}

// ── a entrega (o formulário) ──
/** Tudo como texto, como a tela digita; `payloadDaEntrega` converte. `quantidades`: o código do item → a quantidade digitada para ele nesta entrega (vazio = o item não entra). */
export type FormEntrega = { data_entrega: string; quem_recebeu: string; observacao: string; quantidades: Record<string, string> };

/** A entrega nova: o dia é hoje (a equipe registra quando acontece) e nenhum item está escolhido. */
export const formDaNovaEntrega = (hoje: string): FormEntrega => ({ data_entrega: hoje, quem_recebeu: '', observacao: '', quantidades: {} });
export function formDaEntrega(g: Entrega): FormEntrega {
  return {
    data_entrega: t(g.data_entrega), quem_recebeu: t(g.quem_recebeu), observacao: t(g.observacao),
    quantidades: Object.fromEntries((g.linhas || []).map(l => [l.item_id, qtdBR(l.quantidade)])),
  };
}
export const formDaEntregaMudou = (a: FormEntrega, b: FormEntrega): boolean => JSON.stringify(a) !== JSON.stringify(b);

export type ContextoDaEntrega = {
  empenho: Pick<Empenho, 'numero_ne' | 'linhas' | 'entregas' | 'recebida_em' | 'data_limite'>;
  /** Os itens do instrumento (o nome e a unidade de cada linha do empenho). */
  itens: ItemDoInstrumento[];
  /** A entrega que está sendo corrigida (o que ela já levou volta para o que falta, e as linhas dela não saem); `null` = entrega nova. */
  entregaId: string | null;
  hoje: string;
};

export type ItemDaEntrega = { item: ItemDoInstrumento; pedido: number; entregueNasOutras: number; faltaSemEsta: number };
/** Os itens que o empenho pediu, na ordem da lista, cada um com o que as OUTRAS entregas já levaram e o que falta sem esta. Item que o instrumento já não conhece não aparece. */
export function itensDaEntrega(ctx: Pick<ContextoDaEntrega, 'empenho' | 'itens' | 'entregaId'>): ItemDaEntrega[] {
  const faltas = new Map(faltaDoEmpenho(ctx.empenho, ctx.entregaId).map(f => [f.item_id, f]));
  const doEmpenho = ctx.itens.filter(i => faltas.has(i.id));
  return ordenarItens(doEmpenho).map(item => {
    const f = faltas.get(item.id)!;
    return { item, pedido: f.pedido, entregueNasOutras: f.entregue, faltaSemEsta: f.falta };
  });
}

/** As linhas digitadas, na ordem dos itens: o que cada uma leva e se a quantidade é legível. Linha vazia não entra. */
export function linhasDoFormDaEntrega(f: FormEntrega, itens: ItemDoInstrumento[]): { item: ItemDoInstrumento; texto: string; entrega: number | null; invalido: boolean }[] {
  const saida: { item: ItemDoInstrumento; texto: string; entrega: number | null; invalido: boolean }[] = [];
  for (const item of itens) {
    const texto = (f.quantidades[item.id] ?? '').trim();
    if (!texto) continue;
    const q = lerQuantidade(texto);
    saida.push({ item, texto, entrega: q.valor !== undefined ? q.valor : null, invalido: q.valor === undefined });
  }
  return saida;
}

/** Os itens que passam do que falta, em frase, a mesma que o banco devolve (LG030): "Item 1 (Carreta): você entrega 5 un e faltam 4 un." */
export function estourosDaEntrega(f: FormEntrega, ctx: Pick<ContextoDaEntrega, 'empenho' | 'itens' | 'entregaId'>): string[] {
  const doEmpenho = itensDaEntrega(ctx);
  const faltaDe = new Map(doEmpenho.map(x => [x.item.id, x.faltaSemEsta]));
  const saida: string[] = [];
  for (const l of linhasDoFormDaEntrega(f, doEmpenho.map(x => x.item))) {
    if (l.entrega === null || !(l.entrega > 0)) continue;
    const falta = faltaDe.get(l.item.id) ?? 0;
    if (emMilesimos(l.entrega) > emMilesimos(falta)) saida.push(`${nomeDoItem(l.item)}: você entrega ${qtdBR(l.entrega)} ${l.item.unidade} e faltam ${qtdBR(falta)} ${l.item.unidade}.`);
  }
  return saida;
}

/** O que impede de gravar a entrega (a primeira coisa, em português); vazio = pode ir ao banco. Espelha LG010 a LG017 e LG030 do banco. */
export function erroDaEntrega(f: FormEntrega, ctx: ContextoDaEntrega): string {
  const dia = f.data_entrega.trim();
  if (!dia) return 'Diga o dia em que a entrega foi feita.';
  if (!diaExiste(dia)) return 'A data da entrega não é uma data válida.';
  if (dia < '2000-01-01') return `A data da entrega (${dataBR(dia)}) não parece certa. Confira o ano.`;
  if (dia > ctx.hoje) return `A data da entrega (${dataBR(dia)}) é depois de hoje. Registre a entrega no dia em que ela acontecer.`;

  const doEmpenho = itensDaEntrega(ctx);
  const linhas = linhasDoFormDaEntrega(f, doEmpenho.map(x => x.item));
  for (const l of linhas) {
    if (l.invalido) return `A quantidade "${l.texto}" do ${nomeDoItem(l.item)} não é um número válido. Use a vírgula para as casas (2,5) e no máximo 3 casas.`;
    if (!(l.entrega !== null && l.entrega > 0)) return `A quantidade do ${nomeDoItem(l.item)} tem de ser maior que zero.`;
  }
  if (!linhas.length) return 'Escolha ao menos um item para a entrega e diga a quantidade.';
  const gravada = ctx.entregaId ? (ctx.empenho.entregas || []).find(g => g.id === ctx.entregaId) : null;
  if (gravada) {
    const preenchidos = new Set(linhas.map(l => l.item.id));
    if ((gravada.linhas || []).some(l => !preenchidos.has(l.item_id))) return 'Para tirar um item da entrega, cancele a entrega e registre de novo (nada se apaga).';
  }
  const estouros = estourosDaEntrega(f, ctx);
  if (estouros.length) return `Passou do que falta entregar do empenho ${ctx.empenho.numero_ne}. ${estouros.join(' ')}`;
  return '';
}

/** A entrega como a função do banco a recebe. `empenhoId` só na entrega nova (o empenho de uma entrega que já existe não muda). */
export function payloadDaEntrega(f: FormEntrega, ctx: Pick<ContextoDaEntrega, 'empenho' | 'itens' | 'entregaId'>, empenhoId?: string): Record<string, unknown> {
  const itens = itensDaEntrega(ctx).map(x => x.item);
  const p: Record<string, unknown> = {
    data_entrega: f.data_entrega.trim(), quem_recebeu: f.quem_recebeu.trim(), observacao: f.observacao.trim(),
    itens: linhasDoFormDaEntrega(f, itens).map(l => ({ item_id: l.item.id, quantidade: quantidadeParaGravar(l.texto) ?? l.texto })),
  };
  if (empenhoId) p.empenho_id = empenhoId;
  return p;
}

// ── a prévia ao vivo (o que falta de cada item se esta entrega for gravada) ──
export type LinhaDaPreviaDaEntrega = { item: ItemDoInstrumento; pedido: number; entregueNasOutras: number; faltaAntes: number; entrega: number | null; faltaDepois: number | null; estoura: boolean; invalido: boolean };
export function previaDaEntrega(f: FormEntrega, ctx: Pick<ContextoDaEntrega, 'empenho' | 'itens' | 'entregaId'>): LinhaDaPreviaDaEntrega[] {
  return itensDaEntrega(ctx).map(x => {
    const base = { item: x.item, pedido: x.pedido, entregueNasOutras: x.entregueNasOutras, faltaAntes: x.faltaSemEsta };
    const texto = (f.quantidades[x.item.id] ?? '').trim();
    if (!texto) return { ...base, entrega: null, faltaDepois: null, estoura: false, invalido: false };
    const q = lerQuantidade(texto);
    if (q.valor === undefined) return { ...base, entrega: null, faltaDepois: null, estoura: false, invalido: true };
    const depois = deMilesimos(emMilesimos(x.faltaSemEsta) - emMilesimos(q.valor));
    return { ...base, entrega: q.valor, faltaDepois: depois, estoura: depois < 0, invalido: false };
  });
}

/** As quantidades de "entregou tudo o que faltava": cada item que ainda tem o que entregar, com o que falta (sem esta entrega). Item já completo fica vazio. */
export function quantidadesDeTudoQueFalta(ctx: Pick<ContextoDaEntrega, 'empenho' | 'itens' | 'entregaId'>): Record<string, string> {
  const q: Record<string, string> = {};
  for (const x of itensDaEntrega(ctx)) if (emMilesimos(x.faltaSemEsta) > 0) q[x.item.id] = qtdBR(x.faltaSemEsta);
  return q;
}

/** Os avisos que o dia digitado PROVOCARIA (o mesmo cálculo do banco, mostrado antes de gravar): antes de recebermos o empenho e depois da data limite. Só avisam; o banco repete a conta. */
export function avisosDaEntregaDoForm(f: FormEntrega, empenho: Pick<Empenho, 'recebida_em' | 'data_limite'>): string[] {
  const dia = f.data_entrega.trim();
  if (!diaExiste(dia)) return [];
  const saida: string[] = [];
  if (empenho.recebida_em && diaExiste(empenho.recebida_em) && dia < empenho.recebida_em) {
    saida.push(`A data da entrega (${dataBR(dia)}) é antes do dia em que recebemos o empenho (${dataBR(empenho.recebida_em)}). Confira as datas.`);
  }
  if (empenho.data_limite && diaExiste(empenho.data_limite) && dia > empenho.data_limite) {
    const n = diasEntre(empenho.data_limite, dia) as number;
    saida.push(`A entrega foi depois da data limite do empenho (${dataBR(empenho.data_limite)}): ${n} ${n === 1 ? 'dia' : 'dias'} de atraso.`);
  }
  return saida;
}

// ── a lista de entregas e o histórico ──
/** O que a entrega levou, em linha curta: "3: 10 un · 7: 4 un · +2" (número do item: quantidade; o que passa de `max` vira "+N"). */
export function resumoDasLinhasDaEntrega(g: Pick<Entrega, 'linhas'>, itens: Pick<ItemDoInstrumento, 'id' | 'numero' | 'ordem' | 'unidade'>[], max = 3): string {
  const porId = new Map(itens.map(i => [i.id, i]));
  const partes = (g.linhas || []).map(l => {
    const i = porId.get(l.item_id);
    return i ? `${(i.numero && i.numero.trim()) || i.ordem}: ${qtdBR(l.quantidade)} ${i.unidade}` : `?: ${qtdBR(l.quantidade)}`;
  });
  return partes.length <= max ? partes.join(' · ') : `${partes.slice(0, max).join(' · ')} · +${partes.length - max}`;
}

export function textoDaEntradaDaEntrega(h: EntradaDoHistoricoDaEntrega): string {
  if (h.acao === 'criada') return `registrou a entrega${h.itens && h.itens.length ? `: ${h.itens.join('; ')}` : ''}`;
  if (h.acao === 'cancelada') return `cancelou a entrega (${h.motivo || 'sem motivo informado'})`;
  const partes = [...(h.campos || []), ...(h.itens || [])];
  return `alterou: ${partes.join('; ') || 'dados'}`;
}

/** As entregas do empenho para a janela: as ativas primeiro, por número; as canceladas depois (continuam guardadas, só para leitura). */
export function entregasParaMostrar(e: { entregas?: Entrega[] }): Entrega[] {
  return [...(e.entregas || [])].sort((a, b) => (a.situacao === b.situacao ? 0 : a.situacao === 'ativa' ? -1 : 1) || a.numero - b.numero);
}

/** O que a pessoa precisa ver depois que o banco gravou a entrega: os avisos (antes do empenho, depois do prazo) e se o empenho ficou todo entregue. */
export type AvisoDaEntrega = { codigo: string; texto: string };
