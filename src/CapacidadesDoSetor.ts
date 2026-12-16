/**
 * O que a tela de separar e embalar faz em cada setor (plano do Almoxarifado, 6.7, primeira fatia, 16/12/2026).
 *
 * A mesma tela serve ao Almoxarifado e ao Telecom. Antes ela perguntava "é o Telecom?" em cada ponto, e o motivo
 * (não tem estoque, não tem abas, não cuida da lista de material…) ficava na cabeça de quem escreveu. Aqui cada
 * motivo tem um nome e um lugar. Qualquer setor que não seja o Telecom se comporta como o Almoxarifado, como sempre.
 */
import { SETOR_TELECOM } from './SeparacaoEnvio';

export interface CapacidadesDoSetor {
  /** É a tela do Telecom. Só para regra própria dele; o resto usa a capacidade que diz o motivo. */
  telecom: boolean;
  /** Baixa, saldo, reserva, falta de estoque, sobra de OP, reposição e pedido de compra da falta. O Telecom ainda não tem. */
  temEstoque: boolean;
  /** Tela própria, com abas e endereço. O Telecom mostra só a fila, dentro da aba dele. */
  temAbas: boolean;
  /** Lista de material, fabricação e compra que chegam para conferir, e a parte de adaptação da OP mista. */
  cuidaDoMaterial: boolean;
  /** Caixinhas de marcar, "Imprimir lista" e etiquetas da caixa na fila. */
  imprimeDaFila: boolean;
  /** Os números do dia no alto da fila, com o tempo do kit. */
  temPainelDoDia: boolean;
  pedeServicoDeTerceiro: boolean;
  /** Onde o histórico de alterações é registrado. */
  modulo: 'almoxarifado' | 'telecom';
  /** A tela dona das abas e dos filtros no endereço; vazio = valem só na tela. */
  telaNoEndereco: '' | 'almoxarifado';
  nomeDaSeparacao: 'Kiting' | 'Separação';
  tituloDaFila: string;
  /** "Nenhuma OP aguardando …" */
  aFila: 'Almoxarifado' | 'o Telecom';
  /** "Não foi possível ler as OPs …" */
  doSetor: 'do Almoxarifado' | 'do Telecom';
  /** A dica do botão "Salvar separação". */
  dicaDeSalvarSeparacao: string;
}

export function capacidadesDoSetor(setor: string): CapacidadesDoSetor {
  const telecom = setor === SETOR_TELECOM;
  return {
    telecom,
    temEstoque: !telecom,
    temAbas: !telecom,
    cuidaDoMaterial: !telecom,
    imprimeDaFila: !telecom,
    temPainelDoDia: !telecom,
    pedeServicoDeTerceiro: !telecom,
    modulo: telecom ? 'telecom' : 'almoxarifado',
    telaNoEndereco: telecom ? '' : 'almoxarifado',
    nomeDaSeparacao: telecom ? 'Separação' : 'Kiting',
    tituloDaFila: telecom ? 'Separação e envio — OPs de rádio aguardando o Telecom' : 'Kiting — OPs Aguardando Conferencia',
    aFila: telecom ? 'o Telecom' : 'Almoxarifado',
    doSetor: telecom ? 'do Telecom' : 'do Almoxarifado',
    dicaDeSalvarSeparacao: telecom
      ? 'Guarda o que já foi marcado para continuar depois. A OP continua no Telecom.'
      : 'Dá baixa no que já foi marcado e guarda o resto para depois. A OP continua no Almoxarifado.',
  };
}
