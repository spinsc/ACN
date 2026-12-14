// "Sanar pendência" do PCP (Almoxarifado 5.6, decidido com o Matheus em 14/12/2026): o PCP só AVISA; quem fecha o kit é o Almoxarifado, conferindo, e é aí que o
// material sai do estoque e a reserva fecha. Antes o botão do PCP fechava o kit sem conferência: o material nunca era baixado. O aviso mora na observação do Almoxarifado
// (sem coluna nova); quando o kit fecha, a observação é regravada e o aviso some sozinho. Regras puras.
import { STATUS_DE_SEPARACAO } from './SeparacaoEnvio';

export const MARCA_DO_PCP = 'PCP: pendência sanada';
export const PENDENCIAS_DO_KIT = ['Falta de Material', 'Liberado com Pendencia'];
/** Etapas em que não há mais o que fechar. */
export const ETAPAS_SEM_KIT = ['Faturado', 'Faturado e Disponivel para Entrega', 'Cancelado'];

type OpComAviso = { id?: unknown; status_almox?: string | null; obs_almox?: string | null; status_geral?: string | null };

const dois = (n: number) => String(n).padStart(2, '0');

/** A observação que o PCP grava ao avisar; guarda o que faltava. Avisar de novo não empilha o texto. */
export function obsAoAvisar(obsAntes: string | null | undefined, quem: string | null | undefined, agora: Date): string {
  const quando = `${dois(agora.getDate())}/${dois(agora.getMonth() + 1)} ${dois(agora.getHours())}:${dois(agora.getMinutes())}`;
  const antes = String(obsAntes || '').trim();
  const faltava = antes && !antes.startsWith(MARCA_DO_PCP) ? ` Faltava: ${antes}` : '';
  return `${MARCA_DO_PCP} (${quem || 'PCP'}, ${quando}). Falta o Almoxarifado fechar o kit.${faltava}`;
}

/** O PCP já avisou e o kit ainda não foi fechado. */
export const foiAvisado = (o: OpComAviso | null | undefined): boolean =>
  !!o && PENDENCIAS_DO_KIT.includes(String(o.status_almox)) && String(o.obs_almox || '').startsWith(MARCA_DO_PCP);

/** A OP já saiu da fila de separação (está na produção, no CQ…): fechar o kit dela NÃO pode mudar a etapa. */
export const foraDaFilaDoKit = (o: OpComAviso | null | undefined): boolean =>
  !!o && !STATUS_DE_SEPARACAO.includes(String(o.status_geral));

/** Para qual etapa a OP vai quando o kit é fechado: fora da fila fica onde está. */
export const etapaAoFecharOKit = (o: OpComAviso, naFila: string): string => (foraDaFilaDoKit(o) ? String(o.status_geral) : naFila);
