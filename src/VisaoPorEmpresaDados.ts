// Leitura da visão por empresa. Se qualquer parte não vier, nada é montado: uma leitura recusada faria uma empresa parecer gastar ou faturar menos.
import { bancoFinanceiro as supabase, bancoGeral } from './banco';
import { lerTitulosDoBanco } from './ContasAPagarDados';
import { lerPerfisDasEmpresas } from './EmpresasDados';
import { hojeISO, diaISO } from './Interface';
import { lerTudo } from './LerPaginado';
import { lerCobrancasDaLocacao } from './LocacaoDados';
import { divisorPorBaseDeLote } from './OpLotes';
import { anexarValoresDasOps } from './OpValores';
import {
  abertoPorEmpresa, lancamentosDaLocacao, lancamentosDasDespesas, lancamentosDasOps, lancamentosDasOs, lancamentosDosTitulos, montarVisao,
  type Celula, type OpDaVisao, type OsDaVisao, type Visao,
} from './VisaoPorEmpresa';

export type VisaoLida = { visao: Visao; aberto: Celula };

/** O dia (no relógio daqui) de uma data que pode vir com hora ou só com o dia. */
const dia = (v: unknown): string | null => { const t = String(v ?? ''); return !t ? null : t.length === 10 ? t : diaISO(new Date(t)); };

export async function lerVisaoPorEmpresa(): Promise<{ lida?: VisaoLida; erro?: string }> {
  const falhou = (oQue: string, erro: string) => ({ erro: `${oQue}: ${erro}` });
  // todas as OPs, e não só as faturadas: a divisão do valor de um lote precisa de todas as unidades dele
  const opsR = await lerTudo(() => supabase.from('oples').select('id,opl,status_geral,tipo_projeto,fluxo_entrega,faturamento_empresa,data_emissao_nf,cliente_documento').order('id'));
  if (opsR.error) return falhou('não foi possível ler as ordens de produção', opsR.error.message);
  const comValor = await anexarValoresDasOps(opsR.data || []);
  if (comValor.erro) return falhou('não foi possível ler os valores das ordens de produção', comValor.erro);

  const osR = await lerTudo(() => bancoGeral.from('sac_ordens_servico').select('status,empresa,valor_total,data_faturamento,cpf_cnpj,cnpj_faturamento').not('data_faturamento', 'is', null).order('id'));
  if (osR.error) return falhou('não foi possível ler as ordens de serviço', osR.error.message);

  const titulos = await lerTitulosDoBanco();
  if (!titulos.lidos) return falhou('não foi possível ler as contas a pagar', titulos.erro);

  const despesasR = await lerTudo(() => supabase.from('centro_custo_despesas').select('valor,competencia,data,empresa,titulo_id,parcelado').order('id'));
  if (despesasR.error) return falhou('não foi possível ler as despesas dos centros de custo', despesasR.error.message);

  // o aluguel de rádios: o valor é o da conta a receber (o Financeiro pode ter corrigido); o mês é o que o rádio esteve alugado
  const alugueis = await lerTudo(() => supabase.from('financeiro_receber').select('id,empresa,valor,situacao,entre_empresas,emissao_dia').eq('origem', 'locacao').order('id'));
  if (alugueis.error) return falhou('não foi possível ler a locação de rádios', alugueis.error.message);
  const mesDaConta = new Map<string, string>();
  if ((alugueis.data || []).length) {
    const cobrancas = await lerCobrancasDaLocacao();
    if (cobrancas.erro) return falhou('não foi possível ler a locação de rádios', cobrancas.erro);
    cobrancas.cobrancas.forEach(c => mesDaConta.set(c.receber_id, c.competencia));
  }

  const perfis = await lerPerfisDasEmpresas();
  if (perfis.erro) return falhou('não foi possível ler o cadastro das empresas', perfis.erro);
  const cnpjs = new Set(perfis.perfis.map(p => String(p.cnpj ?? '').replace(/\D/g, '')).filter(c => c.length === 14));

  const ops = comValor.ops.map(o => ({ ...o, dia: dia(o.data_emissao_nf), cliente_doc: o.cliente_documento })) as unknown as OpDaVisao[];
  const os: OsDaVisao[] = (osR.data || []).map(o => ({ status: o.status, empresa: o.empresa, valor_total: o.valor_total, dia: dia(o.data_faturamento), cliente_doc: o.cnpj_faturamento || o.cpf_cnpj }));
  const lancamentos = [
    ...lancamentosDasOps(ops, divisorPorBaseDeLote(comValor.ops), cnpjs),
    ...lancamentosDasOs(os, cnpjs),
    ...lancamentosDaLocacao((alugueis.data || []).map(a => ({ ...a, competencia: mesDaConta.get(a.id) ?? null }))),
    ...lancamentosDosTitulos(titulos.lidos.titulos),
    ...lancamentosDasDespesas(despesasR.data || []),
  ];
  return { lida: { visao: montarVisao(lancamentos, hojeISO().slice(0, 7)), aberto: abertoPorEmpresa(titulos.lidos.titulos) } };
}
