// Controle dos veículos: nota de remessa da concessionária x nota de retorno (16/12/2026, pedido do setor financeiro).
// Regras puras. Decisões do Matheus no mesmo dia: só veículos; a remessa informa que o carro está conosco e sempre tem de sair a nota de retorno; OP sem remessa só avisa;
// a nota pode chegar antes da OP, depois ou nunca; o sistema liga sozinho o que puder, pelo chassi.
// O banco só guarda e devolve (fiscal_veiculos_ler); a conta de quem já teve retorno é daqui.

export type EntradaDeVeiculo = {
  chave: string; chassi: string; numero: string; serie: string; dia: string; emitente: string; emitente_cnpj: string; empresa: string;
  autorizada: boolean | null; tipo_classificado: string; cfops: string[]; cancelada: boolean;
};
export type EmitidaDeVeiculo = {
  chave: string; numero: string; serie: string; dia: string; empresa: string; destinatario: string; autorizada: boolean | null;
  chassis: string[]; refs: string[]; cfops: string[]; cancelada: boolean;
};
export type TipoDeRegistro = 'remessa' | 'retorno' | 'vinculo_op' | 'sem_remessa';
export type RegistroDeVeiculo = {
  id: string; tipo: TipoDeRegistro; chassi: string; remessa_chave: string; op_id: string; empresa: string; numero: string; serie: string;
  emitente: string; emitente_cnpj: string; dia: string; natureza: string; arquivo: string; motivo: string; por: string; por_id: string; em: string;
};
export type OpDoVeiculo = {
  id: string; opl: string; chassi: string; status: string; fluxo: string; cliente: string; numero_nf: string; nf_em: string; empresa: string; chegou_em: string; criada_em: string;
};
export type LeituraDosVeiculos = { entradas: EntradaDeVeiculo[]; emitidas: EmitidaDeVeiculo[]; registros: RegistroDeVeiculo[]; ops: OpDoVeiculo[] };

const texto = (v: unknown): string => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');
const lista = (v: unknown): string[] => (Array.isArray(v) ? v.map(texto).filter(Boolean) : []);
const objetos = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object') : []);

/** Lê a resposta de `fiscal_veiculos_ler`. Resposta fora do formato é ERRO, nunca "nenhum veículo". */
export function lerLeituraDosVeiculos(resposta: unknown): { dados: LeituraDosVeiculos; erro: '' } | { dados: null; erro: string } {
  const r = resposta as Record<string, unknown> | null;
  if (!r || typeof r !== 'object' || !['entradas', 'emitidas', 'registros', 'ops'].every(c => Array.isArray(r[c]))) return { dados: null, erro: 'O banco não respondeu o que era esperado.' };
  const autorizada = (v: unknown): boolean | null => (typeof v === 'boolean' ? v : null);
  return {
    erro: '',
    dados: {
      entradas: objetos(r.entradas).map(e => ({
        chave: texto(e.chave), chassi: normalizarChassi(e.chassi), numero: texto(e.numero), serie: texto(e.serie), dia: texto(e.dia), emitente: texto(e.emitente), emitente_cnpj: texto(e.emitente_cnpj),
        empresa: texto(e.empresa), autorizada: autorizada(e.autorizada), tipo_classificado: texto(e.tipo_classificado), cfops: lista(e.cfops), cancelada: e.cancelada === true,
      })),
      emitidas: objetos(r.emitidas).map(e => ({
        chave: texto(e.chave), numero: texto(e.numero), serie: texto(e.serie), dia: texto(e.dia), empresa: texto(e.empresa), destinatario: texto(e.destinatario), autorizada: autorizada(e.autorizada),
        chassis: lista(e.chassis).map(normalizarChassi), refs: lista(e.refs), cfops: lista(e.cfops), cancelada: e.cancelada === true,
      })),
      registros: objetos(r.registros).map(e => ({
        id: texto(e.id), tipo: texto(e.tipo) as TipoDeRegistro, chassi: normalizarChassi(e.chassi), remessa_chave: texto(e.remessa_chave), op_id: texto(e.op_id), empresa: texto(e.empresa),
        numero: texto(e.numero), serie: texto(e.serie), emitente: texto(e.emitente), emitente_cnpj: texto(e.emitente_cnpj), dia: texto(e.dia), natureza: texto(e.natureza), arquivo: texto(e.arquivo),
        motivo: texto(e.motivo), por: texto(e.por), por_id: texto(e.por_id), em: texto(e.em),
      })),
      ops: objetos(r.ops).map(o => ({
        id: texto(o.id), opl: texto(o.opl), chassi: normalizarChassi(o.chassi), status: texto(o.status), fluxo: texto(o.fluxo), cliente: texto(o.cliente), numero_nf: texto(o.numero_nf),
        nf_em: texto(o.nf_em), empresa: texto(o.empresa), chegou_em: texto(o.chegou_em), criada_em: texto(o.criada_em),
      })),
    },
  };
}

// ── Chassi e CFOP ──
export function normalizarChassi(v: unknown): string {
  return texto(v).toUpperCase().replace(/[^A-Z0-9]/g, '');
}
/** 17 caracteres, sem I, O e Q (o mesmo do banco). */
export function chassiValido(v: unknown): boolean {
  return /^[A-HJ-NPR-Z0-9]{17}$/.test(normalizarChassi(v));
}
/** A mesma conta do gatilho do banco: "CHASSI" seguido de até 6 caracteres que não são letra, número nem "<", e 17 caracteres. */
export function chassisNoXml(xml: string): string[] {
  const achados = String(xml || '').toUpperCase().matchAll(/CHASSI[^A-Z0-9<]{0,6}([A-HJ-NPR-Z0-9]{17})(?![A-Z0-9])/g);
  return [...new Set([...achados].map(m => m[1]))];
}

export type Natureza = 'industrializacao' | 'demonstracao' | 'outra';
const CFOP_INDUSTRIALIZACAO = ['5901', '6901', '5924', '6924'];
const CFOP_DEMONSTRACAO = ['5912', '6912'];
const CFOP_OUTRA_REMESSA = ['5908', '6908', '5915', '6915'];   // comodato e conserto
export const CFOP_DE_RETORNO = ['5902', '6902', '5903', '6903', '5925', '6925', '5913', '6913', '5916', '6916', '5909', '6909'];
const algum = (cfops: readonly string[], alvo: readonly string[]) => cfops.some(c => alvo.includes(c));

export function ehCfopDeRemessa(cfops: readonly string[]): boolean {
  return algum(cfops, CFOP_INDUSTRIALIZACAO) || algum(cfops, CFOP_DEMONSTRACAO) || algum(cfops, CFOP_OUTRA_REMESSA);
}
export function naturezaDaRemessa(cfops: readonly string[]): Natureza {
  if (algum(cfops, CFOP_DEMONSTRACAO)) return 'demonstracao';
  return algum(cfops, CFOP_INDUSTRIALIZACAO) ? 'industrializacao' : 'outra';
}
export const ROTULO_DA_NATUREZA: Record<Natureza, string> = { industrializacao: 'Industrialização', demonstracao: 'Demonstração', outra: 'Outra remessa' };

/** A nota de entrada é remessa de veículo? O que uma pessoa classificou manda; sem classificação, vale o CFOP da nota (um carro comprado, 5102, fica de fora). */
export function entradaEhRemessa(e: Pick<EntradaDeVeiculo, 'tipo_classificado' | 'cfops' | 'autorizada'>): boolean {
  if (e.autorizada === false) return false;
  if (e.tipo_classificado) return e.tipo_classificado === 'remessa_cliente';
  return ehCfopDeRemessa(e.cfops);
}

// ── A linha do controle: um veículo numa remessa ──
export type Retorno = { numero: string; dia: string; chave: string; registroId: string; por: string; manual: boolean };
export type Situacao = 'retornado' | 'falta_faturada' | 'falta_cancelada' | 'em_posse' | 'remessa_cancelada';
export type LinhaDeVeiculo = {
  chave: string;                 // chave de acesso da remessa ('' quando só o número foi informado)
  id: string;                    // identificador da linha na tela
  chassi: string; numero: string; serie: string; dia: string; emitente: string; emitente_cnpj: string; empresa: string; natureza: Natureza;
  origem: 'entrada' | 'anexo'; arquivo: string; registroId: string; anexadoPor: string;
  op: OpDoVeiculo | null; outrasOps: number; vinculoId: string;
  retorno: Retorno | null; situacao: Situacao;
};

export const OP_FATURADA = ['Faturado', 'Faturado e Disponivel para Entrega'];
const semZeros = (n: string) => n.replace(/^0+/, '');
const porDia = <T extends { dia: string }>(a: T, b: T) => (a.dia || '9999').localeCompare(b.dia || '9999');

/** Junta o que veio das notas guardadas com o que foi anexado na OP (a mesma remessa vira uma linha só) e acha a OP e o retorno de cada veículo. */
export function montarLinhas(dados: LeituraDosVeiculos): LinhaDeVeiculo[] {
  const linhas: LinhaDeVeiculo[] = [];
  for (const e of dados.entradas) {
    if (!entradaEhRemessa(e)) continue;
    linhas.push({
      chave: e.chave, id: `${e.chave}|${e.chassi}`, chassi: e.chassi, numero: e.numero, serie: e.serie, dia: e.dia, emitente: e.emitente, emitente_cnpj: e.emitente_cnpj, empresa: e.empresa,
      natureza: naturezaDaRemessa(e.cfops), origem: 'entrada', arquivo: '', registroId: '', anexadoPor: '', op: null, outrasOps: 0, vinculoId: '', retorno: null,
      situacao: e.cancelada ? 'remessa_cancelada' : 'em_posse',
    });
  }
  const anexos = dados.registros.filter(r => r.tipo === 'remessa');
  const opPorAnexo = new Map<string, string>();
  for (const r of anexos) {
    const igual = linhas.find(l => l.chassi === r.chassi && ((!!r.remessa_chave && l.chave === r.remessa_chave)
      || (!r.remessa_chave && semZeros(l.numero) === semZeros(r.numero) && (!r.emitente_cnpj || l.emitente_cnpj === r.emitente_cnpj))));
    const linha = igual || ({
      chave: r.remessa_chave, id: r.id, chassi: r.chassi, numero: r.numero, serie: r.serie, dia: r.dia, emitente: r.emitente, emitente_cnpj: r.emitente_cnpj, empresa: r.empresa,
      natureza: (r.natureza || 'outra') as Natureza, origem: 'anexo', arquivo: '', registroId: '', anexadoPor: '', op: null, outrasOps: 0, vinculoId: '', retorno: null, situacao: 'em_posse',
    } satisfies LinhaDeVeiculo);
    linha.arquivo = linha.arquivo || r.arquivo;
    linha.registroId = linha.registroId || r.id;
    linha.anexadoPor = linha.anexadoPor || r.por;
    if (r.op_id) opPorAnexo.set(linha.id, r.op_id);
    if (!igual) linhas.push(linha);
  }
  ligarOps(linhas, dados, opPorAnexo);
  ligarRetornos(linhas, dados);
  for (const l of linhas) l.situacao = situacaoDaLinha(l);
  return linhas;
}

function situacaoDaLinha(l: LinhaDeVeiculo): Situacao {
  if (l.situacao === 'remessa_cancelada') return 'remessa_cancelada';
  if (l.retorno) return 'retornado';
  if (l.op && OP_FATURADA.includes(l.op.status)) return 'falta_faturada';
  return l.op?.status === 'Cancelado' ? 'falta_cancelada' : 'em_posse';
}

function ligarOps(linhas: LinhaDeVeiculo[], dados: LeituraDosVeiculos, opPorAnexo: Map<string, string>) {
  const porId = new Map(dados.ops.map(o => [o.id, o]));
  const vinculos = dados.registros.filter(r => r.tipo === 'vinculo_op');
  for (const l of linhas) {
    const vinculo = vinculos.find(v => v.chassi === l.chassi && v.remessa_chave === l.chave) || vinculos.find(v => v.chassi === l.chassi && !v.remessa_chave);
    // o mesmo carro pode voltar meses depois: cada remessa fica com a OP aberta mais perto do dia da nota (a cancelada só se não houver outra)
    const distancia = (o: OpDoVeiculo) => Math.abs(diasDesde(l.dia, o.criada_em.slice(0, 10)) ?? 100000);
    const mesmoChassi = dados.ops.filter(o => o.chassi === l.chassi)
      .sort((a, b) => Number(a.status === 'Cancelado') - Number(b.status === 'Cancelado') || distancia(a) - distancia(b) || b.criada_em.localeCompare(a.criada_em));
    const escolhida = (vinculo && porId.get(vinculo.op_id)) || porId.get(opPorAnexo.get(l.id) || '') || mesmoChassi[0] || null;
    l.op = escolhida;
    l.vinculoId = vinculo ? vinculo.id : '';
    l.outrasOps = mesmoChassi.filter(o => o.id !== escolhida?.id && o.status !== 'Cancelado').length;
  }
}

// Cada nota de retorno baixa UMA remessa de cada veículo. Primeiro a que cita a chave da remessa; depois, a do mesmo chassi e da mesma empresa emitida depois dela; por fim o que foi digitado.
function ligarRetornos(linhas: LinhaDeVeiculo[], dados: LeituraDosVeiculos) {
  const validas = dados.emitidas.filter(n => !n.cancelada && n.autorizada !== false && algum(n.cfops, CFOP_DE_RETORNO)).sort(porDia);
  const usadas = new Set<string>();
  const abertas = linhas.filter(l => l.situacao !== 'remessa_cancelada').sort(porDia);
  const daMesmaNota = (chave: string) => abertas.filter(l => chave && l.chave === chave).length;
  const baixar = (l: LinhaDeVeiculo, n: EmitidaDeVeiculo) => {
    l.retorno = { numero: n.numero, dia: n.dia, chave: n.chave, registroId: '', por: '', manual: false };
    usadas.add(`${n.chave}|${l.chassi}`);
  };
  for (const l of abertas) {
    // sem chassi no retorno só vale pela chave quando a remessa é de um veículo só: senão a devolução de um baixaria os outros
    const n = validas.find(x => !!l.chave && x.refs.includes(l.chave) && !usadas.has(`${x.chave}|${l.chassi}`) && (x.chassis.includes(l.chassi) || (!x.chassis.length && daMesmaNota(l.chave) === 1)));
    if (n) baixar(l, n);
  }
  for (const l of abertas) {
    if (l.retorno) continue;
    // pelo chassi só quando a nota de retorno não cita remessa nenhuma (ou a remessa daqui não tem chave): se cita outra, é dela
    const n = validas.find(x => x.chassis.includes(l.chassi) && !usadas.has(`${x.chave}|${l.chassi}`) && (!x.refs.length || !l.chave)
      && (!l.empresa || !x.empresa || l.empresa === x.empresa) && (!l.dia || !x.dia || x.dia >= l.dia));
    if (n) baixar(l, n);
  }
  const digitados = dados.registros.filter(r => r.tipo === 'retorno');
  const gastos = new Set<string>();
  for (const l of [...abertas.filter(x => x.chave), ...abertas.filter(x => !x.chave)]) {
    if (l.retorno) continue;
    const r = digitados.find(x => !gastos.has(x.id) && x.chassi === l.chassi && x.remessa_chave === l.chave) || digitados.find(x => !gastos.has(x.id) && x.chassi === l.chassi && !x.remessa_chave);
    if (!r) continue;
    gastos.add(r.id);
    l.retorno = { numero: r.numero, dia: r.dia, chave: '', registroId: r.id, por: r.por, manual: true };
  }
}

// ── OPs com o carro aqui e nenhuma nota de remessa ──
export type OpSemRemessa = { op: OpDoVeiculo; chassiRuim: boolean; semNotaId: string; motivo: string; por: string };
const FLUXOS_COM_CARRO = ['adaptacao_matriz', ''];

export function opsSemRemessa(dados: LeituraDosVeiculos, linhas: LinhaDeVeiculo[]): OpSemRemessa[] {
  const comNota = new Set<string>();
  for (const l of linhas) {
    if (l.situacao === 'remessa_cancelada') continue;
    comNota.add(l.chassi);
    if (l.op) comNota.add(l.op.id);
  }
  const marcas = new Map(dados.registros.filter(r => r.tipo === 'sem_remessa').map(r => [r.op_id, r]));
  return dados.ops
    .filter(o => !!o.chassi && o.status !== 'Cancelado' && !OP_FATURADA.includes(o.status) && FLUXOS_COM_CARRO.includes(o.fluxo) && !comNota.has(o.chassi) && !comNota.has(o.id))
    .map(o => { const m = marcas.get(o.id); return { op: o, chassiRuim: !chassiValido(o.chassi), semNotaId: m?.id || '', motivo: m?.motivo || '', por: m?.por || '' }; })
    .sort((a, b) => a.op.opl.localeCompare(b.op.opl));
}

// ── Números, filtros e ordem ──
export const URGENTES: Situacao[] = ['falta_faturada', 'falta_cancelada'];
export const faltaRetorno = (l: LinhaDeVeiculo) => l.situacao === 'em_posse' || URGENTES.includes(l.situacao);

export type ResumoDosVeiculos = { recebidos: number; comRetorno: number; faltam: number; urgentes: number; semOp: number };
export function resumoDosVeiculos(linhas: LinhaDeVeiculo[]): ResumoDosVeiculos {
  const validas = linhas.filter(l => l.situacao !== 'remessa_cancelada');
  return {
    recebidos: validas.length,
    comRetorno: validas.filter(l => l.situacao === 'retornado').length,
    faltam: validas.filter(faltaRetorno).length,
    urgentes: validas.filter(l => URGENTES.includes(l.situacao)).length,
    semOp: validas.filter(l => !l.op && l.situacao !== 'retornado').length,
  };
}

export type PorConcessionaria = { nome: string; recebidos: number; comRetorno: number; faltam: number; urgentes: number };
export function porConcessionaria(linhas: LinhaDeVeiculo[]): PorConcessionaria[] {
  const grupos = new Map<string, LinhaDeVeiculo[]>();
  for (const l of linhas) {
    if (l.situacao === 'remessa_cancelada') continue;
    const chave = l.emitente_cnpj || l.emitente || '?';
    grupos.set(chave, [...(grupos.get(chave) || []), l]);
  }
  return [...grupos.values()]
    .map(g => { const r = resumoDosVeiculos(g); return { nome: g.find(l => l.emitente)?.emitente || 'Sem nome na nota', recebidos: r.recebidos, comRetorno: r.comRetorno, faltam: r.faltam, urgentes: r.urgentes }; })
    .sort((a, b) => b.faltam - a.faltam || a.nome.localeCompare(b.nome));
}

export const MOSTRAR_VEICULOS = [
  { id: 'faltam', rotulo: 'Falta o retorno' }, { id: 'urgentes', rotulo: 'Saiu sem retorno' }, { id: 'sem_op', rotulo: 'Sem OP' }, { id: 'retornados', rotulo: 'Com retorno' }, { id: 'todas', rotulo: 'Tudo' },   // não "Todas": o filtro de empresa, ao lado, já tem esse nome
] as const;
export type Mostrar = (typeof MOSTRAR_VEICULOS)[number]['id'];
export const mostrarValido = (v: unknown): v is Mostrar => MOSTRAR_VEICULOS.some(m => m.id === v);

export function passaNoMostrar(l: LinhaDeVeiculo, m: Mostrar): boolean {
  if (m === 'todas') return true;
  if (m === 'faltam') return faltaRetorno(l);
  if (m === 'urgentes') return URGENTES.includes(l.situacao);
  if (m === 'retornados') return l.situacao === 'retornado';
  return !l.op && l.situacao !== 'retornado' && l.situacao !== 'remessa_cancelada';
}

const semAcento = (v: string) => v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function combinaComABusca(termo: string, ...campos: string[]): boolean {
  const palavras = semAcento(termo).split(/\s+/).filter(Boolean);
  const alvo = semAcento(campos.join(' '));
  return palavras.every(p => alvo.includes(p));
}
export const textoDaLinha = (l: LinhaDeVeiculo) => [l.chassi, l.numero, l.emitente, l.op?.opl || '', l.op?.cliente || '', l.retorno?.numero || '', l.op?.numero_nf || ''];

const PESO: Record<Situacao, number> = { falta_faturada: 0, falta_cancelada: 1, em_posse: 2, retornado: 3, remessa_cancelada: 4 };
/** Primeiro o que saiu sem retorno; depois quem está conosco há mais tempo. */
export function ordenarLinhas(linhas: LinhaDeVeiculo[]): LinhaDeVeiculo[] {
  return [...linhas].sort((a, b) => PESO[a.situacao] - PESO[b.situacao] || porDia(a, b) || a.chassi.localeCompare(b.chassi));
}

/** Dias corridos entre dois dias AAAA-MM-DD (sem fuso). */
export function diasDesde(dia: string, hoje: string): number | null {
  const n = (d: string) => (/^\d{4}-\d{2}-\d{2}/.test(d) ? Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) : NaN);
  const dif = (n(hoje) - n(dia)) / 86400000;
  return Number.isFinite(dif) ? Math.round(dif) : null;
}

export const ROTULO_DA_SITUACAO: Record<Situacao, string> = {
  em_posse: 'Falta o retorno', falta_faturada: 'OP faturada sem retorno', falta_cancelada: 'OP cancelada: conferir retorno', retornado: 'Com retorno', remessa_cancelada: 'Remessa cancelada',
};

// ── O que a tela confere antes de mandar ao banco (o banco confere de novo) ──
export function erroDoRetornoDigitado(f: { numero: string; dia: string; empresa: string }, hoje: string): string {
  if (!/\d/.test(f.numero)) return 'Diga o número da nota de retorno.';
  if (!f.empresa) return 'Diga a empresa que emitiu (ACN ou DETECH).';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.dia) || f.dia < '2020-01-01' || f.dia > hoje) return 'Diga o dia da nota de retorno (não pode ser no futuro).';
  return '';
}
export function erroDoMotivoDoVeiculo(motivo: string): string {
  return motivo.trim().length < 5 ? 'Escreva o motivo (5 letras ou mais).' : '';
}
export const FRASE_DO_ERRO: Record<string, string> = {
  VR001: 'Tipo de registro desconhecido.', VR002: 'Essa OP não existe mais. Leia a tela de novo.', VR003: 'O chassi tem de ter os 17 caracteres.', VR004: 'Diga a empresa da nota (ACN ou DETECH).',
  VR005: 'Diga o número da nota.', VR006: 'Diga o dia da nota de retorno (não pode ser no futuro).', VR007: 'Escreva o motivo (5 letras ou mais).',
  VR008: 'Já há um registro valendo para este veículo. Cancele o anterior antes de fazer outro.', VR010: 'Este registro já foi cancelado. Leia a tela de novo.',
};
