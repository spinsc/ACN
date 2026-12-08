// As regras PURAS da ligação entre o fornecedor de uma nota de entrada e o cadastro de fornecedores do Compras (03/12/2026, fatia E2 de `MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md`).
// Escolha do plano (2.4): dos 66 cadastros só 1 tinha CNPJ, então criar "pelo CNPJ" duplicaria quase todos. A tela SUGERE (cadastro com o mesmo CNPJ; cadastros de nome parecido) e a PESSOA
// confirma, fornecedor por fornecedor; o sistema nunca liga sozinho, nem por CNPJ nem por nome. Só se nenhum cadastro serve é que se cria um novo, com os dados da nota.
// Sem importar nada do projeto (roda direto no Node nos testes): os poucos ajudantes de texto são repetidos de propósito.
// A gravação é só pela função do banco `fiscal_entrada_fornecedor_ligar` (supabase/sql/fiscal_entradas_e2.sql); a leitura e a chamada, em FiscalEntradaFornecedorDados.ts.

const soDigitos = (s: unknown): string => String(s ?? '').replace(/\D/g, '');
const semAcento = (s: unknown): string => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export type CadastroDeFornecedor = { id: string; nome: string; razao_social: string | null; cnpj_cpf: string | null; ativo: boolean };
/** O que a lista de notas guardadas tem de cada nota para agrupar por fornecedor. */
export type NotaDoEmitente = { chave: string; emitente_cnpj: string; emitente_nome: string | null; emitente_uf: string | null; emissao_dia: string | null; fornecedor_id: string | null };

export function formatarCnpjOuCpf(v: unknown): string {
  const d = soDigitos(v);
  if (d.length === 14) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
  if (d.length === 11) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
  return d;
}

// ═══ Comparar nomes ═════════════════════════════════════════════════════════════════════════
/** Palavras que não distinguem uma empresa da outra (tipo de sociedade e ligações). "comercio" e "industria" ficam de fora porque quase todo nome as traz. */
const SEM_PESO = new Set(['ltda', 'me', 'epp', 'eireli', 'sa', 's', 'a', 'ss', 'cia', 'e', 'de', 'do', 'da', 'dos', 'das', 'ind', 'com', 'comercio', 'comercial', 'industria', 'industrial', 'mei']);

/** As palavras que contam num nome de empresa: sem acento, sem pontuação, sem tipo de sociedade. */
export function palavrasDoNome(nome: unknown): string[] {
  return semAcento(nome).replace(/&/g, ' e ').replace(/[^a-z0-9]+/g, ' ').split(' ').filter(p => p && !SEM_PESO.has(p) && (p.length > 1 || /\d/.test(p)));
}

/** De 0 a 1: quanto dois nomes de empresa se parecem. 1 = as mesmas palavras; 0,85 = todas as palavras de um estão no outro; abaixo disso, a fração em comum. Nada em comum = 0. */
export function semelhancaDeNomes(a: unknown, b: unknown): number {
  const pa = [...new Set(palavrasDoNome(a))], pb = [...new Set(palavrasDoNome(b))];
  if (!pa.length || !pb.length) return 0;
  const sb = new Set(pb);
  const comum = pa.filter(p => sb.has(p)).length;
  if (!comum) return 0;
  if (pa.length === pb.length && comum === pa.length) return 1;
  const menor = pa.length <= pb.length ? pa : pb;
  if (comum === menor.length && menor.join('').length >= 4) return 0.85;
  return comum / new Set([...pa, ...pb]).size;
}

// ═══ Sugerir o cadastro ═════════════════════════════════════════════════════════════════════
export type Sugestao = {
  fornecedor: CadastroDeFornecedor;
  /** `cnpj` = o cadastro já tem este CNPJ; `nome` = o nome é parecido */
  motivo: 'cnpj' | 'nome';
  pontos: number;
  /** o motivo de NÃO se poder ligar a este cadastro, ou null */
  impedimento: string | null;
};

/** Por que a nota daquele CNPJ não pode ser ligada a este cadastro (a mesma regra do banco: LF011, LF012), ou null. */
export function impedimentoDeLigar(cnpj: string, f: CadastroDeFornecedor): string | null {
  if (!f.ativo) return 'o cadastro está inativo (reative-o na aba Fornecedores do Compras)';
  const doc = soDigitos(f.cnpj_cpf);
  if (doc && doc !== soDigitos(cnpj)) return `o cadastro já tem outro CNPJ/CPF (${formatarCnpjOuCpf(doc)})`;
  return null;
}

/**
 * As sugestões para o fornecedor de uma nota: primeiro o cadastro que JÁ TEM este CNPJ (mesmo inativo: a tela diz o impedimento); depois os cadastros ativos SEM CNPJ de nome parecido
 * (razão social e nome, sem acento). Cadastro que já tem OUTRO CNPJ nunca é sugerido por nome: é outra empresa.
 */
export function sugestoesParaEmitente(emitente: { cnpj: string; nome: string | null }, fornecedores: CadastroDeFornecedor[], opcoes: { limite?: number; minimo?: number } = {}): Sugestao[] {
  const limite = opcoes.limite ?? 5, minimo = opcoes.minimo ?? 0.5;
  const cnpj = soDigitos(emitente.cnpj);
  const saida: Sugestao[] = [];
  const doMesmoCnpj = fornecedores.find(f => soDigitos(f.cnpj_cpf) === cnpj && cnpj !== '');
  if (doMesmoCnpj) saida.push({ fornecedor: doMesmoCnpj, motivo: 'cnpj', pontos: 1, impedimento: impedimentoDeLigar(cnpj, doMesmoCnpj) });
  const porNome: Sugestao[] = [];
  for (const f of fornecedores) {
    if (doMesmoCnpj && f.id === doMesmoCnpj.id) continue;
    if (!f.ativo || soDigitos(f.cnpj_cpf)) continue;
    const pontos = Math.max(semelhancaDeNomes(emitente.nome, f.nome), semelhancaDeNomes(emitente.nome, f.razao_social));
    if (pontos >= minimo) porNome.push({ fornecedor: f, motivo: 'nome', pontos, impedimento: null });
  }
  porNome.sort((x, y) => y.pontos - x.pontos || x.fornecedor.nome.localeCompare(y.fornecedor.nome, 'pt-BR'));
  return [...saida, ...porNome].slice(0, limite);
}

// ═══ Agrupar as notas por fornecedor ═════════════════════════════════════════════════════════
export type SituacaoDoEmitente = 'ligado' | 'parcial' | 'sem_ligacao';
export type EmitenteAgrupado = {
  cnpj: string; nome: string; uf: string; notas: number; ligadas: number; fornecedorIds: string[]; ultimaEmissao: string; situacao: SituacaoDoEmitente;
};

/** Uma linha por CNPJ de fornecedor. O nome é o da nota MAIS RECENTE; `parcial` = algumas notas ligadas e outras não (ou ligadas a cadastros diferentes). */
export function agruparEmitentes(notas: NotaDoEmitente[]): EmitenteAgrupado[] {
  const mapa = new Map<string, { n: NotaDoEmitente[] }>();
  for (const n of notas) {
    const c = soDigitos(n.emitente_cnpj); if (!c) continue;
    const g = mapa.get(c) || { n: [] }; g.n.push(n); mapa.set(c, g);
  }
  const lista: EmitenteAgrupado[] = [];
  for (const [cnpj, g] of mapa) {
    const maisRecente = [...g.n].sort((a, b) => String(b.emissao_dia || '').localeCompare(String(a.emissao_dia || '')))[0];
    const ids = [...new Set(g.n.map(n => n.fornecedor_id).filter((x): x is string => !!x))];
    const ligadas = g.n.filter(n => n.fornecedor_id).length;
    const situacao: SituacaoDoEmitente = ligadas === 0 ? 'sem_ligacao' : (ligadas === g.n.length && ids.length === 1 ? 'ligado' : 'parcial');
    lista.push({ cnpj, nome: String(maisRecente.emitente_nome || '').trim(), uf: String(maisRecente.emitente_uf || ''), notas: g.n.length, ligadas, fornecedorIds: ids, ultimaEmissao: String(maisRecente.emissao_dia || ''), situacao });
  }
  return ordenarEmitentes(lista);
}

const PESO_DA_SITUACAO: Record<SituacaoDoEmitente, number> = { sem_ligacao: 0, parcial: 1, ligado: 2 };
/** O que pede ação vem primeiro; dentro de cada grupo, quem tem mais notas, depois o nome. */
export function ordenarEmitentes(lista: EmitenteAgrupado[]): EmitenteAgrupado[] {
  return [...lista].sort((a, b) => PESO_DA_SITUACAO[a.situacao] - PESO_DA_SITUACAO[b.situacao] || b.notas - a.notas || a.nome.localeCompare(b.nome, 'pt-BR') || a.cnpj.localeCompare(b.cnpj));
}

export type FiltroDeEmitentes = { busca: string; situacao: 'todos' | SituacaoDoEmitente };
export const FILTRO_VAZIO_DE_EMITENTES: FiltroDeEmitentes = { busca: '', situacao: 'todos' };
export function filtrarEmitentes(lista: EmitenteAgrupado[], f: FiltroDeEmitentes, nomeDoCadastro: (id: string) => string = () => ''): EmitenteAgrupado[] {
  const busca = semAcento(f.busca).trim(); const digitos = soDigitos(f.busca);
  return lista.filter(e => {
    if (f.situacao !== 'todos' && e.situacao !== f.situacao) return false;
    if (!busca) return true;
    if (digitos && e.cnpj.includes(digitos)) return true;
    return semAcento(e.nome).includes(busca) || e.fornecedorIds.some(id => semAcento(nomeDoCadastro(id)).includes(busca));
  });
}

/** Os números do alto da aba: quantos fornecedores aparecem nas notas, quantos estão ligados, e quanto do cadastro sem CNPJ a entrada já resolveu. */
export function resumoDosEmitentes(lista: EmitenteAgrupado[], fornecedores: CadastroDeFornecedor[]) {
  const semCnpj = fornecedores.filter(f => !soDigitos(f.cnpj_cpf));
  const ligados = new Set(lista.flatMap(e => e.fornecedorIds));
  return {
    emitentes: lista.length,
    semLigacao: lista.filter(e => e.situacao === 'sem_ligacao').length,
    parciais: lista.filter(e => e.situacao === 'parcial').length,
    ligados: lista.filter(e => e.situacao === 'ligado').length,
    cadastrosSemCnpj: semCnpj.length,
    /** cadastros que o sistema já sabe o CNPJ por causa de uma nota ligada */
    cadastrosResolvidos: [...ligados].length,
    totalDeCadastros: fornecedores.length,
  };
}

// ═══ Ligar de uma vez os de CNPJ igual (pedido do Matheus em 08/12/2026) ═════════════════════
export type ParPeloCnpj = { emitente: EmitenteAgrupado; fornecedor: CadastroDeFornecedor };

/**
 * Quem pode ser ligado em lote: o fornecedor ainda sem ligação (ou com notas novas soltas) cujo CNPJ JÁ ESTÁ num cadastro ativo do Compras. Nome parecido nunca entra aqui, e
 * o que está ligado em parte a OUTRO cadastro fica para a pessoa olhar um a um. Continua sendo a pessoa quem confirma, vendo a lista.
 */
export function ligaveisPeloCnpj(grupos: EmitenteAgrupado[], fornecedores: CadastroDeFornecedor[]): ParPeloCnpj[] {
  const saida: ParPeloCnpj[] = [];
  for (const emitente of grupos) {
    if (emitente.situacao === 'ligado') continue;
    const cnpj = soDigitos(emitente.cnpj);
    const mesmos = fornecedores.filter(f => soDigitos(f.cnpj_cpf) === cnpj && cnpj !== '');
    if (mesmos.length !== 1 || impedimentoDeLigar(cnpj, mesmos[0])) continue;
    if (emitente.fornecedorIds.some(id => id !== mesmos[0].id)) continue;
    saida.push({ emitente, fornecedor: mesmos[0] });
  }
  return saida;
}

// ═══ Criar um cadastro novo com os dados da nota ═════════════════════════════════════════════
export type DadosDoEmitenteNaNota = {
  emitCnpj: string; emitNome: string; emitFantasia?: string; emitUf?: string;
  emitEnd?: { logradouro?: string; numero?: string; complemento?: string; bairro?: string; cidade?: string; cep?: string; fone?: string };
};
export type FornecedorNovo = { nome: string; razao_social: string; telefone: string; cep: string; logradouro: string; numero: string; complemento: string; bairro: string; cidade: string; uf: string };

const enxuto = (s: unknown, max: number): string => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
function telefoneDaNota(fone: unknown): string {
  let d = soDigitos(fone); if (d.length > 11 && d.startsWith('55')) d = d.slice(2);
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  if (d.length === 11 && d[2] === '9') return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  return '';   // número que não é de telefone completo não vira cadastro errado: fica em branco
}
const cepDaNota = (cep: unknown): string => { const d = soDigitos(cep); return d.length === 8 ? `${d.slice(0, 5)}-${d.slice(5)}` : ''; };

/** O que a nota diz do fornecedor, no formato do cadastro. O nome de trabalho é o nome fantasia quando existe e a razão social quando não; a razão social vai junto. */
export function fornecedorNovoDaNota(n: DadosDoEmitenteNaNota): FornecedorNovo {
  const razao = enxuto(n.emitNome, 200), fantasia = enxuto(n.emitFantasia, 200);
  const e = n.emitEnd || {};
  const uf = enxuto(n.emitUf, 10).toUpperCase();   // não corta em 2: "XYZ" cortado viraria "XY", que parece uma UF
  return {
    nome: fantasia || razao, razao_social: razao, telefone: telefoneDaNota(e.fone), cep: cepDaNota(e.cep),
    logradouro: enxuto(e.logradouro, 200), numero: enxuto(e.numero, 30), complemento: enxuto(e.complemento, 100), bairro: enxuto(e.bairro, 100), cidade: enxuto(e.cidade, 100),
    uf: /^[A-Z]{2}$/.test(uf) ? uf : '',
  };
}

/** A frase de por que não se pode criar o cadastro novo, ou null (o banco confere de novo). */
export function erroDoFornecedorNovo(f: FornecedorNovo, fornecedores: CadastroDeFornecedor[], cnpj: string): string | null {
  if (!f.nome.trim()) return 'Informe o nome do fornecedor.';
  const chave = semAcento(f.nome).replace(/\s+/g, ' ').trim();
  const igual = fornecedores.find(x => semAcento(x.nome).replace(/\s+/g, ' ').trim() === chave);
  if (igual) return `Já existe um fornecedor chamado "${igual.nome}". Ligue a esse cadastro (o CNPJ é gravado nele) em vez de criar outro.`;
  const dono = fornecedores.find(x => soDigitos(x.cnpj_cpf) === soDigitos(cnpj) && soDigitos(cnpj));
  if (dono) return `Esse CNPJ já está no cadastro "${dono.nome}". Ligue a ele em vez de criar outro.`;
  return null;
}

// ═══ A pergunta antes de gravar e a frase do banco ═════════════════════════════════════════════
export type Escolha = { tipo: 'existente'; fornecedor: CadastroDeFornecedor } | { tipo: 'novo'; dados: FornecedorNovo };

/** As linhas da pergunta de confirmação: diz EXATAMENTE o que vai ser gravado e em quantas notas. */
export function linhasDaConfirmacao(emitente: { cnpj: string; nome: string; notas: number; ligadas: number }, escolha: Escolha): string[] {
  const doc = formatarCnpjOuCpf(emitente.cnpj);
  const aLigar = emitente.notas - emitente.ligadas;
  const notas = `${aLigar} nota(s) de ${emitente.nome || doc} que ainda não têm fornecedor ficam ligadas`;
  if (escolha.tipo === 'novo') return [`Vai ser criado o cadastro de fornecedor "${escolha.dados.nome}" com o CNPJ ${doc} e os dados que vêm na nota (razão social, endereço e telefone).`, `${notas} a ele.`];
  const f = escolha.fornecedor;
  const linhas: string[] = [];
  if (!soDigitos(f.cnpj_cpf)) linhas.push(`O cadastro "${f.nome}" não tem CNPJ: vai ser gravado nele o ${doc}.`);
  else linhas.push(`O cadastro "${f.nome}" já tem o CNPJ ${doc}: nada muda nele.`);
  linhas.push(`${notas} ao cadastro "${f.nome}".`);
  return linhas;
}

/** A frase do erro `LFnnn` que a função do banco devolve (sem o código), ou null se o erro é de outro tipo. */
export function fraseDoErroDeLigacao(erro: { message?: string } | string | null | undefined): string | null {
  const msg = typeof erro === 'string' ? erro : String(erro?.message ?? '');
  const m = /(?:^|\s)LF\d{3}:\s*([\s\S]+)$/.exec(msg);
  return m ? m[1].trim() : null;
}
