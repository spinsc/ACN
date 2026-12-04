// Contas bancárias: leitura e gravação (04/12/2026). Só quem tem a aba Financeiro lê e grava (política do banco); nada se apaga, a conta se desativa.
// Leitura recusada devolve `erro`, nunca "nenhuma conta"; a gravação confere a linha devolvida (o banco responde "ok, 0 linhas" a uma alteração negada).
import { bancoFinanceiro as supabase } from './banco';
import { logChange } from './AuditSystem';
import { explicarErroDoBanco } from './ErroDoBanco';
import { CODIGOS_DE_EMPRESA } from './Empresas';
import { contaParaGravar, erroDaConta } from './ContasBancarias';
import type { ContaBancaria, FormDaConta } from './ContasBancarias';
import type { UsuarioLogado } from './UsuarioLogado';

const COLUNAS = 'id, empresa, apelido, banco_codigo, banco_nome, agencia, conta, tipo, chave_pix, observacao, ativo';

export async function lerContasBancarias(): Promise<{ contas: ContaBancaria[]; erro: string | null }> {
  const { data, error } = await supabase.from('contas_bancarias').select(COLUNAS).order('apelido');
  if (error) return { contas: [], erro: explicarErroDoBanco(error) };
  return { contas: (data || []) as ContaBancaria[], erro: null };
}

const fraseDoErro = (error: { code?: string; message?: string } | null): string => {
  const txt = `${error?.code || ''} ${error?.message || ''}`;
  if (/contas_bancarias_apelido_key/.test(txt)) return 'Já existe uma conta com este nome. Escolha outro nome.';
  if (/contas_bancarias_conta_key/.test(txt)) return 'Esta conta (empresa, banco, agência e número) já está cadastrada.';
  return explicarErroDoBanco(error);
};

/** Cria (sem `id`) ou altera a conta. Confere as regras de novo antes de gravar e devolve a conta como ficou no banco. */
export async function salvarContaBancaria(form: FormDaConta, id: string | null, existentes: readonly ContaBancaria[], usuario: UsuarioLogado): Promise<{ conta: ContaBancaria | null; erro: string | null }> {
  const falta = erroDaConta(form, existentes, id, CODIGOS_DE_EMPRESA);
  if (falta) return { conta: null, erro: falta };
  const linha = contaParaGravar(form);
  const quem = usuario?.id || null;
  if (!id) {
    const { data, error } = await supabase.from('contas_bancarias').insert([{ ...linha, criado_por_id: quem, atualizado_por_id: quem }]).select(COLUNAS);
    if (error || !data?.length) return { conta: null, erro: 'Não foi possível cadastrar a conta: ' + (error ? fraseDoErro(error) : 'o banco não devolveu o registro.') };
    logChange({ module: 'financeiro', entityType: 'contas_bancarias', entityId: data[0].id, changeType: 'CREATE', newRow: data[0], user: usuario });
    return { conta: data[0] as ContaBancaria, erro: null };
  }
  const antes = existentes.find(c => c.id === id) || null;
  const { data, error } = await supabase.from('contas_bancarias').update({ ...linha, atualizado_por_id: quem, atualizado_em: new Date().toISOString() }).eq('id', id).select(COLUNAS);
  if (error || !data?.length) return { conta: null, erro: 'Não foi possível salvar a conta: ' + (error ? fraseDoErro(error) : 'nada foi alterado (a conta não existe mais ou você não tem a aba Financeiro).') };
  logChange({ module: 'financeiro', entityType: 'contas_bancarias', entityId: id, changeType: 'UPDATE', oldRow: antes || undefined, newRow: data[0], user: usuario });
  return { conta: data[0] as ContaBancaria, erro: null };
}

/** Desativa ou reativa (nada se apaga: o extrato já importado continua apontando para a conta). */
export async function mudarAtivoDaConta(conta: ContaBancaria, ativo: boolean, usuario: UsuarioLogado): Promise<{ conta: ContaBancaria | null; erro: string | null }> {
  const { data, error } = await supabase.from('contas_bancarias').update({ ativo, atualizado_por_id: usuario?.id || null, atualizado_em: new Date().toISOString() }).eq('id', conta.id).select(COLUNAS);
  if (error || !data?.length) return { conta: null, erro: `Não foi possível ${ativo ? 'reativar' : 'desativar'} a conta: ` + (error ? fraseDoErro(error) : 'nada foi alterado.') };
  logChange({ module: 'financeiro', entityType: 'contas_bancarias', entityId: conta.id, changeType: 'UPDATE', field: 'ativo', oldRow: { ativo: conta.ativo }, newRow: { ativo }, user: usuario });
  return { conta: data[0] as ContaBancaria, erro: null };
}
