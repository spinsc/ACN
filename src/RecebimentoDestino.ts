// ─────────────────────────────────────────────────────────────────────────────
// PARA ONDE LEVAR O QUE CHEGOU (11/12/2026, melhorias de média prioridade da aba "Aguardando Recebimento", item 9, pedido do Matheus)
//
// Quem recebe abre a caixa e precisa saber a que setor entregar. A regra sai do vínculo do pedido de compra:
//   - reposição de estoque → Almoxarifado (prateleira);
//   - OP → quem SEPARA a OP (Almoxarifado ou Telecom, a mesma conta de SeparacaoEnvio.ts: o material da OP vai para o kit dela). A OP com parte de
//     cada setor (venda composta, OP mista) não diz de quem é cada item comprado: a linha diz os dois e pede para conferir com o PCP;
//   - OS → SAC; PV → Comercial;
//   - sem vínculo (demanda geral) → a pessoa que pediu;
//   - o item que um desenvolvimento da Engenharia espera vai para a Engenharia, qualquer que seja o vínculo.
// Suposição minha (a confirmar com o Matheus): o material de OP vai para quem separa a OP, mesmo nas OPs de adaptação.
// Regras puras (sem banco nem tela): o teste as carrega direto no Node.
// ─────────────────────────────────────────────────────────────────────────────

export type DestinoDaCompra = {
  /** O setor (ou a pessoa) que recebe a caixa: o que vai em letra grande na etiqueta. */
  setor: string;
  /** O que identifica o destino: "OP D0839.2612", "Estoque — Parafuso M6", "Demanda geral de Fulano". */
  detalhe: string;
  /** false = a regra não tem certeza (OP não lida, OP com dois setores, pedido sem quem pediu): a tela pede para conferir. */
  certo: boolean;
};

export type DadosDoDestino = {
  vinculoTipo: string | null;
  vinculoDescricao: string | null;
  /** O número da OP que o pedido guarda (a coluna `opl`), quando há. */
  opl: string | null;
  quemPediu: string | null;
  /** Os setores que separam a OP ligada (SeparacaoEnvio.setoresDaSeparacao). `null` = a OP não foi lida (ou a leitura falhou). */
  setoresDaOp: string[] | null;
};

const limpo = (v: unknown) => String(v ?? '').trim();

/** O destino do pedido inteiro (sem olhar a Engenharia, que é por item: ver `destinoDoItem`). */
export function destinoDaCompra(d: DadosDoDestino): DestinoDaCompra {
  const tipo = limpo(d.vinculoTipo);
  const desc = limpo(d.vinculoDescricao);
  const opl = limpo(d.opl);
  if (tipo.startsWith('estoque')) return { setor: 'Almoxarifado', detalhe: `Estoque${desc ? ` — ${desc}` : ''}`, certo: true };
  if (tipo === 'op' || (!tipo && opl)) {
    const op = `OP ${opl || desc || '(sem número)'}`;
    const setores = d.setoresDaOp;
    if (!setores || !setores.length) return { setor: 'Quem separa a OP', detalhe: `${op} — não consegui ler a OP para saber se é o Almoxarifado ou o Telecom`, certo: false };
    if (setores.length === 1) return { setor: setores[0], detalhe: op, certo: true };
    return { setor: setores.join(' ou '), detalhe: `${op} — a OP tem parte de cada setor; confira com o PCP de quem é este item`, certo: false };
  }
  if (tipo === 'os') return { setor: 'SAC', detalhe: `OS ${desc || ''}`.trim(), certo: true };
  if (tipo === 'pv') return { setor: 'Comercial', detalhe: `PV ${desc || ''}`.trim(), certo: true };
  const quem = limpo(d.quemPediu);
  const origem = tipo ? `${tipo.toUpperCase()}${desc ? ` ${desc}` : ''}` : 'Demanda geral';
  if (quem) return { setor: quem, detalhe: `${origem} — entregar a quem pediu`, certo: true };
  return { setor: 'Quem pediu', detalhe: `${origem} — o pedido não diz quem pediu: confira com o Compras`, certo: false };
}

/** O destino de UM item: o que um desenvolvimento da Engenharia espera vai para a Engenharia (a chegada já a avisa); o resto segue o pedido. */
export function destinoDoItem(base: DestinoDaCompra, esperasDoItem: string[]): DestinoDaCompra {
  const titulos = [...new Set((esperasDoItem || []).map(limpo).filter(Boolean))];
  if (!titulos.length) return base;
  return { setor: 'Engenharia', detalhe: `Desenvolvimento espera: ${titulos.join('; ')}`, certo: true };
}

/** A frase curta da linha da fila: "Almoxarifado" ou "Almoxarifado (e Engenharia: 1 item)". */
export function textoDoDestino(base: DestinoDaCompra, itensDaEngenharia: number): string {
  if (!itensDaEngenharia || base.setor === 'Engenharia') return base.setor;
  return `${base.setor} (e Engenharia: ${itensDaEngenharia} ${itensDaEngenharia === 1 ? 'item' : 'itens'})`;
}

export type EsperaDoPedido = { demanda: { titulo?: unknown }; item: { chave?: unknown; nome?: unknown } };

/**
 * Os desenvolvimentos da Engenharia que esperam ESTE item (a mesma chave da "Chegada de itens": `i<posição>`, com o nome igual, sem maiúscula;
 * item que mudou de nome na lista não casa, como lá).
 */
export function esperasDoItem(esperas: EsperaDoPedido[], item: { indice: number; nome: string }): string[] {
  const nome = String(item.nome ?? '').trim().toLowerCase();
  return (esperas || [])
    .filter((x) => String(x.item?.chave ?? '') === `i${item.indice}` && String(x.item?.nome ?? '').trim().toLowerCase() === nome)
    .map((x) => String(x.demanda?.titulo ?? '').trim() || 'desenvolvimento sem título');
}
