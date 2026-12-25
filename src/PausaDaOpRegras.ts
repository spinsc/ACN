// A pausa da OP pelo Comercial (07/12/2026): o Comercial pausa com justificativa (falta resposta do cliente, por exemplo) e a OP não anda até ele retomar.
// Só até a Adaptação iniciar o serviço; na OP de envio, até o frete ser cotado. Ao retomar, o prazo de entrega soma os dias parados.
// Quem garante é o banco (supabase/sql/op_pausa_comercial.sql, com a MESMA lista de etapas); aqui só as regras da tela, sem imports (testável com `node`).
// Não confundir com a pausa do cronômetro da Engenharia e da Produção (`pausado`, `data_pausa`).

export type OpPausavel = {
  id?: string; opl?: string | null; status_geral?: string | null; data_inicio_producao?: string | null; partes_adaptacao?: unknown;
  pausa_comercial_em?: string | null; pausa_comercial_motivo?: string | null; pausa_comercial_por?: string | null; excluida_em?: string | null;
};

export const STATUS_QUE_PAUSAM = [
  'Em Espera Engenharia', 'Em Analise Engenharia', 'Devolvida para Engenharia', 'Em Espera PCP', 'Devolvida PCP', 'Devolvida Comercial',
  'Aguardando Servico de Terceiro', 'Aguardando Almox', 'Kit OK - Aguardando PCP', 'Aguardando Inicio Producao', 'Aguardando Agendamento Manutenção', 'Manutenção Agendada',
  'Aguardando Embalagem', 'Aguardando Cotacao Frete',
];

export const estaPausada = (op: OpPausavel | null | undefined): boolean => !!op?.pausa_comercial_em;

const instalacaoIniciada = (partes: unknown): boolean => {
  const instalacao = (partes as { instalacao?: Record<string, { data_inicio_producao?: unknown }> } | null | undefined)?.instalacao;
  return !!instalacao && Object.values(instalacao).some(p => !!p?.data_inicio_producao);
};

/** Por que esta OP não pode ser pausada agora; vazio = pode. O frete já cotado quem confere é o banco (a tela não lê os fretes aqui). */
export function motivoQueNaoPausa(op: OpPausavel | null | undefined): string {
  if (!op) return 'sem a OP';
  if (op.excluida_em) return 'a OP foi excluída';
  if (estaPausada(op)) return 'a OP já está pausada';
  if (op.data_inicio_producao || instalacaoIniciada(op.partes_adaptacao)) return 'a Adaptação já iniciou o serviço';
  if (!STATUS_QUE_PAUSAM.includes(String(op.status_geral || ''))) return `a OP já passou do ponto em que se pausa (${op.status_geral || 'sem etapa'})`;
  return '';
}

export const erroDaJustificativa = (texto: unknown): string =>
  String(texto ?? '').trim().length >= 5 ? '' : 'Escreva a justificativa da pausa (pelo menos 5 letras).';

const diaBR = (v: string) => new Date(v).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

/** "desde 07/12/2026 por Fulano: motivo" — o que a faixa e o selo dizem. */
export function descricaoDaPausa(op: OpPausavel): string {
  if (!estaPausada(op)) return '';
  return `desde ${diaBR(String(op.pausa_comercial_em))}${op.pausa_comercial_por ? ` por ${op.pausa_comercial_por}` : ''}: ${op.pausa_comercial_motivo || 'sem justificativa'}`;
}

/** O aviso quando um setor tenta agir numa OP pausada; vazio = nenhuma está pausada. */
export function avisoDeBloqueio(ops: (OpPausavel & { cancel_pedido_em?: unknown })[]): string {
  const paradas = (ops || []).filter(estaPausada);
  // Onda 3 do Comercial: com o cancelamento pedido a OP também não anda, mesmo que não tenha dado para pausar
  const aCancelar = (ops || []).filter(o => !estaPausada(o) && !!o.cancel_pedido_em);
  if (!paradas.length && !aCancelar.length) return '';
  const linhas = [
    ...paradas.map(o => `OP ${o.opl}: PAUSADA pelo Comercial ${descricaoDaPausa(o)}`),
    ...aCancelar.map(o => `OP ${o.opl}: CANCELAMENTO PEDIDO pelo Comercial, esperando o gerente`),
  ];
  return `Não foi possível seguir: ${linhas.join('\n')}\n\nA OP não anda até ${paradas.length ? 'o Comercial retomar' : 'o gerente responder'}.`;
}

export type SetorComAOp = { rotulo: string; aba: string; responsaveis: string };

export type PessoaDoAviso = { id?: unknown; nome?: unknown; email?: unknown; perfil?: unknown; abas_permitidas?: unknown };

/** Quem recebe o aviso de um setor: os responsáveis cadastrados e quem tem a aba dele (Admin só se for responsável); na Logística, quem cotou frete há pouco. Nunca o autor nem a conta de teste. */
export function alvosDoSetor<T extends PessoaDoAviso>(setor: SetorComAOp, d: { usuarios: readonly T[]; responsaveis: readonly { perfil?: unknown; usuario_id?: unknown }[]; cotadores?: readonly string[]; autorId?: unknown }): T[] {
  return d.usuarios.filter(u => !/@teste\.acn\.invalid$/i.test(String(u.email || '')) && !/^zzteste/i.test(String(u.nome || '')) && String(u.id) !== String(d.autorId) && (
    d.responsaveis.some(r => r.perfil === setor.responsaveis && String(r.usuario_id) === String(u.id))
    || (setor.aba === 'logistica' ? (d.cotadores || []).includes(String(u.nome)) : u.perfil !== 'Admin' && Array.isArray(u.abas_permitidas) && (u.abas_permitidas as unknown[]).includes(setor.aba))));
}

/** Quem está com a OP (é quem recebe o aviso de pausa e de retomada). `noTelecom` = a separação ou a instalação dela é do Telecom. */
export function setorComAOp(status: unknown, noTelecom = false): SetorComAOp {
  const s = String(status || '');
  if (['Em Espera Engenharia', 'Em Analise Engenharia', 'Devolvida para Engenharia'].includes(s)) return { rotulo: 'Engenharia', aba: 'engenharia', responsaveis: 'Engenharia' };
  if (['Em Espera PCP', 'Devolvida PCP', 'Kit OK - Aguardando PCP', 'Devolvida Comercial'].includes(s)) return { rotulo: 'PCP', aba: 'pcp', responsaveis: 'PCP' };
  if (s === 'Aguardando Cotacao Frete') return { rotulo: 'Logística', aba: 'logistica', responsaveis: 'Logística' };
  if (noTelecom) return { rotulo: 'Telecom', aba: 'telecom', responsaveis: 'Telecom' };
  if (s === 'Aguardando Almox' || s === 'Aguardando Embalagem') return { rotulo: 'Almoxarifado', aba: 'almoxarifado', responsaveis: 'Almoxarifado' };
  return { rotulo: 'Adaptação', aba: 'producao', responsaveis: 'Produção' };
}
