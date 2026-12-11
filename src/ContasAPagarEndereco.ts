// P4 das contas a pagar (11/12/2026): o atalho que leva às Contas a pagar já com a janela de um título aberta (#/financeiro/contas-a-pagar?titulo=TP-00001).
// Usado pelo quadro de pagamentos de terceiros e pela janela da viagem; arquivo à parte para quem usa não carregar a tela das Contas a pagar inteira.
import { abrirComoLink } from './EnderecoDoNavegador';
import { montarEnderecoComFiltros, montarEnderecoDaAba } from './Rotas';

export const enderecoDoTitulo = (numero: string): string => montarEnderecoComFiltros(montarEnderecoDaAba('financeiro', ['contas_a_pagar']), { titulo: numero });
// como um link: a aba e o filtro do título são lidos do endereço também quando já se está no Financeiro (ver `abrirComoLink`)
export const abrirTituloNasContas = (numero: string): void => abrirComoLink(enderecoDoTitulo(numero));
