// Onda 4, item 4.1 do PLANO_PCP.md (16/12/2026, decisão D3 do Matheus): o PCP puxa de volta a OP que está com o Almoxarifado, enquanto o kit não começou;
// se já começou, vira um pedido de devolução a quem está separando. Regras puras. Quem decide se começou é o banco (op_puxar_para_o_pcp).
export type OpParaPuxar = { id?: unknown; opl?: unknown; status_geral?: string | null; pausa_comercial_em?: string | null };
export type UsuarioDoSetor = { id: string; nome: string; ativo?: boolean | null; perfil?: string | null; abas_permitidas?: unknown };
export type ResponsavelDoSetor = { perfil: string; usuario_id: string };

export const ETAPA_QUE_PUXA = 'Aguardando Almox';
/** Só a OP que o PCP mandou ao kiting e que não está pausada. A OP que nasceu direto no Telecom nunca passou pelo PCP. */
export const podePuxarDeVolta = (o: OpParaPuxar, nasceuNoTelecom: boolean): boolean => o.status_geral === ETAPA_QUE_PUXA && !o.pausa_comercial_em && !nasceuNoTelecom;

export const erroDoMotivo = (motivo: string | null | undefined): string => (String(motivo || '').trim().length < 5 ? 'Explique o motivo (5 letras ou mais).' : '');

const ehContaDeTeste = (u: UsuarioDoSetor) => /^ZZTESTE/i.test(String(u?.nome || ''));
/** Quem recebe o pedido: os responsáveis cadastrados para o perfil do setor; sem eles, no Almoxarifado quem tem o perfil Almoxarifado e no Telecom quem tem a aba (fora o Admin). Nunca quem pede nem a conta de teste. */
export function quemRecebeNoSetor(setor: string, usuarios: readonly UsuarioDoSetor[], responsaveis: readonly ResponsavelDoSetor[], autorId?: string | null): { id: string; nome: string }[] {
  const vale = (u: UsuarioDoSetor) => u.ativo !== false && !ehContaDeTeste(u) && String(u.id) !== String(autorId || '');
  const resp = usuarios.filter((u) => vale(u) && responsaveis.some((r) => r.perfil === setor && String(r.usuario_id) === String(u.id)));
  const abas = (u: UsuarioDoSetor): string[] => (Array.isArray(u.abas_permitidas) ? (u.abas_permitidas as string[]) : []);
  const lista = resp.length ? resp
    : usuarios.filter((u) => vale(u) && (setor === 'Telecom' ? u.perfil !== 'Admin' && abas(u).includes('telecom') : u.perfil === setor));
  return lista.map((u) => ({ id: String(u.id), nome: u.nome }));
}

export const textoDoPedido = (opl: string, motivo: string, porque: string): string =>
  `O PCP pede para devolver a OP ${opl} (o kit já começou: ${porque}). Motivo: ${String(motivo).trim()}. Use "Devolver ao PCP" na fila.`;
export const textoDoAvisoDePuxada = (opl: string, motivo: string): string =>
  `O PCP puxou a OP ${opl} de volta para corrigir a BOM; não separar. Motivo: ${String(motivo).trim()}`;

/** A pergunta quando o kit já começou em uma ou mais OPs. */
export function perguntaDoPedido(comecaram: readonly { opl: string; porque: string }[]): string {
  const linhas = comecaram.map((c) => `• OP ${c.opl}: ${c.porque}`).join('\n');
  return `O kit já começou ${comecaram.length === 1 ? 'nesta OP' : 'nestas OPs'}, então ela não volta sozinha:\n${linhas}\n\nEnviar o pedido de devolução a quem está separando?`;
}
