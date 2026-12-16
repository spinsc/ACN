// Pagamentos de terceiros no Financeiro: leitura e gravação (02/12/2026). O cartão só se grava pelas funções do banco (`terceiros_pagamento_pedir` fica em TerceirosPagamento.ts;
// aqui `terceiros_pagamento_mover` e `terceiros_pagamento_cancelar`); o anexo (nota fiscal, comprovante, planilha) é gravado direto em `terceiros_pagamento_anexos`, como os da demanda avulsa.
// Leitura recusada devolve `erro`, nunca "nenhum pagamento": a tela avisa em vermelho e deixa tentar de novo.
import { bancoTerceiros as supabase } from './banco';
import { lerPaginado } from './LerPaginado';
import { enviarArquivoPrivado } from './ArquivoPrivado';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { nomeSeguroDeArquivo } from './FormatosArquivo';
import { explicarErroDoBanco } from './ErroDoBanco';
import { chamar, deu, falhou } from './TerceirosServicos';
import type { RespostaDoBanco } from './TerceirosServicos';
import type { Pagamento, AnexoDePagamento, SituacaoDoCartao } from './PagamentosTerceiros';

export const LIMITE_DE_ARQUIVOS = 10;
export const LIMITE_DO_ARQUIVO_MB = 20;
export type TipoDeAnexo = 'nota_fiscal' | 'comprovante' | 'outro';
export type ArquivoParaSubir = { arquivo: File; tipo: TipoDeAnexo };

export type LeituraDosPagamentos = { pagamentos: Pagamento[]; anexos: AnexoDePagamento[]; erro: string | null; erroDosAnexos: string | null };

/** Os cartões e os arquivos deles. Os anexos são lidos à parte: se só eles falharem, o quadro aparece e os cartões dizem "Nota não conferida" (nunca "Sem nota fiscal" por engano). */
export async function lerPagamentos(): Promise<LeituraDosPagamentos> {
  let pagamentos: Pagamento[] = [];
  try {
    pagamentos = (await lerPaginado(() => supabase.from('terceiros_pagamentos').select('*').order('criado_em', { ascending: false }).order('id'))) as Pagamento[];
  } catch (e) {
    return { pagamentos: [], anexos: [], erro: explicarErroDoBanco(e), erroDosAnexos: null };
  }
  let anexos: AnexoDePagamento[] = [];
  let erroDosAnexos: string | null = null;
  try {
    const ids = pagamentos.map(p => p.id);
    for (let i = 0; i < ids.length; i += 100) {
      const { data, error } = await supabase.from('terceiros_pagamento_anexos').select('*').in('pagamento_id', ids.slice(i, i + 100)).order('criado_em').range(0, 4999);
      if (error) throw error;
      anexos = anexos.concat((data || []) as AnexoDePagamento[]);
    }
  } catch (e) {
    erroDosAnexos = explicarErroDoBanco(e);
    anexos = [];
  }
  return { pagamentos, anexos, erro: null, erroDosAnexos };
}

export async function lerAnexosDoPagamento(id: string): Promise<{ anexos: AnexoDePagamento[]; erro: string | null }> {
  const { data, error } = await supabase.from('terceiros_pagamento_anexos').select('*').eq('pagamento_id', id).order('criado_em').range(0, 999);
  if (error) return { anexos: [], erro: explicarErroDoBanco(error) };
  return { anexos: (data || []) as AnexoDePagamento[], erro: null };
}

/** Os arquivos de vários pedidos numa leitura só (a baixa em lote das contas a pagar). Leitura recusada devolve `erro`, nunca "sem arquivos". */
export async function lerAnexosDosPagamentos(ids: string[]): Promise<{ anexos: AnexoDePagamento[]; erro: string | null }> {
  if (!ids.length) return { anexos: [], erro: null };
  try {
    // em blocos: o "já pago" leva até 200 títulos, e o banco corta em 1.000 linhas sem avisar
    const anexos = (await lerPaginado(() => supabase.from('terceiros_pagamento_anexos').select('*').in('pagamento_id', ids).order('criado_em').order('id'))) as AnexoDePagamento[];
    return { anexos, erro: null };
  } catch (e: unknown) {
    return { anexos: [], erro: explicarErroDoBanco(e as { message?: string; code?: string }) };
  }
}

/** Quantos pedidos estão em Solicitado (o número da aba do Financeiro): uma consulta só de contagem. Leitura recusada devolve null e a aba fica sem número, nunca "0". */
export async function contarSolicitados(): Promise<number | null> {
  const { count, error } = await supabase.from('terceiros_pagamentos').select('id', { count: 'exact', head: true }).eq('status', 'solicitado');
  return error ? null : (count ?? 0);
}

const CODIGOS_DE_RELEITURA = ['TP001', 'TP002', 'TP003'];
/** A resposta de uma função de movimento: o cartão gravado, ou a frase do erro; `reler` diz que outra pessoa mexeu antes e a tela precisa ler de novo. */
function conferirCartao(r: RespostaDoBanco<Pagamento>, id: string): RespostaDoBanco<Pagamento> {
  if (!r.ok) return { ...r, reler: r.reler || CODIGOS_DE_RELEITURA.includes(r.codigo) };
  if (!r.dados || r.dados.id !== id) return falhou<Pagamento>('O banco não confirmou a gravação. Atualize o quadro para ver como o pagamento ficou antes de tentar de novo.');
  return deu(r.dados);
}

export async function moverPagamento(id: string, de: SituacaoDoCartao, para: SituacaoDoCartao, dados: Record<string, string>): Promise<RespostaDoBanco<Pagamento>> {
  return conferirCartao(await chamar<Pagamento>('terceiros_pagamento_mover', { p_id: id, p_de: de, p_para: para, p_dados: dados }), id);
}

export async function cancelarPedidoDePagamento(id: string, motivo: string): Promise<RespostaDoBanco<Pagamento>> {
  return conferirCartao(await chamar<Pagamento>('terceiros_pagamento_cancelar', { p_id: id, p_motivo: motivo }), id);
}

// ═══ ARQUIVOS ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
/** O que impede de escolher estes arquivos (null = pode); o armazenamento aceita até 50 MB, mas 20 cobre nota e planilha e segura o envio no celular. */
export function erroDosArquivos(arquivos: File[], jaAnexados = 0): string | null {
  if (arquivos.length + jaAnexados > LIMITE_DE_ARQUIVOS) return `Anexe no máximo ${LIMITE_DE_ARQUIVOS} arquivos por pedido.`;
  const grande = arquivos.find(f => f.size > LIMITE_DO_ARQUIVO_MB * 1024 * 1024);
  if (grande) return `"${grande.name}" passou de ${LIMITE_DO_ARQUIVO_MB} MB. Reduza o arquivo ou mande-o por outro meio.`;
  return null;
}

/**
 * Sobe cada arquivo (pasta privada `terceiros/pagamentos/<cartão>/`) e o registra no cartão; devolve os nomes que subiram e os que falharam, cada um com o motivo em português.
 * O cartão já existe quando isto roda: se um arquivo falhar, nada é desfeito e a tela diz quais anexar de novo.
 */
export async function anexarAoPagamento(pagamentoId: string, arquivos: ArquivoParaSubir[], autor: string | null | undefined): Promise<{ enviados: string[]; falhas: string[] }> {
  const enviados: string[] = [];
  const falhas: string[] = [];
  for (const { arquivo: f, tipo } of arquivos) {
    const caminho = `terceiros/pagamentos/${pagamentoId}/${Date.now()}_${nomeSeguroDeArquivo(f.name)}`;
    const { valor, erro } = await enviarArquivoPrivado(caminho, f, f.type || 'application/octet-stream');
    if (erro || !valor) { falhas.push(`${f.name} (${explicarErroDeEnvio(erro, f)})`); continue; }
    const { data, error } = await supabase.from('terceiros_pagamento_anexos').insert([{ pagamento_id: pagamentoId, nome: f.name, url: valor, tipo, criado_por: autor || null }]).select('id');
    if (error || !data?.length) { falhas.push(`${f.name} (subiu, mas não ficou registrado no pedido: ${error?.message || 'o banco não confirmou'})`); continue; }
    enviados.push(f.name);
  }
  return { enviados, falhas };
}
