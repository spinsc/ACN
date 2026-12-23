// "Reabrir meu kit" (Onda 2 do Almoxarifado, item 2.6, 15/12/2026): o almoxarife fechou o kit e viu um erro (item trocado, serial errado) — enquanto o PCP e a Produção ainda não pegaram a OP, ele a traz
// de volta à fila, com o MOTIVO, sem pedir ao PCP para devolvê-la. Regras puras (sem banco), testadas em teste_reabrir_kit_regras.mjs.
// O que NÃO muda: a separação salva (itens, quantidades e seriais) volta como estava, e como a baixa do estoque trabalha pela diferença o kit refeito não conta o material duas vezes.
// Por quê: antes só o PCP devolvia a OP ("Devolver"), e o almoxarife que errava o próprio kit dependia dele.

/** As etapas em que o kit ainda se reabre: o PCP não liberou a produção (ou a embalagem), ou liberou mas a Produção ainda não começou. Depois que a Produção começa, só o "Devolver" do PCP. */
export const ETAPAS_QUE_REABREM = ['Kit OK - Aguardando PCP', 'Aguardando Inicio Producao'] as const;
/** O kit que fechou: 100% ou liberado com pendência. */
export const KITS_FECHADOS = ['Kit OK', 'Liberado com Pendencia'] as const;
export const ETAPA_DEPOIS_DE_REABRIR = 'Aguardando Almox';
/** A lista de kits reabríveis mostra, de partida, os fechados nos últimos 7 dias (a Produção tem OPs esperando há mais de 30 dias, que não são "o kit que acabei de fechar"). */
export const DIAS_DOS_KITS_FECHADOS = 7;

export type OpDoKit = {
  status_geral?: unknown; status_almox?: unknown; data_kiting?: unknown; pausa_comercial_em?: unknown; saida_conjunta_id?: unknown; partes_adaptacao?: unknown; excluida_em?: unknown;
  [coluna: string]: unknown;   // a linha inteira de oples passa sem o TypeScript recusar por "nenhuma propriedade em comum"
};

const partesFeitas = (o: OpDoKit): boolean => {
  const p = o?.partes_adaptacao;
  return !!p && typeof p === 'object' && Object.values(p as Record<string, unknown>).some((fase) => fase && typeof fase === 'object' && Object.keys(fase as object).length > 0);
};

/** Por que este kit NÃO se reabre por aqui (vazio = pode). */
export function motivoQueNaoReabre(o: OpDoKit | null | undefined): string {
  if (!o) return 'Não achei a OP.';
  if (o.excluida_em) return 'A OP foi excluída.';
  if (!(ETAPAS_QUE_REABREM as readonly string[]).includes(String(o.status_geral))) return 'A OP já passou da etapa em que o kit se reabre (a Produção já pegou). Use "Devolver" no PCP.';
  if (!(KITS_FECHADOS as readonly string[]).includes(String(o.status_almox))) return 'O kit desta OP não está fechado.';
  if (o.pausa_comercial_em) return 'A OP está pausada pelo Comercial.';
  if (o.saida_conjunta_id) return 'A OP faz parte de uma saída conjunta: peça ao Comercial para tirá-la do grupo antes.';
  if (partesFeitas(o)) return 'OP mista: a separação é dividida entre os setores. Use "Devolver ao PCP" para refazer.';
  return '';
}

export function erroDoMotivoDaReabertura(motivo: unknown): string {
  return String(motivo ?? '').trim().length < 5 ? 'Escreva o motivo (5 letras ou mais): o PCP lê por que o kit voltou.' : '';
}

/** O começo da observação que a reabertura grava na OP: é por ele que o PCP reconhece, na triagem, o kit que voltou (PcpVoltou.ts). */
export const PREFIXO_DO_KIT_REABERTO = 'Kit reaberto por ';

/** O que se grava na OP: volta à fila do Almoxarifado, o kit deixa de estar fechado e a observação diz quem reabriu e por quê. */
export function patchDaReabertura({ nome, motivo, agora }: { nome: string; motivo: string; agora: string }): { status_geral: string; status_almox: null; obs_almox: string; data_kiting: string } {
  return { status_geral: ETAPA_DEPOIS_DE_REABRIR, status_almox: null, obs_almox: `${PREFIXO_DO_KIT_REABERTO}${nome}: ${String(motivo).trim()}`, data_kiting: agora };
}

/** O que o histórico da OP e o aviso ao PCP dizem. */
export const textoDaReabertura = ({ nome, motivo, etapaAntes }: { nome: string; motivo: string; etapaAntes: string }): string =>
  `Kit reaberto pelo Almoxarifado (${nome}), que estava em "${etapaAntes}". Motivo: ${String(motivo).trim()}`;

export const rotuloDaEtapa = (status: unknown): string =>
  status === 'Kit OK - Aguardando PCP' ? 'esperando o PCP liberar' : status === 'Aguardando Inicio Producao' ? 'esperando a Produção começar' : String(status ?? '—');

/** Há quantos dias o kit foi fechado (pelo dia, no fuso de Brasília não importa aqui: é só "há N dia(s)"). null quando não há data. */
export function diasDesdeOFechamento(o: OpDoKit, agora: Date = new Date()): number | null {
  const t = Date.parse(String(o?.data_kiting ?? ''));
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.floor((agora.getTime() - t) / 86400000));
}

/** A lista: só o que dá para reabrir, do fechado mais recentemente para o mais antigo; `dias` limita aos últimos N dias (null = todos); kit sem data de fechamento só aparece em "todos". */
export function kitsReabriveis<T extends OpDoKit>(ops: readonly T[], { dias = DIAS_DOS_KITS_FECHADOS, agora = new Date() }: { dias?: number | null; agora?: Date } = {}): T[] {
  return ops
    .filter((o) => !motivoQueNaoReabre(o))
    .filter((o) => { if (dias === null) return true; const d = diasDesdeOFechamento(o, agora); return d !== null && d < dias; })
    .sort((a, b) => String(b.data_kiting ?? '').localeCompare(String(a.data_kiting ?? '')));
}
