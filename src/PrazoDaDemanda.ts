// O prazo da demanda geral (e de cada etapa) pelo DIA do calendário (27/12/2026).
// O prazo é gravado ao meio-dia do dia escolhido, e a conta antiga era em blocos de 24 horas a partir dali: na manhã seguinte ao prazo a demanda ainda aparecia como urgente
// ("Venceu ontem") e só entrava nas vencidas depois do meio-dia do segundo dia. Agora ela vence quando o dia vira.

export type AlertaDoPrazo = 'vencida' | 'urgente' | null;
/** Até quantos dias antes do prazo a demanda aparece como urgente. */
const DIAS_DE_URGENCIA = 2;

const meiaNoite = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** O dia escolhido ("AAAA-MM-DD") como a demanda o guarda: ao meio-dia. Só o dia, numa coluna com hora, vira 21h da véspera em Brasília. */
export const prazoAoMeioDia = (dia: string | null | undefined): string | null => (dia ? new Date(dia + 'T12:00:00').toISOString() : null);

/** Quantos dias do calendário faltam (negativo = já passou). Sem prazo, ou prazo que não é data = nulo. Só a data ("AAAA-MM-DD") vale pelo dia escrito, sem o fuso de Londres. */
export function diasAteOPrazo(prazo: string | null | undefined, agora: Date = new Date()): number | null {
  if (!prazo) return null;
  const dia = new Date(prazo.length === 10 ? prazo + 'T12:00:00' : prazo);
  return Number.isNaN(dia.getTime()) ? null : Math.round((meiaNoite(dia) - meiaNoite(agora)) / 86400000);
}

export function alertaDoPrazo(prazo: string | null | undefined, situacao: string, agora: Date = new Date()): AlertaDoPrazo {
  if (situacao === 'Concluída' || situacao === 'Cancelada') return null;
  const dias = diasAteOPrazo(prazo, agora);
  return dias === null ? null : dias < 0 ? 'vencida' : dias <= DIAS_DE_URGENCIA ? 'urgente' : null;
}

/** O prazo perto, em palavras. Quem já venceu a tela chama de "Vencida". */
export function textoDoPrazoPerto(prazo: string | null | undefined, agora: Date = new Date()): string {
  const dias = diasAteOPrazo(prazo, agora) ?? 0;
  return dias <= 0 ? 'Vence hoje' : dias === 1 ? 'Vence amanhã' : `Vence em ${dias} dias`;
}
