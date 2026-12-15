// O relógio do PCP (tempo_pcp_horas): da chegada da OP ao PCP até a liberação à Produção, em horas úteis. Onda 3 do Almoxarifado (decisão D3 do Matheus, 11/12/2026):
// enquanto o kit está na fila do Almoxarifado, o relógio do PCP para.
import { horasUteis } from './utils/horasUteis';

export type OpNoRelogio = {
  opl?: string | null;
  status_geral?: string | null;
  data_chegada_pcp?: string | null;
  data_liberacao_bom?: string | null;
  data_liberacao_almox?: string | null;
  data_recebimento_almox?: string | null;
};

const NA_FILA = ['Aguardando Almox', 'Aguardando Embalagem'];

/** null quando não se sabe quando a OP chegou ao PCP. */
export function tempoDoPcp(o: OpNoRelogio, agora: Date = new Date()): number | null {
  const inicio = o.data_chegada_pcp || o.data_liberacao_bom;   // 18e: conta da chegada ao PCP; OP antiga, da BOM
  if (!inicio) return null;
  const total = horasUteis(inicio, agora);
  const entrou = o.data_liberacao_almox;
  // só a passagem pelo Almoxarifado de depois da chegada ao PCP (OP devolvida recomeça o relógio). Sem saída anotada e ainda na fila: liberada com pendência.
  const saiu = o.data_recebimento_almox || (NA_FILA.includes(String(o.status_geral)) ? agora : null);
  const noKit = entrou && saiu && new Date(entrou) >= new Date(inicio) ? horasUteis(entrou, saiu) : 0;
  return Math.max(0, total - noKit);
}
