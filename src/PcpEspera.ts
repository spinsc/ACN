// Onda 1, item 1.5 do PLANO_PCP.md (15/12/2026, decisão D4 do Matheus): quantas OPs esperam o PCP e há quanto tempo, para o número no menu e a linha do Início.
// Regras puras. "Esperar o PCP" é a mesma conta da tela (PcpSeguro.precisaDoPcp, sem o que o Comercial pausou) e o tempo é o do relógio do PCP (PcpFila.horasNoPcp).
// O aviso diário no painel Avisos repete as duas contas no banco (supabase/sql/pcp_aviso_de_espera.sql): mudou aqui, mudar lá.
import { fluxoEfetivo, soEnvio } from './FluxoEntrega';
import { horasNoPcp, textoNoPcp, TOLERANCIA_DO_PCP_HORAS, type OpDaFilaDoPcp } from './PcpFila';
import { precisaDoPcp } from './PcpSeguro';

/** As colunas que a conta precisa: a leitura é leve de propósito (roda em toda tela de quem tem o PCP, a cada 5 minutos). */
export const COLUNAS_DA_ESPERA = 'id,status_geral,status_almox,tipo_projeto,fluxo_entrega,pausa_comercial_em,data_chegada_pcp,data_liberacao_bom,data_liberacao_almox,data_recebimento_almox,almox_horas_na_fila';
/** As etapas em que alguma OP pode estar esperando o PCP. */
export const ETAPAS_DA_ESPERA = ['Em Espera PCP', 'Kit OK - Aguardando PCP', 'Aguardando Almox'] as const;

export type OpEsperando = OpDaFilaDoPcp & { status_almox?: string | null; tipo_projeto?: string | null; fluxo_entrega?: string | null };
export type EsperaDoPcp = { esperando: number; paradas: number; maiorHoras: number | null };

export function esperaDoPcp(ops: readonly OpEsperando[], agora: Date = new Date()): EsperaDoPcp {
  const esperando = ops.filter((o) => !o.pausa_comercial_em && precisaDoPcp(o, soEnvio(fluxoEfetivo(o.tipo_projeto, o.fluxo_entrega))));
  const horas = esperando.map((o) => horasNoPcp(o, agora)).filter((h): h is number => h !== null);
  return {
    esperando: esperando.length,
    paradas: horas.filter((h) => h > TOLERANCIA_DO_PCP_HORAS).length,
    maiorHoras: horas.length ? Math.max(...horas) : null,
  };
}

/** O que vai ao lado do número: "a mais antiga há 17 dias úteis" (vazio quando ninguém espera ou não se sabe desde quando). */
export function textoDaEspera(e: EsperaDoPcp): string {
  return e.maiorHoras === null ? '' : `a mais antiga ${textoNoPcp(e.maiorHoras)}`;   // sem ninguém esperando não há tempo nenhum
}
