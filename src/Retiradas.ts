// Coleta combinada e carga retirada (Onda 4 do Almoxarifado, item 4.6, decisão D9 do Matheus Spinelli, 15/12/2026).
// Regras puras, sem import: testáveis com `node` (ferramentas/teste_enderecos/teste_retiradas_regras.mjs).
//
// Por quê: "Em Trânsito" no frete quer dizer "transportadora escolhida", não "a carga saiu", e o FOB (o cliente retira) não deixava registro nenhum de quem retira nem de quando.
// D9: a OP continua andando quando o frete sai; aqui só se acrescenta informação. A linha de `op_retiradas` é a do banco (op_retiradas.sql): CIF = ligada ao frete; FOB = só à OP (ou à remessa).
// "Retirada sem NF" NÃO é gravada: a tela compara a carga retirada com o número da nota que a OP tem AGORA, então ela some sozinha quando o Fiscal lança a nota.

export type RetiradaLida = {
  id: string; opl_id: string; opl: string; frete_id: string | null; remessa_id: string | null;
  combinada_para: string | null; quem_retira: string | null; volumes_embalados: number | null;
  retirada_em: string | null; retirou_nome: string | null; volumes_conferidos: number | null; observacao: string | null;
  criado_em: string; criado_por: string | null; atualizado_em: string; atualizado_por: string | null;
};
export type OpDaRetirada = { id: string; opl: string; cliente_nome: string | null; numero_nf: string | null; frete_responsavel: string | null; status_geral: string | null; destino_cidade: string | null; destino_uf: string | null };
export type FreteDaRetirada = { id: string; descricao: string | null; status: string | null; direcao: string | null; vinculo_id: string | null; vinculo_desc: string | null; transportadora: string | null; quantidade_volumes: number | null; data_coleta: string | null };

/** Quantos dias de carga já retirada a lista guarda (a leitura traz só esta janela; o aguardando vem sempre inteiro). */
export const JANELA_DAS_RETIRADAS_DIAS = 60;
/** Os mesmos limites que as funções do banco aplicam (RT005 a RT015): a tela confere antes para não gravar a embalagem e só depois descobrir. */
export const LIMITE_DE_VOLUMES = 999;
export const LIMITE_DO_NOME = 120;
export const LIMITE_DA_OBSERVACAO = 500;
export const DIAS_PARA_TRAS_DA_COMBINACAO = 7;
export const DIAS_PARA_FRENTE_DA_COMBINACAO = 365;
export const DIAS_PARA_TRAS_DA_RETIRADA = 60;
export const MINUTOS_DE_FOLGA_DO_RELOGIO = 10;

/** Os erros do banco que dizem "a tela está desatualizada": quem chama relê a lista (a frase já pede para fechar e ver de novo). */
export const CODIGOS_QUE_PEDEM_RELER = ['RT002', 'RT003', 'RT004', 'RT007', 'RT008'];

const MS_DIA = 86400000;

// ═══ DATAS E HORAS (sempre no horário de Brasília, que não tem horário de verão desde 2019) ═════════════════════════════════════════════════════
const partesDeBrasilia = (iso: string): Record<string, string> | null => {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  const o: Record<string, string> = {};
  for (const p of f.formatToParts(new Date(t))) o[p.type] = p.value;
  if (o.hour === '24') o.hour = '00';
  return o;
};

/** "15/12 14:30" no horário de Brasília; vazio quando não é uma data. */
export function dataHoraBR(iso: string | null | undefined): string {
  const p = iso ? partesDeBrasilia(iso) : null;
  return p ? `${p.day}/${p.month} ${p.hour}:${p.minute}` : '';
}
/** "15/12/2026" no horário de Brasília. */
export function diaBRDoInstante(iso: string | null | undefined): string {
  const p = iso ? partesDeBrasilia(iso) : null;
  return p ? `${p.day}/${p.month}/${p.year}` : '';
}
/** O texto do campo `datetime-local` ("2026-12-15T14:30") para um instante: é o que a tela mostra ao abrir a janela. */
export function instanteParaCampo(iso: string | null | undefined): string {
  const p = iso ? partesDeBrasilia(iso) : null;
  return p ? `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}` : '';
}
/** O texto do campo `datetime-local` para o instante que o banco recebe ("-03:00" explícito); `null` quando o texto não é uma data e hora de verdade (30/02, 25h…). */
export function campoParaInstante(texto: string | null | undefined): string | null {
  const t = String(texto ?? '').trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(t);
  if (!m) return null;
  const [, a, me, d, h, mi] = m;
  const iso = `${a}-${me}-${d}T${h}:${mi}:00-03:00`;
  const x = new Date(iso);
  if (!Number.isFinite(x.getTime())) return null;
  return instanteParaCampo(x.toISOString()) === t ? iso : null;
}
/** "Agora", no formato do campo, para preencher a janela de registrar. */
export const agoraComoCampo = (agoraMs: number): string => instanteParaCampo(new Date(agoraMs).toISOString());

// ═══ SITUAÇÃO E SELOS ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
export type SituacaoDaRetirada = 'aguardando' | 'atrasada' | 'retirada';
/** Aguardando = ninguém registrou que a carga saiu; atrasada = o dia combinado já passou e continua aguardando. */
export function situacaoDaRetirada(r: Pick<RetiradaLida, 'retirada_em' | 'combinada_para'>, agoraMs: number): SituacaoDaRetirada {
  if (r.retirada_em) return 'retirada';
  const c = r.combinada_para ? Date.parse(r.combinada_para) : NaN;
  return Number.isFinite(c) && c < agoraMs ? 'atrasada' : 'aguardando';
}

/** A OP já tem número de nota fiscal? Zeros e traços não valem (o Fiscal às vezes deixa "0"). */
export const temNota = (numeroNf: unknown): boolean => /[1-9a-zA-Z]/.test(String(numeroNf ?? ''));

export type SeloDaRetirada = { chave: string; texto: string; familia: 'erro' | 'atencao' | 'ok' | 'info'; dica?: string };

/** Os selos que o cartão do frete (e a linha da lista) mostram. `null` = esta carga não tem registro nenhum. */
export function selosDaRetirada(r: RetiradaLida | null, op: Pick<OpDaRetirada, 'numero_nf'> | null, agoraMs: number): SeloDaRetirada[] {
  if (!r) return [];
  const s = situacaoDaRetirada(r, agoraMs);
  const selos: SeloDaRetirada[] = [];
  if (s === 'retirada') {
    selos.push({ chave: 'retirada', texto: `Carga retirada ${dataHoraBR(r.retirada_em).slice(0, 5)}`, familia: 'ok', dica: `Retirada por ${r.retirou_nome || '—'} em ${dataHoraBR(r.retirada_em)}${r.volumes_conferidos ? `, ${r.volumes_conferidos} volume(s) conferido(s)` : ''}.` });
    if (op && !temNota(op.numero_nf)) selos.push({ chave: 'retirada-sem-nf', texto: 'Retirada sem NF', familia: 'erro', dica: 'A carga já saiu e a OP ainda não tem número de nota fiscal. O selo some quando o Fiscal lança a nota.' });
  } else if (s === 'atrasada') {
    selos.push({ chave: 'coleta', texto: `Coleta combinada para ${dataHoraBR(r.combinada_para)} já passou`, familia: 'erro', dica: 'Ninguém registrou que a carga saiu. Confirme com quem ia retirar e use "Carga retirada", ou combine outro dia.' });
  } else if (r.combinada_para) {
    selos.push({ chave: 'coleta', texto: `Coleta combinada ${dataHoraBR(r.combinada_para)}`, familia: 'info', dica: r.quem_retira ? `Quem retira: ${r.quem_retira}.` : 'Ainda sem a informação de quem retira.' });
  } else {
    selos.push({ chave: 'coleta', texto: 'Aguardando retirada', familia: 'atencao', dica: 'Sem dia combinado: combine com quem vai retirar e registre aqui.' });
  }
  return selos;
}

// ═══ AS LINHAS DA VISÃO "RETIRADAS" ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
export type LinhaDaRetirada = {
  chave: string;
  /** `registro` = linha de op_retiradas; `frete` = frete de saída em trânsito de que ninguém registrou a retirada (a informação que faltava). */
  origem: 'registro' | 'frete';
  retirada: RetiradaLida | null;
  op: OpDaRetirada | null;
  frete: FreteDaRetirada | null;
  opl: string;
  cliente: string;
  /** FOB = o cliente retira; CIF = a transportadora da empresa coleta. */
  tipo: 'FOB' | 'CIF';
  situacao: SituacaoDaRetirada | 'sem-registro';
  semNf: boolean;
};

const STATUS_DO_FRETE_QUE_JA_PODE_TER_SAIDO = ['Em Trânsito', 'Pronto para Sair'];

export function montarLinhas(entrada: { retiradas: RetiradaLida[]; ops: Map<string, OpDaRetirada>; fretes: FreteDaRetirada[]; agoraMs: number }): LinhaDaRetirada[] {
  const { retiradas, ops, fretes, agoraMs } = entrada;
  const fretePorId = new Map(fretes.map(f => [String(f.id), f]));
  const linhas: LinhaDaRetirada[] = [];
  const fretesComRegistro = new Set<string>();
  for (const r of retiradas) {
    const op = ops.get(String(r.opl_id)) ?? null;
    const frete = r.frete_id ? fretePorId.get(String(r.frete_id)) ?? null : null;
    if (r.frete_id) fretesComRegistro.add(String(r.frete_id));
    const situacao = situacaoDaRetirada(r, agoraMs);
    linhas.push({
      chave: 'r:' + r.id, origem: 'registro', retirada: r, op, frete, opl: r.opl || op?.opl || '', cliente: String(op?.cliente_nome || ''),
      tipo: r.frete_id ? 'CIF' : 'FOB', situacao, semNf: situacao === 'retirada' && !!op && !temNota(op.numero_nf),
    });
  }
  for (const f of fretes) {
    if (String(f.direcao) !== 'outbound' || !STATUS_DO_FRETE_QUE_JA_PODE_TER_SAIDO.includes(String(f.status)) || fretesComRegistro.has(String(f.id))) continue;
    const op = f.vinculo_id ? ops.get(String(f.vinculo_id)) ?? null : null;
    linhas.push({
      chave: 'f:' + f.id, origem: 'frete', retirada: null, op, frete: f, opl: op?.opl || String(f.vinculo_desc || '').replace(/^OP\s+/i, '') || String(f.descricao || ''),
      cliente: String(op?.cliente_nome || ''), tipo: 'CIF', situacao: 'sem-registro', semNf: false,
    });
  }
  return linhas;
}

export type FiltroDasRetiradas = 'aguardando' | 'sem-registro' | 'retiradas' | 'sem-nf' | 'todas';
export const FILTROS_DAS_RETIRADAS: { id: FiltroDasRetiradas; rotulo: string; dica: string }[] = [
  { id: 'aguardando', rotulo: 'Aguardando retirada', dica: 'Cargas que ainda não foram retiradas: o FOB esperando o cliente e a coleta combinada de um frete. As de coleta já vencida vêm primeiro.' },
  { id: 'sem-registro', rotulo: 'Em trânsito, sem registro', dica: 'Fretes de saída que a Logística já fechou com a transportadora ("Em trânsito") mas de que ninguém registrou a retirada: não dá para saber se a carga saiu.' },
  { id: 'retiradas', rotulo: `Retiradas (${JANELA_DAS_RETIRADAS_DIAS} dias)`, dica: 'Cargas que já foram retiradas, com quem levou e quando.' },
  { id: 'sem-nf', rotulo: 'Retirada sem NF', dica: 'Cargas retiradas de OPs que ainda não têm número de nota fiscal.' },
  { id: 'todas', rotulo: 'Todas', dica: 'Tudo o que a visão mostra.' },
];
export const FILTROS_DAS_RETIRADAS_VALIDOS: string[] = FILTROS_DAS_RETIRADAS.map(f => f.id);

export function passaNoFiltro(l: LinhaDaRetirada, f: FiltroDasRetiradas): boolean {
  switch (f) {
    case 'aguardando': return l.situacao === 'aguardando' || l.situacao === 'atrasada';
    case 'sem-registro': return l.situacao === 'sem-registro';
    case 'retiradas': return l.situacao === 'retirada';
    case 'sem-nf': return l.semNf;
    default: return true;
  }
}
export function contarPorFiltro(linhas: LinhaDaRetirada[]): Record<FiltroDasRetiradas, number> {
  const c = { aguardando: 0, 'sem-registro': 0, retiradas: 0, 'sem-nf': 0, todas: linhas.length } as Record<FiltroDasRetiradas, number>;
  for (const l of linhas) for (const f of FILTROS_DAS_RETIRADAS_VALIDOS as FiltroDasRetiradas[]) if (f !== 'todas' && passaNoFiltro(l, f)) c[f]++;
  return c;
}

const semAcento = (t: unknown): string => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function combinaComABusca(l: LinhaDaRetirada, busca: string): boolean {
  const termos = semAcento(busca).split(/\s+/).filter(Boolean);
  if (!termos.length) return true;
  const texto = semAcento([l.opl, l.cliente, l.tipo, l.retirada?.quem_retira, l.retirada?.retirou_nome, l.frete?.descricao, l.frete?.transportadora, l.op?.destino_cidade, l.op?.destino_uf].filter(Boolean).join(' '));
  return termos.every(t => texto.includes(t));
}

/** Quem pede ação primeiro: coleta vencida, depois o aguardando pelo dia combinado (sem dia vai para o fim do grupo), depois o frete sem registro e por fim o que já foi retirado, o mais novo em cima. */
export function ordenarLinhas(linhas: LinhaDaRetirada[]): LinhaDaRetirada[] {
  const grupo = (l: LinhaDaRetirada) => l.situacao === 'atrasada' ? 0 : l.situacao === 'aguardando' ? 1 : l.situacao === 'sem-registro' ? 2 : 3;
  const tempo = (l: LinhaDaRetirada) => {
    const r = l.retirada;
    if (l.situacao === 'retirada') return -(Date.parse(String(r?.retirada_em)) || 0);
    if (l.situacao === 'sem-registro') return Date.parse(String(l.frete?.data_coleta)) || Number.MAX_SAFE_INTEGER;
    const c = r?.combinada_para ? Date.parse(r.combinada_para) : NaN;
    return Number.isFinite(c) ? c : Number.MAX_SAFE_INTEGER;
  };
  return [...linhas].sort((a, b) => grupo(a) - grupo(b) || tempo(a) - tempo(b) || a.opl.localeCompare(b.opl, 'pt-BR', { numeric: true }));
}

export type ResumoDasRetiradas = { aguardando: number; atrasadas: number; semRegistro: number; retiradas: number; semNf: number };
export function resumoDasRetiradas(linhas: LinhaDaRetirada[]): ResumoDasRetiradas {
  const r = { aguardando: 0, atrasadas: 0, semRegistro: 0, retiradas: 0, semNf: 0 };
  for (const l of linhas) {
    if (l.situacao === 'aguardando' || l.situacao === 'atrasada') r.aguardando++;
    if (l.situacao === 'atrasada') r.atrasadas++;
    if (l.situacao === 'sem-registro') r.semRegistro++;
    if (l.situacao === 'retirada') r.retiradas++;
    if (l.semNf) r.semNf++;
  }
  return r;
}

// ═══ CONFERÊNCIA DO QUE SE DIGITA (a mesma conta das funções do banco, para a tela avisar antes de gravar) ═══════════════════════════════════════════
const volumeValido = (t: string): boolean => /^\d+$/.test(t) && Number(t) >= 1 && Number(t) <= LIMITE_DE_VOLUMES;

export type FormDaCombinacao = { combinada_para: string; quem_retira: string; volumes_embalados: string };
/** Vazio em tudo é válido (os campos do FOB são opcionais). Devolve a primeira frase de erro, ou vazio. */
export function erroDaCombinacao(c: Partial<FormDaCombinacao>, agoraMs: number): string {
  const dia = String(c.combinada_para ?? '').trim();
  if (dia) {
    const iso = campoParaInstante(dia);
    if (!iso) return 'O dia e a hora combinados não são válidos.';
    const t = Date.parse(iso);
    if (t < agoraMs - DIAS_PARA_TRAS_DA_COMBINACAO * MS_DIA || t > agoraMs + DIAS_PARA_FRENTE_DA_COMBINACAO * MS_DIA) return 'O dia combinado precisa estar entre os últimos 7 dias e o próximo ano.';
  }
  if (String(c.quem_retira ?? '').trim().length > LIMITE_DO_NOME) return `O nome de quem retira é longo demais (até ${LIMITE_DO_NOME} letras).`;
  const vol = String(c.volumes_embalados ?? '').trim();
  if (vol && !volumeValido(vol)) return `A quantidade de volumes precisa ficar entre 1 e ${LIMITE_DE_VOLUMES}.`;
  return '';
}

export type FormDoRegistro = { retirada_em: string; retirou_nome: string; volumes_conferidos: string; observacao: string };
export function erroDoRegistro(f: Partial<FormDoRegistro>, agoraMs: number): string {
  const dia = String(f.retirada_em ?? '').trim();
  if (!dia) return 'Diga quando a carga saiu.';
  const iso = campoParaInstante(dia);
  if (!iso) return 'O dia e a hora da retirada não são válidos.';
  const t = Date.parse(iso);
  if (t > agoraMs + MINUTOS_DE_FOLGA_DO_RELOGIO * 60000) return 'A retirada não pode ser no futuro.';
  if (t < agoraMs - DIAS_PARA_TRAS_DA_RETIRADA * MS_DIA) return `A retirada não pode ser de mais de ${DIAS_PARA_TRAS_DA_RETIRADA} dias atrás.`;
  const nome = String(f.retirou_nome ?? '').trim();
  if (nome.length < 2) return 'Diga quem retirou a carga (pelo menos 2 letras).';
  if (nome.length > LIMITE_DO_NOME) return `O nome de quem retirou é longo demais (até ${LIMITE_DO_NOME} letras).`;
  const vol = String(f.volumes_conferidos ?? '').trim();
  if (vol && !volumeValido(vol)) return `A quantidade de volumes precisa ficar entre 1 e ${LIMITE_DE_VOLUMES}.`;
  if (String(f.observacao ?? '').trim().length > LIMITE_DA_OBSERVACAO) return `A observação é longa demais (até ${LIMITE_DA_OBSERVACAO} letras).`;
  return '';
}

// ═══ O QUE VAI AO BANCO ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
export type AlvoDaRetirada = { opl_id: string; frete_id?: string | null; remessa_id?: string | null };

/** `so-preenchidos` (a embalagem do FOB): só vai o que a pessoa digitou, então nada que já existia é apagado. `tudo` (a janela de combinar): as três chaves vão sempre, e vazio limpa o campo. */
export function payloadDeCombinar(alvo: AlvoDaRetirada, c: Partial<FormDaCombinacao>, modo: 'tudo' | 'so-preenchidos'): Record<string, unknown> {
  const p: Record<string, unknown> = { opl_id: alvo.opl_id, frete_id: alvo.frete_id ?? null, remessa_id: alvo.remessa_id ?? null };
  const dia = campoParaInstante(c.combinada_para);
  const quem = String(c.quem_retira ?? '').trim();
  const vol = String(c.volumes_embalados ?? '').trim();
  if (modo === 'tudo' || dia) p.combinada_para = dia;
  if (modo === 'tudo' || quem) p.quem_retira = quem || null;
  if (modo === 'tudo' || vol) p.volumes_embalados = vol ? Number(vol) : null;
  return p;
}

/** `id` quando a linha já existe (a leitura a trouxe); senão o alvo (a coleta de um frete que ninguém combinou cria a linha). */
export function payloadDeRegistrar(alvo: { id?: string | null } & Partial<AlvoDaRetirada>, f: FormDoRegistro): Record<string, unknown> {
  const p: Record<string, unknown> = alvo.id ? { id: alvo.id } : { opl_id: alvo.opl_id, frete_id: alvo.frete_id ?? null, remessa_id: alvo.remessa_id ?? null };
  p.retirada_em = campoParaInstante(f.retirada_em);
  p.retirou_nome = String(f.retirou_nome).trim();
  const vol = String(f.volumes_conferidos ?? '').trim();
  p.volumes_conferidos = vol ? Number(vol) : null;
  const obs = String(f.observacao ?? '').trim();
  p.observacao = obs || null;
  return p;
}

/** Os volumes que a janela de registrar já traz: o que se embalou, senão o do pedido de frete. */
export function volumesSugeridos(r: Pick<RetiradaLida, 'volumes_embalados'> | null, frete: Pick<FreteDaRetirada, 'quantidade_volumes'> | null): string {
  const n = r?.volumes_embalados ?? frete?.quantidade_volumes ?? null;
  return n != null && Number(n) >= 1 ? String(Math.round(Number(n))) : '';
}

// ═══ FRASES ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
export const FRASES_DOS_AVISOS: Record<string, string> = {
  sem_nf: 'A OP ainda não tem número de nota fiscal: a carga saiu sem NF. O Fiscal precisa lançar a nota.',
  volumes_diferentes: 'A quantidade de volumes conferida na saída não é a que foi embalada. Confira se faltou ou sobrou volume.',
};
/** As frases dos avisos que o banco devolveu junto com o registro; aviso que a tela não conhece vira texto genérico (nunca some). */
export function frasesDosAvisos(avisos: unknown): string[] {
  if (!Array.isArray(avisos)) return [];
  return avisos.map(a => FRASES_DOS_AVISOS[String(a)] ?? `Atenção: ${String(a)}.`);
}

/** A linha que entra no recado da embalagem do FOB, quando a pessoa já combinou o dia ou disse quem retira. Vazia se não digitou nada. */
export function fraseDaCombinacao(c: Partial<FormDaCombinacao>): string {
  const iso = campoParaInstante(c.combinada_para);
  const quem = String(c.quem_retira ?? '').trim();
  if (!iso && !quem) return '';
  return 'Retirada pelo cliente' + (iso ? ` combinada para ${dataHoraBR(iso)}` : '') + (quem ? `, por ${quem}` : '') + '.';
}

/** Lê a resposta da leitura de `op_retiradas` sem confiar nela: resposta fora do formato vira erro, nunca "nenhuma retirada". */
export function lerRetiradas(dados: unknown): { retiradas: RetiradaLida[]; erro: string } {
  if (!Array.isArray(dados)) return { retiradas: [], erro: 'o banco não respondeu o que era esperado' };
  const out: RetiradaLida[] = [];
  const txt = (v: unknown): string | null => (v == null || v === '' ? null : String(v));
  const num = (v: unknown): number | null => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
  for (const x of dados as Record<string, unknown>[]) {
    if (!x || typeof x !== 'object' || !x.id || !x.opl_id) return { retiradas: [], erro: 'uma linha veio sem identificação' };
    out.push({
      id: String(x.id), opl_id: String(x.opl_id), opl: String(x.opl ?? ''), frete_id: txt(x.frete_id), remessa_id: txt(x.remessa_id),
      combinada_para: txt(x.combinada_para), quem_retira: txt(x.quem_retira), volumes_embalados: num(x.volumes_embalados),
      retirada_em: txt(x.retirada_em), retirou_nome: txt(x.retirou_nome), volumes_conferidos: num(x.volumes_conferidos), observacao: txt(x.observacao),
      criado_em: String(x.criado_em ?? ''), criado_por: txt(x.criado_por), atualizado_em: String(x.atualizado_em ?? ''), atualizado_por: txt(x.atualizado_por),
    });
  }
  return { retiradas: out, erro: '' };
}
