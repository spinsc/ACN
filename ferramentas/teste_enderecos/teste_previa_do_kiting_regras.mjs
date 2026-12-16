// A prévia do que o LIBERAR KITING pede sozinho (PCP 5.2, D11 do Matheus, 16/12/2026). Contas feitas à mão, sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_previa_do_kiting_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const P = await import(pathToFileURL(process.env.MODULO_PREVIA || (RAIZ + '/PreviaDoKiting.ts')).href);   // MODULO_PREVIA: a cópia com defeito que o plantador confere

let certas = 0, falhas = 0;
const confere = (nome, fn) => { try { fn(); certas++; console.log('  ok', nome); } catch (e) { falhas++; console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const semAbertos = { compras: [], fabricacoes: [], aMao: [] };
const item = (id, extra = {}) => ({ id, nome: 'ZZ ' + id, setor: null, controla: true, doisEstados: false, ...extra });
const est = (item_id, estoque_atual = 0, reservado = 0, estoque_minimo = null, estoque_ideal = null) => ({ item_id, estoque_atual, reservado, estoque_minimo, estoque_ideal });
const op = (id, linhas, extra = {}) => ({ id, opl: 'A' + id, linhas: Object.entries(linhas).map(([item_id, quantidade]) => ({ item_id, quantidade })), jaReservados: [], carroOuPrazo: true, ...extra });
const planejar = (ops, itens, estoque, abertos = {}) => P.planejarPrevia({ ops, itens, estoque, abertos: { ...semAbertos, ...abertos } });
const resumo = (r) => r.pedidos.map(p => [p.para, p.opl, p.item_id, p.quantidade, p.parada]);

confere('sem saldo, a OP pede a compra do que leva, como "OP parada"', () => {
  const r = planejar([op('1', { i1: 3 })], [item('i1')], [est('i1')]);
  assert.deepEqual(resumo(r), [['op', 'A1', 'i1', 3, true]]);
});
confere('OP sem carro nem prazo pede sem a "OP parada"', () => {
  assert.equal(planejar([op('1', { i1: 3 }, { carroOuPrazo: false })], [item('i1')], [est('i1')]).pedidos[0].parada, false);
});
confere('item feito na fábrica vira demanda ao setor, sem "OP parada"', () => {
  const p = planejar([op('1', { i1: 2 })], [item('i1', { setor: 'Chicotes' })], [est('i1')]).pedidos[0];
  assert.equal(p.setor, 'Chicotes'); assert.equal(p.parada, false); assert.equal(p.quantidade, 2);
});
confere('saldo que cobre: nada é pedido', () => {
  assert.deepEqual(planejar([op('1', { i1: 3 })], [item('i1')], [est('i1', 10)]).pedidos, []);
});
confere('a reserva das outras OPs conta: saldo 5, 4 já reservados, a OP leva 3 → pede 2', () => {
  assert.deepEqual(resumo(planejar([op('1', { i1: 3 })], [item('i1')], [est('i1', 5, 4)])), [['op', 'A1', 'i1', 2, true]]);
});
confere('o que a OP já reservou não gera pedido de novo', () => {
  assert.deepEqual(planejar([op('1', { i1: 3 }, { jaReservados: ['i1'] })], [item('i1')], [est('i1')]).pedidos, []);
});
confere('item sem controle de estoque não pede nada', () => {
  assert.deepEqual(planejar([op('1', { i1: 3 })], [item('i1', { controla: false })], [est('i1')]).pedidos, []);
});
confere('compra do sistema já aberta para esta OP: "já pedido"', () => {
  const r = planejar([op('1', { i1: 3 })], [item('i1')], [est('i1')], { compras: [{ numero_pedido: 'PC-1', vinculo_tipo: 'estoque', vinculo_id: 'i1', opl: 'A1', itens: [] }] });
  assert.deepEqual(r.pedidos, []); assert.deepEqual(r.jaPedidos.map(j => [j.opl, j.referencia]), [['A1', 'PC-1']]);
});
confere('pedido digitado por uma pessoa para a OP, com o item, também é "já pedido"', () => {
  const r = planejar([op('1', { i1: 3 })], [item('i1')], [est('i1')], { compras: [{ numero_pedido: 'PC-2', vinculo_tipo: 'op', vinculo_id: '1', opl: 'A1', itens: [{ item_id: 'i1', quantidade: 1 }] }] });
  assert.deepEqual(r.pedidos, []); assert.equal(r.jaPedidos[0].referencia, 'PC-2');
});
confere('demanda de fabricação aberta à mão para a OP é "já pedido"', () => {
  const r = planejar([op('1', { i1: 3 })], [item('i1', { setor: 'Chicotes' })], [est('i1')], { aMao: [{ titulo: 'Chicotes — A1', setor: 'Chicotes', vinculos: [{ tipo: 'op', id: '1' }], itens: [{ item_id: 'i1' }] }] });
  assert.deepEqual(r.pedidos, []); assert.equal(r.jaPedidos[0].referencia, 'Chicotes — A1');
});
confere('demanda à mão de OUTRA OP ou de outro item não segura', () => {
  const aMao = [{ titulo: 'x', setor: 'Chicotes', vinculos: [{ tipo: 'op', id: '9' }], itens: [{ item_id: 'i1' }] }, { titulo: 'y', setor: 'Chicotes', vinculos: [{ tipo: 'op', id: '1' }], itens: [{ item_id: 'i9' }] }];
  assert.equal(planejar([op('1', { i1: 3 })], [item('i1')], [est('i1')], { aMao }).pedidos.length, 1);
});
confere('fabricação do sistema aberta para a OP é "já pedido"', () => {
  const r = planejar([op('1', { i1: 3 })], [item('i1', { setor: 'Chicotes' })], [est('i1')], { fabricacoes: [{ numero_demanda: 'DEM-1', setor_destino: 'Chicotes', item_id: 'i1', opl_id: '1', quantidade: 1, tipo_solicitacao: 'falta_op' }] });
  assert.deepEqual(r.pedidos, []); assert.equal(r.jaPedidos[0].referencia, 'DEM-1');
});
confere('o que outras OPs já pediram desconta: faltam 8 ao todo, outras pediram 5, a OP leva 4 → pede 3', () => {
  const compras = [{ numero_pedido: 'PC-3', vinculo_tipo: 'estoque', vinculo_id: 'i1', opl: 'A9', itens: [{ quantidade: 5 }] }];
  assert.deepEqual(resumo(planejar([op('1', { i1: 4 })], [item('i1')], [est('i1', 0, 4)], { compras })), [['op', 'A1', 'i1', 3, true]]);
});
confere('lote: cada unidade pede o que leva, e uma linha soma as três', () => {
  const r = planejar([op('1', { i1: 2 }), op('2', { i1: 2 }), op('3', { i1: 2 })], [item('i1')], [est('i1')]);
  assert.deepEqual(r.pedidos.map(p => p.quantidade), [2, 2, 2]);
  assert.deepEqual(P.agruparPrevia(r.pedidos), [{ para: 'op', item_id: 'i1', item: 'ZZ i1', setor: null, parada: true, quantidade: 6, pedidos: 3, opls: ['A1', 'A2', 'A3'] }]);
});
confere('lote com meio metro por unidade: o que a 1ª pediu (arredondado para 1) já cobre a 2ª', () => {
  assert.deepEqual(resumo(planejar([op('1', { i1: 0.5 }), op('2', { i1: 0.5 })], [item('i1')], [est('i1')])), [['op', 'A1', 'i1', 1, true]]);
});
confere('lote com unidade sem carro: a linha "OP parada" não mistura com a que não é', () => {
  const r = planejar([op('1', { i1: 1 }), op('2', { i1: 1 }, { carroOuPrazo: false })], [item('i1')], [est('i1')]);
  assert.deepEqual(P.agruparPrevia(r.pedidos).map(l => [l.parada, l.quantidade]), [[true, 1], [false, 1]]);
});
confere('abaixo do mínimo: pede uma vez para repor a prateleira, além da falta da OP', () => {
  // saldo 5, mínimo 10, ideal 20; a OP leva 2 → disponível 3 → repor 17; sem falta para a OP
  const r = planejar([op('1', { i1: 2 }), op('2', { i1: 2 })], [item('i1')], [est('i1', 5, 0, 10, 20)]);
  assert.deepEqual(resumo(r), [['prateleira', null, 'i1', 17, false]]);
  assert.equal(P.vaiSerPedidoSozinho(r, 'i1'), false);
});
confere('prateleira já pedida: "já pedido", sem OP', () => {
  const r = planejar([op('1', { i1: 2 })], [item('i1')], [est('i1', 5, 0, 10, 20)], { compras: [{ numero_pedido: 'PC-4', vinculo_tipo: 'estoque', vinculo_id: 'i1', opl: null, itens: [] }] });
  assert.deepEqual(r.pedidos, []); assert.deepEqual(r.jaPedidos.map(j => [j.opl, j.referencia]), [[null, 'PC-4']]);
});
confere('item em dois estados: uma linha só, "serviço que faltar"', () => {
  const r = planejar([op('1', { i1: 2 }), op('2', { i1: 2 })], [item('i1', { doisEstados: true })], [est('i1')]);
  assert.deepEqual(resumo(r), [['servico', null, 'i1', 2, false]]);
});
confere('para a lista do que é fabricado aqui: diz a demanda aberta das OPs e o que vai ser pedido sozinho', () => {
  const r = planejar([op('1', { i1: 2 })], [item('i1', { setor: 'Chicotes' }), item('i2', { setor: 'Serralheria', controla: false })], [est('i1')],
    { aMao: [{ titulo: 'Serralheria — A2', setor: 'Serralheria', vinculos: [{ tipo: 'op', id: '2' }], itens: [{ item_id: 'i2' }] }] });
  assert.equal(P.demandaAbertaDoItem(r, 'i2', ['1', '2']), 'Serralheria — A2');
  assert.equal(P.demandaAbertaDoItem(r, 'i2', ['1']), null);
  assert.equal(P.demandaAbertaDoItem(r, 'i1', ['1']), null);
  assert.equal(P.vaiSerPedidoSozinho(r, 'i1'), true); assert.equal(P.vaiSerPedidoSozinho(r, 'i2'), false);
});

console.log(`${certas} conferências certas, ${falhas} falha(s)`);
