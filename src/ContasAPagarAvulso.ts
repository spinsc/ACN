// Contas a pagar, P3b (11/12/2026; decisões de Matheus Spinelli na janela, plano local MODULO_FISCAL/PLANO_CONTAS_A_PAGAR.md): as regras PURAS da conta lançada à mão
// (aluguel, imposto, tarifa) e da conta fixa (o título do mês nasce sozinho), sem import em tempo de execução (o teste roda direto no node).
//  • o centro de custo é OBRIGATÓRIO: um, ou vários em porcentagem que somam 100%; o valor se divide em centavos e a sobra vai para a parte de maior percentual (a primeira,
//    se empatar) — a MESMA conta do banco (financeiro_rateio_partes) e da despesa do centro (ratearValor, CentroCustoLancamento.tsx);
//  • paga, a conta vira sozinha a despesa do centro; em aberto, conta como comprometido no painel do centro (itensDasContasAPagar);
//  • a conta fixa de valor que muda (luz, água) nasce com o último valor confirmado e "valor a confirmar": não se programa sem confirmar;
//  • o vencimento vai de 01/12/2026 em diante (antes, quem pagava era o Focco); as parcelas são mensais, no mesmo dia (31 vira o último dia do mês curto).
// O banco confere tudo de novo (supabase/sql/financeiro_titulos_p3b.sql); aqui só se diz antes, em português, o que ele recusaria.

export const INICIO_DAS_CONTAS_AVULSAS = '2026-12-01';
export const MAXIMO_DE_PARCELAS_DA_CONTA = 36;
export const MAXIMO_DE_CENTROS_NO_RATEIO = 10;
export const MOTIVO_MINIMO = 5;
export const MAXIMO_DO_ANEXO_MB = 20;
export const TIPOS_DE_REFERENTE = ['op', 'os', 'pv', 'licitacao'] as const;
export const ROTULO_DO_REFERENTE: Record<string, string> = { op: 'OP', os: 'OS', pv: 'PV', licitacao: 'Licitação' };

// ── Datas (texto AAAA-MM-DD, nunca o fuso do navegador) ──
const MS_DIA = 86400000;
const emUtc = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
export function diaValido(d: string | null | undefined): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d ?? ''));
  if (!m) return false;
  const t = new Date(emUtc(String(d)));
  return t.getUTCFullYear() === Number(m[1]) && t.getUTCMonth() + 1 === Number(m[2]) && t.getUTCDate() === Number(m[3]);
}
const somarDiasAoDia = (d: string, n: number): string => new Date(emUtc(d) + n * MS_DIA).toISOString().slice(0, 10);
export const ultimoDiaDoMes = (ano: number, mes: number): number => new Date(Date.UTC(ano, mes, 0)).getUTCDate();
const p2 = (n: number) => String(n).padStart(2, '0');
/** O dia `dia` do mês (31 num mês de 30 dias = o último dia). */
export const vencimentoNoMes = (ano: number, mes: number, dia: number): string => `${ano}-${p2(mes)}-${p2(Math.min(dia, ultimoDiaDoMes(ano, mes)))}`;
/** Soma meses a uma data como o banco (`data + interval 'n month'`): o dia é mantido e, se o mês for curto, vira o último dia dele. */
export function somarMeses(d: string, n: number): string {
  const ano = Number(d.slice(0, 4)), mes = Number(d.slice(5, 7)) - 1 + n, dia = Number(d.slice(8, 10));
  const a = ano + Math.floor(mes / 12), m = ((mes % 12) + 12) % 12 + 1;
  return vencimentoNoMes(a, m, dia);
}
/** '2027-03' ou '2027-03-15' → '2027-03-01'. Vazio ou inválido → ''. */
export function primeiroDiaDoMes(t: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})/.exec(String(t ?? ''));
  if (!m || Number(m[2]) < 1 || Number(m[2]) > 12) return '';
  return `${m[1]}-${m[2]}-01`;
}
export const mesBR = (d: string | null | undefined): string => { const m = /^(\d{4})-(\d{2})/.exec(String(d ?? '')); return m ? `${m[2]}/${m[1]}` : '—'; };
const limiteDoFuturo = (hoje: string) => somarDiasAoDia(hoje, 1830);

// ── Dinheiro (centavos inteiros) ──
/** Centavos de um valor digitado (o texto canônico do CampoMoeda, "1250.5"). Nulo = não é número maior que zero com até dois centavos. */
export function centavosDoValor(v: string | null | undefined): number | null {
  const s = String(v ?? '').trim();
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const c = Math.round(Number(s) * 100);
  return c > 0 ? c : null;
}
export const reaisDosCentavos = (c: number): string => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// ── O rateio ──
export type ParteDigitada = { centro_custo_id: string; pct: string };   // pct como a pessoa digitou ("33,333")
export type ParteDoRateio = { centro_custo_id: string; percentual: number };
/** "33,333" ou "33.333" → 33.333; vazio ou inválido → null. */
export function lerPercentual(t: string | null | undefined): number | null {
  const s = String(t ?? '').trim().replace(',', '.');
  if (!/^\d{1,3}(\.\d{1,3})?$/.test(s)) return null;
  return Number(s);
}
/** O rateio limpo para o banco: um centro só vira [{centro, 100}]. */
export function rateioParaGravar(partes: readonly ParteDigitada[], dividir: boolean): ParteDoRateio[] {
  if (!dividir) return partes[0]?.centro_custo_id ? [{ centro_custo_id: partes[0].centro_custo_id, percentual: 100 }] : [];
  return partes.map(p => ({ centro_custo_id: p.centro_custo_id, percentual: lerPercentual(p.pct) ?? NaN }));
}
/** As mesmas recusas do banco (CP101 a CP107), ditas antes de mandar. Vazio = pode mandar. */
export function erroDoRateio(partes: readonly ParteDoRateio[]): string {
  if (!partes.length || !partes[0].centro_custo_id) return 'Escolha o centro de custo (um, ou vários em porcentagem).';
  if (partes.length > MAXIMO_DE_CENTROS_NO_RATEIO) return `No máximo ${MAXIMO_DE_CENTROS_NO_RATEIO} centros de custo no rateio.`;
  if (partes.some(p => !p.centro_custo_id)) return 'Escolha o centro de custo de cada parte do rateio.';
  if (new Set(partes.map(p => p.centro_custo_id)).size !== partes.length) return 'O mesmo centro de custo aparece duas vezes no rateio.';
  if (partes.some(p => !Number.isFinite(p.percentual) || p.percentual <= 0 || p.percentual > 100)) return 'Informe o percentual de cada parte (maior que zero, até três casas).';
  const soma = Math.round(partes.reduce((s, p) => s + p.percentual, 0) * 1000) / 1000;
  if (Math.abs(soma - 100) > 0.0005) return `Os percentuais somam ${String(soma).replace('.', ',')}% (precisam somar 100%).`;
  return '';
}
/** Percentuais iguais para n partes, a sobra de milésimos na última: 3 → 33,333 · 33,333 · 33,334. */
export function percentuaisIguais(n: number): string[] {
  if (n < 1) return [];
  const base = Math.floor(100 / n * 1000) / 1000;
  return Array.from({ length: n }, (_, i) => String(i === n - 1 ? Math.round((100 - base * (n - 1)) * 1000) / 1000 : base).replace('.', ','));
}
/** Divide `centavos` entre as partes: cada uma leva o seu percentual (para baixo) e a SOBRA vai para a de maior percentual (a primeira, se empatar). A soma fecha exata. */
export function partesDoRateio(centavos: number, partes: readonly ParteDoRateio[]): Array<ParteDoRateio & { centavos: number }> {
  if (!partes.length) return [];
  const base = partes.map(p => Math.floor(centavos * p.percentual / 100 + 1e-9));
  let maior = 0;
  partes.forEach((p, i) => { if (p.percentual > partes[maior].percentual) maior = i; });
  base[maior] += centavos - base.reduce((a, b) => a + b, 0);
  return partes.map((p, i) => ({ ...p, centavos: base[i] }));
}

// ── O formulário da conta ──
export type Referente = { tipo: string; id: string; descricao: string };
export type FormDaConta = {
  empresa: string | null; credor_nome: string; credor_doc: string; fornecedor_id: string | null; descricao: string; categoria_id: string;
  valor: string; vencimento: string; competencia: string;   // competencia 'AAAA-MM'
  dividir: boolean; partes: ParteDigitada[]; referente: Referente | null; parcelas: string; motivo: string;
};
export const FORM_VAZIO: FormDaConta = {
  empresa: null, credor_nome: '', credor_doc: '', fornecedor_id: null, descricao: '', categoria_id: '', valor: '', vencimento: '', competencia: '',
  dividir: false, partes: [{ centro_custo_id: '', pct: '100' }], referente: null, parcelas: '1', motivo: '',
};
/** O que a conta já gravada diz, para a edição (o pedaço do título que interessa aqui). */
export type ContaGravada = {
  id: string; atualizado_em: string; empresa: string; credor_nome: string; credor_doc: string | null; fornecedor_id: string | null; descricao: string | null;
  categoria_id: string | null; valor: number; vencimento: string; competencia: string | null; valor_a_confirmar: boolean;
  rateio: Array<{ centro_custo_id: string; percentual: number }> | null; referente_tipo: string | null; referente_id: string | null; referente_descricao: string | null;
  anexo: string | null; anexo_nome: string | null;
};
const numeroParaCampo = (n: number) => String(Math.round(n * 1000) / 1000).replace('.', ',');
export function formDaContaGravada(t: ContaGravada): FormDaConta {
  const partes = (t.rateio || []).map(r => ({ centro_custo_id: r.centro_custo_id, pct: numeroParaCampo(r.percentual) }));
  return {
    empresa: t.empresa || null, credor_nome: t.credor_nome || '', credor_doc: t.credor_doc || '', fornecedor_id: t.fornecedor_id, descricao: t.descricao || '',
    categoria_id: t.categoria_id || '', valor: (Math.round(t.valor * 100) / 100).toFixed(2), vencimento: t.vencimento, competencia: (t.competencia || t.vencimento).slice(0, 7),
    dividir: partes.length > 1, partes: partes.length ? partes : [{ centro_custo_id: '', pct: '100' }],
    referente: t.referente_tipo && t.referente_id ? { tipo: t.referente_tipo, id: t.referente_id, descricao: t.referente_descricao || t.referente_id } : null,
    parcelas: '1', motivo: '',
  };
}
const soDigitos = (s: string) => String(s ?? '').replace(/\D/g, '');
export const docValido = (d: string): boolean => { const x = soDigitos(d); return x === '' || x.length === 11 || x.length === 14; };

/** O motivo é pedido quando um valor que já estava certo muda (não o "a confirmar") ou quando o vencimento muda. */
export function pedeMotivoNaEdicao(original: ContaGravada | null, f: FormDaConta): boolean {
  if (!original) return false;
  const c = centavosDoValor(f.valor);
  const mudouValor = c != null && c !== Math.round(original.valor * 100);
  return (mudouValor && !original.valor_a_confirmar) || f.vencimento !== original.vencimento;
}

/** As parcelas que vão nascer: mensais a partir do vencimento, com a competência andando junto; centavos iguais, o resto na última. */
export type ParcelaDaConta = { n: number; de: number; vencimento: string; competencia: string; centavos: number };
export function parcelasDaConta(f: FormDaConta): ParcelaDaConta[] {
  const total = centavosDoValor(f.valor), n = Number(f.parcelas || '1'), comp = primeiroDiaDoMes(f.competencia);
  if (total == null || !Number.isInteger(n) || n < 1 || n > MAXIMO_DE_PARCELAS_DA_CONTA || !diaValido(f.vencimento) || !comp || total < n) return [];
  const cada = Math.floor(total / n);
  return Array.from({ length: n }, (_, i) => ({
    n: i + 1, de: n, vencimento: somarMeses(f.vencimento, i), competencia: somarMeses(comp, i), centavos: i === n - 1 ? total - cada * (n - 1) : cada,
  }));
}

/** As mesmas recusas do banco (CP111 a CP126, CP143 e CP144), ditas antes de mandar. Vazio = pode mandar. */
export function erroDaConta(f: FormDaConta, hoje: string, original: ContaGravada | null = null): string {
  if (!f.empresa) return 'Escolha a empresa que paga a conta (ACN ou DETECH).';
  if (f.credor_nome.trim().length < 2) return 'Informe a quem se paga (o credor).';
  if (!docValido(f.credor_doc)) return 'O CPF tem 11 dígitos e o CNPJ, 14. Confira ou deixe em branco.';
  if (f.descricao.trim().length < 3) return 'Descreva a conta (3 letras ou mais): aluguel de dezembro, DAS, tarifa…';
  const c = centavosDoValor(f.valor);
  if (c == null) return 'Informe o valor da conta (maior que zero, com até dois centavos).';
  if (!diaValido(f.vencimento) || f.vencimento < INICIO_DAS_CONTAS_AVULSAS || f.vencimento > limiteDoFuturo(hoje))
    return 'O vencimento vai de 01/12/2026 (antes, quem pagava era o Focco) até 5 anos à frente.';
  if (!primeiroDiaDoMes(f.competencia)) return 'Informe o mês de competência (o mês a que a conta pertence).';
  const er = erroDoRateio(rateioParaGravar(f.partes, f.dividir));
  if (er) return er;
  if (!original) {
    const n = Number(f.parcelas || '1');
    if (!Number.isInteger(n) || n < 1 || n > MAXIMO_DE_PARCELAS_DA_CONTA) return `As parcelas vão de 1 a ${MAXIMO_DE_PARCELAS_DA_CONTA}.`;
    if (somarMeses(f.vencimento, n - 1) > limiteDoFuturo(hoje)) return 'A última parcela passaria de 5 anos à frente. Diminua as parcelas.';
    if (c < n) return 'O valor é pequeno demais para tantas parcelas.';
    return '';
  }
  if (pedeMotivoNaEdicao(original, f) && f.motivo.trim().length < MOTIVO_MINIMO) {
    return f.vencimento !== original.vencimento ? `Diga o motivo de mudar o vencimento (${MOTIVO_MINIMO} letras ou mais).` : `Diga o motivo de mudar um valor que já estava certo (${MOTIVO_MINIMO} letras ou mais).`;
  }
  return '';
}

/** O que vai para `financeiro_titulo_avulso_gravar` (o banco confere tudo de novo). `anexo` = o caminho privado do arquivo já enviado (ou o que a conta já tinha). */
export function payloadDaConta(f: FormDaConta, original: ContaGravada | null, anexo: { caminho: string; nome: string } | null): Record<string, unknown> {
  const base: Record<string, unknown> = {
    acao: original ? 'editar' : 'lancar', empresa: f.empresa, credor_nome: f.credor_nome.trim(), credor_doc: soDigitos(f.credor_doc), fornecedor_id: f.fornecedor_id || '',
    descricao: f.descricao.trim(), categoria_id: f.categoria_id || '', valor: f.valor, vencimento: f.vencimento, competencia: primeiroDiaDoMes(f.competencia),
    rateio: rateioParaGravar(f.partes, f.dividir), referente_tipo: f.referente?.tipo || '', referente_id: f.referente?.id || '', referente_descricao: f.referente?.descricao || '',
    anexo: anexo?.caminho || '', anexo_nome: anexo?.nome || '',
  };
  if (original) { base.id = original.id; base.atualizado_em = original.atualizado_em; base.motivo = f.motivo.trim(); }
  else base.parcelas = Number(f.parcelas || '1');
  return base;
}

export function erroDoAnexo(a: { name: string; size: number; type: string } | null): string {
  if (!a) return '';
  if (a.size > MAXIMO_DO_ANEXO_MB * 1024 * 1024) return `O arquivo passa de ${MAXIMO_DO_ANEXO_MB} MB.`;
  if (!/^(application\/pdf|image\/(png|jpe?g|webp))$/.test(a.type) && !/\.(pdf|png|jpe?g|webp)$/i.test(a.name)) return 'Anexe o boleto ou a conta em PDF ou imagem (PNG, JPG, WEBP).';
  return '';
}

// ── A conta fixa ──
export type FormDaContaFixa = {
  empresa: string | null; credor_nome: string; credor_doc: string; fornecedor_id: string | null; descricao: string; categoria_id: string;
  valor: string; valor_muda: boolean; dia: string; inicio: string; fim: string;   // inicio e fim 'AAAA-MM'
  dividir: boolean; partes: ParteDigitada[]; referente: Referente | null; motivo: string;
  /** 23/12/2026: assinatura ou contrato; com cartão, em vez do título nasce a linha da fatura. */
  assinatura: boolean; cartao_id: string;
};
export type ContaFixa = {
  id: string; numero: string; descricao: string; empresa: string; credor_nome: string; credor_doc: string | null; fornecedor_id: string | null; valor: number;
  valor_muda: boolean; dia_vencimento: number; inicio: string; fim: string | null; categoria_id: string | null; categoria: string | null; ativo: boolean;
  referente_tipo: string | null; referente_id: string | null; referente_descricao: string | null;
  rateio: Array<{ centro_custo_id: string; percentual: number; codigo: string | null; nome: string | null }>;
  ultimo: { numero: string; competencia: string | null; situacao: string; valor: number | null; valor_a_confirmar: boolean } | null;
  titulos: number; criado_em: string; criado_por: string | null; atualizado_em: string;
  assinatura: boolean; cartao_id: string | null; cartao: string | null; cartao_final4: string | null; cartao_ativo: boolean;
  ultimo_cartao: { mes: string | null; dia: string | null; valor: number | null; fatura_mes: string | null; tirada: boolean } | null;
  historico: Array<{ em: string; por: string; acao: string; texto: string }>;
};
export type ContasFixasLidas = { hoje: string | null; contas: ContaFixa[] };

type Bruto = Record<string, unknown>;
const ehObjeto = (v: unknown): v is Bruto => !!v && typeof v === 'object' && !Array.isArray(v);
const texto = (v: unknown): string | null => (v == null || v === '' ? null : String(v));
const numero = (v: unknown): number | null => { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
const dia = (v: unknown): string | null => { const m = /^(\d{4}-\d{2}-\d{2})/.exec(String(v ?? '')); return m ? m[1] : null; };

/** A resposta de `financeiro_contas_fixas_ler`. Nulo = fora do formato (nunca vale como "nenhuma conta fixa"). */
export function lerContasFixas(b: unknown): ContasFixasLidas | null {
  if (!ehObjeto(b) || !Array.isArray(b.contas)) return null;
  const contas: ContaFixa[] = [];
  for (const c of b.contas) {
    if (!ehObjeto(c) || !texto(c.id) || !texto(c.numero) || numero(c.valor) == null || numero(c.dia_vencimento) == null || !dia(c.inicio)) return null;
    const u = ehObjeto(c.ultimo) ? c.ultimo : null;
    const uc = ehObjeto(c.ultimo_cartao) ? c.ultimo_cartao : null;
    contas.push({
      id: String(c.id), numero: String(c.numero), descricao: String(c.descricao ?? ''), empresa: String(c.empresa ?? ''), credor_nome: String(c.credor_nome ?? ''),
      credor_doc: texto(c.credor_doc), fornecedor_id: texto(c.fornecedor_id), valor: numero(c.valor) as number, valor_muda: c.valor_muda === true,
      dia_vencimento: numero(c.dia_vencimento) as number, inicio: dia(c.inicio) as string, fim: dia(c.fim), categoria_id: texto(c.categoria_id), categoria: texto(c.categoria),
      ativo: c.ativo !== false, referente_tipo: texto(c.referente_tipo), referente_id: texto(c.referente_id), referente_descricao: texto(c.referente_descricao),
      rateio: Array.isArray(c.rateio) ? c.rateio.filter(ehObjeto).map(r => ({ centro_custo_id: String(r.centro_custo_id ?? ''), percentual: numero(r.percentual) ?? 0, codigo: texto(r.codigo), nome: texto(r.nome) })) : [],
      ultimo: u ? { numero: String(u.numero ?? ''), competencia: dia(u.competencia), situacao: String(u.situacao ?? ''), valor: numero(u.valor), valor_a_confirmar: u.valor_a_confirmar === true } : null,
      titulos: numero(c.titulos) ?? 0, criado_em: String(c.criado_em ?? ''), criado_por: texto(c.criado_por), atualizado_em: String(c.atualizado_em ?? ''),
      assinatura: c.assinatura === true, cartao_id: texto(c.cartao_id), cartao: texto(c.cartao), cartao_final4: texto(c.cartao_final4), cartao_ativo: c.cartao_ativo !== false,
      ultimo_cartao: uc ? { mes: dia(uc.mes), dia: dia(uc.dia), valor: numero(uc.valor), fatura_mes: dia(uc.fatura_mes), tirada: uc.tirada === true } : null,
      historico: Array.isArray(c.historico) ? c.historico.filter(ehObjeto).map(h => ({ em: String(h.em ?? ''), por: String(h.por ?? ''), acao: String(h.acao ?? ''), texto: String(h.texto ?? '') })) : [],
    });
  }
  return { hoje: dia(b.hoje), contas };
}

/** O primeiro mês sugerido: o atual, se o dia do vencimento ainda não passou; senão o seguinte. Nunca antes de 12/2026. */
export function primeiroMesSugerido(diaDoVencimento: number, hoje: string): string {
  const ano = Number(hoje.slice(0, 4)), mes = Number(hoje.slice(5, 7)), d = Number(hoje.slice(8, 10));
  const venceEsteMes = Number.isInteger(diaDoVencimento) && Math.min(diaDoVencimento, ultimoDiaDoMes(ano, mes)) >= d;
  const alvo = venceEsteMes ? `${ano}-${p2(mes)}` : somarMeses(`${ano}-${p2(mes)}-01`, 1).slice(0, 7);
  return alvo < INICIO_DAS_CONTAS_AVULSAS.slice(0, 7) ? INICIO_DAS_CONTAS_AVULSAS.slice(0, 7) : alvo;
}
export const FORM_FIXA_VAZIO: FormDaContaFixa = {
  empresa: null, credor_nome: '', credor_doc: '', fornecedor_id: null, descricao: '', categoria_id: '', valor: '', valor_muda: false, dia: '', inicio: '', fim: '',
  dividir: false, partes: [{ centro_custo_id: '', pct: '100' }], referente: null, motivo: '', assinatura: false, cartao_id: '',
};
export function formDaContaFixa(c: ContaFixa): FormDaContaFixa {
  const partes = c.rateio.map(r => ({ centro_custo_id: r.centro_custo_id, pct: numeroParaCampo(r.percentual) }));
  return {
    empresa: c.empresa || null, credor_nome: c.credor_nome, credor_doc: c.credor_doc || '', fornecedor_id: c.fornecedor_id, descricao: c.descricao, categoria_id: c.categoria_id || '',
    valor: (Math.round(c.valor * 100) / 100).toFixed(2), valor_muda: c.valor_muda, dia: String(c.dia_vencimento), inicio: c.inicio.slice(0, 7), fim: c.fim ? c.fim.slice(0, 7) : '',
    dividir: partes.length > 1, partes: partes.length ? partes : [{ centro_custo_id: '', pct: '100' }],
    referente: c.referente_tipo && c.referente_id ? { tipo: c.referente_tipo, id: c.referente_id, descricao: c.referente_descricao || c.referente_id } : null, motivo: '',
    assinatura: c.assinatura, cartao_id: c.cartao_id || '',
  };
}
/** As mesmas recusas do banco (CP111 a CP117, CP152 a CP154), ditas antes de mandar. Vazio = pode mandar. */
export function erroDaContaFixa(f: FormDaContaFixa, hoje: string, cartoes?: { id: string; empresa: string; ativo: boolean }[]): string {
  if (f.descricao.trim().length < 3) return 'Descreva a conta fixa (3 letras ou mais): aluguel, internet, contador…';
  if (!f.empresa) return 'Escolha a empresa que paga a conta (ACN ou DETECH).';
  if (f.cartao_id && !f.assinatura) return 'Só a assinatura ou contrato se paga no cartão: marque que é uma assinatura.';
  if (f.cartao_id && cartoes) {
    const c = cartoes.find(x => x.id === f.cartao_id);
    if (!c) return 'Escolha um cartão ativo.';
    if (f.empresa !== c.empresa) return `A empresa que paga é a do cartão (${c.empresa}).`;
  }
  if (f.credor_nome.trim().length < 2) return 'Informe a quem se paga (o credor).';
  if (!docValido(f.credor_doc)) return 'O CPF tem 11 dígitos e o CNPJ, 14. Confira ou deixe em branco.';
  if (centavosDoValor(f.valor) == null) return 'Informe o valor da conta (maior que zero; na conta que muda, um valor de partida).';
  const d = Number(f.dia);
  if (!/^\d{1,2}$/.test(f.dia.trim()) || d < 1 || d > 31) return 'O dia do vencimento vai de 1 a 31 (31 num mês de 30 dias = o último dia).';
  const ini = primeiroDiaDoMes(f.inicio);
  if (!ini || ini < INICIO_DAS_CONTAS_AVULSAS || ini > limiteDoFuturo(hoje)) return 'O primeiro mês vai de 12/2026 até 5 anos à frente.';
  if (f.fim && (!primeiroDiaDoMes(f.fim) || primeiroDiaDoMes(f.fim) < ini)) return 'O último mês não pode vir antes do primeiro.';
  return erroDoRateio(rateioParaGravar(f.partes, f.dividir));
}
export function payloadDaContaFixa(f: FormDaContaFixa, original: ContaFixa | null): Record<string, unknown> {
  const base: Record<string, unknown> = {
    acao: original ? 'editar' : 'criar', descricao: f.descricao.trim(), empresa: f.empresa, credor_nome: f.credor_nome.trim(), credor_doc: soDigitos(f.credor_doc),
    fornecedor_id: f.fornecedor_id || '', valor: f.valor, valor_muda: f.valor_muda, dia_vencimento: Number(f.dia), inicio: primeiroDiaDoMes(f.inicio), fim: primeiroDiaDoMes(f.fim),
    rateio: rateioParaGravar(f.partes, f.dividir), categoria_id: f.categoria_id || '', referente_tipo: f.referente?.tipo || '', referente_id: f.referente?.id || '',
    referente_descricao: f.referente?.descricao || '', assinatura: f.assinatura, cartao_id: f.assinatura ? f.cartao_id : '',
  };
  if (original) { base.id = original.id; base.atualizado_em = original.atualizado_em; if (f.motivo.trim()) base.motivo = f.motivo.trim(); }
  return base;
}
/** "todo dia 10", "todo dia 31 (no mês curto, o último dia)". */
export const textoDoDia = (d: number): string => `todo dia ${d}${d > 28 ? ' (no mês curto, o último dia)' : ''}`;

// ── Assinaturas e contratos (23/12/2026, item 6 dos pedidos do Financeiro): uma visão DENTRO das contas fixas, com valor mensal, início, fim e se está vigente ──
/** Paga no cartão, o dia é o da cobrança (a linha nasce na fatura nesse dia); no boleto ou Pix, o do vencimento. */
export const textoDaCobranca = (d: number): string => `cobra todo dia ${d}${d > 28 ? ' (no mês curto, o último dia)' : ''}`;

export type VigenciaDaConta = 'comeca' | 'vigente' | 'encerrada' | 'desativada';
export const ROTULO_DA_VIGENCIA: Record<VigenciaDaConta, string> = { comeca: 'Ainda não começou', vigente: 'Vigente', encerrada: 'Encerrada', desativada: 'Desativada' };
/** Vigente = ativa e com o mês de hoje entre o primeiro e o último mês (os dois contam). */
export function vigenciaDaConta(c: Pick<ContaFixa, 'ativo' | 'inicio' | 'fim'>, hoje: string): VigenciaDaConta {
  if (!c.ativo) return 'desativada';
  const mes = hoje.slice(0, 7) + '-01';
  if (c.inicio > mes) return 'comeca';
  if (c.fim && c.fim < mes) return 'encerrada';
  return 'vigente';
}
/** O dia da cobrança deste mês (o dia 31 vale o último dia do mês curto), como AAAA-MM-DD. */
export function diaDaCobrancaNoMes(dia: number, hoje: string): string {
  const [a, m] = hoje.split('-').map(Number);
  const ultimo = new Date(Date.UTC(a, m, 0)).getUTCDate();
  return `${hoje.slice(0, 8)}${String(Math.min(dia, ultimo)).padStart(2, '0')}`;
}
/**
 * A assinatura no cartão que já devia ter a linha deste mês na fatura e não tem: a fatura já fechou, o cartão foi desativado ou a rotina não rodou. O Financeiro precisa saber,
 * porque a conferência com o PDF do banco só pega depois. Só avisa a partir do dia SEGUINTE ao da cobrança (a rotina roda de manhã) e quando a linha do mês nem foi tirada por alguém
 * (a linha que uma pessoa tirou conta como "tem": foi decisão dela). Não vale para o que é de antes do início das contas a pagar.
 */
export function linhaDoMesFaltando(c: ContaFixa, hoje: string): boolean {
  if (!c.assinatura || !c.cartao_id || !c.ativo || vigenciaDaConta(c, hoje) !== 'vigente') return false;
  const cobranca = diaDaCobrancaNoMes(c.dia_vencimento, hoje);
  if (cobranca >= hoje || cobranca < INICIO_DAS_CONTAS_AVULSAS) return false;
  return !(c.ultimo_cartao && (c.ultimo_cartao.mes ?? '') >= hoje.slice(0, 7) + '-01');
}
/** O valor de um mês: o da última linha na fatura (assinatura no cartão) ou o do último título (conta que muda); sem eles, o combinado na conta. */
export function valorMensalDaConta(c: ContaFixa): number {
  if (c.cartao_id && c.ultimo_cartao && !c.ultimo_cartao.tirada && c.ultimo_cartao.valor != null) return c.ultimo_cartao.valor;
  if (!c.cartao_id && c.valor_muda && c.ultimo && c.ultimo.situacao !== 'cancelado' && c.ultimo.valor != null) return c.ultimo.valor;
  return c.valor;
}
export const FILTROS_DAS_CONTAS = [{ id: 'todas', rotulo: 'Todas' }, { id: 'assinaturas', rotulo: 'Assinaturas' }, { id: 'contas', rotulo: 'Contas fixas' }] as const;
export type FiltroDasContas = typeof FILTROS_DAS_CONTAS[number]['id'];
export const passaNoFiltroDaConta = (filtro: string, c: Pick<ContaFixa, 'assinatura'>): boolean => filtro === 'assinaturas' ? c.assinatura : filtro === 'contas' ? !c.assinatura : true;
export type ResumoDasAssinaturas = { vigentes: number; total: number; porEmpresa: { empresa: string; quantas: number; total: number }[] };
/** O que as assinaturas vigentes custam por mês, de cada empresa e somado (em centavos inteiros). */
export function resumoDasAssinaturas(contas: ContaFixa[], hoje: string): ResumoDasAssinaturas {
  const porEmpresa = new Map<string, { quantas: number; centavos: number }>();
  let vigentes = 0, centavos = 0;
  for (const c of contas) {
    if (!c.assinatura || vigenciaDaConta(c, hoje) !== 'vigente') continue;
    const v = Math.round(valorMensalDaConta(c) * 100);
    const x = porEmpresa.get(c.empresa) || { quantas: 0, centavos: 0 };
    x.quantas++; x.centavos += v; porEmpresa.set(c.empresa, x);
    vigentes++; centavos += v;
  }
  return { vigentes, total: centavos / 100, porEmpresa: [...porEmpresa.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([empresa, x]) => ({ empresa, quantas: x.quantas, total: x.centavos / 100 })) };
}

// ── A conta a pagar em aberto no painel do centro de custo ──
export type ContaNoCentro = {
  titulo_id: string; numero: string; descricao: string | null; credor: string | null; empresa: string | null; centro_custo_id: string; percentual: number;
  competencia: string | null; vencimento: string | null; valor: number | null; valor_a_confirmar: boolean; origem: string; categoria_id: string | null;
  /** Só a conta de nota com centro vem paga (a sem nota, paga, já virou despesa). Banco antigo não manda: vale "aberto". */
  situacao: string; nota_numero: number | null;
};
/** A resposta de `centro_custo_contas_a_pagar`. Nulo = fora do formato. */
export function lerContasNoCentro(b: unknown): ContaNoCentro[] | null {
  if (!Array.isArray(b)) return null;
  const out: ContaNoCentro[] = [];
  for (const x of b) {
    if (!ehObjeto(x) || !texto(x.titulo_id) || !texto(x.centro_custo_id)) return null;
    out.push({ titulo_id: String(x.titulo_id), numero: String(x.numero ?? ''), descricao: texto(x.descricao), credor: texto(x.credor), empresa: texto(x.empresa),
      centro_custo_id: String(x.centro_custo_id), percentual: numero(x.percentual) ?? 0, competencia: dia(x.competencia), vencimento: dia(x.vencimento),
      valor: numero(x.valor), valor_a_confirmar: x.valor_a_confirmar === true, origem: String(x.origem ?? ''), categoria_id: texto(x.categoria_id),
      situacao: texto(x.situacao) ?? 'aberto', nota_numero: numero(x.nota_numero) });
  }
  return out;
}
/** As contas em aberto viram itens do painel do centro: COMPROMETIDO no mês da competência (a sem nota, paga, já é despesa e não vem aqui). A conta de NOTA com centro (25/12/2026) vem em aberto
 *  (comprometido) ou paga (realizado), porque ela não vira despesa. */
export function itensDasContasAPagar(contas: readonly ContaNoCentro[]): Array<Record<string, unknown>> {
  return contas.filter(c => c.competencia).map(c => {
    const v = Math.round((c.valor ?? 0) * 100) / 100;
    const daNota = c.origem.startsWith('nota_');
    const paga = c.situacao === 'pago';
    const status = daNota ? (paga ? 'Nota paga' : 'Nota de entrada') : c.valor_a_confirmar ? 'Conta a pagar (valor a confirmar)' : 'Conta a pagar';
    return {
      chave: `t${c.titulo_id}:${c.centro_custo_id}`, centroId: c.centro_custo_id, tipo: daNota ? 'nota' : 'conta', status,
      data: c.vencimento || '', ano: Number(String(c.competencia).slice(0, 4)), mes: Number(String(c.competencia).slice(5, 7)),
      numero: daNota && c.nota_numero != null ? `NF ${c.nota_numero} · ${c.numero}` : c.numero,
      descricao: c.descricao || (daNota ? c.credor || '' : ''), fornecedor: c.credor || '', categoriaId: c.categoria_id, valor: v, realizado: paga ? v : 0, comprometido: paga ? 0 : v, previsto: 0,
    };
  });
}

// ── Erros do banco ──
// Recusas que dizem que a tela está velha: o título ou a conta fixa sumiu (CP003), mudou (CP004), não está mais em aberto ou foi programado (CP141, CP142), a conta fixa mudou de situação (CP150).
export const CODIGOS_DA_CONTA_QUE_PEDEM_RELER = ['CP003', 'CP004', 'CP141', 'CP142', 'CP150'];
export function traduzirErroDaConta(code: string | null | undefined, message: string | null | undefined): { texto: string; reler: boolean } {
  const m = String(message || '').trim();
  return { texto: m || 'Não foi possível gravar. Tente de novo.', reler: CODIGOS_DA_CONTA_QUE_PEDEM_RELER.includes(String(code || '')) };
}
