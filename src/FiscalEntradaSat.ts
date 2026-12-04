// As regras PURAS da conferência das notas de entrada com a relação do SAT (04/12/2026, pedido do Matheus: ele exportou do SAT de Santa Catarina, na consulta "DFE", o Excel com
// todas as notas emitidas contra a ACN no mês). A relação é a lista OFICIAL do que existe na Fazenda; o sistema guarda os XMLs. Cruzando as duas pela chave de acesso a tela diz:
// qual nota está na Fazenda e ainda não tem XML guardado, qual foi cancelada lá e continua valendo aqui, e qual está guardada com valor diferente.
// A planilha NÃO substitui o XML (não traz itens, parcelas, natureza nem CFOP): por isso nada dela é gravado. É só conferência, feita neste computador.
// Sem importar nada do projeto (roda direto no Node nos testes): os poucos ajudantes de texto são repetidos de propósito.

const soDigitos = (s: unknown): string => String(s ?? '').replace(/\D/g, '');
const limpo = (s: unknown): string => String(s ?? '').replace(/\s+/g, ' ').trim();
const normalizar = (s: unknown): string => limpo(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
/** Centavos inteiros: comparar dinheiro em número quebrado erra no último centavo. */
const centavos = (v: number): number => Math.round(v * 100);
const dois = (n: number): string => String(n).padStart(2, '0');

/** O dígito verificador da chave de 44 dígitos (a mesma conta de `chaveDeNotaValida`, de FiscalEntrada.ts). */
function chaveValida(chave: string): boolean {
  if (!/^\d{44}$/.test(chave)) return false;
  let soma = 0, peso = 2;
  for (let i = 42; i >= 0; i--) { soma += Number(chave[i]) * peso; peso = peso === 9 ? 2 : peso + 1; }
  const r = soma % 11;
  return (r < 2 ? 0 : 11 - r) === Number(chave[43]);
}

// ═══ Ler a planilha ═════════════════════════════════════════════════════════════════════════
/** O dia de uma célula da planilha, como texto AAAA-MM-DD: número de série do Excel, "dd/mm/aa", "dd/mm/aaaa" ou "aaaa-mm-dd". O que não for dia volta vazio. */
export function diaDoSat(v: unknown): string {
  if (typeof v === 'number' && Number.isFinite(v)) {
    if (v < 20000 || v > 80000) return '';                     // fora de 1954 a 2119: não é data de nota
    const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 86400000);   // o dia 1 do Excel é 31/12/1899; conta em UTC, sem fuso
    return `${d.getUTCFullYear()}-${dois(d.getUTCMonth() + 1)}-${dois(d.getUTCDate())}`;
  }
  const t = limpo(v);
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  if (m) return diaQueExiste(Number(m[1]), Number(m[2]), Number(m[3]));
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})(?:\D|$)/.exec(t);
  if (m) return diaQueExiste(m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]), Number(m[2]), Number(m[1]));
  return '';
}
function diaQueExiste(ano: number, mes: number, dia: number): string {
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31 || ano < 2000 || ano > 2100) return '';
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  return d.getUTCMonth() === mes - 1 ? `${ano}-${dois(mes)}-${dois(dia)}` : '';   // 31/02 não existe
}

/** O valor de uma célula: número, "1,225.68" (como o SAT mostra), "1.225,68", "1225.68" ou "1225,68". Vazio ou ilegível = `null`, nunca zero. */
export function valorDoSat(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const t = limpo(v).replace(/^R\$\s*/i, '');
  if (!t) return null;
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) return Number(t.replace(/,/g, ''));               // milhar com vírgula, centavos com ponto
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) return Number(t.replace(/\./g, '').replace(',', '.'));   // milhar com ponto, centavos com vírgula
  if (/^-?\d+([.,]\d+)?$/.test(t)) return Number(t.replace(',', '.'));
  return null;
}

export type SituacaoNaFazenda = 'autorizada' | 'cancelada' | 'outra';
export type NotaDoSat = {
  chave: string; situacao: SituacaoNaFazenda; situacaoTexto: string; dia: string; emitCnpj: string; emitNome: string; emitUf: string; destCnpj: string;
  serie: string; numero: string; valor: number | null; manifestacao: string; modelo: string;
};

/** As colunas da planilha que a conferência usa (os nomes são os do arquivo que o SAT gera). Sem a da chave não há o que conferir. */
export const COLUNAS_DO_SAT = ['ChaveAcesso', 'Situacao', 'DataEmissao', 'CnpjDoEmitente', 'NomeEmitente', 'UfEmitente', 'CnpjDoDestinatario', 'SerieDocumento', 'NumeroDocumento', 'ValorTotalNota', 'UltimoEventoDestinatario', 'ModeloDocumento'] as const;

function situacaoNaFazenda(texto: string): SituacaoNaFazenda {
  const t = normalizar(texto);
  if (/CANCEL/.test(t)) return 'cancelada';
  if (/^AUTORIZAD/.test(t)) return 'autorizada';
  return 'outra';     // denegada, inutilizada ou um texto que a tela não conhece: nunca vale como autorizada
}

export type RelacaoDoSat = {
  notas: NotaDoSat[];
  /** por que a planilha não serve; com erro a lista vem vazia */
  erro: string | null;
  /** linhas sem chave válida (não entram na conferência) */
  semChave: number;
  /** linhas com a mesma chave de outra (contadas uma vez) */
  repetidas: number;
  periodo: { de: string; ate: string } | null;
  /** os CNPJ de destinatário que a planilha traz (o normal é um só) */
  destinatarios: string[];
};

/** Lê as linhas da planilha (cada linha = um objeto com os nomes das colunas). Não decide nada sobre o sistema: só entende o arquivo. */
export function lerRelacaoDoSat(linhas: Record<string, unknown>[]): RelacaoDoSat {
  const vazia = (erro: string): RelacaoDoSat => ({ notas: [], erro, semChave: 0, repetidas: 0, periodo: null, destinatarios: [] });
  if (!Array.isArray(linhas) || !linhas.length) return vazia('A planilha está vazia.');
  const colunas = new Set(linhas.flatMap(l => Object.keys(l || {})));
  if (!colunas.has('ChaveAcesso')) return vazia('Esta planilha não parece a relação de notas do SAT: falta a coluna "ChaveAcesso". Use o Excel que a consulta de documentos fiscais do SAT gera, sem mudar os títulos das colunas.');
  const faltam = COLUNAS_DO_SAT.filter(c => !colunas.has(c) && ['Situacao', 'CnpjDoEmitente', 'CnpjDoDestinatario'].includes(c));
  if (faltam.length) return vazia(`A planilha não traz a(s) coluna(s) ${faltam.join(', ')}: sem elas não dá para conferir.`);
  const vistas = new Set<string>();
  const notas: NotaDoSat[] = [];
  let semChave = 0, repetidas = 0;
  for (const l of linhas) {
    const chave = soDigitos(l.ChaveAcesso);
    if (!chaveValida(chave)) { if (Object.values(l).some(v => limpo(v))) semChave++; continue; }
    if (vistas.has(chave)) { repetidas++; continue; }
    vistas.add(chave);
    notas.push({
      chave, situacao: situacaoNaFazenda(String(l.Situacao ?? '')), situacaoTexto: limpo(l.Situacao), dia: diaDoSat(l.DataEmissao),
      emitCnpj: soDigitos(l.CnpjDoEmitente) || chave.slice(6, 20), emitNome: limpo(l.NomeEmitente), emitUf: limpo(l.UfEmitente).toUpperCase(), destCnpj: soDigitos(l.CnpjDoDestinatario),
      serie: limpo(l.SerieDocumento) || String(Number(chave.slice(22, 25))), numero: limpo(l.NumeroDocumento) || String(Number(chave.slice(25, 34))),
      valor: valorDoSat(l.ValorTotalNota), manifestacao: limpo(l.UltimoEventoDestinatario), modelo: limpo(l.ModeloDocumento) || chave.slice(20, 22),
    });
  }
  if (!notas.length) return vazia('Nenhuma linha da planilha tem uma chave de acesso válida (44 dígitos).');
  const dias = notas.map(n => n.dia).filter(Boolean).sort();
  return {
    notas, erro: null, semChave, repetidas,
    periodo: dias.length ? { de: dias[0], ate: dias[dias.length - 1] } : null,
    destinatarios: [...new Set(notas.map(n => n.destCnpj).filter(Boolean))].sort(),
  };
}

// ═══ De quem é a relação ════════════════════════════════════════════════════════════════════
export type EmpresaNossa = { cnpj: string; codigo: string };

/**
 * A relação só serve se é das notas RECEBIDAS por UMA das nossas empresas. Devolve a empresa, ou o motivo de não servir:
 * destinatário que não é nosso, mais de um destinatário, ou relação das notas EMITIDAS por nós (o emitente é que é a empresa).
 */
export function empresaDaRelacao(relacao: RelacaoDoSat, empresas: EmpresaNossa[]): { empresa: EmpresaNossa | null; erro: string | null } {
  if (relacao.erro) return { empresa: null, erro: relacao.erro };
  const nossos = new Map(empresas.map(e => [soDigitos(e.cnpj), e]));
  if (!nossos.size) return { empresa: null, erro: 'Não foi possível ler as empresas cadastradas: sem elas a tela não sabe de quem é a relação.' };
  const emitidasPorNos = relacao.notas.filter(n => nossos.has(n.emitCnpj)).length;
  if (emitidasPorNos === relacao.notas.length) return { empresa: null, erro: 'Esta relação é das notas EMITIDAS pela empresa. A conferência é das notas recebidas: exporte do SAT a relação das notas em que a empresa é a destinatária.' };
  if (relacao.destinatarios.length !== 1) return { empresa: null, erro: `A relação traz ${relacao.destinatarios.length} destinatários diferentes. Exporte uma relação por empresa (um CNPJ de cada vez).` };
  const e = nossos.get(relacao.destinatarios[0]);
  if (!e) return { empresa: null, erro: `O destinatário da relação (CNPJ ${relacao.destinatarios[0]}) não é uma das empresas cadastradas.` };
  return { empresa: e, erro: null };
}

// ═══ Comparar com o que está guardado ════════════════════════════════════════════════════════
/** O que a tela precisa de cada nota guardada (as colunas de `fiscal_entradas`). */
export type NotaGuardada = { chave: string; empresa: string | null; emissao_dia: string | null; emitente_nome?: string | null; emitente_cnpj?: string | null; numero?: number | string | null; serie?: number | string | null; modelo?: string | null };

/**
 * `falta` = autorizada na Fazenda e sem XML guardado (é o que a conferência procura);
 * `guardada` = autorizada e guardada; `cancelada_vale` = cancelada na Fazenda e, no sistema, guardada como válida (falta lançar o XML do cancelamento);
 * `cancelada` = cancelada na Fazenda (guardada como cancelada, ou nem guardada: nada a fazer); `outra` = situação que não é autorizada nem cancelada.
 */
export type EstadoNaConferencia = 'falta' | 'guardada' | 'cancelada_vale' | 'cancelada' | 'outra';
export type LinhaDaConferencia = NotaDoSat & {
  estado: EstadoNaConferencia; temXml: boolean;
  /** o valor guardado no sistema (só para quem vê valores) e se ele é diferente do da relação */
  valorGuardado: number | null; valorDiverge: boolean;
};

export const ROTULO_DO_ESTADO: Record<EstadoNaConferencia, string> = {
  falta: 'Falta o XML', guardada: 'Guardada', cancelada_vale: 'Cancelada na Fazenda, vale no sistema', cancelada: 'Cancelada', outra: 'Não autorizada',
};

/**
 * Compara a relação com as notas guardadas. `canceladas` = chaves que o sistema já sabe canceladas; `valores` = o valor guardado por chave, só de quem vê valores (`null` = não comparar).
 * Quem chama garante que a leitura das notas guardadas DEU CERTO: com leitura recusada tudo pareceria "falta o XML".
 */
export function compararComOSat(notasDoSat: NotaDoSat[], guardadas: NotaGuardada[], canceladas: Set<string>, valores: Map<string, number | null> | null): LinhaDaConferencia[] {
  const tem = new Set(guardadas.map(g => g.chave));
  return notasDoSat.map(n => {
    const temXml = tem.has(n.chave);
    const estado: EstadoNaConferencia = n.situacao === 'cancelada' ? (temXml && !canceladas.has(n.chave) ? 'cancelada_vale' : 'cancelada')
      : n.situacao === 'autorizada' ? (temXml ? 'guardada' : 'falta') : 'outra';
    const guardado = temXml && valores ? valores.get(n.chave) ?? null : null;
    const diverge = estado === 'guardada' && guardado != null && n.valor != null && centavos(guardado) !== centavos(n.valor);
    return { ...n, estado, temXml, valorGuardado: guardado, valorDiverge: diverge };
  });
}

/** As notas guardadas daquela empresa, emitidas dentro do período da relação, que a relação NÃO traz (modelo 55). Só informa: pode ser nota de outro período de referência. */
export function guardadasForaDaRelacao(relacao: RelacaoDoSat, empresa: EmpresaNossa | null, guardadas: NotaGuardada[]): NotaGuardada[] {
  if (!empresa || !relacao.periodo) return [];
  const naRelacao = new Set(relacao.notas.map(n => n.chave));
  const { de, ate } = relacao.periodo;
  return guardadas.filter(g => g.empresa === empresa.codigo && !!g.emissao_dia && g.emissao_dia >= de && g.emissao_dia <= ate && !naRelacao.has(g.chave) && (g.modelo == null || String(g.modelo) === '55'));
}

// ═══ Os números e a lista ════════════════════════════════════════════════════════════════════
export type ResumoDaConferencia = {
  naRelacao: number; autorizadas: number; canceladas: number; outras: number; guardadas: number; faltam: number; canceladasQueValem: number; valoresDiferentes: number;
  /** soma das notas que faltam, em reais (a nota sem valor na planilha fica de fora e é contada em `faltamSemValor`) */
  valorQueFalta: number; faltamSemValor: number; fornecedoresQueFaltam: number;
};

export function resumoDaConferencia(linhas: LinhaDaConferencia[]): ResumoDaConferencia {
  let autorizadas = 0, canc = 0, outras = 0, guardadas = 0, faltam = 0, valem = 0, diferentes = 0, soma = 0, semValor = 0;
  const fornecedores = new Set<string>();
  for (const l of linhas) {
    if (l.situacao === 'autorizada') autorizadas++; else if (l.situacao === 'cancelada') canc++; else outras++;
    if (l.estado === 'guardada') guardadas++;
    if (l.estado === 'cancelada_vale') valem++;
    if (l.valorDiverge) diferentes++;
    if (l.estado === 'falta') { faltam++; fornecedores.add(l.emitCnpj); if (l.valor == null) semValor++; else soma += centavos(l.valor); }
  }
  return { naRelacao: linhas.length, autorizadas, canceladas: canc, outras, guardadas, faltam, canceladasQueValem: valem, valoresDiferentes: diferentes, valorQueFalta: soma / 100, faltamSemValor: semValor, fornecedoresQueFaltam: fornecedores.size };
}

export type FaltaDoFornecedor = { cnpj: string; nome: string; uf: string; notas: number; valor: number };
/** O que falta, por fornecedor: quem tem mais notas sem XML vem primeiro (é a quem pedir os arquivos). */
export function faltamPorFornecedor(linhas: LinhaDaConferencia[]): FaltaDoFornecedor[] {
  const mapa = new Map<string, { nome: string; uf: string; notas: number; c: number }>();
  for (const l of linhas) {
    if (l.estado !== 'falta') continue;
    const f = mapa.get(l.emitCnpj) || { nome: l.emitNome, uf: l.emitUf, notas: 0, c: 0 };
    f.notas++; f.c += l.valor == null ? 0 : centavos(l.valor);
    mapa.set(l.emitCnpj, f);
  }
  return [...mapa.entries()].map(([cnpj, f]) => ({ cnpj, nome: f.nome, uf: f.uf, notas: f.notas, valor: f.c / 100 }))
    .sort((a, b) => b.notas - a.notas || a.nome.localeCompare(b.nome, 'pt-BR'));
}

export type FiltroDaConferencia = { estado: 'todas' | 'falta' | 'guardada' | 'cancelada' | 'atencao'; busca: string };
export const FILTRO_VAZIO_DA_CONFERENCIA: FiltroDaConferencia = { estado: 'falta', busca: '' };

/** `cancelada` junta as duas canceladas; `atencao` = o que pede ação além do XML que falta (cancelada que vale no sistema e valor diferente). */
export function filtrarConferencia(linhas: LinhaDaConferencia[], f: FiltroDaConferencia): LinhaDaConferencia[] {
  const busca = normalizar(f.busca);
  const digitos = soDigitos(f.busca);
  return linhas.filter(l => {
    if (f.estado === 'falta' && l.estado !== 'falta') return false;
    if (f.estado === 'guardada' && l.estado !== 'guardada') return false;
    if (f.estado === 'cancelada' && l.estado !== 'cancelada' && l.estado !== 'cancelada_vale') return false;
    if (f.estado === 'atencao' && l.estado !== 'cancelada_vale' && !l.valorDiverge) return false;
    if (!busca) return true;
    // o CNPJ do fornecedor está dentro da chave: buscar na chave já o acha
    if (digitos.length >= 3 && (l.chave.includes(digitos) || l.numero.includes(digitos))) return true;
    return normalizar(`${l.emitNome} ${l.numero}`).includes(busca);
  });
}

/** A frase curta de quem mais deve XML: "A (12), B (8) e C (5)". Vazia quando nada falta. */
export function fraseDeQuemFalta(porFornecedor: FaltaDoFornecedor[], limite = 3): string {
  const p = porFornecedor.slice(0, limite).map(f => `${f.nome || f.cnpj} (${f.notas})`);
  if (!p.length) return '';
  const resto = porFornecedor.length - p.length;
  return p.join(', ') + (resto > 0 ? ` e mais ${resto} fornecedor(es)` : '');
}
