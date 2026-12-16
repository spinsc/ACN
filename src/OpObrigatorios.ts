// ─────────────────────────────────────────────────────────────────────────────
// O QUE A OP PRECISA TER PARA SEGUIR AO PCP (R1, decisão do usuário de 01/10/2026; o destino é o PCP desde a Etapa 18, de 12/10/2026)
//
// A OP criada sozinha quando o card vira Vencido nasce com o que o card sabe e quase nunca com o resto (de 199 OPs automáticas, 167 sem fluxo de entrega e 179 sem
// itens vendidos — medido na Etapa 4). Resposta do usuário: "libera para criar OP, porém só segue ... depois de preencher os campos obrigatórios". Esta é a MESMA lista
// que a Nova OP/OS já exige na abertura manual; ficar num lugar só evita que a OP automática, o reenvio e o formulário digam coisas diferentes.
//
// As perguntas sobre o carro (R8) entram aqui desde 03/12/2026 (pedido do usuário: "assim que a OP é gerada, o comercial deve poder responder as perguntas antes de enviar ao
// PCP"). Antes ficavam de fora e a OP criada sozinha em Empenhado seguia ao PCP sem elas. Na Nova OP/OS o formulário as mostra; na OP criada sozinha o Comercial as responde em
// "Editar" depois de escolher o veículo do catálogo. O mesmo vale para o item vendido sem código no cadastro (ItensComCodigo.ts).
// ─────────────────────────────────────────────────────────────────────────────
import { fluxoEfetivo, terminaEmEnvio, TIPO_VENDA_ENVIO } from './FluxoEntrega';
import { modoDoVeiculoOuErro } from './ConfigEstrutura';
import { itensPreenchidos } from './DemandaItens';
import { exigeEnderecoCompleto, enderecoQueFalta } from './EnderecoEntrega';
import { ehTipoRadio } from './RadioSemVeiculo';
import { conferirCodigosDosItens } from './ItensComCodigo';
import { perguntasSemRespostaDaOp } from './CalculoDaEstrutura';
import type { Livre } from './LivreTipos';

/**
 * O que falta na OP para ela poder seguir ao PCP, nas palavras de quem preenche. Lista vazia = completa.
 * `o` é a OP (linha de `oples`) ou o molde dela antes de gravar: precisa de fluxo_entrega, tipo_projeto, origem_venda, itens_vendidos, frete_responsavel, somar_frete e veiculo_id.
 */
export async function camposQueFaltam(o: Livre): Promise<string[]> {
  const faltam: string[] = [];
  const fluxo = fluxoEfetivo(o?.tipo_projeto, o?.fluxo_entrega);
  // sem fluxo a OP não tem rota: cairia na Adaptação por omissão, que é justamente o problema que o campo resolve
  if (!fluxo) faltam.push('fluxo de entrega');
  if (!o?.origem_venda) faltam.push('origem da venda (Licitação ou Venda direta)');
  if (itensPreenchidos(Array.isArray(o?.itens_vendidos) ? o.itens_vendidos : []).length === 0) faltam.push('itens vendidos (pelo menos 1)');
  // 03/12/2026 (pedido do usuário): a formação de preços pode ter item sem cadastro, a OP não. A linha sem código (depois de procurar o nome no cadastro) volta ao Comercial,
  // que aponta o item com código. Leitura do cadastro recusada também barra: nunca vale como "tudo com código".
  else {
    try {
      const { semCodigo } = await conferirCodigosDosItens(o.itens_vendidos);
      if (semCodigo.length) faltam.push(`código no cadastro para ${semCodigo.length === 1 ? 'o item' : 'os itens'} vendido${semCodigo.length === 1 ? '' : 's'}: ${semCodigo.slice(0, 3).join(', ')}${semCodigo.length > 3 ? ` e mais ${semCodigo.length - 3}` : ''}`);
    } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
      faltam.push(`conferência dos itens no cadastro (${e?.message || e})`);
    }
  }
  // o veículo é obrigatório por tipo de venda, configurado na Administração; venda para envio não tem veículo, e no tipo Rádio ele é sempre opcional (01/12/2026, RadioSemVeiculo.ts)
  if (fluxo && o?.tipo_projeto !== TIPO_VENDA_ENVIO && !ehTipoRadio(o?.tipo_projeto) && !o?.veiculo_id) {
    const regra = await modoDoVeiculoOuErro(fluxo);   // 3.2 (16/12/2026): regra que não se lê não pode virar "veículo opcional"
    if (regra.erro) faltam.push(`conferência da regra do veículo (${regra.erro})`);
    else if (regra.modo === 'obrigatorio') faltam.push('veículo (este tipo de venda exige)');
  }
  // 03/12/2026 (pedido do usuário): a OP criada sozinha em Empenhado só segue ao PCP com as perguntas sobre o carro respondidas, e quem responde é o Comercial (antes só o PCP,
  // na conferência da BOM). Só vale com veículo do catálogo e Conjunto Elétrico na venda (sem eles não há o que perguntar). Sem o veículo a falta já foi dita acima.
  if (o?.veiculo_id) {
    try {
      const n = await perguntasSemRespostaDaOp(o);
      if (n > 0) faltam.push(`${n === 1 ? 'a pergunta' : `as ${n} perguntas`} sobre o carro (em "Editar", botão "Responder as perguntas sobre o carro")`);
    } catch (e: any) { // any-ok: erro qualquer, só se lê a mensagem
      faltam.push(`conferência das perguntas sobre o carro (${e?.message || e})`);
    }
  }
  // quem paga o frete importa em toda OP que sai daqui embalada
  if (fluxo && terminaEmEnvio(fluxo) && !o?.frete_responsavel) faltam.push('quem paga o frete (CIF ou FOB)');
  // 09/12/2026 (pedido do Matheus): resposta obrigatória em toda OP com frete (CIF ou FOB): o frete cotado soma ao valor cobrado do cliente? (FreteCobrado.ts)
  if (fluxo && terminaEmEnvio(fluxo) && (o?.somar_frete === null || o?.somar_frete === undefined)) faltam.push('se o frete cotado soma ao valor cobrado do cliente (Sim ou Não)');
  // Pedido do usuário em 15/10/2026: Venda para Envio com frete por conta da empresa — o endereço completo é do vendedor (EnderecoEntrega.ts).
  // A OP criada sozinha nunca o traz do card, então volta ao Comercial para completar, como com os outros campos.
  if (exigeEnderecoCompleto(o?.tipo_projeto, o?.fluxo_entrega, o?.frete_responsavel) && enderecoQueFalta(o).length) {
    faltam.push('endereço de entrega completo (rua, número, bairro, complemento, quem recebe e telefone, além de CEP, cidade e UF)');
  }
  return faltam;
}

/**
 * R8 (13/10/2026): a Nova OP/OS deve recusar o salvamento enquanto houver pergunta do carro sem resposta? Devolve a frase da recusa, ou null se pode salvar.
 * Só vale quando o bloco "Sobre o carro" aparece (OP, fora do lote misto) e há veículo escolhido — sem veículo as respostas nem são gravadas.
 */
export function recusaPorPerguntasDoCarro({ tipo, loteMisto, temVeiculo, pendentes }: { tipo: string; loteMisto: boolean; temVeiculo: boolean; pendentes: number }): string | null {
  if (tipo !== 'OP' || loteMisto || !temVeiculo || !(pendentes > 0)) return null;
  return `Responda ${pendentes === 1 ? 'a pergunta' : `as ${pendentes} perguntas`} do bloco "Sobre o carro": elas montam o material da instalação e o PCP recebe a OP já respondida.`;
}

/** "fluxo de entrega, itens vendidos e veículo" — para frases. */
export function listaEmTexto(itens: string[]): string {
  const l = (itens || []).filter(Boolean);
  if (l.length <= 1) return l.join('');
  return l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1];
}
