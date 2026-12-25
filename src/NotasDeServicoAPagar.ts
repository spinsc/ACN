// A fila das NOTAS DE SERVIÇO que ainda não viraram conta a pagar (24/12/2026; decisões do Matheus Spinelli na janela).
// A nota de serviço guardada vira título sozinha (banco); a de prestador que já é pago por outro caminho (Serviços de terceiros, conta fixa, conta lançada) espera aqui o
// Financeiro ligar a uma conta que existe, dizer que é outra cobrança, ou que não vira conta. Regras puras; o banco é quem decide e grava (supabase/sql/financeiro_titulos_nfse.sql).
import { centavos, dataBR, formatarReais } from './ContasAPagar';
import { passaNoFiltroDeEmpresa, TODAS_AS_EMPRESAS, type FiltroDeEmpresa } from './Empresas';

export type SituacaoNaFila = 'segurada' | 'ligada' | 'dispensada';
export type ContaCandidata = { id: string; numero: string; origem: string; valor: number; vencimento: string | null; situacao: string; pago_em: string | null; descricao: string | null; nota_numero: number | null };
export type PedidoPendente = { numero: string; status: string; valor: number | null };
export type ContaLigada = { id: string; numero: string; valor: number; situacao: string };
export type NotaNaFila = {
  chave: string; situacao: SituacaoNaFila; motivo_segurada: string | null; motivo: string | null; decidido_por: string | null; decidido_em: string | null;
  numero: number | null; emissao_dia: string | null; empresa: string; prestador_nome: string; prestador_doc: string; cancelada: boolean;
  valor_servico: number | null; total_retencoes: number | null; valor_liquido: number | null; descricao: string | null;
  conta: ContaLigada | null; contas: ContaCandidata[]; pedidos: PedidoPendente[];
};
export type FilaLida = { hoje: string | null; notas: NotaNaFila[] };

const ehObjeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const texto = (v: unknown): string | null => { const s = v == null ? '' : String(v).trim(); return s ? s : null; };
const numero = (v: unknown): number | null => { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
const dia = (v: unknown): string | null => { const m = /^(\d{4}-\d{2}-\d{2})/.exec(String(v ?? '')); return m ? m[1] : null; };
const lista = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter(ehObjeto) : []);

/** A resposta do banco. Nulo = formato inesperado (nunca vale como "fila vazia"). */
export function lerFila(bruto: unknown): FilaLida | null {
  if (!ehObjeto(bruto) || !Array.isArray(bruto.notas)) return null;
  const notas: NotaNaFila[] = [];
  for (const n of bruto.notas) {
    if (!ehObjeto(n)) return null;
    const situacao = String(n.situacao ?? '') as SituacaoNaFila;
    if (!texto(n.chave) || !['segurada', 'ligada', 'dispensada'].includes(situacao)) return null;
    const conta = ehObjeto(n.conta) && texto(n.conta.id) ? { id: String(n.conta.id), numero: String(n.conta.numero ?? ''), valor: numero(n.conta.valor) ?? 0, situacao: String(n.conta.situacao ?? '') } : null;
    notas.push({
      chave: String(n.chave), situacao, motivo_segurada: texto(n.motivo_segurada), motivo: texto(n.motivo), decidido_por: texto(n.decidido_por), decidido_em: texto(n.decidido_em),
      numero: numero(n.numero), emissao_dia: dia(n.emissao_dia), empresa: String(n.empresa ?? ''), prestador_nome: texto(n.prestador_nome) || 'Prestador sem nome',
      prestador_doc: String(n.prestador_doc ?? ''), cancelada: n.cancelada === true, valor_servico: numero(n.valor_servico), total_retencoes: numero(n.total_retencoes),
      valor_liquido: numero(n.valor_liquido), descricao: texto(n.descricao), conta,
      contas: lista(n.contas).filter(c => texto(c.id)).map(c => ({ id: String(c.id), numero: String(c.numero ?? ''), origem: String(c.origem ?? ''), valor: numero(c.valor) ?? 0,
        vencimento: dia(c.vencimento), situacao: String(c.situacao ?? ''), pago_em: dia(c.pago_em), descricao: texto(c.descricao), nota_numero: numero(c.nota_numero) })),
      pedidos: lista(n.pedidos).map(p => ({ numero: String(p.numero ?? ''), status: String(p.status ?? ''), valor: numero(p.valor) })),
    });
  }
  return { hoje: dia(bruto.hoje), notas };
}

export type MostrarNaFila = 'esperando' | 'ligadas' | 'dispensadas' | 'todas';
export const MOSTRAR_NA_FILA: MostrarNaFila[] = ['esperando', 'ligadas', 'dispensadas', 'todas'];
export const ROTULO_DO_MOSTRAR_NA_FILA: Record<MostrarNaFila, string> = { esperando: 'Esperando você', ligadas: 'Ligadas a uma conta', dispensadas: 'Não viraram conta', todas: 'Todas' };

const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export function notaCombinaComABusca(n: NotaNaFila, busca: string): boolean {
  const b = normalizar(busca);
  if (!b) return true;
  const digitos = busca.replace(/\D/g, '');
  if (normalizar([n.prestador_nome, n.numero != null ? `nf ${n.numero}` : '', n.descricao || '', n.conta?.numero || '', ...n.contas.map(c => c.numero)].join(' ')).includes(b)) return true;
  return digitos.length >= 3 && (n.prestador_doc.includes(digitos) || String(n.numero ?? '') === digitos.replace(/^0+/, ''));
}

export function filtrarFila(notas: NotaNaFila[], mostrar: MostrarNaFila, busca: string, empresa: FiltroDeEmpresa): NotaNaFila[] {
  const quer: Record<MostrarNaFila, SituacaoNaFila[]> = { esperando: ['segurada'], ligadas: ['ligada'], dispensadas: ['dispensada'], todas: ['segurada', 'ligada', 'dispensada'] };
  return notas.filter(n => quer[mostrar].includes(n.situacao) && (empresa === TODAS_AS_EMPRESAS || passaNoFiltroDeEmpresa(n.empresa, empresa)) && notaCombinaComABusca(n, busca));
}

export function resumoDaFila(notas: NotaNaFila[]): { esperando: number; centavosEsperando: number; ligadas: number; dispensadas: number } {
  const esperando = notas.filter(n => n.situacao === 'segurada');
  return {
    esperando: esperando.length,
    // a cancelada não se paga: fica na fila para ser dispensada, mas fora da soma
    centavosEsperando: esperando.filter(n => !n.cancelada).reduce((s, n) => s + centavos(n.valor_liquido ?? 0), 0),
    ligadas: notas.filter(n => n.situacao === 'ligada').length,
    dispensadas: notas.filter(n => n.situacao === 'dispensada').length,
  };
}

/** O que dá para fazer com a nota agora (o banco confere de novo). */
export function acoesDaNota(n: NotaNaFila): { ligar: boolean; criar: boolean; dispensar: boolean; desfazer: boolean } {
  const esperando = n.situacao === 'segurada';
  return {
    ligar: esperando && !n.cancelada && n.contas.length > 0,
    criar: esperando && !n.cancelada && (n.valor_liquido ?? 0) > 0,
    dispensar: esperando,
    desfazer: n.situacao === 'ligada' || n.situacao === 'dispensada',
  };
}

const ROTULO_DA_ORIGEM_DA_CONTA: Record<string, string> = { avulso: 'conta lançada', conta_fixa: 'conta fixa', terceiro: 'serviço de terceiro', carga_focco: 'do Focco' };

export function rotuloDaConta(c: ContaCandidata): string {
  const quando = c.situacao === 'pago' ? `paga em ${dataBR(c.pago_em)}` : `vence ${dataBR(c.vencimento)}`;
  return `${c.numero} · ${formatarReais(centavos(c.valor))} · ${quando} · ${ROTULO_DA_ORIGEM_DA_CONTA[c.origem] || c.origem}${c.descricao ? ` · ${c.descricao}` : ''}`;
}

/** Vazio quando os valores batem. */
export function avisoDeValor(n: NotaNaFila, c: { valor: number } | null): string {
  if (!c || n.valor_liquido == null || centavos(c.valor) === centavos(n.valor_liquido)) return '';
  return `O valor desta conta (${formatarReais(centavos(c.valor))}) é diferente do líquido da nota (${formatarReais(centavos(n.valor_liquido))}).`;
}

export const MOTIVO_MINIMO_DA_NOTA = 5;
export const erroDoMotivoDaNota = (m: string): string => (m.trim().length >= MOTIVO_MINIMO_DA_NOTA ? '' : `Diga o motivo (${MOTIVO_MINIMO_DA_NOTA} letras ou mais).`);
export const nomeDaNotaDeServico = (n: Pick<NotaNaFila, 'numero' | 'prestador_nome'>): string => `NFS-e ${n.numero ?? '—'} de ${n.prestador_nome}`;

const PEDEM_RELER = ['NS003', 'NS004', 'NS005', 'NS010', 'NS011', 'NS015', 'NS017'];
/** O erro do banco em português. `reler` = o que a tela mostra já não vale. */
export function traduzirErroDaNota(code: string | null | undefined, message: string | null | undefined): { texto: string; reler: boolean } {
  const c = String(code || '');
  const m = String(message || '').trim();
  if (c.startsWith('NS') && m) return { texto: m, reler: PEDEM_RELER.includes(c) };
  return { texto: `Não foi possível gravar. Nada mudou.${m ? ` (${m})` : ''}`, reler: true };
}
