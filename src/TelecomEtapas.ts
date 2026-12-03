// ─────────────────────────────────────────────────────────────────────────────
// ETAPAS DO TELECOM — onde cada OP do setor está, do PCP à entrega (pedido do usuário em 03/12/2026)
//
// O Telecom separa, serializa, embala e instala os projetos de Rádio (e as linhas de rádio de uma venda). Esta regra só LÊ a OP e diz em que etapa do Telecom ela está; nada é gravado.
// Quem é do Telecom sai de `SeparacaoEnvio.ts` (separar: `setoresDaSeparacao`/`estaNaFilaDe`; instalar: `instalaNoTelecom`), então as abas Separação e Instalação, a Visão geral, o PCP
// e a barra de etapas da OP sempre concordam.
// ─────────────────────────────────────────────────────────────────────────────
import { estaNaFilaDe, instalaNoTelecom, instalacaoConcluida, setoresDaSeparacao, SETOR_TELECOM } from './SeparacaoEnvio';

export type EtapaDoTelecom = 'com_pcp' | 'separar' | 'embalar' | 'aguardando_outro' | 'kit_pronto' | 'instalar' | 'instalando' | 'retrabalho' | 'cq';

/** Um registro de OP como as leituras do Telecom o trazem. */
export type OpDoTelecom = { status_geral?: unknown; tipo_projeto?: unknown; fluxo_entrega?: unknown; itens_vendidos?: unknown; envio_partes?: unknown; partes_adaptacao?: unknown; veiculo_id?: unknown; data_chegada_pcp?: unknown; [coluna: string]: unknown };

/** As etapas na ordem em que aparecem (o mesmo caminho da OP: PCP → separar → kit pronto → instalar → CQ). */
export const ETAPAS_DO_TELECOM: { id: EtapaDoTelecom; rotulo: string; ajuda: string; familia: 'neutro' | 'info' | 'atencao' | 'ok' | 'erro' }[] = [
  { id: 'com_pcp',    rotulo: 'Com o PCP',                 familia: 'neutro',  ajuda: 'A OP está na triagem do PCP (BOM e liberação). Ainda não chegou ao Telecom.' },
  { id: 'separar',    rotulo: 'Para separar',              familia: 'atencao', ajuda: 'Na fila da aba Separação: separar, pôr o serial e fechar o kit.' },
  { id: 'embalar',    rotulo: 'Para embalar e enviar',     familia: 'atencao', ajuda: 'Na fila da aba Separação: pesar, medir, embalar e abrir o frete.' },
  { id: 'aguardando_outro', rotulo: 'Parte pronta, espera o outro setor', familia: 'info', ajuda: 'OP mista (adaptação + rádio): a parte do Telecom está concluída e a OP espera a parte do Almoxarifado ou da Adaptação.' },
  { id: 'kit_pronto', rotulo: 'Kit pronto, com o PCP',     familia: 'info',    ajuda: 'O kit fechou; o PCP precisa liberar a produção para a instalação começar.' },
  { id: 'instalar',   rotulo: 'Para instalar',             familia: 'atencao', ajuda: 'Na aba Instalação, esperando iniciar (equipe e BOX).' },
  { id: 'instalando', rotulo: 'Em instalação',             familia: 'info',    ajuda: 'Na aba Instalação, em andamento.' },
  { id: 'retrabalho', rotulo: 'Retrabalho',                familia: 'erro',    ajuda: 'Reprovada pelo CQ: voltou para a aba Instalação.' },
  { id: 'cq',         rotulo: 'No controle de qualidade',  familia: 'ok',      ajuda: 'A instalação acabou; o CQ está conferindo.' },
];

/** A OP tem alguma coisa a separar no Telecom (todo o Rádio, e as linhas marcadas Telecom)? */
export const temParteDoTelecom = (o: OpDoTelecom): boolean => setoresDaSeparacao(o).includes(SETOR_TELECOM);

/** A etapa do Telecom em que a OP está agora; `null` quando a OP não é do Telecom ou está numa etapa que o Telecom não acompanha (frete, Comercial, Fiscal…). */
export function etapaDoTelecom(o: OpDoTelecom): EtapaDoTelecom | null {
  const status = String(o?.status_geral ?? '');
  switch (status) {
    case 'Em Espera PCP':
    case 'Devolvida PCP':
      return temParteDoTelecom(o) ? 'com_pcp' : null;
    case 'Aguardando Almox':
      return estaNaFilaDe(o, SETOR_TELECOM) ? 'separar' : temParteDoTelecom(o) ? 'aguardando_outro' : null;
    case 'Aguardando Embalagem':
      return estaNaFilaDe(o, SETOR_TELECOM) ? 'embalar' : temParteDoTelecom(o) ? 'aguardando_outro' : null;
    case 'Kit OK - Aguardando PCP':
      return temParteDoTelecom(o) ? 'kit_pronto' : null;
    case 'Aguardando Inicio Producao':
      return !instalaNoTelecom(o) ? null : instalacaoConcluida(o, SETOR_TELECOM) ? 'aguardando_outro' : 'instalar';
    case 'Em Producao':
      return !instalaNoTelecom(o) ? null : instalacaoConcluida(o, SETOR_TELECOM) ? 'aguardando_outro' : 'instalando';
    case 'Retrabalho':
    case 'Em Retrabalho':
      return instalaNoTelecom(o) ? 'retrabalho' : null;
    case 'Aguardando CQ':
      return instalaNoTelecom(o) ? 'cq' : null;
    default:
      return null;
  }
}

/** Os status que a leitura do Telecom precisa buscar (todos os de `etapaDoTelecom`). */
export const STATUS_DO_TELECOM = ['Em Espera PCP', 'Devolvida PCP', 'Aguardando Almox', 'Aguardando Embalagem', 'Kit OK - Aguardando PCP', 'Aguardando Inicio Producao', 'Em Producao', 'Retrabalho', 'Em Retrabalho', 'Aguardando CQ'];

/** Conta as OPs por etapa (todas as etapas aparecem, com zero quando não há) e devolve também a lista de cada uma, na ordem em que chegou. */
export function agruparPorEtapa<T extends OpDoTelecom>(ops: T[]): { contagem: Record<EtapaDoTelecom, number>; porEtapa: Record<EtapaDoTelecom, T[]>; total: number } {
  const porEtapa = Object.fromEntries(ETAPAS_DO_TELECOM.map(e => [e.id, [] as T[]])) as Record<EtapaDoTelecom, T[]>;
  let total = 0;
  for (const o of ops) {
    const e = etapaDoTelecom(o);
    if (!e) continue;
    porEtapa[e].push(o);
    total++;
  }
  const contagem = Object.fromEntries(ETAPAS_DO_TELECOM.map(e => [e.id, porEtapa[e.id].length])) as Record<EtapaDoTelecom, number>;
  return { contagem, porEtapa, total };
}

/** Em que aba do Telecom a OP é trabalhada (para o botão "Abrir" da Visão geral); vazio nas etapas que o Telecom só acompanha. */
export const abaDaEtapa = (e: EtapaDoTelecom): 'separacao' | 'instalacao' | '' =>
  e === 'separar' || e === 'embalar' ? 'separacao' : e === 'instalar' || e === 'instalando' || e === 'retrabalho' ? 'instalacao' : '';
