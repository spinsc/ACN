// Fluxo de caixa previsto: a leitura junta o que cada aba do Financeiro já lê (pagar, receber, previsão das compras, contas fixas, cartões) com a função própria do fluxo
// (saldos, vendas sem nota, empenhos). O que não se leu vai para `naoLidos` e a tela diz em vermelho: leitura que falha nunca vira "nada a pagar".
import { bancoFinanceiro as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import { lerTitulosDoBanco, lerPrevisoesDoBanco } from './ContasAPagarDados';
import { lerReceberDoBanco } from './ContasAReceberDados';
import { lerContasFixasDoBanco } from './ContasAPagarAvulsoDados';
import { lerCartoes, lerLancamentosDoCartao, lerTitulosDasFaturas } from './CartoesDados';
import { divisorPorBaseDeLote } from './OpLotes';
import type { Titulo } from './ContasAPagar';
import type { ContaReceber, PrazoDoCliente } from './ContasAReceber';
import {
  PRAZO_PADRAO_DE_PARTIDA, horizonte, lerFluxo, movimentosDaLicitacao, movimentosDasCompras, movimentosDasContasFixas, movimentosDasVendas, movimentosDoPagar, movimentosDoReceber,
  movimentosDosCartoes, movimentosDosEmpenhos, lerFolha, movimentosDaFolha, type FluxoLido, type FolhaLida, type Movimento,
} from './FluxoDeCaixa';
import type { UsuarioLogado } from './UsuarioLogado';

export type FluxoMontado = {
  hoje: string; movimentos: Movimento[]; fluxo: FluxoLido | null; contasAReceber: ContaReceber[];
  /** O que não foi lido (a tela avisa: os números ficam incompletos). */
  naoLidos: string[];
  /** Sem contas a pagar ou a receber, não há saldo que se possa mostrar. */
  semEssencial: boolean;
  /** A folha (CLT): nula = o banco ainda não tem a leitura, ou não se leu. */
  folha: FolhaLida | null;
};

export async function lerFluxoDoBanco(): Promise<{ fluxo: FluxoLido | null; erro: string }> {
  const { data, error } = await supabase.rpc('financeiro_fluxo_ler', {});
  if (error) return { fluxo: null, erro: explicarErroDoBanco(error) };
  const fluxo = lerFluxo(data);
  return fluxo ? { fluxo, erro: '' } : { fluxo: null, erro: 'O banco não respondeu o que era esperado.' };
}

/** A folha é opcional: enquanto o banco não tem a função, o fluxo segue sem ela; outra falha é dita. */
export async function lerFolhaDoBanco(): Promise<{ folha: FolhaLida | null; erro: string }> {
  const { data, error } = await supabase.rpc('financeiro_folha_prevista', {});
  if (error) return error.code === 'PGRST202' || error.code === '42883' ? { folha: null, erro: '' } : { folha: null, erro: explicarErroDoBanco(error) };
  const folha = lerFolha(data);
  return folha ? { folha, erro: '' } : { folha: null, erro: 'O banco não respondeu o que era esperado.' };
}

export async function montarFluxo(hojeDoNavegador: string): Promise<FluxoMontado> {
  const [fl, pagar, receber, previsoes, fixas, cartoes, lancamentos, faturas, fo] = await Promise.all([
    lerFluxoDoBanco(), lerTitulosDoBanco(), lerReceberDoBanco(), lerPrevisoesDoBanco(), lerContasFixasDoBanco(), lerCartoes(), lerLancamentosDoCartao(), lerTitulosDasFaturas(), lerFolhaDoBanco(),
  ]);
  const naoLidos: string[] = [];
  const falhou = (o: string, erro: string) => naoLidos.push(`${o} (${erro})`);
  const fluxo = fl.fluxo;
  if (!fluxo) falhou('os saldos, as vendas e os empenhos', fl.erro);
  const hoje = fluxo?.hoje || hojeDoNavegador;
  const titulos: Titulo[] | null = pagar.lidos ? pagar.lidos.titulos : null;
  if (!titulos) falhou('as contas a pagar', pagar.erro);
  const contas = receber.lido ? receber.lido.titulos : null;
  if (!contas) falhou('as contas a receber', receber.erro);
  const prazos: PrazoDoCliente[] = receber.lido?.prazos || [];
  if (!previsoes.lidas) falhou('a previsão dos pedidos sem nota', previsoes.erro);
  else if (previsoes.avisoDoCartao) falhou('o que foi pago no cartão (a previsão dos pedidos pode contar a mesma compra duas vezes)', previsoes.avisoDoCartao);
  if (!fixas.lidas) falhou('as contas fixas', fixas.erro);
  const erroDoCartao = cartoes.erro || lancamentos.erro || faturas.erro;
  if (erroDoCartao) falhou('os cartões', erroDoCartao);

  const movimentos: Movimento[] = [];
  if (titulos) movimentos.push(...movimentosDoPagar(titulos, hoje));
  if (contas) movimentos.push(...movimentosDoReceber(contas, hoje));
  if (previsoes.lidas) movimentos.push(...movimentosDasCompras(previsoes.lidas.previsoes, hoje));
  if (!erroDoCartao) movimentos.push(...movimentosDosCartoes(lancamentos.lancamentos, cartoes.cartoes, faturas.titulos, hoje));
  // as contas fixas precisam saber o que já virou título e o que já está nas faturas
  if (fixas.lidas && titulos && !erroDoCartao) {
    movimentos.push(...movimentosDasContasFixas(fixas.lidas.contas, titulos, lancamentos.lancamentos, cartoes.cartoes, faturas.titulos, hoje, horizonte(hoje)));
  } else if (fixas.lidas) falhou('as contas fixas dos próximos meses', 'dependem das contas a pagar e dos cartões');
  if (fluxo) {
    const prazo = fluxo.prazoPadrao ?? PRAZO_PADRAO_DE_PARTIDA;
    movimentos.push(...movimentosDaLicitacao(fluxo.notas_licitacao, prazo, hoje));
    movimentos.push(...movimentosDasVendas(fluxo.ops, divisorPorBaseDeLote(fluxo.ops), prazos, prazo, hoje));
    movimentos.push(...movimentosDosEmpenhos(fluxo.empenhos, prazo, hoje));
  }
  if (fo.erro) falhou('a folha', fo.erro);
  movimentos.push(...movimentosDaFolha(fo.folha));
  return { hoje, movimentos, fluxo, contasAReceber: contas || [], naoLidos, semEssencial: !titulos || !contas, folha: fo.folha };
}

export async function gravarSaldo(g: { conta_id: string; dia: string; saldo: string; observacao: string }, usuario: UsuarioLogado): Promise<{ erro: string }> {
  const { data, error } = await supabase.rpc('financeiro_fluxo_gravar', { p: { acao: 'saldo', ...g } });
  if (error) return { erro: explicarErroDoBanco(error) };
  if (!(data as { ok?: boolean } | null)?.ok) return { erro: 'O banco não confirmou a gravação do saldo.' };
  logChange({ module: 'financeiro', entityType: 'financeiro_fluxo_saldos', entityId: g.conta_id, changeType: 'CREATE', newRow: g, user: usuario });
  return { erro: '' };
}

export async function gravarFolha(g: { dia_util: string; encargos_pct: string }, usuario: UsuarioLogado): Promise<{ erro: string }> {
  const { data, error } = await supabase.rpc('financeiro_folha_gravar', { p: g });
  if (error) return { erro: explicarErroDoBanco(error) };
  if (!(data as { ok?: boolean } | null)?.ok) return { erro: 'O banco não confirmou a folha.' };
  logChange({ module: 'financeiro', entityType: 'financeiro_fluxo_config', entityId: 'folha', changeType: 'UPDATE', newRow: g, user: usuario });
  return { erro: '' };
}

export async function gravarPrazoPadrao(dias: string, usuario: UsuarioLogado): Promise<{ erro: string }> {
  const { data, error } = await supabase.rpc('financeiro_fluxo_gravar', { p: { acao: 'prazo', dias } });
  if (error) return { erro: explicarErroDoBanco(error) };
  if (!(data as { ok?: boolean } | null)?.ok) return { erro: 'O banco não confirmou o prazo.' };
  logChange({ module: 'financeiro', entityType: 'financeiro_fluxo_config', entityId: 'prazo', changeType: 'UPDATE', newRow: { dias }, user: usuario });
  return { erro: '' };
}
