// As regras PURAS da entrada de notas contra a empresa (03/12/2026, fatia E1 de `MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md`; decisões do Matheus no mesmo dia: lançam Fiscal, Financeiro e
// Compras, o XML mora no banco e as notas do mês chegam em lote). Aqui só se decide: a nota é para uma das nossas empresas? está certa o bastante para ser guardada? o que vai ao banco?
// Sem importar nada do projeto (roda direto no Node nos testes): os poucos ajudantes de texto são repetidos de propósito.
// As tabelas e a função de gravação estão em supabase/sql/fiscal_entradas.sql; a leitura e a gravação, em FiscalEntradaDados.ts.

const soDigitos = (s: unknown): string => String(s ?? '').replace(/\D/g, '');
const emissaoDia = (s: unknown): string => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s ?? '')); return m ? `${m[1]}-${m[2]}-${m[3]}` : ''; };
const numeroInteiro = (s: unknown): number | null => { const d = String(s ?? '').trim(); return /^\d{1,15}$/.test(d) ? Number(d) : null; };
const normalizar = (s: unknown): string => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toUpperCase();
/** Centavos inteiros: somar dinheiro em número quebrado erra no último centavo. */
const centavos = (v: number | null | undefined): number => Math.round((v ?? 0) * 100);

/** O dígito verificador da chave de 44 dígitos (módulo 11, pesos de 2 a 9 da direita para a esquerda). A mesma conta de `chaveValida` de FiscalXml.ts. */
export function chaveDeNotaValida(chave: string): boolean {
  if (!/^\d{44}$/.test(chave)) return false;
  let soma = 0, peso = 2;
  for (let i = 42; i >= 0; i--) { soma += Number(chave[i]) * peso; peso = peso === 9 ? 2 : peso + 1; }
  const r = soma % 11;
  return (r < 2 ? 0 : 11 - r) === Number(chave[43]);
}

export type EmpresaNossa = { cnpj: string; codigo: string };

type ItemLido = {
  n: number; codigo: string; descricao: string; ncm: string; cest: string; cfop: string; origem: string; cst: string; csosn: string; valor: number | null;
  unidade: string; quantidade: number | null; valorUnit: number | null; ean: string; xPed: string;
  vIPI: number | null; vST: number | null; vFrete: number | null; vDesc: number | null; vOutro: number | null;
};
type ParcelaLida = { n: number; numero: string; vencimento: string; valor: number | null };
export type NotaDeEntrada = {
  chave: string; numero: string; serie: string; modelo: string; emitCnpj: string; emitNome: string; emitUf: string; emitIe: string;
  destDoc: string; destNome: string; natOp: string; finNFe: string; emissao: string; valorNF: number | null; autorizada: boolean | null; cStat: string; arquivo: string;
  valorProdutos: number | null; valorFrete: number | null; valorDesc: number | null; valorOutras: number | null; valorIPI: number | null; valorST: number | null;
  itens: ItemLido[]; parcelas: ParcelaLida[]; infAdic: string;
};

export type AchadoDeEntrada = { regra: string; nivel: 'bloqueia' | 'alerta'; texto: string };

/** Qual das nossas empresas é a destinatária (pelo CNPJ de 14 dígitos); `null` se a nota não é para nenhuma delas (inclui nota para CPF). */
export function empresaDoDestino(destDoc: unknown, empresas: EmpresaNossa[]): EmpresaNossa | null {
  const d = soDigitos(destDoc);
  if (d.length !== 14) return null;
  return empresas.find(e => soDigitos(e.cnpj) === d) || null;
}

export const NOMES_DAS_REGRAS_DE_ENTRADA: Record<string, string> = {
  E01: 'Chave de acesso inválida',
  E02: 'A nota não é para nenhuma das nossas empresas',
  E03: 'Nota não autorizada pela SEFAZ',
  E04: 'Arquivo sem o protocolo de autorização',
  E05: 'Documento que não é NF-e modelo 55',
  E06: 'Emitida por uma das nossas empresas',
  E07: 'Nota sem itens',
  E08: 'Item sem quantidade ou sem valor',
  E09: 'Data de emissão no futuro',
  E10: 'Soma dos itens não fecha com o total dos produtos',
  E11: 'Soma das parcelas não fecha com o valor da nota',
  P01: 'Registrada só pelo PDF, sem o XML',
};

/**
 * Confere uma nota que chegou. BLOQUEIA (a nota não é guardada) o que a torna inútil ou perigosa para a entrada: chave errada, nota que não é nossa e nota que a SEFAZ não autorizou.
 * O resto só ALERTA e a nota é guardada. `hoje` é o dia de hoje (AAAA-MM-DD), passado de fora para o teste ser estável.
 */
export function conferirEntrada(n: NotaDeEntrada, empresas: EmpresaNossa[], hoje: string): AchadoDeEntrada[] {
  const a: AchadoDeEntrada[] = [];
  const ach = (regra: string, nivel: AchadoDeEntrada['nivel'], texto: string) => a.push({ regra, nivel, texto });
  if (!chaveDeNotaValida(soDigitos(n.chave))) ach('E01', 'bloqueia', 'A chave de acesso não tem 44 dígitos ou o dígito verificador não confere.');
  if (!empresaDoDestino(n.destDoc, empresas)) {
    const d = soDigitos(n.destDoc);
    ach('E02', 'bloqueia', d ? `O destinatário (${d}) não é o CNPJ de nenhuma das empresas cadastradas.` : 'A nota não traz o CNPJ do destinatário.');
  }
  if (n.autorizada === false) ach('E03', 'bloqueia', `A SEFAZ não autorizou esta nota (situação ${n.cStat || 'sem código'}).`);
  if (n.autorizada === null) ach('E04', 'alerta', 'O arquivo não traz o protocolo de autorização: confira se a nota é válida antes de usar.');
  if (n.modelo && n.modelo !== '55') ach('E05', 'alerta', `O modelo do documento é ${n.modelo}, não 55 (NF-e).`);
  const emissora = empresas.find(e => soDigitos(e.cnpj) === soDigitos(n.emitCnpj));
  if (emissora) ach('E06', 'alerta', `A nota foi emitida por ${emissora.codigo}: é uma operação entre as duas empresas, não uma compra de fornecedor.`);
  if (!n.itens.length) ach('E07', 'alerta', 'A nota não tem nenhum item.');
  const semDado = n.itens.filter(i => i.quantidade == null || i.quantidade <= 0 || i.valor == null);
  if (semDado.length) ach('E08', 'alerta', `${semDado.length} item(ns) sem quantidade ou sem valor: ${semDado.slice(0, 5).map(i => i.n).join(', ')}${semDado.length > 5 ? '…' : ''}.`);
  const dia = emissaoDia(n.emissao);
  if (dia && hoje && dia > hoje) ach('E09', 'alerta', `A data de emissão (${dia}) é depois de hoje.`);
  if (n.itens.length && n.valorProdutos != null && n.itens.every(i => i.valor != null)) {
    const soma = n.itens.reduce((s, i) => s + centavos(i.valor), 0);
    if (Math.abs(soma - centavos(n.valorProdutos)) > 5) ach('E10', 'alerta', 'A soma do valor dos itens não é igual ao total dos produtos da nota.');
  }
  if (n.parcelas.length && n.valorNF != null && n.parcelas.every(p => p.valor != null)) {
    const soma = n.parcelas.reduce((s, p) => s + centavos(p.valor), 0);
    if (Math.abs(soma - centavos(n.valorNF)) > 5) ach('E11', 'alerta', 'A soma das parcelas não é igual ao valor da nota (pode haver adiantamento ou retenção).');
  }
  return a;
}

const nulo = (v: number | null | undefined) => (v == null ? null : v);

/** O que vai ao banco para uma nota. `null` quando ela não pode ser guardada nem com a função (sem chave de 44 dígitos, sem número ou sem CNPJ de quem emitiu). */
export function registroDaEntrada(n: NotaDeEntrada, empresas: EmpresaNossa[], achados: AchadoDeEntrada[], xml: string) {
  const chave = soDigitos(n.chave);
  const numero = numeroInteiro(n.numero);
  const empresa = empresaDoDestino(n.destDoc, empresas);
  if (chave.length !== 44 || numero == null || !soDigitos(n.emitCnpj) || !empresa || !xml) return null;
  return {
    chave, emitente_cnpj: soDigitos(n.emitCnpj), emitente_nome: n.emitNome || null, emitente_uf: n.emitUf || null, emitente_ie: n.emitIe || null,
    modelo: n.modelo || null, serie: numeroInteiro(n.serie), numero, emissao_dia: emissaoDia(n.emissao) || null,
    destinatario_doc: soDigitos(n.destDoc), destinatario_nome: n.destNome || null, empresa: empresa.codigo,
    natureza: n.natOp || null, fin_nfe: n.finNFe || null, autorizada: n.autorizada, cstat: n.cStat || null,
    qtd_itens: n.itens.length, qtd_parcelas: n.parcelas.length,
    bloqueios: achados.filter(a => a.nivel === 'bloqueia').length, alertas: achados.filter(a => a.nivel === 'alerta').length,
    regras: [...new Set(achados.map(a => a.regra))], arquivo: n.arquivo || null, inf_adicional: n.infAdic || null,
    valores: {
      valor_nf: nulo(n.valorNF), valor_produtos: nulo(n.valorProdutos), valor_frete: nulo(n.valorFrete), valor_desconto: nulo(n.valorDesc),
      valor_outras: nulo(n.valorOutras), valor_ipi: nulo(n.valorIPI), valor_st: nulo(n.valorST),
    },
    itens: n.itens.map(i => ({
      n: i.n, codigo: i.codigo || null, descricao: i.descricao || null, ncm: i.ncm || null, cest: i.cest || null, cfop: i.cfop || null, unidade: i.unidade || null,
      quantidade: nulo(i.quantidade), ean: i.ean || null, origem: i.origem || null, cst: i.cst || i.csosn || null, x_ped: i.xPed || null,
      valor_unitario: nulo(i.valorUnit), valor_total: nulo(i.valor), valor_frete: nulo(i.vFrete), valor_desconto: nulo(i.vDesc),
      valor_outras: nulo(i.vOutro), valor_ipi: nulo(i.vIPI), valor_st: nulo(i.vST),
    })),
    parcelas: n.parcelas.map(p => ({ n: p.n, numero: p.numero || null, vencimento: p.vencimento || null, valor: nulo(p.valor) })),
    xml,
  };
}

// ── A lista de notas guardadas ──
export type LinhaDaEntrada = {
  chave: string; empresa: string | null; emitente_nome: string | null; emitente_cnpj: string; numero: number; serie: number | null; emissao_dia: string | null;
  natureza: string | null; autorizada: boolean | null; bloqueios: number; alertas: number; qtd_itens: number; qtd_parcelas: number; so_pdf?: boolean | null;
};
export type FiltroDaEntrada = { busca: string; empresa: string; situacao: string; de: string; ate: string };
export const FILTRO_VAZIO_DA_ENTRADA: FiltroDaEntrada = { busca: '', empresa: 'todas', situacao: 'todas', de: '', ate: '' };

export type SituacaoDaEntrada = 'valida' | 'cancelada' | 'sem_protocolo' | 'so_pdf';
export const ROTULO_DA_SITUACAO_DE_ENTRADA: Record<SituacaoDaEntrada, string> = { valida: 'Válida', cancelada: 'Cancelada', sem_protocolo: 'Sem protocolo', so_pdf: 'Só PDF' };

/** Cancelada (há evento de cancelamento da nota, 110111, autorizado ou sem situação) vale mais que qualquer outra; depois, a que não traz o protocolo. */
export function situacaoDaEntrada(n: { chave: string; autorizada: boolean | null; so_pdf?: boolean | null }, canceladas: Set<string>): SituacaoDaEntrada {
  if (canceladas.has(n.chave)) return 'cancelada';
  if (n.so_pdf) return 'so_pdf';
  if (n.autorizada === null) return 'sem_protocolo';
  return 'valida';
}

export function filtrarEntradas<L extends LinhaDaEntrada>(linhas: L[], f: FiltroDaEntrada, canceladas: Set<string>): L[] {
  const busca = normalizar(f.busca);
  const digitos = soDigitos(f.busca);
  return linhas.filter(l => {
    if (f.empresa !== 'todas' && l.empresa !== f.empresa) return false;
    if (f.situacao !== 'todas' && situacaoDaEntrada(l, canceladas) !== f.situacao) return false;
    if (f.de && (!l.emissao_dia || l.emissao_dia < f.de)) return false;
    if (f.ate && (!l.emissao_dia || l.emissao_dia > f.ate)) return false;
    if (!busca) return true;
    if (digitos.length >= 3 && (l.chave.includes(digitos) || soDigitos(l.emitente_cnpj).includes(digitos) || String(l.numero).includes(digitos))) return true;
    return normalizar(`${l.emitente_nome || ''} ${l.natureza || ''} ${l.numero}`).includes(busca);
  });
}

export type ResumoDaEntrada = { notas: number; validas: number; canceladas: number; semProtocolo: number; comBloqueio: number; comAlerta: number; total: number | null };
/** Os números do alto da tela. O total em reais só vale para quem vê valores (`valores` vazio = não pode ver) e só soma nota válida; se alguma válida está sem valor o total fica parcial (`semValor`). */
export function resumoDasEntradas(linhas: LinhaDaEntrada[], canceladas: Set<string>, valores: Map<string, number | null> | null) {
  let validas = 0, cancel = 0, semProt = 0, comAlerta = 0, comBloqueio = 0, semValor = 0, soma = 0;
  for (const l of linhas) {
    const s = situacaoDaEntrada(l, canceladas);
    if (s === 'cancelada') cancel++; else { if (s === 'sem_protocolo') semProt++; validas++; }
    if (l.bloqueios) comBloqueio++; else if (l.alertas) comAlerta++;
    if (valores && s !== 'cancelada') { const v = valores.get(l.chave); if (v == null) semValor++; else soma += centavos(v); }
  }
  return { notas: linhas.length, validas, canceladas: cancel, semProtocolo: semProt, comBloqueio, comAlerta, total: valores ? soma / 100 : null, semValor };
}

/** O primeiro vencimento ainda por vir (ou o último, se todos já passaram) entre as parcelas; vazio quando a nota não traz cobrança. */
export function proximoVencimento(parcelas: { vencimento: string | null }[], hoje: string): string {
  const dias = parcelas.map(p => p.vencimento || '').filter(Boolean).sort();
  return dias.find(d => d >= hoje) || dias[dias.length - 1] || '';
}
