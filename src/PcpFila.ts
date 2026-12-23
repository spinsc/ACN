// A fila do PCP (Onda 1 do PLANO_PCP.md, 15/12/2026): prazo, há quanto tempo está no PCP, ordem e filtros da triagem. Regras puras, sem banco e sem tela.
// Decisão D1 do Matheus: vencidas primeiro e depois por prazo, OP sem prazo por último, com "mais antigas no PCP" a um clique (a mesma regra da D2 do Almoxarifado). No lote vale a unidade mais apertada.
import { diaDe } from './AlmoxFila';
import { tempoDoPcp, type OpNoRelogio } from './RelogioDoPcp';

/** Um dia útil do relógio (8h às 17h45). */
export const HORAS_DO_DIA_UTIL = 9.75;
/** Meta e tolerância do PCP em horas úteis: as mesmas do Dashboard (METRICAS_CONFIG) e das Metas KPI do Admin. Mudar uma é mudar as três. */
export const META_DO_PCP_HORAS = 24;
export const TOLERANCIA_DO_PCP_HORAS = 48;

export type OpDaFilaDoPcp = OpNoRelogio & {
  data_entrada?: string | null;
  data_prevista_entrega?: string | null;
  data_chegada_veiculo?: string | null;
  veiculo_chegou_em?: string | null;
  pausa_comercial_em?: string | null;
  status_bom?: string | null;
};

/** Horas úteis que a OP já gastou no PCP (o tempo em que o kit esteve na fila do Almoxarifado não conta). null quando não se sabe quando chegou. */
export const horasNoPcp = (o: OpDaFilaDoPcp, agora: Date = new Date()): number | null => tempoDoPcp(o, agora);

/** "há 5 h" no primeiro dia útil, depois "há N dias úteis". */
export function textoNoPcp(horas: number | null): string {
  if (horas === null || !Number.isFinite(horas)) return '—';
  if (horas < 1) return 'há menos de 1 h';
  if (horas < HORAS_DO_DIA_UTIL) return `há ${Math.floor(horas)} h`;
  const dias = Math.floor(horas / HORAS_DO_DIA_UTIL);
  return dias === 1 ? 'há 1 dia útil' : `há ${dias} dias úteis`;
}

/** Vermelho acima da tolerância, âmbar acima da meta. */
export function tomNoPcp(horas: number | null): 'erro' | 'atencao' | 'neutro' {
  if (horas === null || !Number.isFinite(horas)) return 'neutro';
  return horas > TOLERANCIA_DO_PCP_HORAS ? 'erro' : horas > META_DO_PCP_HORAS ? 'atencao' : 'neutro';
}

export const ORDENS_DO_PCP = [{ id: 'prazo', rotulo: 'Por prazo' }, { id: 'antigas', rotulo: 'Mais antigas no PCP' }] as const;
export const ehOrdemDoPcp = (v: string): boolean => ORDENS_DO_PCP.some((o) => o.id === v);

/** O prazo que vale para o item (lote): o mais apertado das unidades que se podem mexer. */
export function prazoMaisApertado(unidades: readonly OpDaFilaDoPcp[]): string | null {
  const ativas = unidades.filter((o) => !o.pausa_comercial_em);
  return (ativas.length ? ativas : unidades).reduce<string | null>((m, o) => {
    const d = diaDe(o.data_prevista_entrega);
    return d && (!m || d < m) ? d : m;
  }, null);
}

/** O maior tempo no PCP entre as unidades que se podem mexer (null = nenhuma com tempo conhecido). */
export function maiorTempoNoPcp(unidades: readonly OpDaFilaDoPcp[], agora: Date = new Date()): number | null {
  const ativas = unidades.filter((o) => !o.pausa_comercial_em);
  return (ativas.length ? ativas : unidades).reduce<number | null>((m, o) => {
    const h = horasNoPcp(o, agora);
    return h !== null && (m === null || h > m) ? h : m;
  }, null);
}

const porData = (a: string | null, b: string | null): number => (a === b ? 0 : a === null ? 1 : b === null ? -1 : a < b ? -1 : 1);
const porTempo = (a: number | null, b: number | null): number => (a === b ? 0 : a === null ? 1 : b === null ? -1 : b - a);

/**
 * Ordena os itens da triagem (cada item é uma OP ou um lote). "Por prazo": o prazo mais antigo primeiro (as vencidas saem na frente sozinhas), sem prazo no fim;
 * no empate, quem está há mais tempo no PCP. "Antigas": quem está há mais tempo no PCP primeiro, e no empate o prazo. O que o Comercial pausou vai para o fim.
 */
export function ordenarTriagem<T>(itens: readonly T[], unidadesDe: (item: T) => readonly OpDaFilaDoPcp[], ordem: string, agora: Date = new Date()): T[] {
  const chaves = new Map(itens.map((item) => {
    const unidades = unidadesDe(item);
    return [item, {
      pausada: unidades.length > 0 && unidades.every((o) => !!o.pausa_comercial_em) ? 1 : 0,
      prazo: prazoMaisApertado(unidades),
      tempo: maiorTempoNoPcp(unidades, agora),
    }];
  }));
  return [...itens].sort((a, b) => {
    const x = chaves.get(a)!, y = chaves.get(b)!;
    if (x.pausada !== y.pausada) return x.pausada - y.pausada;
    return ordem === 'antigas' ? porTempo(x.tempo, y.tempo) || porData(x.prazo, y.prazo) : porData(x.prazo, y.prazo) || porTempo(x.tempo, y.tempo);
  });
}

// ── O carro na linha ─────────────────────────────────────────────────────────
/** "Carro chegou em 03/12" / "Carro chega em 10/12" / "Carro era esperado em 01/12 e não chegou" (vermelho). null quando não há o que dizer. */
export function textoDoCarro(o: OpDaFilaDoPcp, hoje: string): { texto: string; atrasado: boolean } | null {
  const ddmm = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
  const chegou = diaDe(o.veiculo_chegou_em);
  if (chegou) return { texto: `Carro chegou em ${ddmm(chegou)}`, atrasado: false };
  const previsto = diaDe(o.data_chegada_veiculo);
  if (!previsto) return null;
  return previsto < hoje
    ? { texto: `Carro previsto para ${ddmm(previsto)} e não chegou`, atrasado: true }
    : { texto: previsto === hoje ? 'Carro chega hoje' : `Carro chega em ${ddmm(previsto)}`, atrasado: false };
}

/** O carro já devia estar aqui (chegou, ou a previsão já passou)? Antes disso, chassi e placa em branco não são falta de ninguém. */
export function carroJaDeviaTerChegado(o: OpDaFilaDoPcp, hoje: string): boolean {
  if (diaDe(o.veiculo_chegou_em)) return true;
  const previsto = diaDe(o.data_chegada_veiculo);
  return !!previsto && previsto < hoje;
}

// ── Os filtros ───────────────────────────────────────────────────────────────
export const FILTROS_DO_PCP = [
  { id: 'todas', rotulo: 'Todas', titulo: '' },
  { id: 'acao', rotulo: 'Pedem ação', titulo: 'OPs com um botão do PCP esperando: configurar, liberar o kiting, a produção ou a embalagem (a pausada pelo Comercial fica de fora)' },
  { id: 'faltam', rotulo: 'Faltam configurar', titulo: 'OPs cuja BOM ainda não foi liberada: o próximo passo é CONFIGURAR' },
  { id: 'configuradas', rotulo: 'Configuradas', titulo: 'A BOM já está configurada e liberada, mas o kiting ainda não: dá para REVER BOM ou LIBERAR KITING' },
  { id: 'kiting', rotulo: 'Liberadas no kiting', titulo: 'O PCP já liberou o kiting e o Almoxarifado está separando o material' },
  { id: 'producao', rotulo: 'Prontas para a produção', titulo: 'O Almoxarifado concluiu o kit (100% ou com pendência aceita): dá para liberar a produção' },
  { id: 'voltou', rotulo: 'O que voltou', titulo: 'O que voltou para o PCP olhar, com o motivo e há quanto tempo: OP devolvida, falta de material, liberada com pendência, kit reaberto e o que o Almoxarifado espera do PCP' },
  { id: 'comercial', rotulo: 'Aguardando o Comercial', titulo: 'O PCP devolveu ao Comercial e a OP ainda não voltou' },
  { id: 'pausadas', rotulo: 'Pausadas', titulo: 'O Comercial pausou: não dá para mexer até retomar' },
  { id: 'envio', rotulo: 'Envio direto', titulo: 'OPs de envio: o Almoxarifado separa e embala, não passam pela produção' },
  { id: 'acompanhando', rotulo: 'Acompanhando', titulo: 'Sem ação do PCP: liberadas e ainda não iniciadas, e as que foram direto ao Telecom ou ao Almoxarifado sem passar pelo PCP' },
] as const;
export type FiltroDoPcp = typeof FILTROS_DO_PCP[number]['id'];
export const ehFiltroDoPcp = (v: string): boolean => FILTROS_DO_PCP.some((f) => f.id === v);

/** O que a tela já sabe de cada OP, para os filtros. */
export type SinaisDoPcp = {
  pausada: boolean;
  /** há um botão do PCP esperando (precisaDoPcp) */
  precisaDoPcp: boolean;
  /** BOM não liberada e a OP passa pelo PCP (o Rádio que nasce direto no Telecom não conta) */
  semBom: boolean;
  statusGeral: string | null | undefined;
  bomLiberada: boolean;
  podeProducao: boolean;
  /** voltou alguma coisa para o PCP (PcpVoltou.oQueVoltou): devolvida, falta, pendência, kit reaberto ou espera do Almoxarifado pelo PCP */
  voltou: boolean;
  envioDireto: boolean;
};

export function passaNoFiltroDoPcp(filtro: string, s: SinaisDoPcp): boolean {
  switch (filtro) {
    case 'todas': return true;
    case 'acao': return s.precisaDoPcp && !s.pausada;
    case 'faltam': return s.semBom;
    case 'configuradas': return s.statusGeral === 'Em Espera PCP' && s.bomLiberada;
    case 'kiting': return s.statusGeral === 'Aguardando Almox';
    case 'producao': return s.podeProducao;
    case 'voltou': return s.voltou;
    case 'comercial': return false;   // lista à parte: estão com o Comercial, fora da fila do PCP
    case 'acompanhando': return false;   // lista à parte (1.8): liberadas sem início e as que não passaram pelo PCP
    case 'pausadas': return s.pausada;
    case 'envio': return s.envioDireto;
    default: return false;
  }
}

// ── O motivo da espera (Onda 1.7) ────────────────────────────────────────────
// Lista fixa no padrão do Almoxarifado (item 3.2). O banco apaga o motivo quando a OP muda de etapa (gatilho oples_pcp_motivo_limpa).
export const MOTIVOS_DE_ESPERA_DO_PCP = [
  { id: 'carro', rotulo: 'Aguardando o carro' },
  { id: 'comercial', rotulo: 'Aguardando o Comercial responder' },
  { id: 'engenharia', rotulo: 'Aguardando a Engenharia' },
  { id: 'material', rotulo: 'Aguardando material' },
  { id: 'outro', rotulo: 'Outro (escreva)' },
] as const;

export function textoDoMotivoDoPcp(codigo: string | null | undefined, obs: string | null | undefined): string {
  if (!codigo) return '';
  const detalhe = String(obs || '').trim();
  if (codigo === 'outro') return detalhe || 'Outro';
  const rotulo = MOTIVOS_DE_ESPERA_DO_PCP.find((m) => m.id === codigo)?.rotulo || codigo;
  return detalhe ? `${rotulo}: ${detalhe}` : rotulo;
}
/** '' quando pode gravar. */
export function erroDoMotivoDoPcp(codigo: string, obs: string): string {
  if (!codigo) return 'Escolha o motivo.';
  if (codigo === 'outro' && obs.trim().length < 3) return 'Escreva o que está segurando a OP.';
  return '';
}
/** O PCP espera nessas etapas (as outras estão com outro setor, e o banco apaga o motivo ao mudar). */
export const ETAPAS_COM_MOTIVO_DO_PCP = ['Em Espera PCP', 'Devolvida PCP', 'Kit OK - Aguardando PCP', 'Retrabalho'];
export const podeMarcarMotivo = (o: { opl?: string | null; status_geral?: string | null }): boolean => ETAPAS_COM_MOTIVO_DO_PCP.includes(String(o.status_geral));

// ── "BOM por/em" (Onda 1.7) ─────────────────────────────────────────────────
/** "BOM por Fulano em 12/12": quem e quando liberou por último (BOM antiga, sem isso, só a data). null sem BOM liberada. */
export function textoDaBom(o: { opl?: string | null; status_bom?: string | null; usuario_liberacao_bom?: string | null; bom_liberada_em?: string | null; data_liberacao_bom?: string | null }): string | null {
  if (o.status_bom !== 'BOM Liberado') return null;
  const dia = diaDe(o.bom_liberada_em || o.data_liberacao_bom);
  const data = dia ? ` em ${dia.slice(8, 10)}/${dia.slice(5, 7)}` : '';
  const quem = String(o.usuario_liberacao_bom || '').trim();
  if (!quem && !data) return null;
  return `BOM${quem ? ` por ${quem}` : ''}${data}`;
}

// ── A lista que se atualiza sozinha (Onda 1.4) ──────────────────────────────
/**
 * Na releitura automática, as OPs que ainda não estavam na tela ficam de fora até a pessoa pedir ("N OPs novas"), para a linha não pular embaixo do dedo.
 * Se TODAS forem novas (tela vazia antes), não há o que proteger: mostra tudo.
 */
export function separarNovas<T extends { id?: unknown }>(lista: readonly T[], idsNaTela: ReadonlySet<string>): { mostrar: T[]; novas: T[] } {
  const novas = lista.filter((o) => !idsNaTela.has(String(o.id)));
  if (!novas.length || novas.length === lista.length) return { mostrar: [...lista], novas: [] };
  return { mostrar: lista.filter((o) => idsNaTela.has(String(o.id))), novas };
}
