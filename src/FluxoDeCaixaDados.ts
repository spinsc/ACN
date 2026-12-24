// Leitura e gravação do fluxo de caixa previsto (R4, 24/12/2026; regras em FluxoDeCaixa.ts). O fluxo junta as leituras que cada tela do Financeiro já faz; a única gravação é o saldo
// informado à mão (tabela financeiro_saldos_informados, supabase/sql/financeiro_fluxo_saldos.sql). Cada fonte é lida sozinha: a que falhar é dita pelo nome, nunca vale como "nada".
import { bancoFinanceiro as supabase } from './banco';
import { lerPaginado } from './LerPaginado';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import { lerTitulosDoBanco, lerPrevisoesDoBanco } from './ContasAPagarDados';
import { lerContasFixasDoBanco } from './ContasAPagarAvulsoDados';
import { lerReceberDoBanco } from './ContasAReceberDados';
import { lerCartoes, lerLancamentosDoCartao, lerTitulosDasFaturas } from './CartoesDados';
import { lerContasBancarias } from './ContasBancariasDados';
import type { ContaDoFluxo, Fontes, SaldoDoExtrato, SaldoInformado } from './FluxoDeCaixa';
import type { UsuarioLogado } from './UsuarioLogado';

export type LeituraDoFluxo = {
  fontes: Fontes; contas: ContaDoFluxo[]; extratos: SaldoDoExtrato[]; informados: SaldoInformado[];
  /** O que não foi lido, em português: a tela diz e não afirma nada sobre o que falta. */
  falhas: string[];
  /** As contas ou os saldos não foram lidos: sem saldo de partida. */
  semSaldo: boolean;
};

async function tentar<T>(ler: () => Promise<T>): Promise<T | null> {
  try { return await ler(); } catch { return null; }
}

export async function lerFluxoDoBanco(): Promise<LeituraDoFluxo> {
  const [titulos, receber, previsoes, fixas, cartoes, lancamentos, faturas, contas, extratos, informados] = await Promise.all([
    lerTitulosDoBanco(), lerReceberDoBanco(), lerPrevisoesDoBanco(), lerContasFixasDoBanco(), lerCartoes(), lerLancamentosDoCartao(), lerTitulosDasFaturas(), lerContasBancarias(),
    tentar(() => lerPaginado(() => supabase.from('conciliacao_extratos').select('conta_id, saldo_final, periodo_fim').not('conta_id', 'is', null).not('saldo_final', 'is', null).not('periodo_fim', 'is', null).order('id'))),
    tentar(() => lerPaginado(() => supabase.from('financeiro_saldos_informados').select('id, conta_id, dia, saldo, criado_em, criado_por_nome').order('criado_em').order('id'))),
  ]);
  const falhas: string[] = [];
  if (!titulos.lidos) falhas.push('as contas a pagar');
  if (!receber.lido) falhas.push('as contas a receber');
  if (!previsoes.lidas) falhas.push('a previsão dos pedidos');
  if (!fixas.lidas) falhas.push('as contas fixas');
  // sem conferir o que foi pago no cartão, a previsão do pedido e a fatura contariam a mesma compra duas vezes
  if (cartoes.erro || lancamentos.erro || faturas.erro || previsoes.avisoDoCartao) falhas.push('os cartões');
  if (contas.erro) falhas.push('as contas bancárias');
  if (!extratos) falhas.push('os extratos');
  if (!informados) falhas.push('os saldos informados');
  const comCartoes = !cartoes.erro && !lancamentos.erro && !faturas.erro;
  return {
    falhas,
    semSaldo: !!contas.erro || !extratos || !informados,
    fontes: {
      titulos: titulos.lidos?.titulos ?? [], receber: receber.lido?.titulos ?? [], previsoes: previsoes.lidas?.previsoes ?? [], fixas: fixas.lidas?.contas ?? [],
      cartoes: comCartoes ? cartoes.cartoes : [], lancamentos: comCartoes ? lancamentos.lancamentos : [], faturasFechadas: new Set(comCartoes ? faturas.titulos.keys() : []),
    },
    contas: contas.contas.map(c => ({ id: c.id, empresa: c.empresa, apelido: c.apelido, ativo: c.ativo })),
    extratos: ((extratos ?? []) as { conta_id: string; saldo_final: number; periodo_fim: string }[]).map(e => ({ conta_id: e.conta_id, dia: e.periodo_fim.slice(0, 10), saldo: Number(e.saldo_final) })),
    informados: ((informados ?? []) as SaldoInformado[]).map(s => ({ ...s, saldo: Number(s.saldo) })),
  };
}

export async function informarSaldo(p: { conta: ContaDoFluxo; dia: string; saldo: number; observacao: string }, usuario: UsuarioLogado): Promise<{ erro: string }> {
  // a empresa e o autor são preenchidos pelo banco (o gatilho troca o que for mandado)
  const linha = { conta_id: p.conta.id, empresa: p.conta.empresa, dia: p.dia, saldo: p.saldo, observacao: p.observacao.trim() || null };
  const { data, error } = await supabase.from('financeiro_saldos_informados').insert([linha]).select('id');
  if (error) return { erro: explicarErroDoBanco(error) };
  if (!data?.length) return { erro: 'O banco não confirmou a gravação.' };
  logChange({ module: 'financeiro', entityType: 'financeiro_saldos_informados', entityId: data[0].id, changeType: 'INSERT', user: usuario, oldRow: null, newRow: { ...linha, conta: p.conta.apelido } });
  return { erro: '' };
}
