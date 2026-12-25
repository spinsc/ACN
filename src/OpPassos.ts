// As etapas por que UMA OP passa, para o desenho dos passos na janela da OP (visual novo, etapa 2; 25/12/2026). Só leitura e só desenho: quem está com a OP e o que ela espera
// continua vindo de EtapasOp.ts ("Onde está agora"). O caminho sai do tipo, do fluxo e das linhas vendidas, com as mesmas funções das filas (FluxoEntrega.ts, SeparacaoEnvio.ts).
import { STATUS_AGUARDANDO_TERCEIRO, STATUS_EMBALAGEM, STATUS_COTACAO_FRETE, aguardaLiberacaoComercial, ehOpDeGarantia, filaDe, fluxoEfetivo, soTerceiros } from './FluxoEntrega';
import { SETOR_TELECOM, ehRadioSemVeiculoEmAdaptacao, setoresDaInstalacao, setoresDaSeparacao } from './SeparacaoEnvio';
import { ehEnvioDiretoDoTipo } from './EnvioDireto';
import { nasceuDiretoNoTelecom } from './RadioSemVeiculo';
import type { Opl } from './OpTipo';

const ORDEM = ['comercial', 'engenharia', 'pcp', 'terceiro', 'kit', 'instalacao', 'embalagem', 'frete', 'liberacao', 'fiscal', 'entrega'] as const;
type Passo = typeof ORDEM[number];

const PASSO_DO_STATUS: Record<string, Passo> = {
  'Devolvida Comercial': 'comercial', 'Rejeitada - Análise Requerida': 'comercial',
  'Em Espera Engenharia': 'engenharia', 'Em Analise Engenharia': 'engenharia', 'Devolvida para Engenharia': 'engenharia',
  'Em Espera PCP': 'pcp', 'Devolvida PCP': 'pcp',
  [STATUS_AGUARDANDO_TERCEIRO]: 'terceiro',
  'Aguardando Almox': 'kit', 'Kit OK - Aguardando PCP': 'kit',
  'Aguardando Inicio Producao': 'instalacao', 'Aguardando Agendamento Manutenção': 'instalacao', 'Manutenção Agendada': 'instalacao',
  'Em Producao': 'instalacao', 'Em Retrabalho': 'instalacao', Retrabalho: 'instalacao',
  [STATUS_COTACAO_FRETE]: 'frete',
  'Aguarda Emissao NF': 'fiscal', 'Faturado e Disponivel para Entrega': 'entrega',
};

/** Os passos da OP e o índice do de agora (o total, quando a OP terminou). `null` = cancelada ou situação que o caminho não conhece: a tela fica só com o texto do progresso. */
export function passosDaOp(op: Opl | null | undefined): { etapas: string[]; atual: number } | null {
  const status = String(op?.status_geral || '');
  if (!op || !status || status === 'Cancelado') return null;
  const tem = new Set<Passo>(['fiscal', 'entrega']);
  const garantia = ehOpDeGarantia(op);
  // OP antiga sem fluxo, mas de um tipo que só se envia: não passa pela Adaptação
  const fila = !op.fluxo_entrega && ehEnvioDiretoDoTipo(op) ? 'envio' : filaDe(fluxoEfetivo(op.tipo_projeto, op.fluxo_entrega));
  if (!garantia) tem.add('comercial');
  if (!garantia && !op.fat_antecipado_em) tem.add('liberacao');
  if (soTerceiros(op.fluxo_entrega)) tem.add('terceiro');
  else {
    tem.add('kit');
    if (!garantia && !nasceuDiretoNoTelecom(op)) tem.add('pcp');
    const semCarro = ehRadioSemVeiculoEmAdaptacao({ tipo_projeto: op.tipo_projeto, fluxo_entrega: op.fluxo_entrega, veiculo_id: op.veiculo_id, data_chegada_pcp: op.data_chegada_pcp });
    if ((fila === 'adaptacao' || fila === 'fabricacao') && !semCarro) tem.add('instalacao');
    if (fila === 'fabricacao') tem.add('embalagem');
    if ((fila === 'fabricacao' || fila === 'envio') && op.frete_responsavel !== 'FOB') tem.add('frete');
  }
  const terminou = status === 'Faturado';
  // sem passo próprio de embalagem (OP de envio), quem embala é quem separou
  const agora: Passo | undefined = status === STATUS_EMBALAGEM ? (tem.has('embalagem') ? 'embalagem' : 'kit') : aguardaLiberacaoComercial(status) ? 'liberacao' : PASSO_DO_STATUS[status];
  if (!terminou && !agora) return null;
  if (agora) tem.add(agora);   // a etapa em que a OP está aparece sempre, mesmo fora do caminho de costume
  const instala = setoresDaInstalacao(op);
  const NOME: Record<Passo, string> = {
    comercial: 'Comercial', engenharia: 'Engenharia', pcp: 'PCP', terceiro: 'Serviço de terceiro',
    kit: (setoresDaSeparacao(op).join(' e ') || 'Almoxarifado') + (status === 'Kit OK - Aguardando PCP' ? ': kit pronto' : ''),   // quem está com a OP é o PCP; o passo diz que a separação acabou
    instalacao: instala.length === 1 && instala[0] === SETOR_TELECOM ? 'Instalação' : instala.join(' e '),
    embalagem: 'Embalagem', frete: 'Frete', liberacao: 'Liberação', fiscal: 'Fiscal', entrega: 'Entrega',
  };
  const passos = ORDEM.filter(p => tem.has(p));
  return { etapas: passos.map(p => NOME[p]), atual: terminou ? passos.length : passos.indexOf(agora!) };
}
