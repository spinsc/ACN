// A venda que espera o Comercial (Onda 2 do PLANO_COMERCIAL.md; decisões do Matheus em 24/12/2026): quantas vendas esperam a liberação ao Fiscal, há quantos dias úteis, e o que é
// "uma venda": o card do CRM; sem card, o número da OP sem o /NN. É a MESMA conta da função do banco `op_venda_chave` (os avisos em Menções): mudou uma, mudar a outra.
// Puro, sem banco: src/__tests__/regras/vendas_esperando.test.ts.
import { baseOplDe } from './BaseDoLote';
import { ehEu } from './QuemFez';
import { ehAdminOuGerente } from './utils/permissoes';
import type { UsuarioLogado } from './UsuarioLogado';

export const ETAPAS_DA_LIBERACAO = ['Aguardando Liberacao Comercial', 'Aprovado CQ - Aguardando Liberacao Comercial'];

export type OpDaVenda = {
  id: string; opl: string; crm_oportunidade_id?: string | null;
  responsavel_comercial?: string | null; responsavel_comercial_pessoa_id?: string | null;
  vendedor?: string | null; vendedor_pessoa_id?: string | null;
  criado_por?: string | null; criado_por_nome?: string | null; criado_por_nome_pessoa_id?: string | null;
};

export const chaveDaVenda = (op: { opl?: string | null; crm_oportunidade_id?: string | null }): string => String(op.crm_oportunidade_id || '') || baseOplDe(op.opl || '');

/** "É minha?": sou o responsável comercial ou o vendedor; sem nenhum dos dois, fui eu que abri (a mesma regra dos avisos). */
export function ehMinhaVenda(usuario: UsuarioLogado, op: OpDaVenda): boolean {
  if (String(op.responsavel_comercial || '').trim() || String(op.vendedor || '').trim()) return ehEu(usuario, op, 'responsavel_comercial') || ehEu(usuario, op, 'vendedor');
  return ehEu(usuario, op, 'criado_por_nome') || (!!op.criado_por && !!usuario?.email && op.criado_por.toLowerCase() === usuario.email.toLowerCase());
}

/** Gerente e Admin veem todas; o vendedor vê as dele. */
export const veTodasAsVendas = (usuario: UsuarioLogado): boolean => ehAdminOuGerente(usuario);

/** Dias úteis passados desde `de`: conta os dias depois daquele, até hoje, que são de segunda a sexta e não são feriado. O dia da entrada não conta. */
export function diasUteisDesde(de: string | null | undefined, agora: Date, ehFeriado: (d: Date) => boolean): number | null {
  if (!de) return null;
  const inicio = new Date(de);
  if (Number.isNaN(inicio.getTime())) return null;
  const dia = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate(), 12);
  const fim = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate(), 12);
  let n = 0;
  for (dia.setDate(dia.getDate() + 1); dia <= fim; dia.setDate(dia.getDate() + 1)) {
    const semana = dia.getDay();
    if (semana !== 0 && semana !== 6 && !ehFeriado(dia)) n++;
  }
  return n;
}

export type ResumoDasVendas = { vendas: number; ops: number; dias: number | null };

/** `desde` = id da OP → quando entrou na etapa. `dias` = a mais antiga (null se nenhuma data foi lida: nunca vira zero). */
export function resumirVendas(ops: readonly OpDaVenda[], desde: ReadonlyMap<string, string>, agora: Date, ehFeriado: (d: Date) => boolean): ResumoDasVendas {
  const idades = ops.map(o => diasUteisDesde(desde.get(o.id), agora, ehFeriado)).filter((d): d is number => d !== null);
  return { vendas: new Set(ops.map(chaveDaVenda)).size, ops: ops.length, dias: idades.length ? Math.max(...idades) : null };
}

const plural = (n: number, um: string, muitos: string) => `${n} ${n === 1 ? um : muitos}`;
export const idadeEmPalavras = (dias: number | null): string => (dias === null ? '' : dias === 0 ? 'desde hoje' : `há ${plural(dias, 'dia útil', 'dias úteis')}`);

/** A frase da faixa do Comercial. '' = nada a dizer. `todas` = quem vê a fila inteira. */
export function fraseDasVendas(r: ResumoDasVendas, todas: boolean): string {
  if (!r.vendas) return '';
  const idade = idadeEmPalavras(r.dias);
  return `${plural(r.vendas, 'venda', 'vendas')}${todas ? '' : (r.vendas === 1 ? ' sua' : ' suas')} esperando a liberação ao Fiscal (${plural(r.ops, 'OP', 'OPs')})${idade ? `, a mais antiga ${idade}` : ''}.`;
}
