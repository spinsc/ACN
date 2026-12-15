// ─────────────────────────────────────────────────────────────────────────────
// RÁDIO SEM VEÍCULO — o veículo é opcional e a OP vai DIRETO para o Telecom
//
// Pedido do usuário em 01/12/2026: na OP de tipo de projeto Rádio o veículo deixa de ser obrigatório; e a OP de Rádio que não tem veículo vinculado não passa pelo PCP:
// nasce na fila do Telecom ("Aguardando Almox", que a tela do Telecom lê), como a OP "Somente serviço de terceiro" pula o PCP (FluxoEntrega.ts).
//
// O Fluxo de Entrega continua sendo escolhido pela pessoa, também no Rádio sem veículo (ajuste do mesmo dia: a primeira versão forçava "envio de material"). O que muda
// é para onde a OP vai, conforme o fluxo escolhido:
//   • Envio de material → Telecom separa, embala e abre o frete, como sempre foi no Rádio em envio;
//   • Adaptação na matriz ou Adaptação externa → NÃO passa pelo PCP nem pela Adaptação: o Telecom separa (kiting, com os seriais) e a OP segue para a liberação do Comercial,
//     direto para a fila do Fiscal depois dela, SEM pedido de frete. Não há carro para adaptar, então não há o que produzir;
//   • qualquer outro fluxo (envio com adaptação de terceiro, fabricação da serralheria) → caminho de sempre, pelo PCP.
// Quem escolhe um veículo do catálogo volta ao caminho de sempre, pelo PCP, qualquer que seja o fluxo. Um lote em que ALGUMA unidade tem veículo segue inteiro pelo PCP (não se divide em
// dois caminhos) e o fluxo misto também segue pelo PCP, como sempre seguiu. Para a fila do Telecom só vale a OP que nasceu direto: a que já passou pelo PCP (`data_chegada_pcp` preenchido) não.
//
// Decidido com o usuário em 01/12/2026: (1) pula o PCP: sem BOM e sem reserva de estoque (o Telecom não tem estoque); o Telecom separa pela lista de itens vendidos;
// (2) nas adaptações, depois do Telecom a OP vai à "Liberação Comercial" (escolha dele entre Comercial, Fiscal direto e embalagem sem frete). Nenhuma OP que já existia foi
// mexida: a regra vale para a OP que nasce daqui em diante (Nova OP e Copiar OP).
// ─────────────────────────────────────────────────────────────────────────────
import { fluxoEfetivo, statusDeLiberacaoComercial, statusInicialDaOp } from './FluxoEntrega';
import { TIPO_RADIO, ehRadioSemVeiculoEmAdaptacao } from './SeparacaoEnvio';

/** O que a regra lê da OP. A assinatura de índice deixa passar uma linha inteira de `oples` (a `Opl` só declara `id` e `opl`): sem ela o TypeScript recusa por "nenhuma propriedade em comum"
 *  (checagem de tipo fraco), erro que apareceu na junção de 01/12/2026 com a tipagem do Almoxarifado. */
export type OpParaRadio = { tipo_projeto?: unknown; fluxo_entrega?: unknown; veiculo_id?: unknown; [coluna: string]: unknown };

/** O caminho que a OP de Rádio sem veículo faz até sair do Telecom: "envio" (separa, embala e abre o frete) ou "adaptacao" (separa e vai à liberação do Comercial). */
export type RotaDoRadioSemVeiculo = 'envio' | 'adaptacao';

/** A etapa em que a OP de Rádio sem veículo nasce: a que a fila do Telecom lê (a do Almoxarifado, que ele reaproveita), sem passar pela triagem do PCP. */
export const STATUS_DIRETO_AO_TELECOM = 'Aguardando Almox';

/** A etapa em que o kit fecha e a OP segue para o PCP liberar a produção (a de sempre; o Rádio sem veículo em adaptação NÃO passa por ela). */
export const STATUS_KIT_AGUARDANDO_PCP = 'Kit OK - Aguardando PCP';

/** O tipo de projeto é Rádio? (grafado sem acento, como fica gravado em `oples.tipo_projeto`) */
export const ehTipoRadio = (tipoProjeto: unknown): boolean => tipoProjeto === TIPO_RADIO;

/** Rádio sem veículo ligado: o tipo é Rádio e nenhum veículo do catálogo foi escolhido (nem o do cabeçalho, nem o de alguma unidade do lote). */
export const ehRadioSemVeiculo = (tipoProjeto: unknown, temVeiculo: boolean): boolean => ehTipoRadio(tipoProjeto) && !temVeiculo;

/** Alguma unidade do formulário (ou o cabeçalho) tem veículo do catálogo escolhido? Só o `veiculo_id` conta: modelo escrito à mão não é veículo vinculado. */
export function formTemVeiculo(form: { veiculo_id?: unknown; veiculos?: ({ veiculo_id?: unknown } | null | undefined)[] | null }): boolean {
  return !!form?.veiculo_id || (form?.veiculos || []).some((u) => !!u?.veiculo_id);
}

/** Como o veículo é pedido na venda: no Rádio ele NUNCA é obrigatório nem escondido (a pessoa precisa poder escolhê-lo para dizer que há carro); nos outros tipos vale o que a
 *  Administração configurou para o fluxo (`fluxo_config.veiculo_modo`). */
export const modoDoVeiculoDoTipo = <M extends string | undefined>(tipoProjeto: unknown, modoDoFluxo: M): M | 'opcional' => (ehTipoRadio(tipoProjeto) ? 'opcional' : modoDoFluxo);

/** Qual caminho a OP (linha de `oples`, ou o molde dela antes de gravar) faz: `null` quando ela NÃO é Rádio sem veículo em envio ou em adaptação (então segue pelo PCP).
 *  O fluxo é sempre conferido: uma OP antiga de Rádio sem veículo em outro fluxo (envio com adaptação de terceiro, serralheria) nunca cai por engano na fila do Telecom. */
export function rotaDoRadioSemVeiculo(op: OpParaRadio | null | undefined): RotaDoRadioSemVeiculo | null {
  if (!op || !ehRadioSemVeiculo(op.tipo_projeto, !!op.veiculo_id)) return null;
  if (ehRadioSemVeiculoEmAdaptacao(op)) return 'adaptacao';
  return fluxoEfetivo(op.tipo_projeto as string, op.fluxo_entrega as string) === 'envio_material' ? 'envio' : null;
}

/** A OP vai direto para o Telecom, sem passar pelo PCP (Rádio sem veículo, em envio de material ou em adaptação). */
export const vaiDiretoAoTelecom = (op: OpParaRadio | null | undefined): boolean => rotaDoRadioSemVeiculo(op) !== null;

/** A OP que NASCEU direto no Telecom e nunca passou pelo PCP (`data_chegada_pcp` vazio). É a única que o Telecom devolve ao Comercial (e que volta ao Telecom ao ser reenviada): a que já passou pelo
 *  PCP devolve ao PCP, como o Almoxarifado. Onda 2 do Almoxarifado (15/12/2026, decisão D5 do Matheus). */
export const nasceuDiretoNoTelecom = (op: OpParaRadio | null | undefined): boolean => vaiDiretoAoTelecom(op) && !op?.data_chegada_pcp;

/** Depois da separação no Telecom a OP vai para a liberação do Comercial, sem embalagem nem frete (Rádio sem veículo em adaptação). */
export const terminaNoComercialSemFrete = (op: OpParaRadio | null | undefined): boolean => rotaDoRadioSemVeiculo(op) === 'adaptacao';

/** A etapa para onde a OP vai quando o kit fecha: a liberação do Comercial (ou o Fiscal, com faturamento antecipado) no Rádio sem veículo em adaptação; "Kit OK - Aguardando PCP"
 *  em todas as outras. */
export const statusDepoisDoKit = (op: OpParaRadio | null | undefined): string =>
  terminaNoComercialSemFrete(op) ? statusDeLiberacaoComercial(op) : STATUS_KIT_AGUARDANDO_PCP;

/** A etapa em que uma OP nova nasce: direto no Telecom (Rádio sem veículo), no serviço de terceiro (OP só de serviço) ou no PCP (todas as outras). */
export const statusInicialDaOpNova = (op: OpParaRadio | null | undefined): string =>
  vaiDiretoAoTelecom(op) ? STATUS_DIRETO_AO_TELECOM : statusInicialDaOp(op?.fluxo_entrega);

/** A OP não passa pelo PCP ao nascer: o relógio dele (`data_chegada_pcp`) não começa. */
export const naoPassaPeloPcp = (op: OpParaRadio | null | undefined): boolean =>
  statusInicialDaOpNova(op) !== 'Em Espera PCP';

/** O que o histórico da OP diz quando ela nasce direto no Telecom, em envio de material. */
export const EVENTO_DIRETO_AO_TELECOM = 'OP de Rádio sem veículo: foi direto para o Telecom, sem passar pelo PCP.';

/** O mesmo, no Rádio sem veículo em adaptação: diz também para onde ela vai depois do Telecom. */
export const EVENTO_DIRETO_AO_TELECOM_ADAPTACAO = 'OP de Rádio sem veículo em adaptação: foi direto para o Telecom, sem passar pelo PCP nem pela Adaptação; depois do Telecom segue para a liberação do Comercial, sem frete.';

/** A linha do histórico da OP que nasce direto no Telecom (vazia quando a OP não é desse caso). */
export const eventoDaOpDireta = (op: OpParaRadio | null | undefined): string => {
  const rota = rotaDoRadioSemVeiculo(op);
  return rota === 'adaptacao' ? EVENTO_DIRETO_AO_TELECOM_ADAPTACAO : rota === 'envio' ? EVENTO_DIRETO_AO_TELECOM : '';
};
