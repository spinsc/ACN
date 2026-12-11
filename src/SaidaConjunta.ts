// ─────────────────────────────────────────────────────────────────────────────
// SAÍDA CONJUNTA DE OPs DE ENVIO (pedido do Matheus Spinelli em 11/12/2026)
//
// "Criar opção do comercial pedir envio de duas OPs ou mais no mesmo dia, não enviar no mesmo pacote ou frete, mas que não possam sair em dias
// diferentes em caso de fluxo de envio de material." Cada OP segue com a sua embalagem e o seu pedido de frete; o grupo só garante que nenhuma sai
// antes das outras.
//
// Decidido com o Matheus (11/12/2026):
//   1. Só o mesmo dia, sem data: o Comercial diz "estas saem juntas" e a Logística registra a saída do grupo quando todas estiverem prontas.
//   2. FOB também entra: a OP FOB embalada fica esperando as outras e segue junto com o grupo.
//   3. Pedir, tirar uma OP e desfazer: o Comercial, os gerentes e o Admin; tirar e desfazer sempre com motivo. A Logística vê o grupo, mas não desfaz.
//   4. Remessa parcial não entra: a OP do grupo sai inteira, numa embalagem só; OP que já registrou remessa não entra.
//
// Como anda: quando a transportadora do frete de uma OP do grupo é escolhida (e aprovada), o frete fica "Pronto para Sair" em vez de "Em Trânsito"; a
// OP FOB embalada fica no Almoxarifado marcada "embalada, esperando o grupo". Com todas prontas, a Logística registra a saída do grupo: os fretes passam
// a "Em Trânsito" no mesmo instante e as OPs seguem para a liberação comercial (ou o Fiscal, com o faturamento antecipado). Grupo só de OPs FOB sai
// sozinho quando a última é embalada (não há frete a registrar).
//
// Este arquivo só tem REGRAS puras (sem tela, sem banco). QUEM DECIDE o estado de cada OP é o banco (`op_saida_conjunta_estado`, supabase/sql/op_saida_conjunta.sql):
// aqui só se lê a resposta e se explica em português. Alertas em vermelho (pedido do usuário em 27/10/2026).
// ─────────────────────────────────────────────────────────────────────────────
import { combinaBusca } from './SearchUtils';
import type { Familia } from './Interface';
import { fluxoEfetivo } from './FluxoEntrega';

export const STATUS_PRONTO_PARA_SAIR = 'Pronto para Sair';
export const MINIMO_DE_OPS = 2;
export const MAXIMO_DE_OPS = 30;
/** Os fluxos que entram (os que o Almoxarifado embala e despacha). A Venda para Envio vale como Envio de material. A mesma lista do banco (`op_saida_conjunta_fluxo`). */
export const FLUXOS_DA_SAIDA_CONJUNTA = ['envio_material', 'envio_adaptacao_terceiro'];
/** As etapas em que uma OP ainda entra num grupo. A mesma lista do banco (`op_saida_conjunta_motivo`). */
export const ETAPAS_QUE_ENTRAM = ['Em Espera PCP', 'Devolvida PCP', 'Devolvida Comercial', 'Aguardando Almox', 'Aguardando Embalagem', 'Aguardando Cotacao Frete'];

export type EstadoNaSaida = 'pronta' | 'falta_embalar' | 'falta_frete' | 'pausada' | 'fora' | 'seguiu';
export type SituacaoDaSaida = 'aberta' | 'saiu' | 'desfeita';
export type FreteDoMembro = { id: string; status: string | null; transportadora: string | null };
export type MembroDaSaida = {
  id: string; opl: string; cliente_nome: string | null; status_geral: string | null; frete_responsavel: string | null;
  destino_cidade: string | null; destino_uf: string | null; pronta_em: string | null; no_grupo: boolean;
  pausa_motivo: string | null; excluida: boolean; estado: EstadoNaSaida; fretes: FreteDoMembro[];
};
export type HistoricoDaSaida = { em: string; por: string; evento: string; texto: string };
export type SaidaConjunta = {
  id: string; numero: string; situacao: SituacaoDaSaida; observacao: string | null;
  criado_em: string; criado_por: string | null; saiu_em: string | null; saiu_por: string | null;
  desfeita_em: string | null; desfeita_por: string | null; desfeita_motivo: string | null;
  historico: HistoricoDaSaida[]; atualizado_em: string; membros: MembroDaSaida[];
};
export type CandidataDaSaida = {
  id: string; opl: string; cliente_nome: string | null; status_geral: string | null; frete_responsavel: string | null;
  destino_cidade: string | null; destino_uf: string | null; data_prevista_entrega: string | null; tipo_projeto: string | null; fluxo_entrega: string | null;
};

// ═══ LER A RESPOSTA DO BANCO (sem confiar nela) ══════════════════════════════
const ESTADOS: EstadoNaSaida[] = ['pronta', 'falta_embalar', 'falta_frete', 'pausada', 'fora', 'seguiu'];
const SITUACOES: SituacaoDaSaida[] = ['aberta', 'saiu', 'desfeita'];
const ehObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const txt = (v: unknown): string | null => (v == null || v === '' ? null : String(v));
const RESPOSTA_ESTRANHA = 'O banco não respondeu o que era esperado.';

function lerMembro(v: unknown): MembroDaSaida | null {
  if (!ehObj(v) || !v.id || !v.opl) return null;
  const estado = ESTADOS.includes(v.estado as EstadoNaSaida) ? (v.estado as EstadoNaSaida) : null;
  if (!estado || !Array.isArray(v.fretes)) return null;
  return {
    id: String(v.id), opl: String(v.opl), cliente_nome: txt(v.cliente_nome), status_geral: txt(v.status_geral), frete_responsavel: txt(v.frete_responsavel),
    destino_cidade: txt(v.destino_cidade), destino_uf: txt(v.destino_uf), pronta_em: txt(v.pronta_em), no_grupo: v.no_grupo === true,
    pausa_motivo: txt(v.pausa_motivo), excluida: v.excluida === true, estado,
    fretes: v.fretes.filter(ehObj).map(f => ({ id: String(f.id), status: txt(f.status), transportadora: txt(f.transportadora) })),
  };
}

/** A lista de grupos que o banco devolveu. Resposta fora do formato é ERRO, nunca "nenhum grupo" (a OP pareceria livre e sairia sozinha). */
export function lerSaidas(resposta: unknown): { saidas: SaidaConjunta[]; erro: string } {
  if (!Array.isArray(resposta)) return { saidas: [], erro: RESPOSTA_ESTRANHA };
  const saidas: SaidaConjunta[] = [];
  for (const g of resposta) {
    if (!ehObj(g) || !g.id || !g.numero || !SITUACOES.includes(g.situacao as SituacaoDaSaida) || !Array.isArray(g.membros)) return { saidas: [], erro: RESPOSTA_ESTRANHA };
    const membros = g.membros.map(lerMembro);
    if (membros.some(m => !m)) return { saidas: [], erro: RESPOSTA_ESTRANHA };
    saidas.push({
      id: String(g.id), numero: String(g.numero), situacao: g.situacao as SituacaoDaSaida, observacao: txt(g.observacao),
      criado_em: String(g.criado_em ?? ''), criado_por: txt(g.criado_por), saiu_em: txt(g.saiu_em), saiu_por: txt(g.saiu_por),
      desfeita_em: txt(g.desfeita_em), desfeita_por: txt(g.desfeita_por), desfeita_motivo: txt(g.desfeita_motivo),
      historico: (Array.isArray(g.historico) ? g.historico : []).filter(ehObj).map(h => ({ em: String(h.em ?? ''), por: String(h.por ?? ''), evento: String(h.evento ?? ''), texto: String(h.texto ?? '') })),
      atualizado_em: String(g.atualizado_em ?? ''), membros: membros as MembroDaSaida[],
    });
  }
  return { saidas, erro: '' };
}

export function lerCandidatas(resposta: unknown): { candidatas: CandidataDaSaida[]; erro: string } {
  if (!Array.isArray(resposta)) return { candidatas: [], erro: RESPOSTA_ESTRANHA };
  const candidatas: CandidataDaSaida[] = [];
  for (const c of resposta) {
    if (!ehObj(c) || !c.id || !c.opl) return { candidatas: [], erro: RESPOSTA_ESTRANHA };
    candidatas.push({
      id: String(c.id), opl: String(c.opl), cliente_nome: txt(c.cliente_nome), status_geral: txt(c.status_geral), frete_responsavel: txt(c.frete_responsavel),
      destino_cidade: txt(c.destino_cidade), destino_uf: txt(c.destino_uf), data_prevista_entrega: txt(c.data_prevista_entrega), tipo_projeto: txt(c.tipo_projeto), fluxo_entrega: txt(c.fluxo_entrega),
    });
  }
  return { candidatas, erro: '' };
}

// ═══ O QUE CADA OP DO GRUPO ESTÁ ESPERANDO ═══════════════════════════════════
/** As OPs que estão no grupo agora (no grupo aberto); no grupo que já saiu ou foi desfeito, todas as que passaram por ele. */
export const membrosDoGrupo = (s: SaidaConjunta): MembroDaSaida[] => (s.situacao === 'aberta' ? s.membros.filter(m => m.no_grupo) : s.membros);

const destinoDe = (m: Pick<MembroDaSaida, 'destino_cidade' | 'destino_uf'>): string => [m.destino_cidade, m.destino_uf].filter(Boolean).join('/');
export const ehFob = (m: Pick<MembroDaSaida, 'frete_responsavel'>): boolean => m.frete_responsavel === 'FOB';

/** O texto de onde a OP está dentro do grupo, com a cor. */
export function textoDoEstado(m: MembroDaSaida): { texto: string; familia: Familia; dica: string } {
  switch (m.estado) {
    case 'pronta':
      return ehFob(m)
        ? { texto: 'Embalada, esperando o grupo', familia: 'ok', dica: 'Frete do cliente (FOB): já foi embalada e segue junto com o grupo.' }
        : { texto: 'Frete pronto para sair', familia: 'ok', dica: 'A transportadora já foi escolhida (e aprovada): o frete sai quando a Logística registrar a saída do grupo.' };
    case 'falta_embalar':
      return { texto: 'Falta embalar', familia: 'atencao', dica: `A OP ainda não foi embalada (está em "${m.status_geral || 'sem etapa'}").` };
    case 'falta_frete': {
      const ativos = m.fretes.filter(f => f.status !== 'Cancelado');
      if (!ativos.length) return { texto: 'Sem pedido de frete', familia: 'erro', dica: 'A OP foi embalada mas não tem pedido de frete ativo: a Logística precisa abrir um (o anterior pode ter sido cancelado).' };
      if (ativos.some(f => f.status === 'Aguardando Aprovação')) return { texto: 'Frete esperando aprovação', familia: 'atencao', dica: 'A transportadora foi escolhida e espera o aceite da alçada.' };
      return { texto: 'Frete em cotação', familia: 'atencao', dica: 'Falta a Logística escolher a transportadora do frete desta OP.' };
    }
    case 'pausada':
      return { texto: 'Pausada pelo Comercial', familia: 'erro', dica: `A OP está pausada${m.pausa_motivo ? ` (${m.pausa_motivo})` : ''}: o grupo só sai quando o Comercial retomar.` };
    case 'fora':
      return { texto: m.excluida ? 'Excluída' : 'Cancelada', familia: 'neutro', dica: 'Não segura o grupo: as outras saem sem ela.' };
    default:
      return { texto: 'Já seguiu', familia: 'neutro', dica: 'A OP já passou da saída.' };
  }
}

export type ProntidaoDaSaida = {
  total: number; prontas: number; faltam: MembroDaSaida[]; podeSair: boolean; soFob: boolean; frase: string;
};
/** Quantas OPs do grupo estão prontas e o que falta. Cancelada e excluída não contam (não seguram o grupo); a que já seguiu conta como pronta. */
export function prontidaoDaSaida(s: SaidaConjunta): ProntidaoDaSaida {
  const vivas = membrosDoGrupo(s).filter(m => m.estado !== 'fora');
  const prontas = vivas.filter(m => m.estado === 'pronta' || m.estado === 'seguiu');
  const faltam = vivas.filter(m => m.estado !== 'pronta' && m.estado !== 'seguiu');
  const soFob = vivas.length > 0 && vivas.every(ehFob);
  const podeSair = s.situacao === 'aberta' && faltam.length === 0 && vivas.some(m => m.estado === 'pronta');
  const frase = s.situacao === 'saiu' ? 'Saiu' : s.situacao === 'desfeita' ? 'Desfeita'
    : faltam.length === 0 ? `Todas as ${vivas.length} prontas`
    : `${prontas.length} de ${vivas.length} prontas · falta: ${faltam.map(m => `${m.opl} (${textoDoEstado(m).texto.toLowerCase()})`).join('; ')}`;
  return { total: vivas.length, prontas: prontas.length, faltam, podeSair, soFob, frase };
}

/** O selo do frete no quadro da Logística: vermelho quando o grupo inteiro está pronto (pede a ação de registrar a saída), azul enquanto espera. */
export function seloDoFreteNaSaida(s: SaidaConjunta): { texto: string; familia: Familia; dica: string } {
  const p = prontidaoDaSaida(s);
  if (p.podeSair) return { texto: `Grupo ${s.numero} pronto: registre a saída`, familia: 'erro', dica: `Todas as OPs da saída conjunta ${s.numero} estão prontas. Registre a saída do grupo: os fretes saem juntos.` };
  return { texto: `Saída conjunta ${s.numero}: ${p.prontas} de ${p.total}`, familia: 'info', dica: `Este frete sai no mesmo dia que os das outras OPs do grupo. ${p.frase}.` };
}

/** O que acontece quando a Logística escolhe a transportadora (sem alçada) ou o último nível aprova: no grupo o frete fica pronto; fora dele, sai. */
export const statusAoLiberarOFrete = (emGrupo: boolean): string => (emGrupo ? STATUS_PRONTO_PARA_SAIR : 'Em Trânsito');

// ═══ A JANELA DO COMERCIAL ═══════════════════════════════════════════════════
/** A OP pode abrir a janela da saída conjunta: já está num grupo, ou é de envio de material e ainda está numa etapa que entra (a conta fina, com remessa e frete, é do banco). */
export function podeAbrirSaidaConjunta(op: { [campo: string]: unknown } | null | undefined): boolean {
  if (!op || op.excluida_em) return false;
  if (op.saida_conjunta_id) return true;
  const texto = (v: unknown) => (v == null ? null : String(v));
  return FLUXOS_DA_SAIDA_CONJUNTA.includes(fluxoEfetivo(texto(op.tipo_projeto), texto(op.fluxo_entrega))) && ETAPAS_QUE_ENTRAM.includes(String(op.status_geral || ''));
}

export const textoDoDestino = destinoDe;

/** Busca nas OPs que podem entrar: número, cliente e destino. */
export const candidataCombina = (c: CandidataDaSaida, busca: string): boolean => combinaBusca([c.opl, c.cliente_nome, c.destino_cidade, c.destino_uf, c.status_geral], busca);

/** Ordem da lista: primeiro as do mesmo cliente da OP de partida, depois as do mesmo destino, depois pelo número. */
export function ordenarCandidatas(lista: CandidataDaSaida[], base: { cliente_nome?: string | null; destino_cidade?: string | null; destino_uf?: string | null } | null): CandidataDaSaida[] {
  const norm = (v: unknown) => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const peso = (c: CandidataDaSaida) => {
    if (!base) return 2;
    if (norm(c.cliente_nome) && norm(c.cliente_nome) === norm(base.cliente_nome)) return 0;
    if (norm(destinoDe(c)) && norm(destinoDe(c)) === norm(destinoDe({ destino_cidade: base.destino_cidade ?? null, destino_uf: base.destino_uf ?? null }))) return 1;
    return 2;
  };
  return [...lista].sort((a, b) => peso(a) - peso(b) || a.opl.localeCompare(b.opl, 'pt-BR', { numeric: true }));
}

/** Quantas OPs o pedido leva: de 2 a 30. */
export function erroDoPedido(quantas: number): string {
  if (quantas < MINIMO_DE_OPS) return `Escolha pelo menos ${MINIMO_DE_OPS} OPs para saírem no mesmo dia.`;
  if (quantas > MAXIMO_DE_OPS) return `Uma saída conjunta tem no máximo ${MAXIMO_DE_OPS} OPs.`;
  return '';
}

/** Tirar uma OP e desfazer o grupo pedem o motivo (5 letras ou mais), como o banco. */
export const erroDoMotivo = (motivo: unknown): string => (String(motivo ?? '').trim().length < 5 ? 'Escreva o motivo (pelo menos 5 letras).' : '');

/** Aviso (só aviso) quando o grupo junta clientes ou destinos diferentes: pode ser de propósito, mas vale conferir. */
export function avisoDeMistura(ops: { cliente_nome?: string | null; destino_cidade?: string | null; destino_uf?: string | null }[]): string {
  const norm = (v: unknown) => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const clientes = new Set(ops.map(o => norm(o.cliente_nome)).filter(Boolean));
  const destinos = new Set(ops.map(o => norm(destinoDe({ destino_cidade: o.destino_cidade ?? null, destino_uf: o.destino_uf ?? null }))).filter(Boolean));
  const partes = [clientes.size > 1 && `${clientes.size} clientes diferentes`, destinos.size > 1 && `${destinos.size} destinos diferentes`].filter(Boolean);
  return partes.length ? `Atenção: o grupo junta ${partes.join(' e ')}. Cada OP sai com o seu frete; confira se é isso mesmo.` : '';
}

// ═══ A EMBALAGEM (Almoxarifado e Telecom) ════════════════════════════════════
/** A OP do grupo sai inteira, numa embalagem só: nada de remessa parcial, itens faltando, envio com data passada nem rastreio de remessa. */
export function erroDaEmbalagemNaSaida(x: { parcial: boolean; comFaltando: boolean; jaSaiu: boolean; comRastreio: boolean }): string {
  const motivos = [
    x.parcial && 'mandar só parte das unidades',
    x.comFaltando && 'mandar com item faltando',
    x.jaSaiu && 'registrar um envio com data passada',
    x.comRastreio && 'registrar rastreio de remessa',
  ].filter(Boolean);
  if (!motivos.length) return '';
  return `Esta OP está numa saída conjunta: ela sai inteira, numa embalagem só, no mesmo dia que as outras OPs do grupo. Não dá para ${motivos.join(', ')}. `
    + 'Se precisar enviar em partes, peça ao Comercial para tirar a OP do grupo.';
}

// ═══ ERROS DO BANCO ══════════════════════════════════════════════════════════
/** Os erros que dizem "a tela está desatualizada": a janela relê antes de a pessoa tentar de novo. */
export const CODIGOS_QUE_PEDEM_RELER = ['SC002', 'SC003', 'SC005', 'SC006', 'SC014', 'SC020'];
