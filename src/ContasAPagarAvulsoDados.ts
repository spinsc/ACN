// Leitura e gravação da conta lançada à mão e da conta fixa (P3b das contas a pagar, 11/12/2026; regras em ContasAPagarAvulso.ts, banco em supabase/sql/financeiro_titulos_p3b.sql).
// Só pelas funções do banco: `financeiro_titulo_avulso_gravar` (lançar, com parcelas, e editar) e `financeiro_conta_fixa_gravar` (criar, editar, desativar, reativar),
// tudo ou nada e conferindo o carimbo. O boleto (anexo, opcional) sobe ANTES da gravação para a pasta privada contas-a-pagar/avulsos/; se o banco recusar, o arquivo fica
// solto no armazenamento, sem ligação. Leitura recusada devolve `erro`, nunca "nenhuma conta".
import { bancoFinanceiro as supabase } from './banco';
import { explicarErroDoBanco } from './ErroDoBanco';
import { logChange } from './AuditSystem';
import { enviarArquivoPrivado } from './ArquivoPrivado';
import { nomeSeguroDeArquivo } from './FormatosArquivo';
import { explicarErroDeEnvio } from './ErroDeArquivo';
import { lerFornecedores, type FornecedorCompras } from './ComprasFornecedores';
import { lerContasFixas, lerContasNoCentro, traduzirErroDaConta, type ContaNoCentro, type ContasFixasLidas } from './ContasAPagarAvulso';
import type { UsuarioLogado } from './UsuarioLogado';

export type CentroParaEscolher = {
  id: string; codigo: string; nome: string; parent_id: string | null; ativo: boolean | null; recebe_lancamento: boolean; vigencia_inicio: string | null; vigencia_fim: string | null; empresa: string | null;
};
export type CategoriaDaDespesa = { id: string; nome: string; ativo: boolean | null };
export type ApoioDaConta = { centros: CentroParaEscolher[]; categorias: CategoriaDaDespesa[]; fornecedores: FornecedorCompras[]; erro: string };

/** Os centros de custo, as categorias e os fornecedores do Compras, para o formulário. Leitura recusada devolve `erro` (a janela não deixa gravar sem os centros). */
export async function lerApoioDaConta(): Promise<ApoioDaConta> {
  const [c, k, f] = await Promise.all([
    supabase.from('centros_custo').select('id,codigo,nome,parent_id,ativo,recebe_lancamento,vigencia_inicio,vigencia_fim,empresa').order('codigo'),
    supabase.from('centro_custo_categorias').select('id,nome,ativo').order('ordem').order('nome'),
    lerFornecedores(),
  ]);
  if (c.error) return { centros: [], categorias: [], fornecedores: [], erro: 'Não foi possível ler os centros de custo: ' + explicarErroDoBanco(c.error) };
  if (k.error) return { centros: [], categorias: [], fornecedores: [], erro: 'Não foi possível ler as categorias: ' + explicarErroDoBanco(k.error) };
  // o fornecedor é só ajuda para preencher o credor: se a leitura falhar, o formulário segue com o nome digitado
  return { centros: (c.data || []) as CentroParaEscolher[], categorias: (k.data || []) as CategoriaDaDespesa[], fornecedores: f.erro ? [] : f.lista.filter(x => x.ativo), erro: '' };
}

export async function enviarAnexoDaConta(arquivo: File): Promise<{ valor: string | null; erro: string }> {
  const caminho = `contas-a-pagar/avulsos/${globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : Date.now().toString(36)}/${Date.now()}-${nomeSeguroDeArquivo(arquivo.name)}`;
  const r = await enviarArquivoPrivado(caminho, arquivo, arquivo.type || undefined);
  if (r.erro || !r.valor) return { valor: null, erro: `Não foi possível enviar o arquivo: ${explicarErroDeEnvio(r.erro, arquivo)}` };
  return { valor: r.valor, erro: '' };
}

export type ResultadoDaConta = { ok: true; numeros: string[] } | { ok: false; erro: string; reler: boolean };

/** Lança (com parcelas) ou edita a conta: só pela função do banco. */
export async function gravarConta(payload: Record<string, unknown>, usuario: UsuarioLogado): Promise<ResultadoDaConta> {
  const { data, error } = await supabase.rpc('financeiro_titulo_avulso_gravar', { p: JSON.parse(JSON.stringify(payload)) });
  if (error) { const t = traduzirErroDaConta(error.code, error.message); return { ok: false, erro: t.texto, reler: t.reler }; }
  const d = data as { ok?: unknown; ids?: unknown; numeros?: unknown } | null;
  if (!d || d.ok !== true) return { ok: false, erro: 'O banco não confirmou. Leia a lista de novo para conferir.', reler: true };
  const numeros = Array.isArray(d.numeros) ? d.numeros.map(String) : [];
  const ids = Array.isArray(d.ids) ? d.ids.map(String) : [];
  logChange({ module: 'financeiro', entityType: 'financeiro_titulos', entityId: ids[0] || '', changeType: payload.acao === 'editar' ? 'UPDATE' : 'INSERT', user: usuario,
    oldRow: null, newRow: { numeros, acao: payload.acao, descricao: payload.descricao, valor: payload.valor, vencimento: payload.vencimento, parcelas: payload.parcelas ?? null } });
  return { ok: true, numeros };
}

export async function lerContasFixasDoBanco(): Promise<{ lidas: ContasFixasLidas | null; erro: string }> {
  const { data, error } = await supabase.rpc('financeiro_contas_fixas_ler', {});
  if (error) return { lidas: null, erro: explicarErroDoBanco(error) };
  const lidas = lerContasFixas(data);
  return lidas ? { lidas, erro: '' } : { lidas: null, erro: 'O banco não respondeu o que era esperado.' };
}

export type ResultadoDaContaFixa = { ok: true; numero: string; gerados: number } | { ok: false; erro: string; reler: boolean };

/** Cria, edita, desativa ou reativa a conta fixa: só pela função do banco (que gera o título do mês quando cabe). */
export async function gravarContaFixa(payload: Record<string, unknown>, usuario: UsuarioLogado): Promise<ResultadoDaContaFixa> {
  const { data, error } = await supabase.rpc('financeiro_conta_fixa_gravar', { p: JSON.parse(JSON.stringify(payload)) });
  if (error) { const t = traduzirErroDaConta(error.code, error.message); return { ok: false, erro: t.texto, reler: t.reler }; }
  const d = data as { ok?: unknown; id?: unknown; numero?: unknown; gerados?: unknown } | null;
  if (!d || d.ok !== true) return { ok: false, erro: 'O banco não confirmou. Leia a lista de novo para conferir.', reler: true };
  logChange({ module: 'financeiro', entityType: 'financeiro_contas_fixas', entityId: String(d.id ?? ''), changeType: payload.acao === 'criar' ? 'INSERT' : 'UPDATE', user: usuario,
    oldRow: null, newRow: { numero: d.numero, acao: payload.acao, descricao: payload.descricao ?? null, valor: payload.valor ?? null, motivo: payload.motivo ?? null } });
  return { ok: true, numero: String(d.numero ?? ''), gerados: Number(d.gerados) || 0 };
}

/** As contas a pagar em aberto, por centro de custo (o comprometido do painel). Lança erro se a leitura falhar (quem chama avisa, como nas outras leituras do painel). */
export async function lerContasAPagarDosCentros(): Promise<ContaNoCentro[]> {
  const { data, error } = await supabase.rpc('centro_custo_contas_a_pagar', {});
  if (error) throw new Error('Não foi possível ler as contas a pagar dos centros: ' + explicarErroDoBanco(error));
  const lidas = lerContasNoCentro(data);
  if (!lidas) throw new Error('Não foi possível ler as contas a pagar dos centros: o banco não respondeu o que era esperado.');
  return lidas;
}
