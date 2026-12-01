// ─────────────────────────────────────────────────────────────────────────────
// RÁDIO SEM VEÍCULO — o veículo é opcional e a OP vai DIRETO para o Telecom
//
// Pedido do usuário em 01/12/2026: na OP de tipo de projeto Rádio o veículo deixa de ser obrigatório; e a OP de Rádio que não tem veículo vinculado não passa pelo PCP:
// nasce na fila do Telecom ("Aguardando Almox", que a tela do Telecom lê), como a OP "Somente serviço de terceiro" pula o PCP (FluxoEntrega.ts).
//
// Por que "sem veículo" manda no fluxo: sem carro não há o que adaptar, então a OP só pode ser separar, embalar e enviar ("Envio de material"). Quem escolhe um veículo
// volta a escolher o fluxo (rádio instalado num carro segue o caminho de sempre: PCP → Adaptação).
//
// Decidido com o usuário em 01/12/2026 (duas perguntas): (1) pula o PCP: sem BOM e sem reserva de estoque (o Telecom não tem estoque); o Telecom separa pela lista de itens
// vendidos; (2) o fluxo vira "Envio de material" sozinho. Nenhuma OP que já existia foi mexida: a regra vale para a OP que nasce daqui em diante (Nova OP e Copiar OP).
// ─────────────────────────────────────────────────────────────────────────────
import { fluxoEfetivo, statusInicialDaOp } from './FluxoEntrega';
import { TIPO_RADIO } from './SeparacaoEnvio';

/** O que a regra lê da OP. A assinatura de índice deixa passar uma linha inteira de `oples` (a `Opl` só declara `id` e `opl`): sem ela o TypeScript recusa por "nenhuma propriedade em comum"
 *  (checagem de tipo fraco), erro que apareceu na junção de 01/12/2026 com a tipagem do Almoxarifado. */
export type OpParaRadio = { tipo_projeto?: unknown; fluxo_entrega?: unknown; veiculo_id?: unknown; [coluna: string]: unknown };

/** O fluxo que a OP de Rádio sem veículo tem: só separar, embalar e enviar. */
export const FLUXO_DO_RADIO_SEM_VEICULO = 'envio_material';

/** A etapa em que a OP de Rádio sem veículo nasce: a que a fila do Telecom lê (a do Almoxarifado, que ele reaproveita), sem passar pela triagem do PCP. */
export const STATUS_DIRETO_AO_TELECOM = 'Aguardando Almox';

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

/** A OP (linha de `oples`, ou o molde dela antes de gravar) vai direto para o Telecom: Rádio, sem veículo vinculado e em envio de material. O fluxo também é conferido para
 *  a cópia de uma OP antiga de Rádio sem veículo que não esteja em envio (nunca caindo na fila do Telecom por engano, que não a leria). */
export function vaiDiretoAoTelecom(op: OpParaRadio | null | undefined): boolean {
  if (!op || !ehRadioSemVeiculo(op.tipo_projeto, !!op.veiculo_id)) return false;
  return fluxoEfetivo(op.tipo_projeto as string, op.fluxo_entrega as string) === FLUXO_DO_RADIO_SEM_VEICULO;
}

/** A etapa em que uma OP nova nasce: direto no Telecom (Rádio sem veículo), no serviço de terceiro (OP só de serviço) ou no PCP (todas as outras). */
export const statusInicialDaOpNova = (op: OpParaRadio | null | undefined): string =>
  vaiDiretoAoTelecom(op) ? STATUS_DIRETO_AO_TELECOM : statusInicialDaOp(op?.fluxo_entrega);

/** A OP não passa pelo PCP ao nascer: o relógio dele (`data_chegada_pcp`) não começa. */
export const naoPassaPeloPcp = (op: OpParaRadio | null | undefined): boolean =>
  statusInicialDaOpNova(op) !== 'Em Espera PCP';

/** O que o histórico da OP diz quando ela nasce direto no Telecom. */
export const EVENTO_DIRETO_AO_TELECOM = 'OP de Rádio sem veículo: foi direto para o Telecom, sem passar pelo PCP.';
