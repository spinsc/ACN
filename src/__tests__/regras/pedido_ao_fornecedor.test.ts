import { describe, expect, it } from 'vitest';
import { assuntoDoPedido, corpoDoPedido, enviosDoPedido, type CotacaoVencedora, type FornecedorParaEnviar, type PedidoParaEnviar } from '../../PedidoAoFornecedor';

// O pedido de compra por e-mail ao fornecedor marcado (26/12/2026). Dados inventados.

const pedido: PedidoParaEnviar = {
  numero_pedido: 'PC-00009', numero_oc: 'OC-2030-0009', empresa: 'DETECH', forma_recebimento: 'envio', data_prevista_recebimento: '2030-03-20',
  itens: [{ nome: 'Sirene', quantidade: 10, unidade: 'un' }, { nome: 'Cabo <2x1>', quantidade: 5, quantidade_comprada: 6, unidade: 'm' }, { nome: 'Fita', quantidade: 2 }],
  vencedoras: [{ cotacao_id: 'c1', itens: [0, 2] }, { cotacao_id: 'c2', itens: [1] }],
};
const cotacoes: CotacaoVencedora[] = [
  { id: 'c1', fornecedor_id: 'f1', condicao_pagamento: '30 dias', frete_tipo: 'pago', frete_valor: 50, itens: [{ indice: 0, valor_unitario: 100 }, { indice: 2, valor_unitario: 4 }] },
  { id: 'c2', fornecedor_id: 'f2', condicao_pagamento: 'à vista', frete_tipo: 'pago', frete_valor: 30, itens: [{ indice: 1, valor_unitario: 2 }, { indice: 2, valor_unitario: 3 }] },
];
const forn = (id: string, extra: Partial<FornecedorParaEnviar> = {}): FornecedorParaEnviar => ({ id, nome: `Fornecedor ${id}`, email: `${id}@exemplo.com.br`, recebe_pedido_automatico: true, ...extra });

describe('para quem o pedido sai', () => {
  it('só os marcados recebem, cada um com os itens que venceu, na quantidade comprada', () => {
    const r = enviosDoPedido(pedido, cotacoes, [forn('f1'), forn('f2', { recebe_pedido_automatico: false })]);
    expect(r.envios.map(e => e.fornecedor.id)).toEqual(['f1']);
    expect(r.envios[0].linhas.map(l => [l.nome, l.quantidade, l.valorUnitario])).toEqual([['Sirene', 10, 100], ['Fita', 2, 4]]);
    expect(r.envios[0].data).toBe('2030-03-20');
    const s = enviosDoPedido(pedido, cotacoes, [forn('f2')]);
    expect(s.envios[0].linhas).toEqual([{ nome: 'Cabo <2x1>', quantidade: 6, unidade: 'm', valorUnitario: 2 }]);
  });
  it('a data combinada de cada fornecedor vale mais que a do pedido', () => {
    const r = enviosDoPedido(pedido, cotacoes, [forn('f1')], [{ cotacao_id: 'c1', fornecedor: 'x', data_prevista: '2030-04-02' }]);
    expect(r.envios[0].data).toBe('2030-04-02');
  });
  it('marcado sem e-mail não some: é dito', () => {
    const r = enviosDoPedido(pedido, cotacoes, [forn('f1', { email: '  ' })]);
    expect(r.envios).toEqual([]);
    expect(r.semEmail).toEqual(['Fornecedor f1']);
  });
  it('cotação sem fornecedor cadastrado (antiga) não envia nada', () => {
    expect(enviosDoPedido(pedido, [{ ...cotacoes[0], fornecedor_id: null }], [forn('f1')]).envios).toEqual([]);
  });
});

describe('o que o fornecedor lê', () => {
  const envioDe = (id: string) => enviosDoPedido(pedido, cotacoes, [forn(id)]).envios[0];
  it('pedido, comprador, itens, frete e total quando venceu tudo o que cotou', () => {
    const c1 = { ...cotacoes[0] };
    const e = enviosDoPedido(pedido, [c1, cotacoes[1]], [forn('f1')]).envios[0];
    expect(e.parcial).toBe(false);
    const h = corpoDoPedido(pedido, e, { razao_social: 'Empresa Exemplo Ltda', cnpj: '11222333000181' }, { nome: 'Comprador', email: 'c@exemplo.com.br' });
    expect(h).toContain('OC-2030-0009');
    expect(h).toContain('CNPJ 11.222.333/0001-81');
    expect(h).toContain('30 dias');
    expect(h).toContain('20/03/2030');
    // 10 × 100 + 2 × 4 + frete 50 = 1.058,00
    expect(h.replace(/\s/g, ' ')).toContain('Total do pedido: R$ 1.058,00');
    expect(assuntoDoPedido(pedido)).toBe('Pedido de compra OC-2030-0009 — DETECH');
  });
  it('venceu só parte da cotação: não soma o frete dela, e diz', () => {
    const e = envioDe('f2');
    expect(e.parcial).toBe(true);
    const h = corpoDoPedido(pedido, e, null, {}).replace(/\s/g, ' ');
    expect(h).toContain('Total dos itens: R$ 12,00');
    expect(h).toContain('conforme a cotação');
    expect(h).not.toContain('Frete: ');
    expect(h).toContain('Cabo &lt;2x1&gt;');
  });
  it('sem preço por item, o pedido sai sem valores (conforme a cotação)', () => {
    const sem: CotacaoVencedora[] = [{ ...cotacoes[0], itens: null }];
    const e = enviosDoPedido({ ...pedido, vencedoras: [{ cotacao_id: 'c1' }] }, sem, [forn('f1')]).envios[0];
    const h = corpoDoPedido(pedido, e, null, {});
    expect(h).toContain('Valores conforme a cotação aprovada.');
    expect(h).not.toContain('R$');
  });
});
