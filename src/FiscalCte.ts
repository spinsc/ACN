// Regras PURAS do conhecimento de frete (CT-e) que chega (08/12/2026, "o que o sistema ainda não guarda... vamos desenvolver"; MODULO_FISCAL/PLANO_ENTRADA_DE_NOTAS.md, seção 7).
// Só GUARDA e CONFERE: não compara com o frete cotado. Sem importar nada, para o teste carregar direto no Node.
// P4 das contas a pagar (11/12/2026): o frete PAGO POR NÓS vira título sozinho no banco (um por duplicata do XML; sem duplicata, um título "a confirmar"), por isso as parcelas vão junto.
// A empresa vem do próprio documento: quem PAGA o frete (tomador) se for nosso; senão o nosso CNPJ que aparecer como parte (frete pago pelo outro lado).

export type EmpresaDoCte = { cnpj: string; codigo: string };
export type CteLido = {
  arquivo: string; chave: string; numero: string; serie: string; modelo: string; emissao: string; tpCTe: string; natOp: string; cfop: string;
  emitCnpj: string; emitNome: string; emitUf: string; tomadorDoc: string; tomadorNome: string; tomadorPapel: string; remDoc: string; remNome: string; destDoc: string; destNome: string;
  partes: string[]; origem: string; destino: string; valorPrestacao: number | null; valorReceber: number | null; valorICMS: number | null; valorCarga: number | null;
  nfeChaves: string[]; observacao: string; autorizada: boolean | null; cStat: string;
  /** P4: as duplicatas do XML (opcional: o CT-e lido antes da P4 e o registrado só pelo PDF não as têm). */
  parcelas?: { numero: string; vencimento: string; valor: number | null }[];
};
export type AchadoDoCte = { regra: string; nivel: 'bloqueia' | 'alerta'; texto: string };

const soDigitos = (s: unknown): string => String(s ?? '').replace(/\D/g, '');
const semAcento = (s: unknown): string => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const diaDe = (s: unknown): string => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s ?? '')); return m ? `${m[1]}-${m[2]}-${m[3]}` : ''; };
const nulo = (v: number | null | undefined) => (v == null ? null : v);

export function chaveDeCteValida(chave: string): boolean {
  if (!/^\d{44}$/.test(chave)) return false;
  let soma = 0, peso = 2;
  for (let i = 42; i >= 0; i--) { soma += Number(chave[i]) * peso; peso = peso === 9 ? 2 : peso + 1; }
  const r = soma % 11;
  return (r < 2 ? 0 : 11 - r) === Number(chave[43]);
}

/** A chave diz o modelo do documento (posições 21 e 22): 57 e 67 são conhecimentos de frete. É assim que o evento solto sabe a quem pertence. */
export const ehChaveDeCte = (chave: unknown): boolean => ['57', '67'].includes(soDigitos(chave).slice(20, 22));

/** Qual das nossas empresas é a dona deste frete e se somos nós que o pagamos; `null` se nenhum CNPJ nosso aparece. */
export function empresaDoCte(c: { tomadorDoc: string; partes: string[]; remDoc?: string; destDoc?: string }, empresas: EmpresaDoCte[]): { codigo: string; pagoPorNos: boolean } | null {
  const achar = (doc: unknown) => { const d = soDigitos(doc); return d.length === 14 ? empresas.find(e => soDigitos(e.cnpj) === d) : undefined; };
  const tomador = achar(c.tomadorDoc);
  if (tomador) return { codigo: tomador.codigo, pagoPorNos: true };
  const parte = c.partes.map(achar).filter(Boolean).sort((a, b) => a!.codigo.localeCompare(b!.codigo))[0];
  return parte ? { codigo: parte.codigo, pagoPorNos: false } : null;
}

export const NOMES_DAS_REGRAS_DO_CTE: Record<string, string> = {
  C01: 'Chave de acesso inválida',
  C02: 'O frete não envolve nenhuma das nossas empresas',
  C03: 'Conhecimento não autorizado pela SEFAZ',
  C04: 'Arquivo sem o protocolo de autorização',
  C05: 'O frete não é pago por nós',
  C06: 'Sem o valor do frete',
  C07: 'Conhecimento de complemento ou substituição',
  C08: 'Data de emissão no futuro',
  P01: 'Registrado só pelo PDF, sem o XML',
};

/** BLOQUEIA o que o torna inútil ou perigoso (chave errada, não é nosso, não autorizado); o resto só ALERTA e é guardado. */
export function conferirCte(c: CteLido, empresas: EmpresaDoCte[], hoje: string): AchadoDoCte[] {
  const a: AchadoDoCte[] = [];
  const ach = (regra: string, nivel: AchadoDoCte['nivel'], texto: string) => a.push({ regra, nivel, texto });
  if (!chaveDeCteValida(soDigitos(c.chave))) ach('C01', 'bloqueia', 'A chave de acesso não tem 44 dígitos ou o dígito verificador não confere.');
  const dona = empresaDoCte(c, empresas);
  if (!dona) ach('C02', 'bloqueia', 'Nenhum CNPJ das empresas cadastradas aparece como pagador, remetente ou destinatário.');
  if (c.autorizada === false) ach('C03', 'bloqueia', `A SEFAZ não autorizou este conhecimento (situação ${c.cStat || 'sem código'}).`);
  if (c.autorizada === null) ach('C04', 'alerta', 'O arquivo não traz o protocolo de autorização: confira se o frete é válido antes de pagar.');
  if (dona && !dona.pagoPorNos) ach('C05', 'alerta', `Quem paga este frete é ${c.tomadorNome || soDigitos(c.tomadorDoc) || 'outra empresa'}, não uma das nossas.`);
  if (c.valorPrestacao == null || c.valorPrestacao <= 0) ach('C06', 'alerta', 'O conhecimento não traz o valor do frete.');
  if (c.tpCTe && c.tpCTe !== '0') ach('C07', 'alerta', 'É um conhecimento de complemento ou de substituição: confira o original antes de pagar.');
  const dia = diaDe(c.emissao);
  if (dia && hoje && dia > hoje) ach('C08', 'alerta', `A data de emissão (${dia}) é depois de hoje.`);
  return a;
}

/** O que vai ao banco. `null` quando não pode ser guardado (sem chave, número, transportadora, empresa ou XML). */
export function registroDoCte(c: CteLido, empresas: EmpresaDoCte[], achados: AchadoDoCte[], xml: string) {
  const chave = soDigitos(c.chave);
  const numero = Number(soDigitos(c.numero)) || null;
  const dona = empresaDoCte(c, empresas);
  if (chave.length !== 44 || numero == null || !soDigitos(c.emitCnpj) || !dona || !xml) return null;
  return {
    chave, emitente_cnpj: soDigitos(c.emitCnpj), emitente_nome: c.emitNome || null, emitente_uf: c.emitUf || null, modelo: c.modelo || null,
    serie: c.serie === '' ? null : Number(soDigitos(c.serie)), numero, emissao_dia: diaDe(c.emissao) || null, tp_cte: c.tpCTe || null, natureza: c.natOp || null, cfop: c.cfop || null,
    empresa: dona.codigo, tomador_doc: soDigitos(c.tomadorDoc) || null, tomador_nome: c.tomadorNome || null, tomador_papel: c.tomadorPapel || null,
    remetente_doc: soDigitos(c.remDoc) || null, remetente_nome: c.remNome || null, destinatario_doc: soDigitos(c.destDoc) || null, destinatario_nome: c.destNome || null,
    origem: c.origem || null, destino: c.destino || null, partes: c.partes.map(soDigitos), nfe_chaves: c.nfeChaves.map(soDigitos).filter(k => k.length === 44),
    autorizada: c.autorizada, cstat: c.cStat || null, observacao: c.observacao || null, arquivo: c.arquivo || null,
    bloqueios: achados.filter(x => x.nivel === 'bloqueia').length, alertas: achados.filter(x => x.nivel === 'alerta').length, regras: [...new Set(achados.map(x => x.regra))],
    valores: { valor_prestacao: nulo(c.valorPrestacao), valor_receber: nulo(c.valorReceber), valor_icms: nulo(c.valorICMS), valor_carga: nulo(c.valorCarga) },
    // P4: só a duplicata com valor; o banco numera pela ordem e ignora o vencimento que não for um dia válido
    parcelas: (c.parcelas || []).filter(p => p.valor != null && p.valor > 0).map(p => ({ numero: p.numero || null, vencimento: diaDe(p.vencimento) || null, valor: p.valor })),
    xml,
  };
}

// ── A lista guardada ──
export type LinhaDoCte = {
  chave: string; numero: number; emissao_dia: string | null; empresa: string; pago_por_nos: boolean; emitente_cnpj: string; emitente_nome: string | null;
  remetente_nome: string | null; destinatario_nome: string | null; nfe_chaves: string[] | null; autorizada: boolean | null;
};

/** O número da NF-e e o CNPJ de quem a emitiu, tirados da própria chave: vale mesmo quando a nota não está guardada (frete de venda nossa). */
export function notaDaChave(chave: string): { numero: number; cnpj: string } { const k = soDigitos(chave); return { numero: Number(k.slice(25, 34)), cnpj: k.slice(6, 20) }; }

export type FiltroDoCte = { busca: string; empresa: string; pagador: 'todos' | 'nos' | 'outros' };
export const FILTRO_VAZIO_DO_CTE: FiltroDoCte = { busca: '', empresa: 'todas', pagador: 'todos' };
export function filtrarCtes<L extends LinhaDoCte>(linhas: L[], f: FiltroDoCte): L[] {
  const busca = semAcento(f.busca).trim(); const digitos = soDigitos(f.busca);
  return linhas.filter(l => {
    if (f.empresa !== 'todas' && l.empresa !== f.empresa) return false;
    if (f.pagador !== 'todos' && l.pago_por_nos !== (f.pagador === 'nos')) return false;
    if (!busca) return true;
    if (digitos && (String(l.numero) === digitos || l.emitente_cnpj.includes(digitos) || (l.nfe_chaves || []).some(k => String(notaDaChave(k).numero) === digitos))) return true;
    return [l.emitente_nome, l.remetente_nome, l.destinatario_nome].some(n => semAcento(n).includes(busca));
  });
}

/** Soma em centavos SÓ o que é pago por nós e não foi cancelado. `valores` nulo (não vê valores) = total nulo. */
export function resumoDosCtes(linhas: LinhaDoCte[], canceladas: Set<string>, valores: Map<string, number | null> | null) {
  let soma = 0, semValor = 0, nossos = 0, cancelados = 0;
  for (const l of linhas) {
    if (canceladas.has(l.chave)) { cancelados++; continue; }
    if (!l.pago_por_nos) continue;
    nossos++;
    if (!valores) continue;
    const v = valores.get(l.chave);
    if (v == null) semValor++; else soma += Math.round(v * 100);
  }
  return { fretes: linhas.length, nossos, cancelados, semValor, total: valores ? soma / 100 : null };
}
