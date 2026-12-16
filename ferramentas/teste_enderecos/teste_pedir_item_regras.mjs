// Regras do "Pedir este item" na separação do kit (PedirItemDoKit.ts, plano 2.1, 16/12/2026). Sem banco e sem navegador: node ferramentas/teste_enderecos/teste_pedir_item_regras.mjs
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('./resolver_ts.mjs', import.meta.url);
import { fileURLToPath, pathToFileURL } from 'node:url';
const alvo = process.env.MODULO_PEDIR_ITEM || fileURLToPath(new URL('../../src/PedirItemDoKit.ts', import.meta.url));
const { faltaDaLinha, erroDoPedidoDoItem, pedidoAbertoDoItem, dadosDoPedidoDoItem, textoDoAvisoDoPedido, fmtQtdDoPedido } = await import(pathToFileURL(alvo).href);

let n = 0;
const t = (nome, fn) => { try { fn(); n++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

t('falta é o planejado menos o separado', () => {
  assert.equal(faltaDaLinha({ planejado: 4, separado: 1 }), 3);
  assert.equal(faltaDaLinha({ planejado: '2,5', separado: '1' }), 1.5);
  assert.equal(faltaDaLinha({ planejado: 0.3, separado: 0.1 }), 0.2);
  assert.equal(faltaDaLinha({ planejado: 4, separado: 4 }), 0);
  assert.equal(faltaDaLinha({ planejado: 4, separado: 6 }), 0);
  assert.equal(faltaDaLinha({ planejado: 4, separado: -2 }), 4);
  assert.equal(faltaDaLinha({ planejado: 4 }), 4);
  assert.equal(faltaDaLinha({}), 0);
  assert.equal(faltaDaLinha(null), 0);
});

t('quantidade maior que zero e motivo obrigatório', () => {
  assert.equal(erroDoPedidoDoItem({ quantidade: '2', motivo: 'acabou' }), '');
  assert.equal(erroDoPedidoDoItem({ quantidade: '2,5', motivo: 'acabou' }), '');
  assert.equal(erroDoPedidoDoItem({ quantidade: '1.000', motivo: 'acabou' }), '');
  assert.match(erroDoPedidoDoItem({ quantidade: '', motivo: 'acabou' }), /quantidade/);
  assert.match(erroDoPedidoDoItem({ quantidade: '0', motivo: 'acabou' }), /quantidade/);
  assert.match(erroDoPedidoDoItem({ quantidade: 'abc', motivo: 'acabou' }), /quantidade/);
  assert.match(erroDoPedidoDoItem({ quantidade: '2', motivo: '  ' }), /motivo/);
  assert.match(erroDoPedidoDoItem({ quantidade: '2', motivo: 'ok' }), /motivo/);
});

const linha = { item_id: 'i1', nome: 'Cabo  Vermelho', codigo: '123', unidade: 'M', planejado: 5, separado: 1 };
const ctx = (pedidos = [], demandas = []) => ({ pedidos, demandas, opId: 'op-1', opl: 'A100.2612' });

t('o pedido automático do estoque conta pelo item e pelo número da OP', () => {
  const p = { numero_pedido: 'PC-00001', status_compra: 'Pendente', vinculo_tipo: 'estoque', vinculo_id: 'i1', opl: 'A100.2612', itens: [] };
  assert.equal(pedidoAbertoDoItem(linha, ctx([p])), 'PC-00001');
  assert.equal(pedidoAbertoDoItem(linha, ctx([{ ...p, opl: 'A999.2612' }])), '');
  assert.equal(pedidoAbertoDoItem(linha, ctx([{ ...p, vinculo_id: 'i2' }])), '');
  assert.equal(pedidoAbertoDoItem({ ...linha, item_id: null }, ctx([{ ...p, vinculo_id: '' }])), '');
});

t('o pedido ligado à OP conta pelo item dentro dele (id ou nome)', () => {
  const p = { numero_pedido: 'PC-00002', status_compra: 'Comprado', vinculo_tipo: 'op', vinculo_id: 'op-1', itens: [{ nome: 'cabo vermelho', quantidade: 4 }] };
  assert.equal(pedidoAbertoDoItem(linha, ctx([p])), 'PC-00002');
  assert.equal(pedidoAbertoDoItem({ ...linha, item_id: null, nome: '  Cabo Vermelho ' }, ctx([p])), 'PC-00002');
  assert.equal(pedidoAbertoDoItem({ ...linha, nome: 'Outro' }, ctx([{ ...p, itens: [{ nome: 'x', item_id: 'i1' }] }])), 'PC-00002');
  assert.equal(pedidoAbertoDoItem({ ...linha, nome: 'Fita' }, ctx([p])), '');
  assert.equal(pedidoAbertoDoItem(linha, ctx([{ ...p, vinculo_id: 'op-2' }])), '');
  assert.equal(pedidoAbertoDoItem(linha, ctx([{ ...p, vinculo_tipo: 'os' }])), '');
  assert.equal(pedidoAbertoDoItem({ item_id: null, nome: '' }, ctx([{ ...p, itens: [{ nome: '' }] }])), '');
});

t('pedido recebido ou descartado não conta', () => {
  const p = { numero_pedido: 'PC-00003', vinculo_tipo: 'op', vinculo_id: 'op-1', itens: [{ nome: 'Cabo Vermelho' }] };
  for (const s of ['Recebido', 'Concluído', 'Descartada']) assert.equal(pedidoAbertoDoItem(linha, ctx([{ ...p, status_compra: s }])), '', s);
  assert.equal(pedidoAbertoDoItem(linha, ctx([{ ...p, status_compra: 'Aguardando Aprovação' }])), 'PC-00003');
});

t('a demanda de fabricação aberta conta; a entregue ou cancelada não', () => {
  const d = { item_id: 'i1', numero_demanda: 'CH-12', setor_destino: 'Chicotes', status: 'Pendente' };
  assert.equal(pedidoAbertoDoItem(linha, ctx([], [d])), 'Chicotes CH-12');
  for (const s of ['Concluido', 'Concluída', 'Cancelada']) assert.equal(pedidoAbertoDoItem(linha, ctx([], [{ ...d, status: s }])), '', s);
  assert.equal(pedidoAbertoDoItem(linha, ctx([], [{ ...d, item_id: 'i9' }])), '');
  assert.equal(pedidoAbertoDoItem({ ...linha, item_id: null }, ctx([], [{ ...d, item_id: null }])), '');
});

const op = { id: 'op-1', opl: 'A100.2612', cliente_nome: 'Cliente X', data_prevista_entrega: '2026-12-20' };
t('a requisição leva a OP, o prazo, a prioridade, o item e quem pediu', () => {
  const d = dadosDoPedidoDoItem({ op, linha, quantidade: 4, motivo: ' acabou na prateleira ', quem: 'Fulano' });
  assert.equal(d.titulo, 'Falta para a OP A100.2612 — Cabo  Vermelho');
  assert.equal(d.descricao, 'acabou na prateleira');
  assert.deepEqual(d.itens, [{ nome: 'Cabo  Vermelho', quantidade: 4, descricao: '123', item_id: 'i1' }]);
  assert.equal(d.prioridade, 'OP parada');
  assert.equal(d.prazo, '2026-12-20');
  assert.deepEqual(d.vinculo, { tipo: 'op', id: 'op-1', descricao: 'A100.2612 — Cliente X' });
  assert.equal(d.opl, 'A100.2612');
  assert.match(d.observacoes, /Pedido por Fulano na separação do kit da OP A100\.2612 \(Cliente X\): faltam 4 M de Cabo {2}Vermelho\./);
  assert.match(d.observacoes, /20\/12\/2026/);
});

t('sem data e sem cadastro: sem prazo, sem id', () => {
  const d = dadosDoPedidoDoItem({ op: { id: 'op-1', opl: 'A1' }, linha: { nome: 'Fita' }, quantidade: 1, motivo: 'falta', quem: '' });
  assert.equal(d.prazo, null);
  assert.deepEqual(d.itens, [{ nome: 'Fita', quantidade: 1, descricao: '' }]);
  assert.equal(d.vinculo.descricao, 'A1');
  assert.match(d.observacoes, /Pedido por Almoxarifado/);
  assert.match(d.observacoes, /sem prazo/);
});

t('o aviso diz o que, o motivo e para onde foi', () => {
  assert.equal(textoDoAvisoDoPedido({ linha, quantidade: 2.5, motivo: 'acabou', referencia: 'PC-00004' }), '2,5 M Cabo  Vermelho (cód 123) — acabou · pedido PC-00004 no Compras');
  assert.equal(textoDoAvisoDoPedido({ linha: { nome: 'Chicote' }, quantidade: 1, motivo: 'falta', referencia: 'CH-1', setor: 'Chicotes' }), '1 Chicote — falta · pedido ao setor Chicotes (CH-1)');
  assert.equal(fmtQtdDoPedido(1234.5), '1.234,5');
});

console.log(`PEDIR ITEM: ${n} grupos de conferência certos${process.exitCode ? ', COM FALHAS' : ''}`);
