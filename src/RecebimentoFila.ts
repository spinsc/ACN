// ─────────────────────────────────────────────────────────────────────────────
// A FILA "AGUARDANDO RECEBIMENTO" DA LOGÍSTICA: filtros, ordem, busca e a chave da DANFE (11/12/2026, pedido do Matheus:
// "melhor uso e funcionalidades que faltam para uma aba de quem recebe material e notas impressas todos os dias").
//
// Quem recebe tem a nota na mão: o leitor de código de barras (ou a digitação) põe a chave de 44 dígitos no campo de busca, e a fila mostra a entrega
// daquele fornecedor (pelo CNPJ do cadastro de fornecedores, ou pela nota já ligada ao pedido) e já leva o número da NF para a janela de receber.
// Regras puras (sem banco nem tela): o teste as carrega direto no Node.
// ─────────────────────────────────────────────────────────────────────────────
import { chaveValida } from './FiscalXml';

/** O que cada linha da fila precisa para filtrar, ordenar e buscar (a tela monta a partir do pedido e da entrega). */
export type DadosDaLinha = {
  pedidoId: string; cotacaoId: string | null;
  numeroPedido: string; numeroOc: string; codigoAntigo: string; fornecedor: string; nome: string; itens: string[]; para: string;
  /** O dia previsto (AAAA-MM-DD) da entrega deste fornecedor, ou do pedido. */
  previsao: string | null;
  /** O Compras já coletou: a mercadoria está aqui, esperando a conferência (não está "atrasada"). */
  coletada: boolean;
  divergencia: boolean;
  parcial: boolean;
  /** Quando o pedido foi criado (para "mais recente primeiro"). */
  criadoEm: string | null;
};

export const FILTROS_DA_FILA = [
  { id: 'todas', rotulo: 'Todas' },
  { id: 'atrasadas', rotulo: 'Atrasadas' },
  { id: 'hoje', rotulo: 'Previstas para hoje' },
  { id: 'semana', rotulo: 'Próximos 7 dias' },
  { id: 'coletadas', rotulo: 'Coletadas, a conferir' },
  { id: 'parciais', rotulo: 'Parciais' },
  { id: 'divergencia', rotulo: 'Com divergência' },
] as const;
export type FiltroDaFila = typeof FILTROS_DA_FILA[number]['id'];
export const filtroDaFilaValido = (v: string) => FILTROS_DA_FILA.some((f) => f.id === v);

export const ORDENS_DA_FILA = [
  { id: 'previsao', rotulo: 'Previsão: a mais antiga primeiro' },
  { id: 'previsao_desc', rotulo: 'Previsão: a mais distante primeiro' },
  { id: 'recentes', rotulo: 'Pedido mais recente primeiro' },
  { id: 'fornecedor', rotulo: 'Fornecedor (A a Z)' },
] as const;
export type OrdemDaFila = typeof ORDENS_DA_FILA[number]['id'];
export const ordemDaFilaValida = (v: string) => ORDENS_DA_FILA.some((o) => o.id === v);

/** O dia `dias` depois de `dia` (AAAA-MM-DD), contado no calendário (sem fuso: a conta é só de datas). */
export function somarDias(dia: string, dias: number): string {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

/** Atrasada = o dia previsto já passou e o Compras não coletou (a mesma conta do selo "atrasado" da linha). */
export const estaAtrasada = (d: DadosDaLinha, hoje: string) => !d.coletada && !!d.previsao && d.previsao < hoje;

export function passaNoFiltro(d: DadosDaLinha, filtro: string, hoje: string): boolean {
  switch (filtro) {
    case 'atrasadas': return estaAtrasada(d, hoje);
    case 'hoje': return !d.coletada && d.previsao === hoje;
    case 'semana': return !d.coletada && !!d.previsao && d.previsao >= hoje && d.previsao <= somarDias(hoje, 7);
    case 'coletadas': return d.coletada;
    case 'parciais': return d.parcial;
    case 'divergencia': return d.divergencia;
    default: return true;
  }
}

/** Quantas linhas cada filtro mostra (o número dos chips). */
export function contarFiltros(lista: DadosDaLinha[], hoje: string): Record<FiltroDaFila, number> {
  const r = {} as Record<FiltroDaFila, number>;
  for (const f of FILTROS_DA_FILA) r[f.id] = lista.filter((d) => passaNoFiltro(d, f.id, hoje)).length;
  return r;
}

const normal = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Ordena sem mudar a lista recebida. Linha sem previsão vai para o fim nas ordens por previsão; o empate fica pelo número do pedido. */
export function ordenarLinhas<T>(lista: T[], ordem: string, dados: (t: T) => DadosDaLinha): T[] {
  const porNumero = (a: DadosDaLinha, b: DadosDaLinha) => a.numeroPedido.localeCompare(b.numeroPedido, 'pt-BR', { numeric: true });
  const cmp = (x: T, y: T): number => {
    const a = dados(x), b = dados(y);
    if (ordem === 'previsao' || ordem === 'previsao_desc') {
      if (!a.previsao !== !b.previsao) return a.previsao ? -1 : 1;
      const c = String(a.previsao ?? '').localeCompare(String(b.previsao ?? ''));
      return (ordem === 'previsao_desc' ? -c : c) || porNumero(a, b);
    }
    if (ordem === 'recentes') return String(b.criadoEm ?? '').localeCompare(String(a.criadoEm ?? '')) || porNumero(b, a);
    if (ordem === 'fornecedor') return normal(a.fornecedor).localeCompare(normal(b.fornecedor), 'pt-BR') || porNumero(a, b);
    return 0;
  };
  return [...lista].sort(cmp);
}

/** Toda palavra da busca aparece em algum dado da linha (pedido, OC, código antigo, fornecedor, nome, itens, para quem), sem acento nem maiúscula. */
export function combinaComABusca(d: DadosDaLinha, busca: string): boolean {
  const palavras = normal(busca).split(/\s+/).filter(Boolean);
  if (!palavras.length) return true;
  const texto = normal([d.numeroPedido, d.numeroOc, d.codigoAntigo, d.fornecedor, d.nome, d.para, ...d.itens].join(' \u0001 '));
  return palavras.every((p) => texto.includes(p));
}

/** A chave de acesso da NF-e lida do código de barras da DANFE (ou digitada): o CNPJ de quem emitiu, a série e o número. */
export type ChaveDaNfe = { chave: string; cnpj: string; modelo: string; serie: number; numero: number };

/**
 * Lê a chave de 44 dígitos do texto do campo de busca: aceita espaços, pontos e o "NFe" do começo (cópia do XML). Devolve `null` se o texto não tem
 * exatamente 44 dígitos ou o dígito verificador não confere (então é uma busca comum: "PC-00354" não vira chave).
 */
export function lerChaveDaNfe(texto: string): ChaveDaNfe | null {
  const t = String(texto ?? '').trim();
  if (/[a-z]/i.test(t.replace(/^nfe/i, ''))) return null;   // tem letra além do "NFe": é busca de texto
  const digitos = t.replace(/\D/g, '');
  if (digitos.length !== 44 || !chaveValida(digitos)) return null;
  return { chave: digitos, cnpj: digitos.slice(6, 20), modelo: digitos.slice(20, 22), serie: Number(digitos.slice(22, 25)), numero: Number(digitos.slice(25, 34)) };
}

/** Parece que a pessoa tentou uma chave (40 ou mais dígitos) mas ela não confere: a tela avisa em vez de buscar texto. */
export function pareceChaveErrada(texto: string): boolean {
  const digitos = String(texto ?? '').replace(/\D/g, '');
  return digitos.length >= 40 && !lerChaveDaNfe(texto);
}

/**
 * As linhas da fila que são daquela nota: as do fornecedor cujo CNPJ é o da chave (os nomes vêm do cadastro de fornecedores do Compras, que a entrada de
 * notas completa com o CNPJ quando liga a nota). O nome é comparado sem acento nem maiúscula. Fornecedor sem CNPJ no cadastro não é achado pela chave.
 */
export function linhasDaChave<T>(lista: T[], dados: (t: T) => DadosDaLinha, nomesDoCnpj: string[]): T[] {
  const nomes = new Set((nomesDoCnpj || []).map((n) => normal(n).trim()).filter(Boolean));
  return lista.filter((t) => nomes.has(normal(dados(t).fornecedor).trim()));
}

// ── 11/12/2026 (melhorias de média prioridade da aba, item 6; decisão do Matheus: "em sequência") ──
// O mesmo fornecedor entrega vários pedidos de compra com UMA nota: quem recebe marca as linhas e recebe uma de cada vez, com a NF e o dia já
// preenchidos a partir da segunda. Cada pedido continua conferindo os seus itens na janela de sempre; nada é gravado junto.

/** O motivo que impede receber as linhas marcadas em sequência, ou '' se pode. Uma NF é de um fornecedor só (nome comparado sem acento nem maiúscula). */
export function motivoQueNaoRecebeJuntos(dados: DadosDaLinha[]): string {
  if (dados.length < 2) return 'Marque duas ou mais linhas do mesmo fornecedor.';
  if (dados.some((d) => !normal(d.fornecedor).trim())) return 'Há linha marcada sem fornecedor: receba-a sozinha.';
  const nomes = [...new Set(dados.map((d) => normal(d.fornecedor).trim()))];
  if (nomes.length > 1) {
    // cada fornecedor uma vez, escrito como na PRIMEIRA linha marcada dele
    const escritos: string[] = [], vistos = new Set<string>();
    for (const d of dados) { const k = normal(d.fornecedor).trim(); if (!vistos.has(k)) { vistos.add(k); escritos.push(d.fornecedor.trim()); } }
    return `As linhas marcadas são de fornecedores diferentes (${escritos.join(', ')}). Uma NF é de um fornecedor só: marque só as dele.`;
  }
  return '';
}

/** O título que a janela de receber mostra no meio de uma sequência. */
export const textoDaSequencia = (posicao: number, total: number) => `Recebimento em sequência: ${posicao} de ${total} (mesma NF)`;
