// O pedido de frete tem endereço (24/12/2026, encerramento do plano de UX): `#/logistica/frete/<código>` abre a janela do frete na aba Fretes da Logística (F5, link colado, Voltar e Avançar).
// Serve ao atalho da janela da OP: a faixa "Onde está agora" dizia a situação do frete, mas a pessoa tinha de sair, abrir a Logística e procurar o pedido na lista.
import { abrirComoLink } from './EnderecoDoNavegador';
import { montarEnderecoDoRegistroDaTela } from './Rotas';

/** Abre a janela do frete como se fosse um link: a janela da OP que estava aberta se fecha (o endereço deixou de ser o dela) e o Voltar do navegador a reabre. Quem confere a permissão é a casca. */
export function abrirFretePeloEndereco(id: string): void {
  const codigo = String(id ?? '').trim();
  if (codigo) abrirComoLink(montarEnderecoDoRegistroDaTela('logistica', 'frete', codigo));
}
