// Contas bancárias da ACN e da DETECH (04/12/2026, regra "Uma operação, dois CNPJ"): cada conta é de UM CNPJ, e o extrato, a conciliação e (no futuro) o borderô
// herdam a empresa da conta: ninguém digita a empresa de um lançamento do banco. Nada se apaga: a conta se desativa.
// Regras puras, sem import em tempo de execução (o teste roda direto no Node: ferramentas/teste_fiscal/teste_contas_bancarias.mjs). A lista de códigos de empresa
// vem de quem chama (`CODIGOS_DE_EMPRESA`, de Empresas.ts), para este arquivo não criar mais uma lista de empresas.
// O banco repete o que importa: empresa obrigatória e válida, apelido único, a mesma conta (empresa + banco + agência + conta) uma vez só (supabase/sql/dois_cnpj_documentos.sql).

export type ContaBancaria = {
  id: string; empresa: string; apelido: string; banco_codigo: string | null; banco_nome: string; agencia: string | null; conta: string | null;
  tipo: string; chave_pix: string | null; observacao: string | null; ativo: boolean;
};
export type FormDaConta = { empresa: string; apelido: string; banco_codigo: string; banco_nome: string; agencia: string; conta: string; tipo: string; chave_pix: string; observacao: string };

export const TIPOS_DE_CONTA: readonly { id: string; rotulo: string }[] = [
  { id: 'corrente', rotulo: 'Conta corrente' },
  { id: 'poupanca', rotulo: 'Poupança' },
  { id: 'aplicacao', rotulo: 'Aplicação' },
  { id: 'caixa', rotulo: 'Caixa (dinheiro)' },
  { id: 'outra', rotulo: 'Outra' },
];
const TIPOS_VALIDOS = TIPOS_DE_CONTA.map(t => t.id);
export const rotuloDoTipoDeConta = (tipo: unknown): string => TIPOS_DE_CONTA.find(t => t.id === tipo)?.rotulo || String(tipo ?? '');

const t = (v: unknown): string => String(v ?? '').trim();
const semAcento = (v: unknown): string => t(v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const formVazioDaConta = (): FormDaConta => ({ empresa: '', apelido: '', banco_codigo: '', banco_nome: '', agencia: '', conta: '', tipo: 'corrente', chave_pix: '', observacao: '' });
export const formDaConta = (c: ContaBancaria): FormDaConta => ({
  empresa: t(c.empresa), apelido: t(c.apelido), banco_codigo: t(c.banco_codigo), banco_nome: t(c.banco_nome), agencia: t(c.agencia), conta: t(c.conta),
  tipo: TIPOS_VALIDOS.includes(c.tipo) ? c.tipo : 'outra', chave_pix: t(c.chave_pix), observacao: t(c.observacao),
});

/** A chave que o banco usa para dizer "é a mesma conta": empresa + banco (o código, ou o nome quando não há código) + agência + conta. */
export function chaveDaConta(c: { empresa?: unknown; banco_codigo?: unknown; banco_nome?: unknown; agencia?: unknown; conta?: unknown }): string {
  return [t(c.empresa), t(c.banco_codigo) || t(c.banco_nome).toLowerCase(), t(c.agencia), t(c.conta)].join('|');
}

/** O que falta ou está errado no formulário (null = pode gravar). `idAtual` = a conta em edição (não conta como repetida). O banco confere de novo. */
export function erroDaConta(form: FormDaConta, existentes: readonly ContaBancaria[], idAtual: string | null, codigosDeEmpresa: readonly string[]): string | null {
  if (!codigosDeEmpresa.includes(form.empresa)) return 'Escolha a empresa dona da conta: ACN ou DETECH.';
  if (t(form.apelido).length < 2) return 'Dê um nome para a conta (ex.: "BB DETECH corrente"): é como ela aparece na conciliação.';
  if (!t(form.banco_nome)) return 'Informe o banco (no caixa em dinheiro, escreva "Caixa").';
  if (t(form.banco_codigo) && !/^\d{3}$/.test(t(form.banco_codigo))) return 'O código do banco tem 3 números (ex.: 001, 237, 341). Deixe em branco se não souber.';
  if (!TIPOS_VALIDOS.includes(form.tipo)) return 'Escolha o tipo da conta.';
  const outras = existentes.filter(c => c.id !== idAtual);
  if (outras.some(c => semAcento(c.apelido) === semAcento(form.apelido))) return 'Já existe uma conta com este nome. Escolha outro nome.';
  const repetida = outras.find(c => chaveDaConta(c) === chaveDaConta(form));
  if (repetida) return `Esta conta já está cadastrada como "${repetida.apelido}"${repetida.ativo ? '' : ' (desativada: reative em vez de cadastrar de novo)'}.`;
  return null;
}

/** O formulário como vai ao banco: texto aparado e vazio vira nulo. */
export function contaParaGravar(form: FormDaConta): Omit<ContaBancaria, 'id' | 'ativo'> {
  const ouNulo = (v: string): string | null => t(v) || null;
  return {
    empresa: t(form.empresa), apelido: t(form.apelido), banco_codigo: ouNulo(form.banco_codigo), banco_nome: t(form.banco_nome), agencia: ouNulo(form.agencia), conta: ouNulo(form.conta),
    tipo: form.tipo, chave_pix: ouNulo(form.chave_pix), observacao: ouNulo(form.observacao),
  };
}

/** "BB DETECH corrente · DETECH · Banco do Brasil · ag. 1234 · conta 56789-0": a conta por extenso, para a lista e para a escolha na conciliação. */
export function rotuloDaConta(c: Pick<ContaBancaria, 'apelido' | 'empresa' | 'banco_nome' | 'agencia' | 'conta'>): string {
  const banco = t(c.banco_nome) && semAcento(c.banco_nome) !== semAcento(c.apelido) ? t(c.banco_nome) : '';
  return [t(c.apelido), t(c.empresa), banco, t(c.agencia) ? `ag. ${t(c.agencia)}` : '', t(c.conta) ? `conta ${t(c.conta)}` : ''].filter(Boolean).join(' · ');
}

/** Ativas primeiro; dentro de cada grupo, por empresa e por nome. */
export function ordenarContas<T extends Pick<ContaBancaria, 'apelido' | 'empresa' | 'ativo'>>(lista: readonly T[]): T[] {
  return [...lista].sort((a, b) => (a.ativo === b.ativo ? 0 : a.ativo ? -1 : 1) || t(a.empresa).localeCompare(t(b.empresa)) || semAcento(a.apelido).localeCompare(semAcento(b.apelido)));
}

/** As contas que a conciliação oferece para importar um extrato: só as ativas. */
export const contasParaImportar = <T extends Pick<ContaBancaria, 'apelido' | 'empresa' | 'ativo'>>(lista: readonly T[]): T[] => ordenarContas(lista.filter(c => c.ativo));

/**
 * A conta cadastrada que o arquivo do extrato parece ser, pelo número que o OFX traz (ACCTID): compara só os dígitos com os da conta cadastrada.
 * Só devolve quando UMA conta ativa bate; duas ou nenhuma = `null` (a pessoa escolhe: nunca se chuta a conta, que diz a empresa).
 */
export function contaDoArquivo<T extends Pick<ContaBancaria, 'conta' | 'ativo'>>(numeroNoArquivo: unknown, lista: readonly T[]): T | null {
  const d = (v: unknown): string => String(v ?? '').replace(/\D/g, '').replace(/^0+/, '');
  const alvo = d(numeroNoArquivo);
  if (alvo.length < 4) return null;
  const batem = lista.filter(c => c.ativo && d(c.conta).length >= 4 && (d(c.conta) === alvo || alvo.endsWith(d(c.conta)) || d(c.conta).endsWith(alvo)));
  return batem.length === 1 ? batem[0] : null;
}
