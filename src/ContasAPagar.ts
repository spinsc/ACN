// Contas a pagar, P1 (10/12/2026, plano local MODULO_FISCAL/PLANO_CONTAS_A_PAGAR.md; decisões do Matheus Spinelli no mesmo dia): as regras da tela, puras (sem banco e sem import em tempo de
// execução, para o teste rodar sem abrir o sistema). Quem cria, cancela e reabre título por causa da nota é o banco (supabase/sql/financeiro_titulos_p1.sql); aqui só se lê, conta, filtra
// e se confere o que a pessoa digita antes de mandar (o banco confere tudo de novo).
//  • A NOTA MANDA: cada parcela do XML vira um título; a nota sem parcela gera UM título com o vencimento provisório no dia da emissão ("a confirmar").
//  • O que vence antes de 01/12/2026 é "antes do início" (o Focco pagava): fica fora dos totais.
//  • Regra dos dois CNPJ: total de cada empresa e o somado; o somado não conta o que é entre as duas (nota emitida pela outra empresa do grupo).
//  • P1 não paga nada: pagar, aprovar e travar é a P2.

export type OrigemDoTitulo = 'nota_parcela' | 'nota_sem_parcela' | 'nota_dividida';
export type CanceladoPor = 'pessoa' | 'nota' | 'troca';
export type EntradaDoHistorico = { em: string; por: string; acao: string; texto: string };
export type NotaDoTitulo = { emitente_nome: string | null; natureza: string | null; emissao_dia: string | null; so_pdf: boolean; valor_nf: number | null };
export type PedidoDoTitulo = { id: string; numero: string | null };

export type Titulo = {
  id: string; numero: string; empresa: string; origem: OrigemDoTitulo; chave: string; parcela_n: number; parcela_numero: string | null; parcelas_total: number | null;
  fornecedor_id: string | null; credor_nome: string; credor_doc: string | null; entre_empresas: boolean; nota_numero: number | null; nota_serie: number | null;
  emissao_dia: string | null; vencimento: string; vencimento_original: string | null; vencimento_a_confirmar: boolean; valor: number;
  situacao: 'aberto' | 'cancelado'; antes_do_inicio: boolean; ajustado_em: string | null; cancelado_em: string | null; cancelado_motivo: string | null;
  cancelado_origem: CanceladoPor | null; criado_em: string; atualizado_em: string; tipo_nota: string | null; pedidos: PedidoDoTitulo[];
  historico: EntradaDoHistorico[] | null; nota: NotaDoTitulo | null;
};
export type TitulosLidos = { titulos: Titulo[]; hoje: string | null; inicio: string | null };

export const INICIO_DAS_CONTAS = '2026-12-01';   // a mesma data da coluna `antes_do_inicio` do banco (decisão 3 do Matheus)
export const MOTIVO_MINIMO_DE_LETRAS = 5;
export const MAXIMO_DE_PARCELAS = 36;

// ── Ler a resposta do banco sem confiar nela ──────────────────────────────────────────────
type Bruto = Record<string, unknown>;
const ehObjeto = (v: unknown): v is Bruto => !!v && typeof v === 'object' && !Array.isArray(v);
const texto = (v: unknown): string | null => (v == null || v === '' ? null : String(v));
const numero = (v: unknown): number | null => { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
const dia = (v: unknown): string | null => { const m = /^(\d{4}-\d{2}-\d{2})/.exec(String(v ?? '')); return m ? m[1] : null; };
const ORIGENS: OrigemDoTitulo[] = ['nota_parcela', 'nota_sem_parcela', 'nota_dividida'];

/** Um título como o banco o manda. Sem id, número, vencimento ou valor válido, devolve nulo (a leitura toda vale como "o banco não respondeu o que era esperado"). */
export function lerTitulo(b: unknown): Titulo | null {
  if (!ehObjeto(b)) return null;
  const id = texto(b.id), numeroT = texto(b.numero), venc = dia(b.vencimento), valor = numero(b.valor), origem = String(b.origem ?? '') as OrigemDoTitulo;
  if (!id || !numeroT || !venc || valor == null || !ORIGENS.includes(origem)) return null;
  const situacao = b.situacao === 'cancelado' ? 'cancelado' : 'aberto';
  const canc = String(b.cancelado_origem ?? '');
  return {
    id, numero: numeroT, empresa: String(b.empresa ?? ''), origem, chave: String(b.chave ?? ''), parcela_n: numero(b.parcela_n) ?? 0, parcela_numero: texto(b.parcela_numero),
    parcelas_total: numero(b.parcelas_total), fornecedor_id: texto(b.fornecedor_id), credor_nome: String(b.credor_nome ?? '') || 'Fornecedor sem nome', credor_doc: texto(b.credor_doc),
    entre_empresas: b.entre_empresas === true, nota_numero: numero(b.nota_numero), nota_serie: numero(b.nota_serie), emissao_dia: dia(b.emissao_dia), vencimento: venc,
    vencimento_original: dia(b.vencimento_original), vencimento_a_confirmar: b.vencimento_a_confirmar === true, valor, situacao,
    // o banco calcula; se não vier, a mesma conta (a pessoa nunca vê um título fora do lugar)
    antes_do_inicio: typeof b.antes_do_inicio === 'boolean' ? b.antes_do_inicio : venc < INICIO_DAS_CONTAS,
    ajustado_em: texto(b.ajustado_em), cancelado_em: texto(b.cancelado_em), cancelado_motivo: texto(b.cancelado_motivo),
    cancelado_origem: canc === 'pessoa' || canc === 'nota' || canc === 'troca' ? canc : null,
    criado_em: String(b.criado_em ?? ''), atualizado_em: String(b.atualizado_em ?? ''), tipo_nota: texto(b.tipo_nota),
    pedidos: Array.isArray(b.pedidos) ? b.pedidos.filter(ehObjeto).map(p => ({ id: String(p.id ?? ''), numero: texto(p.numero) })).filter(p => p.id) : [],
    historico: Array.isArray(b.historico) ? b.historico.filter(ehObjeto).map(h => ({ em: String(h.em ?? ''), por: String(h.por ?? ''), acao: String(h.acao ?? ''), texto: String(h.texto ?? '') })) : null,
    nota: ehObjeto(b.nota) ? { emitente_nome: texto(b.nota.emitente_nome), natureza: texto(b.nota.natureza), emissao_dia: dia(b.nota.emissao_dia), so_pdf: b.nota.so_pdf === true, valor_nf: numero(b.nota.valor_nf) } : null,
  };
}

/** A resposta inteira. Nulo = a resposta não tem o formato esperado (nunca vale como "nenhum título"). */
export function lerTitulos(bruto: unknown): TitulosLidos | null {
  if (!ehObjeto(bruto) || !Array.isArray(bruto.titulos)) return null;
  const titulos: Titulo[] = [];
  for (const b of bruto.titulos) { const t = lerTitulo(b); if (!t) return null; titulos.push(t); }
  return { titulos, hoje: dia(bruto.hoje), inicio: dia(bruto.inicio) };
}

// ── Datas (texto AAAA-MM-DD, nunca o fuso do navegador) ───────────────────────────────────
const emUtc = (d: string) => { const [a, m, x] = d.split('-').map(Number); return Date.UTC(a, m - 1, x); };
export function diaExiste(d: string | null | undefined): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d ?? ''));
  if (!m) return false;
  const t = new Date(emUtc(String(d)));
  return t.getUTCFullYear() === Number(m[1]) && t.getUTCMonth() + 1 === Number(m[2]) && t.getUTCDate() === Number(m[3]);
}
/** Dias de `de` até `ate` (negativo = `ate` já passou). */
export const diasEntre = (de: string, ate: string): number => Math.round((emUtc(ate) - emUtc(de)) / 86400000);
export function somarDias(d: string, n: number): string { const t = new Date(emUtc(d) + n * 86400000); return t.toISOString().slice(0, 10); }
export const dataBR = (d: string | null | undefined): string => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d ?? '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : '—'; };

// ── Onde o título está ────────────────────────────────────────────────────────────────────
export type Prazo = 'cancelado' | 'antes' | 'vencido' | 'hoje' | 'semana' | 'mes' | 'depois';
export function prazoDoTitulo(t: Pick<Titulo, 'situacao' | 'antes_do_inicio' | 'vencimento'>, hoje: string): Prazo {
  if (t.situacao === 'cancelado') return 'cancelado';
  if (t.antes_do_inicio) return 'antes';
  const d = diasEntre(hoje, t.vencimento);
  if (d < 0) return 'vencido';
  if (d === 0) return 'hoje';
  if (d <= 7) return 'semana';
  if (d <= 30) return 'mes';
  return 'depois';
}

export type FamiliaDoSelo = 'erro' | 'atencao' | 'ok' | 'neutro' | 'info';
/** O selo do vencimento: vermelho = pede ação (vencido, vence hoje, a confirmar). */
export function seloDoVencimento(t: Titulo, hoje: string): { texto: string; familia: FamiliaDoSelo } {
  const p = prazoDoTitulo(t, hoje);
  if (p === 'cancelado') return { texto: 'Cancelado', familia: 'neutro' };
  if (p === 'antes') return { texto: t.vencimento_a_confirmar ? 'Antes do início · a confirmar' : 'Antes do início', familia: 'neutro' };
  if (t.vencimento_a_confirmar) return { texto: 'Vencimento a confirmar', familia: 'erro' };
  const d = diasEntre(hoje, t.vencimento);
  if (p === 'vencido') return { texto: d === -1 ? 'Venceu ontem' : `Vencido há ${-d} dias`, familia: 'erro' };
  if (p === 'hoje') return { texto: 'Vence hoje', familia: 'erro' };
  if (p === 'semana') return { texto: d === 1 ? 'Vence amanhã' : `Vence em ${d} dias`, familia: 'atencao' };
  return { texto: `Vence em ${d} dias`, familia: 'info' };
}

// ── Contas (em centavos inteiros: somar reais com vírgula erra no último centavo) ──────────
export const centavos = (v: number): number => Math.round(v * 100);
export const reais = (c: number): number => c / 100;
export type Soma = { qtd: number; centavos: number };
const zero = (): Soma => ({ qtd: 0, centavos: 0 });
const somar = (s: Soma, t: Titulo) => { s.qtd += 1; s.centavos += centavos(t.valor); };

export type ResumoDosTitulos = {
  vencidos: Soma; hoje: Soma; semana: Soma; mes: Soma; aberto: Soma; confirmar: number; antes: number; cancelados: number;
  porEmpresa: Record<string, Soma>; somado: Soma; entreEmpresas: Soma;
};
/**
 * Os números do alto da tela, sobre os títulos já filtrados pela empresa. `semana` = vencem de amanhã a 7 dias; `mes` = de amanhã a 30 dias (inclui a semana); "a confirmar" só conta o que
 * está dentro do período. Com "Todas" as empresas, os números de dinheiro não contam o que é ENTRE as duas (regra dos dois CNPJ); escolhida uma empresa, contam.
 */
export function resumoDosTitulos(titulos: Titulo[], hoje: string, todasAsEmpresas: boolean): ResumoDosTitulos {
  const r: ResumoDosTitulos = { vencidos: zero(), hoje: zero(), semana: zero(), mes: zero(), aberto: zero(), confirmar: 0, antes: 0, cancelados: 0, porEmpresa: {}, somado: zero(), entreEmpresas: zero() };
  for (const t of titulos) {
    const p = prazoDoTitulo(t, hoje);
    if (p === 'cancelado') { r.cancelados += 1; continue; }
    if (p === 'antes') { r.antes += 1; continue; }
    if (!r.porEmpresa[t.empresa]) r.porEmpresa[t.empresa] = zero();
    somar(r.porEmpresa[t.empresa], t);
    if (t.entre_empresas) somar(r.entreEmpresas, t); else somar(r.somado, t);
    if (t.vencimento_a_confirmar) r.confirmar += 1;
    if (todasAsEmpresas && t.entre_empresas) continue;
    somar(r.aberto, t);
    if (p === 'vencido') somar(r.vencidos, t);
    else if (p === 'hoje') somar(r.hoje, t);
    if (p === 'semana') { somar(r.semana, t); somar(r.mes, t); }
    else if (p === 'mes') somar(r.mes, t);
  }
  return r;
}

// ── Filtro e ordem ────────────────────────────────────────────────────────────────────────
export type Mostrar = 'abertos' | 'vencidos' | 'hoje' | 'semana' | 'mes' | 'confirmar' | 'antes' | 'cancelados' | 'todos';
export const MOSTRAR: Mostrar[] = ['abertos', 'vencidos', 'hoje', 'semana', 'mes', 'confirmar', 'antes', 'cancelados', 'todos'];
export type FiltroDosTitulos = { mostrar: Mostrar; busca: string; de: string; ate: string };
export const FILTRO_DE_PARTIDA: FiltroDosTitulos = { mostrar: 'abertos', busca: '', de: '', ate: '' };

const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const soDigitos = (s: string) => s.replace(/\D/g, '');

export function passaNoMostrar(t: Titulo, m: Mostrar, hoje: string): boolean {
  const p = prazoDoTitulo(t, hoje);
  switch (m) {
    case 'abertos': return p !== 'cancelado' && p !== 'antes';
    case 'vencidos': return p === 'vencido';
    case 'hoje': return p === 'hoje';
    case 'semana': return p === 'semana';
    case 'mes': return p === 'semana' || p === 'mes';
    case 'confirmar': return p !== 'cancelado' && p !== 'antes' && t.vencimento_a_confirmar;
    case 'antes': return p === 'antes';
    case 'cancelados': return p === 'cancelado';
    default: return true;
  }
}

export function tituloCombinaComABusca(t: Titulo, busca: string): boolean {
  const b = normalizar(busca);
  if (!b) return true;
  const digitos = soDigitos(busca);
  const textoDoTitulo = normalizar([t.numero, t.credor_nome, t.nota_numero != null ? `nf ${t.nota_numero}` : '', ...t.pedidos.map(p => p.numero || '')].join(' '));
  if (textoDoTitulo.includes(b)) return true;
  if (digitos.length >= 3 && ((t.credor_doc || '').includes(digitos) || String(t.nota_numero ?? '') === digitos.replace(/^0+/, ''))) return true;
  return false;
}

export function filtrarTitulos(titulos: Titulo[], f: FiltroDosTitulos, hoje: string): Titulo[] {
  return titulos.filter(t => passaNoMostrar(t, f.mostrar, hoje) && tituloCombinaComABusca(t, f.busca)
    && (!f.de || t.vencimento >= f.de) && (!f.ate || t.vencimento <= f.ate));
}

/** Do vencimento mais antigo para o mais novo; no mesmo dia, o maior valor primeiro. Os cancelados, do cancelamento mais recente. */
export function ordenarTitulos(titulos: Titulo[]): Titulo[] {
  return [...titulos].sort((a, b) => {
    if (a.situacao !== b.situacao) return a.situacao === 'aberto' ? -1 : 1;
    if (a.situacao === 'cancelado') return String(b.cancelado_em).localeCompare(String(a.cancelado_em));
    return a.vencimento.localeCompare(b.vencimento) || b.valor - a.valor || a.numero.localeCompare(b.numero);
  });
}

// ── Textos ────────────────────────────────────────────────────────────────────────────────
export const nomeDaNota = (t: Pick<Titulo, 'nota_numero' | 'nota_serie'>): string => `NF ${t.nota_numero ?? '—'}${t.nota_serie != null ? `/${t.nota_serie}` : ''}`;
export function textoDaParcela(t: Pick<Titulo, 'origem' | 'parcela_n' | 'parcelas_total' | 'parcela_numero'>): string {
  if (t.origem === 'nota_sem_parcela') return 'nota sem parcela no XML';
  const de = t.parcelas_total ? ` de ${t.parcelas_total}` : '';
  if (t.origem === 'nota_dividida') return `parcela ${t.parcela_n}${de} (dividida)`;
  return `parcela ${t.parcela_n}${de}${t.parcela_numero && t.parcela_numero !== String(t.parcela_n) ? ` · nº ${t.parcela_numero}` : ''}`;
}
export const ROTULO_DO_TIPO_DA_NOTA: Record<string, string> = {
  industrializacao: 'Industrialização', revenda: 'Revenda', uso_consumo: 'Uso e consumo', ativo: 'Ativo imobilizado', remessa_cliente: 'Remessa de cliente', outra: 'Outra',
};
export const rotuloDoTipoDaNota = (tipo: string | null): string => (tipo ? ROTULO_DO_TIPO_DA_NOTA[tipo] || tipo : 'tipo ainda não confirmado');
export function textoDoCancelamento(t: Pick<Titulo, 'cancelado_origem' | 'cancelado_motivo'>): string {
  const quem = t.cancelado_origem === 'pessoa' ? 'Cancelado por uma pessoa' : 'Cancelado pelo sistema, por causa da nota';
  return `${quem}${t.cancelado_motivo ? `: ${t.cancelado_motivo}` : '.'}`;
}
export const formatarReais = (c: number): string => reais(c).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// ── O que a pessoa pode fazer, e o que ela digitou ────────────────────────────────────────
export const podeMexerNoVencimento = (t: Titulo): boolean => t.situacao === 'aberto';
export const podeDividir = (t: Titulo): boolean => t.situacao === 'aberto' && t.origem === 'nota_sem_parcela';
export const podeCancelar = (t: Titulo): boolean => t.situacao === 'aberto';
export const podeReabrir = (t: Titulo): boolean => t.situacao === 'cancelado' && t.cancelado_origem === 'pessoa';
/** Mudar um vencimento que já estava certo (veio do XML ou alguém já confirmou) pede motivo; confirmar o provisório, não. */
export const vencimentoPedeMotivo = (t: Titulo): boolean => !t.vencimento_a_confirmar;

const limitesDaData = (hoje: string) => ({ min: '2020-01-01', max: somarDias(hoje, 1830) });
const dataValida = (d: string, hoje: string) => { const l = limitesDaData(hoje); return diaExiste(d) && d >= l.min && d <= l.max; };

/** As mesmas recusas do banco (CP011, CP012 e CP013), ditas antes de mandar. Vazio = pode mandar. */
export function erroDoVencimento(t: Titulo, novo: string, motivo: string, hoje: string): string {
  if (!dataValida(novo, hoje)) return 'Informe um vencimento válido (de 2020 até 5 anos à frente).';
  if (!t.vencimento_a_confirmar && novo === t.vencimento) return 'O vencimento já é este dia. Nada mudou.';
  if (vencimentoPedeMotivo(t) && motivo.trim().length < MOTIVO_MINIMO_DE_LETRAS) return `Diga o motivo de mudar um vencimento que já estava certo (${MOTIVO_MINIMO_DE_LETRAS} letras ou mais).`;
  return '';
}

export type ParcelaDigitada = { vencimento: string; valor: string };   // `valor` é o texto canônico do CampoMoeda ("200.01")

/** Divide em `n` parcelas iguais (a última leva o resto dos centavos), a primeira em `primeiro` e as outras a cada `intervalo` dias. */
export function parcelasIguais(totalCentavos: number, n: number, primeiro: string, intervalo: number): ParcelaDigitada[] {
  if (!Number.isInteger(n) || n < 1 || !diaExiste(primeiro)) return [];
  const base = Math.floor(totalCentavos / n);
  return Array.from({ length: n }, (_, i) => {
    const c = i === n - 1 ? totalCentavos - base * (n - 1) : base;
    return { vencimento: somarDias(primeiro, i * Math.max(0, Math.round(intervalo))), valor: (c / 100).toFixed(2) };
  });
}

/** Centavos de um valor digitado (texto canônico). Nulo = não é número com até dois centavos maior que zero. */
export function centavosDigitados(v: string): number | null {
  const s = String(v ?? '').trim();
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const c = Math.round(Number(s) * 100);
  return c > 0 ? c : null;
}

/** As mesmas recusas do banco (CP021, CP022 e CP023), ditas antes de mandar. Vazio = pode mandar. */
export function erroDaDivisao(totalCentavos: number, parcelas: ParcelaDigitada[], hoje: string): string {
  if (parcelas.length < 2 || parcelas.length > MAXIMO_DE_PARCELAS) return `Divida em 2 a ${MAXIMO_DE_PARCELAS} parcelas.`;
  let soma = 0;
  for (let i = 0; i < parcelas.length; i++) {
    const c = centavosDigitados(parcelas[i].valor);
    if (c == null) return `Parcela ${i + 1}: informe um valor maior que zero, com até dois centavos.`;
    if (!dataValida(parcelas[i].vencimento, hoje)) return `Parcela ${i + 1}: informe um vencimento válido (de 2020 até 5 anos à frente).`;
    soma += c;
  }
  if (soma !== totalCentavos) {
    const dif = totalCentavos - soma;
    return `A soma das parcelas (${formatarReais(soma)}) não é o valor do título (${formatarReais(totalCentavos)}): ${dif > 0 ? 'faltam' : 'sobram'} ${formatarReais(Math.abs(dif))}.`;
  }
  return '';
}

export const erroDoMotivo = (motivo: string, oQue: string): string =>
  motivo.trim().length < MOTIVO_MINIMO_DE_LETRAS ? `Diga o motivo de ${oQue} (${MOTIVO_MINIMO_DE_LETRAS} letras ou mais).` : '';

// Recusas que pedem reler: o título não existe mais (CP003) ou mudou depois de aberto (CP004).
export const CODIGOS_QUE_PEDEM_RELER = ['CP003', 'CP004'];
export function traduzirErroDoTitulo(code: string | null | undefined, message: string | null | undefined): { texto: string; reler: boolean } {
  const reler = CODIGOS_QUE_PEDEM_RELER.includes(String(code || ''));
  const m = String(message || '').trim();
  return { texto: m || 'Não foi possível gravar. Tente de novo.', reler };
}
