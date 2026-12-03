// Os itens da ata ou do contrato, os empenhos (notas de empenho, NE) e o saldo (L3a, 30/11/2026, PLANO_LICITACOES_CONTRATOS.md): as regras, todas puras (sem banco e sem tela).
// As regras de gravação repetem as das funções do banco `licitacao_itens_gravar` (códigos LI100 a LI123) e `licitacao_empenho_gravar` (LE000 a LE041): o banco não confia na tela,
// e a tela avisa antes de ir ao banco. O SALDO que a tela mostra é conta de leitura (pode estar velho se outra pessoa empenhou depois); quem decide é o banco, na hora de gravar.
// Decisões do usuário em 30/11/2026: empenho acima do saldo é RECUSADO e a mensagem diz quanto falta; a adesão (carona) NÃO gasta o saldo da ata e tem conta própria contra os
// limites do instrumento (por órgão e no total), que só AVISAM. Quantidades têm até 3 casas (o banco guarda numeric(14,3)); somar em milésimos inteiros evita 0,1 + 0,2 = 0,30000000000000004.
// Datas sempre como texto AAAA-MM-DD (nunca `new Date(texto)` para o dia: devolve o dia de Londres).
import { diaExiste, diasEntre, type Instrumento } from './ContratosAtas';
import { diaDaSemana, feriadosDoAno, somarDias } from './InicioModelo';
import { lerValorDigitado } from './LerValor';

// ── os tipos (o que as leituras do banco devolvem, já com os números como número) ──
export type SituacaoDoItem = 'ativo' | 'retirado';
export type ItemDoInstrumento = {
  id: string; instrumento_id: string; ordem: number; numero: string | null; descricao: string; unidade: string; quantidade_registrada: number;
  situacao: SituacaoDoItem; observacao: string | null;
  criado_por_nome: string | null; criado_em: string; atualizado_por_nome: string | null; atualizado_em: string;
  /** Só vem para quem vê valores; `undefined` = esta pessoa não lê o preço, `null` = ninguém informou. */
  valor_unitario?: number | null;
};
export type FormaDoEmpenho = 'gerenciador' | 'participante' | 'adesao';
export type LinhaDoEmpenho = {
  id: string; empenho_id: string; item_id: string; quantidade: number;
  /** A cópia do preço do item na hora em que a linha nasceu (o reajuste da ata não muda o empenho já emitido). Só para quem vê valores. */
  valor_unitario?: number | null;
};
export type EntradaDoHistoricoDoEmpenho = { em: string; por: string; acao: 'criado' | 'editado' | 'cancelado'; campos?: string[]; itens?: string[]; motivo?: string };
// L3b (30/11/2026): as entregas de cada empenho. Uma entrega é o que o órgão recebeu num dia (parcial ou total); o saldo a entregar de cada item do empenho é o que ele pediu menos
// o que as entregas ATIVAS já levaram (a cancelada devolve o que tinha levado e nada se apaga). Sem dinheiro: o valor do que foi entregue se calcula pela linha do empenho.
export type LinhaDaEntrega = { id: string; entrega_id: string; item_id: string; quantidade: number };
export type EntradaDoHistoricoDaEntrega = { em: string; por: string; acao: 'criada' | 'editada' | 'cancelada'; campos?: string[]; itens?: string[]; motivo?: string };
export type Entrega = {
  id: string; instrumento_id: string; empenho_id: string;
  /** 1, 2, 3… dentro do empenho (só para a conversa: "a entrega 2 do empenho X"); nunca se reaproveita. */
  numero: number;
  /** O dia em que a entrega foi FEITA (o real). */
  data_entrega: string;
  /** Quem, no órgão, recebeu: texto livre (é gente do órgão, não do sistema). */
  quem_recebeu: string | null; observacao: string | null;
  situacao: 'ativa' | 'cancelada'; motivo_cancelamento: string | null; cancelado_em: string | null; cancelado_por_nome: string | null;
  historico: EntradaDoHistoricoDaEntrega[] | null;
  criado_por_nome: string | null; criado_em: string; atualizado_por_nome: string | null; atualizado_em: string;
  linhas: LinhaDaEntrega[];
};
export type Empenho = {
  id: string; instrumento_id: string; numero_ne: string; forma: FormaDoEmpenho | null; orgao: string | null;
  data_emissao: string | null; recebida_em: string | null; prazo_dias: number | null; prazo_unidade: 'corridos' | 'uteis' | null; data_limite: string | null;
  local_entrega: string | null; observacao: string | null;
  situacao: 'ativo' | 'cancelado'; motivo_cancelamento: string | null; cancelado_em: string | null; cancelado_por_nome: string | null;
  historico: EntradaDoHistoricoDoEmpenho[] | null;
  criado_por_nome: string | null; criado_em: string; atualizado_por_nome: string | null; atualizado_em: string;
  linhas: LinhaDoEmpenho[];
  /** As entregas feitas contra este empenho (ativas e canceladas), em ordem de número. Vazia quando nada foi entregue. */
  entregas: Entrega[];
};

const t = (v: unknown): string => (v === null || v === undefined ? '' : String(v));
const semAcento = (s: unknown): string => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// ── quantidades ──
/** O banco guarda 3 casas: somar em milésimos inteiros não cria diferença de ponto flutuante. */
export const emMilesimos = (n: number | string | null | undefined): number => Math.round(Number(n || 0) * 1000);
export const deMilesimos = (m: number): number => m / 1000;
/** 8 vira "8", 2,5 vira "2,5" e 1234,5 vira "1.234,5" (até 3 casas, sem zeros que sobram). */
export function qtdBR(n: number | string | null | undefined): string {
  if (n === null || n === undefined || n === '' || !Number.isFinite(Number(n))) return '—';
  return Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 3 });
}
/** O maior valor que cabe no banco (numeric(14,3)) tem 11 dígitos antes da vírgula. */
const LIMITE_DA_QUANTIDADE = 1e11;
export type QuantidadeLida = { vazio: true; valor?: undefined; invalido?: undefined } | { invalido: true; valor?: undefined; vazio?: undefined } | { valor: number; vazio?: undefined; invalido?: undefined };
/**
 * Lê a quantidade digitada como a equipe escreve: a VÍRGULA separa as casas ("2,5"), o ponto é o milhar ("1.250" é mil duzentos e cinquenta) e, sem vírgula, um ponto
 * seguido de 1 a 3 dígitos que não forme milhar é decimal ("2.5", "0.125"). Até 3 casas. Texto, negativo ou número grande demais é recusado (`invalido`), nunca vira zero calado.
 */
export function lerQuantidade(texto: unknown): QuantidadeLida {
  const s = String(texto ?? '').replace(/\s+/g, '');
  if (!s) return { vazio: true };
  let n: string;
  if (s.includes(',')) {
    if (!/^(?:[1-9]\d{0,2}(?:\.\d{3})+|\d+),\d{1,3}$/.test(s)) return { invalido: true };
    n = s.replace(/\./g, '').replace(',', '.');
  } else if (/^[1-9]\d{0,2}(?:\.\d{3})+$/.test(s)) n = s.replace(/\./g, '');
  else if (/^\d+(?:\.\d{1,3})?$/.test(s)) n = s;
  else return { invalido: true };
  const v = Number(n);
  if (!Number.isFinite(v) || v >= LIMITE_DA_QUANTIDADE) return { invalido: true };
  return { valor: Math.round(v * 1000) / 1000 };
}
/** A quantidade lida como texto canônico para o banco ("6.25"); `null` se não é um número maior que zero. */
export function quantidadeParaGravar(texto: unknown): string | null {
  const r = lerQuantidade(texto);
  return r.valor !== undefined && r.valor > 0 ? String(r.valor) : null;
}

export const UNIDADES_COMUNS = ['un', 'kg', 'g', 'm', 'm²', 'm³', 'L', 'cx', 'pç', 'cj', 'kit', 'par', 'h', 'mês', 'dia', 'serviço'];

// ── o item ──
/** O número do item no edital; se não tem, a ordem (é o que as mensagens do banco também dizem). */
export const rotuloDoItem = (i: Pick<ItemDoInstrumento, 'numero' | 'ordem'>): string => (i.numero && i.numero.trim()) || String(i.ordem);
export const nomeDoItem = (i: Pick<ItemDoInstrumento, 'numero' | 'ordem' | 'descricao'>): string => `Item ${rotuloDoItem(i)} (${i.descricao.length > 50 ? i.descricao.slice(0, 50) + '…' : i.descricao})`;

/** Tudo como texto, como a tela digita; `payloadDoItem` converte. */
export type FormItem = { numero: string; descricao: string; unidade: string; quantidade: string; valor_unitario: string; observacao: string; situacao: SituacaoDoItem };
export const FORM_ITEM_VAZIO: FormItem = { numero: '', descricao: '', unidade: 'un', quantidade: '', valor_unitario: '', observacao: '', situacao: 'ativo' };

export function formDoItem(i: ItemDoInstrumento): FormItem {
  return {
    numero: t(i.numero), descricao: t(i.descricao), unidade: t(i.unidade) || 'un', quantidade: qtdBR(i.quantidade_registrada),
    valor_unitario: i.valor_unitario === null || i.valor_unitario === undefined ? '' : String(i.valor_unitario),
    observacao: t(i.observacao), situacao: i.situacao === 'retirado' ? 'retirado' : 'ativo',
  };
}

/** O que impede de gravar o item (a primeira coisa, em português); vazio = pode ir ao banco. `empenhada`: o que já foi empenhado dele (sem a adesão): a quantidade registrada não desce abaixo disso (LI107). */
export function erroDoItem(f: FormItem, empenhada = 0): string {
  if (!f.descricao.trim()) return 'Todo item precisa de descrição.';
  const q = lerQuantidade(f.quantidade);
  if (q.vazio) return 'Diga a quantidade registrada do item (maior que zero).';
  if (q.invalido) return `A quantidade "${f.quantidade.trim()}" não é um número válido. Use a vírgula para as casas (2,5) e no máximo 3 casas.`;
  if (!(q.valor > 0)) return 'A quantidade registrada tem de ser maior que zero.';
  if (f.valor_unitario.trim() && !(Number(f.valor_unitario) >= 0)) return 'O valor unitário não pode ser negativo nem texto.';
  if (empenhada > 0 && emMilesimos(q.valor) < emMilesimos(empenhada)) return `O item já tem ${qtdBR(empenhada)} ${f.unidade.trim() || 'un'} empenhadas, então a quantidade registrada não pode ficar abaixo disso.`;
  return '';
}

/** O item como a função do banco o recebe. O preço só vai se a pessoa vê valores (o banco também ignora): quem não vê não altera o dinheiro nem sabe que ele existe. */
export function payloadDoItem(f: FormItem, comValor: boolean, existente?: { id: string; atualizado_em: string }): Record<string, unknown> {
  const p: Record<string, unknown> = {
    numero: f.numero.trim(), descricao: f.descricao.trim(), unidade: f.unidade.trim() || 'un', quantidade_registrada: quantidadeParaGravar(f.quantidade) ?? f.quantidade.trim(),
    observacao: f.observacao.trim(), situacao: f.situacao,
  };
  if (comValor) p.valor_unitario = f.valor_unitario.trim();
  if (existente) { p.id = existente.id; p.atualizado_em = existente.atualizado_em; }
  return p;
}
export const formDoItemMudou = (a: FormItem, b: FormItem): boolean => JSON.stringify(a) !== JSON.stringify(b);

export const ordenarItens = (itens: ItemDoInstrumento[]): ItemDoInstrumento[] =>
  [...itens].sort((a, b) => a.ordem - b.ordem || rotuloDoItem(a).localeCompare(rotuloDoItem(b), 'pt-BR', { numeric: true }));

/** Procura por número e descrição, sem acento nem maiúscula; todas as palavras têm de aparecer. */
export function itemCombinaComABusca(i: Pick<ItemDoInstrumento, 'numero' | 'ordem' | 'descricao' | 'unidade'>, busca: string): boolean {
  const termos = semAcento(busca).split(/\s+/).filter(Boolean);
  if (!termos.length) return true;
  const texto = semAcento([i.numero, i.ordem, i.descricao, i.unidade].filter(Boolean).join(' '));
  return termos.every(x => texto.includes(x));
}

// ── colar uma lista de itens (da planilha do edital) ──
export const LIMITE_DE_ITENS_POR_ENVIO = 500;   // o mesmo teto da função do banco (LI103)
export type LinhaColada = { linha: number; numero: string; descricao: string; unidade: string; quantidade: string; valor_unitario: string; erro: string };
export type LeituraDaColagem = { linhas: LinhaColada[]; cabecalho: boolean };

const semAspas = (c: string): string => { const x = c.trim(); return x.length >= 2 && x.startsWith('"') && x.endsWith('"') ? x.slice(1, -1).replace(/""/g, '"').trim() : x; };

/**
 * Lê o texto colado de uma planilha: uma linha por item, colunas separadas por TAB (como o Excel e o Sheets copiam) ou por ponto e vírgula, SEMPRE nesta ordem:
 * Nº do item · Descrição · Unidade · Quantidade · Valor unitário (opcional). Uma primeira linha de títulos ("Item, Descrição, Qtd…") é pulada. Cada linha diz o que há de errado com ela;
 * o item que já existe na ata (mesmo número e mesma descrição) e a linha repetida na própria colagem são recusados, para colar duas vezes a mesma lista não duplicar tudo
 * (o mesmo número com outra descrição vale: edital com lotes repete o número do item).
 */
export function lerLinhasColadas(texto: string, existentes: Pick<ItemDoInstrumento, 'numero' | 'descricao'>[] = []): LeituraDaColagem {
  const chave = (numero: string, descricao: string) => `${semAcento(numero).trim()}|${semAcento(descricao).replace(/\s+/g, ' ').trim()}`;
  const jaTem = new Set(existentes.map(e => chave(t(e.numero), t(e.descricao))));
  const brutas = String(texto ?? '').split(/\r?\n/).map((l, n) => ({ l, n: n + 1 })).filter(x => x.l.trim() !== '');
  let cabecalho = false;
  const linhas: LinhaColada[] = [];
  brutas.forEach(({ l, n }, k) => {
    const cols = (l.includes('\t') ? l.split('\t') : l.split(';')).map(semAspas);
    const [numero = '', descricao = '', unidade = '', quantidade = '', valor = ''] = cols;
    if (k === 0 && /descri|^item$|^n[ºo°]?$/i.test(cols.join(' ')) && lerQuantidade(quantidade).valor === undefined) { cabecalho = true; return; }
    let erro = '';
    const q = lerQuantidade(quantidade);
    const v = valor.trim() ? lerValorDigitado(valor) : null;
    if (!descricao.trim()) erro = 'Falta a descrição.';
    else if (q.vazio) erro = 'Falta a quantidade.';
    else if (q.invalido) erro = `A quantidade "${quantidade.trim()}" não é um número válido.`;
    else if (!(q.valor > 0)) erro = 'A quantidade tem de ser maior que zero.';
    else if (v && (v.invalido || v.valor === undefined)) erro = `O valor unitário "${valor.trim()}" não é um número válido.`;
    const c = chave(numero, descricao);
    if (!erro && jaTem.has(c)) erro = 'Já existe na ata um item com este número e esta descrição.';
    if (!erro) jaTem.add(c);   // a próxima linha igual a esta, dentro da mesma colagem, também é repetida
    linhas.push({ linha: n, numero: numero.trim(), descricao: descricao.trim(), unidade: unidade.trim() || 'un', quantidade: quantidade.trim(), valor_unitario: valor.trim(), erro });
  });
  return { linhas, cabecalho };
}

/** As linhas boas da colagem como a função do banco as recebe (o preço só com "Ver valores"). */
export function payloadDaColagem(linhas: LinhaColada[], comValor: boolean): Record<string, unknown>[] {
  return linhas.filter(l => !l.erro).map(l => {
    const p: Record<string, unknown> = { numero: l.numero, descricao: l.descricao, unidade: l.unidade || 'un', quantidade_registrada: quantidadeParaGravar(l.quantidade) ?? l.quantidade, situacao: 'ativo' };
    if (comValor && l.valor_unitario) { const v = lerValorDigitado(l.valor_unitario); if (v.valor !== undefined) p.valor_unitario = String(v.valor); }
    return p;
  });
}

// ── puxar os itens da formação de preço da licitação (01/12/2026, pedido do setor de Licitações) ──
// O botão "Puxar da formação de preço" da aba "Itens e saldo" lê a formação de preço ligada à licitação (`FormacaoDaLicitacao.ts`, a mesma escolha da importação antiga do "Contrato e Entregas")
// e põe os itens do EDITAL na janela da colagem, no mesmo formato, para a pessoa conferir e corrigir antes de adicionar (a conferência de repetidos e de quantidade é a da colagem).
// O item do edital é o "Item" da formação, não o produto: um item pode ter vários produtos (a viatura leva a barra, a sirene, o rádio…) e a ata registra o ITEM. Preço não vem: o preço da ata
// é o que ficou depois da disputa, e a formação guarda o da proposta; quem vê valores digita ou cola o preço de cada item.
/** Um item do edital como a formação de preço o conhece (o que `quantidadesDosItens`, em FormacaoCalculo.ts, devolve). */
export type ItemDoEditalNaFormacao = { lote: string; grupo: string; qtd: number; produtos: string[] };
const PRODUTOS_NA_DESCRICAO = 3;

/** O número do item no edital: o "Item 3" do nome do item da formação vale 3; com outro nome, vale a posição dele dentro do lote (1, 2, 3…). */
export function numeroDoItemDaFormacao(grupo: string, posicaoNoLote: number): string {
  const m = /^\s*item\s*0*(\d+)(?!\d)/i.exec(grupo);
  return m ? m[1] : String(posicaoNoLote);
}

/** A descrição do item: o nome dele na formação e, depois do travessão, até 3 produtos (o repetido conta uma vez), com o lote na frente quando a formação tem mais de um. */
export function descricaoDoItemDaFormacao(it: ItemDoEditalNaFormacao, variosLotes: boolean): string {
  const produtos = [...new Set(it.produtos.map(p => p.trim()).filter(Boolean))];
  const nomes = produtos.slice(0, PRODUTOS_NA_DESCRICAO).join(', ') + (produtos.length > PRODUTOS_NA_DESCRICAO ? '…' : '');
  return `${variosLotes ? it.lote + ' › ' : ''}${it.grupo}${nomes ? ' — ' + nomes : ''}`.replace(/\s+/g, ' ').trim();
}

export type ColagemDaFormacao = { texto: string; total: number; variosLotes: boolean };
/**
 * Os itens do edital que a formação traz, uma linha por item no formato da colagem (Nº · Descrição · Unidade · Quantidade, separados por TAB), na ordem da formação. A unidade vem como "un"
 * (a formação não guarda unidade) e a quantidade é a que a formação tem para o item (1 quando ela não diz): a pessoa confere com o edital antes de adicionar.
 */
export function textoDaColagemDaFormacao(itens: ItemDoEditalNaFormacao[]): ColagemDaFormacao {
  const variosLotes = new Set(itens.map(i => i.lote)).size > 1;
  const posicao = new Map<string, number>();
  const linhas = itens.map(it => {
    const n = (posicao.get(it.lote) ?? 0) + 1;
    posicao.set(it.lote, n);
    return [numeroDoItemDaFormacao(it.grupo, n), descricaoDoItemDaFormacao(it, variosLotes), 'un', qtdBR(it.qtd > 0 ? it.qtd : 1)].join('\t');
  });
  return { texto: linhas.join('\n'), total: linhas.length, variosLotes };
}

/** Qual formação foi lida, em palavras: a oficial (a marcada como vencedora), a finalizada mais recente ou, sem nenhuma das duas, a mais recente. */
export function origemDaFormacao(f: { nome: string | null; versao: number | null; vencedora: boolean | null; status: string | null }): string {
  const qual = f.vencedora ? 'a oficial desta licitação' : f.status === 'finalizada' ? 'nenhuma está marcada como oficial: a finalizada mais recente' : 'nenhuma está marcada como oficial nem finalizada: a mais recente';
  return `formação "${(f.nome || 'sem nome').trim()}" v${f.versao || 1} (${qual})`;
}

// ── o saldo ──
/** A chave do órgão: sem acento nem maiúscula e com os espaços juntos, a mesma conta que o banco faz para somar a adesão de um órgão só. */
export const chaveDoOrgao = (o: string | null | undefined): string => semAcento(o).replace(/\s+/g, ' ').trim();

export type ContaDoItem = {
  item: ItemDoInstrumento;
  registrada: number;
  /** O que os empenhos ativos pediram do item, SEM a adesão (do gerenciador, de participante e, no contrato, todos). É o que gasta o saldo. */
  empenhada: number;
  /** O que as adesões ativas pediram (conta própria: não gasta o saldo da ata). */
  adesao: number;
  /** registrada − empenhada. */
  saldo: number;
  adesaoPorOrgao: { chave: string; orgao: string; quantidade: number }[];
};

/**
 * A conta de cada item. Só empenho ATIVO conta (o cancelado devolve o saldo). `ignorarEmpenho` tira da conta um empenho (o que está sendo editado: o saldo que ele pode pedir
 * é o que sobra SEM ele). A adesão é somada à parte, por órgão.
 */
export function contasDosItens(itens: ItemDoInstrumento[], empenhos: Empenho[], ignorarEmpenho?: string | null): ContaDoItem[] {
  const emp = new Map<string, number>();
  const ade = new Map<string, number>();
  const orgaos = new Map<string, Map<string, { orgao: string; quantidade: number }>>();
  for (const e of empenhos) {
    if (e.situacao !== 'ativo' || e.id === ignorarEmpenho) continue;
    for (const l of e.linhas) {
      const m = emMilesimos(l.quantidade);
      if (e.forma === 'adesao') {
        ade.set(l.item_id, (ade.get(l.item_id) || 0) + m);
        const porOrgao = orgaos.get(l.item_id) || new Map<string, { orgao: string; quantidade: number }>();
        const k = chaveDoOrgao(e.orgao);
        const atual = porOrgao.get(k);
        porOrgao.set(k, { orgao: atual ? atual.orgao : t(e.orgao).trim(), quantidade: (atual ? atual.quantidade : 0) + m });
        orgaos.set(l.item_id, porOrgao);
      } else emp.set(l.item_id, (emp.get(l.item_id) || 0) + m);
    }
  }
  return itens.map(item => {
    const reg = emMilesimos(item.quantidade_registrada), gasta = emp.get(item.id) || 0;
    const porOrgao = orgaos.get(item.id);
    return {
      item, registrada: deMilesimos(reg), empenhada: deMilesimos(gasta), adesao: deMilesimos(ade.get(item.id) || 0), saldo: deMilesimos(reg - gasta),
      adesaoPorOrgao: porOrgao ? Array.from(porOrgao.entries()).map(([chave, v]) => ({ chave, orgao: v.orgao, quantidade: deMilesimos(v.quantidade) })).sort((a, b) => b.quantidade - a.quantidade) : [],
    };
  });
}

export type ResumoDeSaldo = { itens: number; esgotados: number; unidades: number; registrada: number; empenhada: number; adesao: number; empenhos: number };
/** O resumo das entregas de um instrumento (a lista de Contratos e Atas): os empenhos ATIVOS que ainda têm item por entregar, os que já passaram da data limite e o prazo mais antigo deles (pode já ter passado). */
export type ResumoDeEntregas = { abertas: number; atrasadas: number; proxima: string | null };
/** O resumo do instrumento (só os itens ATIVOS): a mesma conta da função do banco `licitacao_instrumentos_saldos`, que alimenta a lista. */
export function resumoDoSaldo(contas: ContaDoItem[], empenhos: Pick<Empenho, 'situacao'>[]): ResumoDeSaldo {
  const ativas = contas.filter(c => c.item.situacao === 'ativo');
  let reg = 0, emp = 0, ade = 0, esgotados = 0;
  const unidades = new Set<string>();
  for (const c of ativas) {
    reg += emMilesimos(c.registrada); emp += emMilesimos(c.empenhada); ade += emMilesimos(c.adesao);
    if (emMilesimos(c.empenhada) >= emMilesimos(c.registrada)) esgotados++;
    unidades.add(t(c.item.unidade).trim().toLowerCase());
  }
  return { itens: ativas.length, esgotados, unidades: unidades.size, registrada: deMilesimos(reg), empenhada: deMilesimos(emp), adesao: deMilesimos(ade), empenhos: empenhos.filter(e => e.situacao === 'ativo').length };
}

export type TextoDoSaldo = { principal: string; detalhe: string; esgotada: boolean; percentual: number | null; vazio: boolean };
/**
 * O que a lista e a página dizem do saldo. Quantidades de unidades diferentes (kg e un) não se somam: com mais de uma unidade fica a contagem de itens e de esgotados,
 * sem porcentagem (a porcentagem de uma soma de coisas diferentes seria inventada).
 */
export function textoDoResumoDeSaldo(r: ResumoDeSaldo | null | undefined): TextoDoSaldo {
  if (!r || r.itens <= 0) return { principal: 'Sem itens cadastrados', detalhe: '', esgotada: false, percentual: null, vazio: true };
  const empenhos = `${r.empenhos} ${r.empenhos === 1 ? 'empenho' : 'empenhos'}`;
  const esgotada = r.esgotados >= r.itens;
  if (r.unidades === 1) {
    const pct = r.registrada > 0 ? Math.min(100, Math.round((r.empenhada / r.registrada) * 100)) : 0;
    return { principal: `${pct}% empenhado`, detalhe: `${qtdBR(r.empenhada)} de ${qtdBR(r.registrada)} · ${empenhos}${r.adesao > 0 ? ` · adesões: ${qtdBR(r.adesao)}` : ''}`, esgotada, percentual: pct, vazio: false };
  }
  return { principal: `${r.itens} ${r.itens === 1 ? 'item' : 'itens'}`, detalhe: `${r.esgotados} ${r.esgotados === 1 ? 'esgotado' : 'esgotados'} · ${empenhos}`, esgotada, percentual: null, vazio: false };
}

// ── o empenho ──
export const FORMAS_DO_EMPENHO: { valor: FormaDoEmpenho; rotulo: string; ajuda: string }[] = [
  { valor: 'gerenciador', rotulo: 'Do órgão gerenciador', ajuda: 'Gasta o saldo da ata.' },
  { valor: 'participante', rotulo: 'De órgão participante', ajuda: 'Gasta o saldo da ata. Diga o órgão.' },
  { valor: 'adesao', rotulo: 'De adesão (carona)', ajuda: 'Não gasta o saldo da ata: tem conta própria contra os limites de adesão. Diga o órgão.' },
];
export const rotuloDaForma = (f: string | null | undefined): string => FORMAS_DO_EMPENHO.find(x => x.valor === f)?.rotulo ?? '—';
/** "Gerenciador", "Participante · Prefeitura X", "Adesão · Órgão Y" ou "Contrato" (o contrato não tem forma). */
export function origemDoEmpenho(e: Pick<Empenho, 'forma' | 'orgao'>): string {
  const orgao = t(e.orgao).trim();
  if (e.forma === 'gerenciador') return 'Gerenciador';
  if (e.forma === 'participante') return `Participante${orgao ? ' · ' + orgao : ''}`;
  if (e.forma === 'adesao') return `Adesão${orgao ? ' · ' + orgao : ''}`;
  return 'Contrato';
}

/** Tudo como texto, como a tela digita; `payloadDoEmpenho` converte. `quantidades`: o código do item → a quantidade digitada para ele neste empenho (vazio = o item não entra). */
export type FormEmpenho = {
  numero_ne: string; forma: string; orgao: string; data_emissao: string; recebida_em: string; prazo_dias: string; prazo_unidade: string; data_limite: string;
  local_entrega: string; observacao: string; quantidades: Record<string, string>;
};
export const FORM_EMPENHO_VAZIO: FormEmpenho = {
  numero_ne: '', forma: '', orgao: '', data_emissao: '', recebida_em: '', prazo_dias: '', prazo_unidade: 'corridos', data_limite: '', local_entrega: '', observacao: '', quantidades: {},
};

/**
 * O empenho novo já com o que a ata sabe: o dia em que recebemos é hoje (a equipe cadastra quando recebe), o prazo vem do cadastro da ata e o local é o destino dela.
 * Tudo isso é sugestão e se muda; a DATA LIMITE nunca é preenchida sozinha (quem manda é a data digitada: decisão da gerente).
 */
export function formDoNovoEmpenho(i: Pick<Instrumento, 'tipo' | 'prazo_entrega_dias' | 'prazo_entrega_unidade' | 'destino_cidade' | 'destino_uf'>, hoje: string): FormEmpenho {
  const local = [t(i.destino_cidade).trim(), t(i.destino_uf).trim()].filter(Boolean).join('/');
  return {
    ...FORM_EMPENHO_VAZIO, quantidades: {}, recebida_em: hoje,
    prazo_dias: i.prazo_entrega_dias !== null && i.prazo_entrega_dias !== undefined ? String(i.prazo_entrega_dias) : '',
    prazo_unidade: i.prazo_entrega_unidade === 'uteis' ? 'uteis' : 'corridos', local_entrega: local,
  };
}
export function formDoEmpenho(e: Empenho): FormEmpenho {
  return {
    numero_ne: t(e.numero_ne), forma: t(e.forma), orgao: t(e.orgao), data_emissao: t(e.data_emissao), recebida_em: t(e.recebida_em),
    prazo_dias: e.prazo_dias === null || e.prazo_dias === undefined ? '' : String(e.prazo_dias), prazo_unidade: e.prazo_unidade === 'uteis' ? 'uteis' : 'corridos',
    data_limite: t(e.data_limite), local_entrega: t(e.local_entrega), observacao: t(e.observacao),
    quantidades: Object.fromEntries(e.linhas.map(l => [l.item_id, qtdBR(l.quantidade)])),
  };
}
export const formDoEmpenhoMudou = (a: FormEmpenho, b: FormEmpenho): boolean => JSON.stringify(a) !== JSON.stringify(b);

/** Os dias úteis NÃO contam sábado, domingo nem feriado nacional (ponto facultativo, como Carnaval, conta como dia útil); feriado de estado e de município não entram. */
const feriadosPorAno = new Map<number, Set<string>>();
function ehFeriadoNacional(dia: string): boolean {
  const ano = +dia.slice(0, 4);
  let s = feriadosPorAno.get(ano);
  if (!s) { s = new Set(feriadosDoAno(ano).filter(f => f.tipo === 'feriado').map(f => f.data)); feriadosPorAno.set(ano, s); }
  return s.has(dia);
}
/** `n` dias úteis depois de `dia` (o próprio `dia` não conta; 0 devolve o `dia`). Vazio se a data ou o número não valem. */
export function somarDiasUteis(dia: string, n: number): string {
  if (!diaExiste(dia) || !Number.isInteger(n) || n < 0 || n > 3650) return '';
  let atual = dia, falta = n;
  while (falta > 0) {
    atual = somarDias(atual, 1);
    const sem = diaDaSemana(atual);
    if (sem !== 0 && sem !== 6 && !ehFeriadoNacional(atual)) falta--;
  }
  return atual;
}
/** A data limite que o prazo da ata daria, só como SUGESTÃO ao lado do campo (vazio se falta o dia em que recebemos ou o prazo). O prazo conta a partir do dia seguinte ao recebimento. */
export function dataLimiteSugerida(recebidaEm: string, prazoDias: string, unidade: string): string {
  if (!diaExiste(recebidaEm) || !/^\d{1,5}$/.test(prazoDias.trim())) return '';
  const n = Number(prazoDias.trim());
  return unidade === 'uteis' ? somarDiasUteis(recebidaEm, n) : somarDias(recebidaEm, n);
}

export type ContextoDoEmpenho = {
  tipo: Instrumento['tipo'];
  itens: ItemDoInstrumento[];
  /** As contas SEM o empenho que está sendo editado (`contasDosItens(itens, empenhos, id)`): é o saldo que ele pode pedir. */
  contasSemEste: ContaDoItem[];
  /** O código dos itens que o empenho já tem (ao editar): essas linhas não saem (para tirar um item, cancela-se o empenho). */
  jaNoEmpenho: string[];
  /** L3b: o que as entregas ativas deste empenho já levaram de cada item (código do item → quantidade). O empenho não pode pedir menos que isso (LE043 do banco). Sem ele, nada a conferir. */
  entregue?: Record<string, number>;
};

/** As linhas digitadas, na ordem dos itens: o que cada uma pede e se a quantidade é legível. Linha vazia não entra. */
export function linhasDoForm(f: FormEmpenho, itens: ItemDoInstrumento[]): { item: ItemDoInstrumento; texto: string; pede: number | null; invalido: boolean }[] {
  const saida: { item: ItemDoInstrumento; texto: string; pede: number | null; invalido: boolean }[] = [];
  for (const item of itens) {
    const texto = (f.quantidades[item.id] ?? '').trim();
    if (!texto) continue;
    const q = lerQuantidade(texto);
    saida.push({ item, texto, pede: q.valor !== undefined ? q.valor : null, invalido: q.valor === undefined });
  }
  return saida;
}

/** Os itens que passam do saldo (fora a adesão), em frase, a mesma que o banco devolve (LE030): "Item 1 (Carreta): você pede 5 un e o saldo é 4 un." */
export function estourosDoEmpenho(f: FormEmpenho, ctx: Pick<ContextoDoEmpenho, 'itens' | 'contasSemEste'>): string[] {
  if (f.forma === 'adesao') return [];
  const saldoDe = new Map(ctx.contasSemEste.map(c => [c.item.id, c.saldo]));
  const saida: string[] = [];
  for (const l of linhasDoForm(f, ctx.itens)) {
    if (l.pede === null || !(l.pede > 0)) continue;
    const saldo = Math.max(saldoDe.get(l.item.id) ?? l.item.quantidade_registrada, 0);
    if (emMilesimos(l.pede) > emMilesimos(saldo)) saida.push(`${nomeDoItem(l.item)}: você pede ${qtdBR(l.pede)} ${l.item.unidade} e o saldo é ${qtdBR(saldo)} ${l.item.unidade}.`);
  }
  return saida;
}

/** O que impede de gravar o empenho (a primeira coisa, em português); vazio = pode ir ao banco. Espelha LE010 a LE019 e LE030 do banco. */
export function erroDoEmpenho(f: FormEmpenho, ctx: ContextoDoEmpenho): string {
  if (!f.numero_ne.trim()) return 'O número do empenho (NE) é obrigatório.';
  const ehAta = ctx.tipo === 'ata_srp';
  if (ehAta) {
    if (!FORMAS_DO_EMPENHO.some(x => x.valor === f.forma)) return 'Diga a forma do empenho: do órgão gerenciador, de órgão participante ou de adesão (carona).';
    if ((f.forma === 'participante' || f.forma === 'adesao') && !f.orgao.trim()) return `Diga o órgão ${f.forma === 'adesao' ? 'que aderiu à ata' : 'participante'}: a conta da adesão e do participante é por órgão.`;
  }
  for (const [campo, rotulo] of [['data_emissao', 'A data de emissão'], ['recebida_em', 'O dia em que recebemos o empenho'], ['data_limite', 'A data limite de entrega']] as const) {
    if (f[campo].trim() && !diaExiste(f[campo].trim())) return `${rotulo} não é uma data válida.`;
  }
  if (f.prazo_dias.trim() && !/^\d{1,5}$/.test(f.prazo_dias.trim())) return 'O prazo de entrega é um número inteiro de dias.';
  if (f.data_limite.trim() && f.recebida_em.trim() && f.data_limite.trim() < f.recebida_em.trim()) return 'A data limite de entrega é antes do dia em que recebemos o empenho.';

  const linhas = linhasDoForm(f, ctx.itens);
  for (const l of linhas) {
    if (l.invalido) return `A quantidade "${l.texto}" do ${nomeDoItem(l.item)} não é um número válido. Use a vírgula para as casas (2,5) e no máximo 3 casas.`;
    if (!(l.pede !== null && l.pede > 0)) return `A quantidade do ${nomeDoItem(l.item)} tem de ser maior que zero.`;
  }
  if (!linhas.length) return 'Escolha ao menos um item para o empenho e diga a quantidade.';
  const preenchidos = new Set(linhas.map(l => l.item.id));
  for (const id of ctx.jaNoEmpenho) {
    if (!preenchidos.has(id)) {
      const item = ctx.itens.find(x => x.id === id);
      return `Para tirar ${item ? 'o ' + nomeDoItem(item) : 'um item'} do empenho, cancele o empenho e lance de novo (nada se apaga).`;
    }
  }
  // LE043 (L3b): o empenho não pede menos do que as entregas ativas já levaram do item; a frase é a do banco
  for (const l of linhas) {
    const levou = ctx.entregue ? ctx.entregue[l.item.id] || 0 : 0;
    if (levou > 0 && l.pede !== null && emMilesimos(l.pede) < emMilesimos(levou)) {
      return `O ${nomeDoItem(l.item)} já teve ${qtdBR(levou)} ${l.item.unidade} entregues: o empenho não pode pedir menos que isso. Se a entrega foi lançada por engano, cancele a entrega.`;
    }
  }
  const estouros = estourosDoEmpenho(f, ctx);
  if (estouros.length) return `Passou do saldo ${ehAta ? 'da ata' : 'do contrato'}. ${estouros.join(' ')}`;
  return '';
}

/** O empenho como a função do banco o recebe. A forma só vale na ata, e o órgão só na forma que o pede (no gerenciador e no contrato o campo vai vazio). */
export function payloadDoEmpenho(f: FormEmpenho, ctx: Pick<ContextoDoEmpenho, 'tipo' | 'itens'>, instrumentoId?: string): Record<string, unknown> {
  const ehAta = ctx.tipo === 'ata_srp';
  const pedeOrgao = ehAta && (f.forma === 'participante' || f.forma === 'adesao');
  const p: Record<string, unknown> = {
    numero_ne: f.numero_ne.trim(), forma: ehAta ? f.forma : '', orgao: pedeOrgao ? f.orgao.trim() : '',
    data_emissao: f.data_emissao.trim(), recebida_em: f.recebida_em.trim(), prazo_dias: f.prazo_dias.trim(), prazo_unidade: f.prazo_dias.trim() ? f.prazo_unidade : '', data_limite: f.data_limite.trim(),
    local_entrega: f.local_entrega.trim(), observacao: f.observacao.trim(),
    itens: linhasDoForm(f, ctx.itens).map(l => ({ item_id: l.item.id, quantidade: quantidadeParaGravar(l.texto) ?? l.texto })),
  };
  if (instrumentoId) p.instrumento_id = instrumentoId;
  return p;
}

// ── a prévia ao vivo do empenho (o que sobra de cada item se este empenho for gravado) ──
export type LinhaDaPrevia = { item: ItemDoInstrumento; saldoAntes: number; pede: number | null; saldoDepois: number | null; estoura: boolean; invalido: boolean };
/** Cada item do instrumento com o saldo de agora (sem este empenho), o que se pede e o que sobra; `estoura` só vale fora da adesão. */
export function previaDoEmpenho(f: FormEmpenho, itens: ItemDoInstrumento[], contasSemEste: ContaDoItem[]): LinhaDaPrevia[] {
  const saldoDe = new Map(contasSemEste.map(c => [c.item.id, c.saldo]));
  return itens.map(item => {
    const saldoAntes = saldoDe.get(item.id) ?? item.quantidade_registrada;
    const texto = (f.quantidades[item.id] ?? '').trim();
    if (!texto) return { item, saldoAntes, pede: null, saldoDepois: null, estoura: false, invalido: false };
    const q = lerQuantidade(texto);
    if (q.valor === undefined) return { item, saldoAntes, pede: null, saldoDepois: null, estoura: false, invalido: true };
    const depois = deMilesimos(emMilesimos(saldoAntes) - emMilesimos(q.valor));
    return { item, saldoAntes, pede: q.valor, saldoDepois: depois, estoura: f.forma !== 'adesao' && depois < 0, invalido: false };
  });
}

// ── a adesão (carona): conta própria contra os limites da ata; só AVISA ──
export type LimitesDeAdesao = { limite_adesao_pct: number | null; limite_adesoes_total_x: number | null };
export type LinhaDaAdesao = {
  item: ItemDoInstrumento; registrada: number; total: number;
  /** registrada × o limite total (em vezes); `null` se a ata não definiu o limite. */
  limiteTotal: number | null; acimaDoTotal: boolean;
  orgaos: { chave: string; orgao: string; quantidade: number; limite: number | null; acima: boolean }[];
};
/** A conta da adesão item a item (só os itens que alguém já aderiu). `limite por órgão` = registrada × % ÷ 100; `limite total` = registrada × vezes. Passou do limite = acima (não bloqueia nada). */
export function contaDaAdesao(lim: LimitesDeAdesao, contas: ContaDoItem[]): LinhaDaAdesao[] {
  const saida: LinhaDaAdesao[] = [];
  for (const c of contas) {
    if (!(c.adesao > 0)) continue;
    const reg = emMilesimos(c.registrada);
    const limiteOrgao = lim.limite_adesao_pct !== null && lim.limite_adesao_pct !== undefined ? Math.round((reg * Number(lim.limite_adesao_pct)) / 100) : null;
    const limiteTotal = lim.limite_adesoes_total_x !== null && lim.limite_adesoes_total_x !== undefined ? Math.round(reg * Number(lim.limite_adesoes_total_x)) : null;
    saida.push({
      item: c.item, registrada: c.registrada, total: c.adesao,
      limiteTotal: limiteTotal === null ? null : deMilesimos(limiteTotal), acimaDoTotal: limiteTotal !== null && emMilesimos(c.adesao) > limiteTotal,
      orgaos: c.adesaoPorOrgao.map(o => ({ ...o, limite: limiteOrgao === null ? null : deMilesimos(limiteOrgao), acima: limiteOrgao !== null && emMilesimos(o.quantidade) > limiteOrgao })),
    });
  }
  return saida;
}

/**
 * Os avisos que a adesão do formulário PROVOCARIA (se for gravada como está): o mesmo cálculo do banco, mostrado antes de gravar. Só avisa; o banco repete a conta ao gravar.
 * `contasSemEste` = as contas sem o empenho que se edita.
 */
export function avisosDeAdesaoDoForm(lim: LimitesDeAdesao, f: FormEmpenho, itens: ItemDoInstrumento[], contasSemEste: ContaDoItem[]): string[] {
  if (f.forma !== 'adesao') return [];
  const chave = chaveDoOrgao(f.orgao);
  const saida: string[] = [];
  const contaDe = new Map(contasSemEste.map(c => [c.item.id, c]));
  for (const l of linhasDoForm(f, itens)) {
    if (l.pede === null || !(l.pede > 0)) continue;
    const c = contaDe.get(l.item.id);
    const reg = emMilesimos(l.item.quantidade_registrada);
    const doOrgao = (c ? c.adesaoPorOrgao.find(o => o.chave === chave)?.quantidade ?? 0 : 0);
    const somaOrgao = emMilesimos(doOrgao) + emMilesimos(l.pede), somaTotal = emMilesimos(c ? c.adesao : 0) + emMilesimos(l.pede);
    if (lim.limite_adesao_pct !== null && lim.limite_adesao_pct !== undefined) {
      const limite = Math.round((reg * Number(lim.limite_adesao_pct)) / 100);
      if (somaOrgao > limite) saida.push(`Adesão acima do limite por órgão: o ${nomeDoItem(l.item)} soma ${qtdBR(deMilesimos(somaOrgao))} ${l.item.unidade} para "${f.orgao.trim()}", e o limite é ${qtdBR(lim.limite_adesao_pct)}% de ${qtdBR(l.item.quantidade_registrada)} = ${qtdBR(deMilesimos(limite))} ${l.item.unidade}.`);
    }
    if (lim.limite_adesoes_total_x !== null && lim.limite_adesoes_total_x !== undefined) {
      const limite = Math.round(reg * Number(lim.limite_adesoes_total_x));
      if (somaTotal > limite) saida.push(`Adesões acima do limite total: o ${nomeDoItem(l.item)} soma ${qtdBR(deMilesimos(somaTotal))} ${l.item.unidade}, e o limite é ${qtdBR(lim.limite_adesoes_total_x)} vezes ${qtdBR(l.item.quantidade_registrada)} = ${qtdBR(deMilesimos(limite))} ${l.item.unidade}.`);
    }
  }
  return saida;
}

// ── o dinheiro (só para quem vê valores) ──
/** O valor do empenho: quantidade × o preço copiado na linha. `semPreco` = quantas linhas ninguém tinha precificado (o total é parcial). Arredondado em centavos. */
export function valorDoEmpenho(e: Pick<Empenho, 'linhas'>): { total: number; semPreco: number } {
  let total = 0, semPreco = 0;
  for (const l of e.linhas) {
    if (l.valor_unitario === null || l.valor_unitario === undefined) { semPreco++; continue; }
    total += Number(l.quantidade) * Number(l.valor_unitario);
  }
  return { total: Math.round(total * 100) / 100, semPreco };
}
/** O valor registrado da ata (itens ativos): quantidade registrada × preço do item. `semPreco` = itens ativos sem preço. */
export function valorRegistrado(itens: ItemDoInstrumento[]): { total: number; semPreco: number } {
  let total = 0, semPreco = 0;
  for (const i of itens) {
    if (i.situacao !== 'ativo') continue;
    if (i.valor_unitario === null || i.valor_unitario === undefined) { semPreco++; continue; }
    total += Number(i.quantidade_registrada) * Number(i.valor_unitario);
  }
  return { total: Math.round(total * 100) / 100, semPreco };
}

// ── a lista de empenhos ──
/** "hoje", "amanhã", "ontem", "em 12 dias" ou "há 3 dias": só a distância até a data. Não diz se foi entregue (isso é `situacaoDaEntrega`, em ContratosEntregas.ts); vazio se a data não vale. */
export function distanciaDoDia(dia: string | null | undefined, hoje: string): string {
  const n = diasEntre(hoje, dia);
  if (n === null) return '';
  if (n === 0) return 'hoje';
  if (n === 1) return 'amanhã';
  if (n === -1) return 'ontem';
  return n > 1 ? `em ${n} dias` : `há ${-n} dias`;
}

/** Procura no número do empenho (NE), no órgão, no local de entrega, na observação, na forma e nos itens que ele pede; sem acento nem maiúscula, todas as palavras têm de aparecer. */
export function empenhoCombinaComABusca(e: Empenho, busca: string, itens: Pick<ItemDoInstrumento, 'id' | 'numero' | 'ordem' | 'descricao'>[]): boolean {
  const termos = semAcento(busca).split(/\s+/).filter(Boolean);
  if (!termos.length) return true;
  const porId = new Map(itens.map(i => [i.id, i]));
  const dosItens = e.linhas.map(l => { const i = porId.get(l.item_id); return i ? `${rotuloDoItem(i)} ${i.descricao}` : ''; });
  const texto = semAcento([e.numero_ne, e.orgao, e.local_entrega, e.observacao, origemDoEmpenho(e), ...dosItens].filter(Boolean).join(' '));
  return termos.every(x => texto.includes(x));
}

/** O que o empenho pede, em linha curta para a lista: "3: 10 un · 7: 4 un · +2" (número do item: quantidade; o que passa de `max` vira "+N"). */
export function resumoDasLinhasDoEmpenho(e: { linhas: { item_id: string; quantidade: number }[] }, itens: Pick<ItemDoInstrumento, 'id' | 'numero' | 'ordem' | 'unidade'>[], max = 3): string {
  const porId = new Map(itens.map(i => [i.id, i]));
  const partes = e.linhas.map(l => { const i = porId.get(l.item_id); return i ? `${rotuloDoItem(i)}: ${qtdBR(l.quantidade)} ${i.unidade}` : `?: ${qtdBR(l.quantidade)}`; });
  return partes.length <= max ? partes.join(' · ') : `${partes.slice(0, max).join(' · ')} · +${partes.length - max}`;
}

/**
 * O empenho ATIVO de prazo mais próximo que ainda não passou (data limite de hoje em diante); `null` se nenhum tem prazo à frente. `incluir` (L3b): só os empenhos que passam nesta conferência
 * entram na conta (a página usa "ainda tem item por entregar": o prazo de um empenho todo entregue não é mais um prazo a cuidar).
 */
export function proximoPrazoDosEmpenhos(empenhos: Empenho[], hoje: string, incluir?: (e: Empenho) => boolean): { empenho: Empenho; dia: string } | null {
  let melhor: { empenho: Empenho; dia: string } | null = null;
  for (const e of empenhos) {
    if (e.situacao !== 'ativo' || !e.data_limite || !diaExiste(e.data_limite) || e.data_limite < hoje) continue;
    if (incluir && !incluir(e)) continue;
    if (!melhor || e.data_limite < melhor.dia) melhor = { empenho: e, dia: e.data_limite };
  }
  return melhor;
}

// ── o histórico do empenho ──
export function textoDaEntradaDoEmpenho(h: EntradaDoHistoricoDoEmpenho): string {
  if (h.acao === 'criado') return `registrou o empenho${h.itens && h.itens.length ? `: ${h.itens.join('; ')}` : ''}`;
  if (h.acao === 'cancelado') return `cancelou o empenho (${h.motivo || 'sem motivo informado'})`;
  const partes = [...(h.campos || []), ...(h.itens || [])];
  return `alterou: ${partes.join('; ') || 'dados'}`;
}

/** O que a pessoa precisa ver depois que o banco gravou: os avisos do empenho (adesão acima do limite, ata parada, data fora da vigência). */
export type AvisoDoEmpenho = { codigo: string; texto: string };
