// Mercado Livre no Financeiro (17/12/2026): as regras, puras. Decisões do Matheus: o Financeiro junta o que foi pago numa cobrança só; aparece cartão, Pix e boleto;
// vendedor sem nota fica "sem nota" em vermelho até anexar ou escrever o motivo, sem travar a fatura; Financeiro e Compras trazem a nota. Banco: supabase/sql/mercado_livre.sql.

/** A mesma conta da função `ml_fornecedor` do banco: o Compras escreve "Mercado Livre" como fornecedor. */
export const ehMercadoLivre = (texto: string | null | undefined): boolean => /mercado\s*livre/i.test(texto || '');

export type TituloDaNota = { numero: string; situacao: string; no_cartao: boolean };
export type NotaDaCompra = {
  chave: string; numero: number | null; serie: number | null; emitente_nome: string; emissao_dia: string; valor: number | null; cancelada: boolean;
  titulos: TituloDaNota[] | null;   // nulo = a pessoa não vê as Contas a pagar
};
export type CompraML = {
  compra: string; tipo: 'pedido' | 'gasto'; pagamento_id: string; pedido_id: string; cotacao_id: string; numero_pedido: string; fornecedor: string; descricao: string;
  forma: string; cartao_id: string; cartao: string; parcelas: number; dia: string; empresa: string; empresa_compra: string; estorno: boolean; valor: number | null; comprador: string; fatura_mes: string;
  notas: NotaDaCompra[]; sem_nota: { motivo: string; por: string; em: string } | null; cobranca: { id: string; identificacao: string } | null;
};
export type Candidata = { chave: string; numero: number | null; serie: number | null; emitente_nome: string; emissao_dia: string; empresa: string; valor: number | null; pelo_numero: boolean; ja_ligada: boolean };

type Bruto = Record<string, unknown>;
const texto = (v: unknown): string => (typeof v === 'string' ? v : v == null ? '' : String(v));
const numero = (v: unknown): number | null => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const objeto = (v: unknown): Bruto | null => (v && typeof v === 'object' && !Array.isArray(v) ? v as Bruto : null);

/** Lê a resposta de `ml_ler` sem confiar nela: fora do formato é `null` (erro), nunca "nenhuma compra". */
export function lerResposta(bruto: unknown): { compras: CompraML[]; verValores: boolean } | null {
  const r = objeto(bruto);
  if (!r || !Array.isArray(r.compras) || typeof r.ver_valores !== 'boolean') return null;
  const compras: CompraML[] = [];
  for (const x of r.compras) {
    const c = objeto(x);
    if (!c || !texto(c.compra) || !Array.isArray(c.notas)) return null;
    const sem = objeto(c.sem_nota);
    const cob = objeto(c.cobranca);
    compras.push({
      compra: texto(c.compra), tipo: c.tipo === 'gasto' ? 'gasto' : 'pedido', pagamento_id: texto(c.pagamento_id), pedido_id: texto(c.pedido_id), cotacao_id: texto(c.cotacao_id),
      numero_pedido: texto(c.numero_pedido), fornecedor: texto(c.fornecedor), descricao: texto(c.descricao), forma: texto(c.forma), cartao_id: texto(c.cartao_id), cartao: texto(c.cartao),
      parcelas: numero(c.parcelas) ?? 1, dia: texto(c.dia), empresa: texto(c.empresa), empresa_compra: texto(c.empresa_compra), estorno: c.estorno === true, valor: numero(c.valor),
      comprador: texto(c.comprador), fatura_mes: texto(c.fatura_mes),
      notas: c.notas.map(n => {
        const nota = objeto(n) || {};
        return {
          chave: texto(nota.chave), numero: numero(nota.numero), serie: numero(nota.serie), emitente_nome: texto(nota.emitente_nome), emissao_dia: texto(nota.emissao_dia),
          valor: numero(nota.valor), cancelada: nota.cancelada === true,
          titulos: Array.isArray(nota.titulos) ? nota.titulos.map(t => { const tt = objeto(t) || {}; return { numero: texto(tt.numero), situacao: texto(tt.situacao), no_cartao: tt.no_cartao === true }; }) : null,
        };
      }),
      sem_nota: sem ? { motivo: texto(sem.motivo), por: texto(sem.por), em: texto(sem.em) } : null,
      cobranca: cob && texto(cob.id) ? { id: texto(cob.id), identificacao: texto(cob.identificacao) } : null,
    });
  }
  return { compras, verValores: r.ver_valores };
}

export type SituacaoDaNota = 'estorno' | 'com_nota' | 'justificada' | 'sem_nota';

/** Nota cancelada não vale como nota; estorno não pede nota. */
export function situacaoDaNota(c: CompraML): SituacaoDaNota {
  if (c.estorno) return 'estorno';
  if (c.notas.some(n => !n.cancelada)) return 'com_nota';
  return c.sem_nota ? 'justificada' : 'sem_nota';
}

export const FILTROS_DO_ML = [
  { id: 'todas', rotulo: 'Todas' },
  { id: 'sem_nota', rotulo: 'Sem nota' },
  { id: 'sem_forma', rotulo: 'Sem forma de pagamento' },
  { id: 'juntas', rotulo: 'Juntadas' },
  { id: 'com_nota', rotulo: 'Com nota' },
] as const;

export function passaNoFiltroDoMl(c: CompraML, filtro: string): boolean {
  if (filtro === 'sem_nota') return situacaoDaNota(c) === 'sem_nota';
  if (filtro === 'sem_forma') return !c.forma;
  if (filtro === 'juntas') return !!c.cobranca;
  if (filtro === 'com_nota') return situacaoDaNota(c) === 'com_nota';
  return true;
}

const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function combinaComABusca(c: CompraML, busca: string): boolean {
  const b = semAcento(busca.trim());
  if (!b) return true;
  const alvo = semAcento([c.numero_pedido, c.fornecedor, c.descricao, c.comprador, c.cartao, c.cobranca?.identificacao || '',
    ...c.notas.flatMap(n => [n.emitente_nome, n.numero == null ? '' : String(n.numero)])].join(' '));
  return b.split(/\s+/).every(p => alvo.includes(p));
}

/** Soma em centavos; `null` quando alguma não tem valor visível (um total pela metade engana). */
export function totalDasCompras(compras: CompraML[]): number | null {
  if (compras.some(c => c.valor == null)) return null;
  return compras.reduce((s, c) => s + Math.round((c.valor as number) * 100), 0) / 100;
}

export function resumoDoMl(compras: CompraML[]): { total: number; semNota: number; valorSemNota: number | null; semForma: number; valor: number | null } {
  const faltam = compras.filter(c => situacaoDaNota(c) === 'sem_nota');
  return { total: compras.length, semNota: faltam.length, valorSemNota: totalDasCompras(faltam), semForma: compras.filter(c => !c.forma).length, valor: totalDasCompras(compras) };
}

/** Por que esta compra não pode ser marcada para juntar ('' = pode). */
export function motivoQueNaoMarca(c: CompraML): string {
  if (c.cobranca) return 'Já está numa cobrança.';
  if (c.estorno) return 'Estorno não entra numa cobrança.';
  if (!c.forma) return 'Informe a forma de pagamento antes.';
  return '';
}

/** As marcadas podem ir numa cobrança só? (o banco confere de novo) */
export function erroDaJuncao(marcadas: CompraML[]): string {
  if (marcadas.length < 2) return 'Marque pelo menos duas compras pagas juntas.';
  if (marcadas.some(c => motivoQueNaoMarca(c))) return 'Uma das marcadas não pode entrar: confira.';
  if (new Set(marcadas.map(c => c.forma)).size > 1 || new Set(marcadas.map(c => c.cartao_id)).size > 1) return 'Uma cobrança tem uma forma só: o mesmo pagamento e o mesmo cartão.';
  if (marcadas[0].forma === 'credito' && new Set(marcadas.map(c => c.parcelas)).size > 1) return 'Uma cobrança tem o mesmo número de parcelas.';
  return '';
}

export type BlocoDoMl = { chave: string; cobranca: { id: string; identificacao: string } | null; compras: CompraML[]; total: number | null };

/** As juntadas aparecem num bloco só (na posição da primeira delas); o resto, uma a uma. `todas` dá o total inteiro da cobrança, mesmo com o filtro escondendo parte dela. */
export function emBlocos(filtradas: CompraML[], todas: CompraML[]): BlocoDoMl[] {
  const blocos: BlocoDoMl[] = [];
  const feitas = new Set<string>();
  for (const c of filtradas) {
    if (!c.cobranca) { blocos.push({ chave: c.compra, cobranca: null, compras: [c], total: c.valor }); continue; }
    if (feitas.has(c.cobranca.id)) continue;
    feitas.add(c.cobranca.id);
    const doGrupo = todas.filter(x => x.cobranca?.id === c.cobranca!.id);
    blocos.push({ chave: 'cob:' + c.cobranca.id, cobranca: c.cobranca, compras: doGrupo, total: totalDasCompras(doGrupo) });
  }
  return blocos;
}

export const erroDoMotivoSemNota = (motivo: string): string => (motivo.trim().length < 5 ? 'Escreva por que não há nota (5 letras ou mais).' : '');

/** Título da nota em aberto numa compra paga no cartão ou não: o que a tela avisa ao lado da nota. */
export function avisoDoTitulo(c: CompraML, n: NotaDaCompra): { texto: string; alerta: boolean } | null {
  if (!n.titulos || !n.titulos.length) return null;
  const abertos = n.titulos.filter(t => t.situacao === 'aberto');
  if (abertos.length) {
    const nomes = abertos.map(t => t.numero).join(', ');
    return c.forma === 'credito'
      ? { texto: `${nomes} ainda está em Contas a pagar, mas a compra foi no cartão: confira o título.`, alerta: true }
      : { texto: `${nomes} em Contas a pagar: se já foi pago no Mercado Livre, dê só a baixa.`, alerta: false };
  }
  if (n.titulos.every(t => t.no_cartao)) return { texto: 'Saiu das Contas a pagar: vai na fatura do cartão.', alerta: false };
  return { texto: n.titulos.map(t => `${t.numero} ${t.situacao === 'pago' ? 'pago' : 'no cartão'}`).join(', ') + '.', alerta: false };
}
