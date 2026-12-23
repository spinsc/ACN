// "O que voltou" na triagem do PCP (item 4.4 do PLANO_PCP.md, 23/12/2026). Regras puras: nada de banco nem de React aqui.
// O PCP precisava de UM lugar para ver o que veio de volta para ele, em vez de procurar a devolução num chip, a falta noutra aba e o kit reaberto na observação da OP.
// Decidido com o Matheus em 23/12/2026: o chip substitui o antigo "Devolvidas" (as devolvidas são uma das cinco coisas) e a idade conta desde que voltou.
// Nada novo é lido do banco: tudo sai do que a triagem já tem (a linha da OP e o resumo de op_devolucoes).
import { entradaNaFila, textoDoMotivo } from './AlmoxFila';
import { CARRO_NAO_CHEGOU, frasePcpVe, seloDaDevolucao, type ResumoDaDevolucao } from './Devolucao';
import { textoNoPcp, tomNoPcp } from './PcpFila';
import { PREFIXO_DO_KIT_REABERTO } from './ReabrirKit';
import { horasUteis } from './utils/horasUteis';

export type TipoQueVoltou = 'devolvida' | 'espera_pcp' | 'falta' | 'pendencia' | 'reaberto';

export type CoisaQueVoltou = {
  tipo: TipoQueVoltou;
  /** o selo: "Devolvida 2×", "Falta de material"… */
  rotulo: string;
  /** o que a pessoa que mandou de volta escreveu (pode vir vazio) */
  motivo: string;
  /** desde quando (data e hora); null quando a OP não guarda isso */
  desde: string | null;
  familia: 'erro' | 'atencao';
};

/** As colunas da OP que a conta lê (a linha inteira de oples passa sem o TypeScript recusar). */
export type OpQueVoltou = {
  status_geral?: string | null;
  status_almox?: string | null;
  obs_almox?: string | null;
  data_kiting?: string | null;
  almox_motivo_espera?: string | null;
  almox_motivo_obs?: string | null;
  data_liberacao_almox?: string | null;
  data_liberacao_pcp?: string | null;
  data_entrada?: string | null;
  [coluna: string]: unknown;
};

/** Onde a devolução ainda está com o PCP: ele precisa rever a lista. */
const ETAPAS_DA_DEVOLUCAO = ['Em Espera PCP', 'Devolvida PCP'];
const ETAPA_DO_KIT_PRONTO = 'Kit OK - Aguardando PCP';
/** Falta, pendência, kit reaberto e espera do Almoxarifado: a OP está na fila dele, e é de lá que ela volta a olhar para o PCP. */
const ETAPA_NA_FILA_DO_ALMOX = 'Aguardando Almox';
const ESPERA_DO_ALMOX_PELO_PCP = 'pcp';

const texto = (v: unknown): string => String(v ?? '').trim();
const instante = (v: unknown): string | null => { const t = texto(v); return t && !Number.isNaN(Date.parse(t)) ? t : null; };

/**
 * O que voltou para o PCP nesta OP, na ordem em que a tela mostra. Vazio = nada voltou.
 * - Devolvida: está com o PCP (Em Espera PCP ou Devolvida PCP) e já foi devolvida; também a que voltou "O carro não chegou" com o kit pronto. A que já seguiu para o Almoxarifado deixa de contar.
 * - Almoxarifado espera o PCP: o motivo da espera do kit é "Aguardando o PCP (BOM)" (desde que a OP entrou na fila dele).
 * - Falta de material e liberada com pendência: o que o Almoxarifado marcou (desde o dia da marca).
 * - Kit reaberto: o almoxarife reabriu o próprio kit (a observação começa com "Kit reaberto por").
 */
export function oQueVoltou(o: OpQueVoltou, devolucao?: ResumoDaDevolucao | null): CoisaQueVoltou[] {
  const etapa = texto(o.status_geral);
  const lista: CoisaQueVoltou[] = [];

  if (devolucao && (ETAPAS_DA_DEVOLUCAO.includes(etapa) || (etapa === ETAPA_DO_KIT_PRONTO && devolucao.ultima.categoria === CARRO_NAO_CHEGOU))) {
    lista.push({ tipo: 'devolvida', rotulo: seloDaDevolucao(devolucao), motivo: frasePcpVe(devolucao), desde: instante(devolucao.ultima.criado_em), familia: 'erro' });
  }

  if (etapa === ETAPA_NA_FILA_DO_ALMOX) {
    if (texto(o.almox_motivo_espera) === ESPERA_DO_ALMOX_PELO_PCP) {
      lista.push({ tipo: 'espera_pcp', rotulo: 'Almoxarifado espera o PCP', motivo: textoDoMotivo(ESPERA_DO_ALMOX_PELO_PCP, o.almox_motivo_obs), desde: instante(entradaNaFila(o)), familia: 'erro' });
    }
    const marca = texto(o.status_almox);
    if (marca === 'Falta de Material') {
      lista.push({ tipo: 'falta', rotulo: 'Falta de material', motivo: texto(o.obs_almox), desde: instante(o.data_kiting), familia: 'erro' });
    } else if (marca === 'Liberado com Pendencia') {
      lista.push({ tipo: 'pendencia', rotulo: 'Liberado com pendência', motivo: texto(o.obs_almox), desde: instante(o.data_kiting), familia: 'atencao' });
    } else if (!marca && texto(o.obs_almox).startsWith(PREFIXO_DO_KIT_REABERTO)) {
      lista.push({ tipo: 'reaberto', rotulo: 'Kit reaberto', motivo: texto(o.obs_almox), desde: instante(o.data_kiting), familia: 'atencao' });
    }
  }
  return lista;
}

/** Horas úteis desde que voltou (null quando não se sabe desde quando). */
export function horasDesdeQueVoltou(c: Pick<CoisaQueVoltou, 'desde'>, agora: Date = new Date()): number | null {
  return c.desde ? horasUteis(c.desde, agora) : null;
}

/** "voltou há 3 dias úteis", com a cor da mesma régua do "No PCP" (âmbar acima da meta, vermelho acima da tolerância). null quando não se sabe desde quando. */
export function idadeDoRetorno(c: Pick<CoisaQueVoltou, 'desde'>, agora: Date = new Date()): { texto: string; tom: 'erro' | 'atencao' | 'neutro' } | null {
  const horas = horasDesdeQueVoltou(c, agora);
  return horas === null ? null : { texto: `voltou ${textoNoPcp(horas)}`, tom: tomNoPcp(horas) };
}
