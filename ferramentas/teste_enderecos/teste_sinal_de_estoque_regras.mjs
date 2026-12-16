// Sinal de falta de ESTOQUE na linha da fila (Onda 2 do Almoxarifado, item 2.4, 15/12/2026): quais OPs entram na conta, quanto falta e o texto do selo. Sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_sinal_de_estoque_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const S = await import(pathToFileURL(process.env.MODULO_SINAL || (RAIZ + '/SinalDeEstoque.ts')).href);   // MODULO_SINAL: a cópia com defeito que o plantador confere

let certas = 0;
const confere = (nome, fn) => { try { fn(); certas++; console.log('  ok', nome); } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const item = (id, extra) => ({ id, codigo: 'C' + id, nome: 'ITEM ' + id, unidade: 'un', estoque_atual: 10, controla_estoque: true, ...extra });
const ITENS = new Map([['a', item('a')], ['b', item('b', { estoque_atual: 3 })], ['c', item('c', { controla_estoque: false, estoque_atual: 0 })], ['d', item('d', { unidade: 'm', estoque_atual: '2,5' })]]);
const op = (bom, extra) => ({ id: 'op1', opl: 'A1.2612', status_geral: 'Aguardando Almox', tipo_projeto: 'Adaptação', bom_itens: bom, ...extra });
const linha = (item_id, quantidade, extra) => ({ item_id, nome: 'NOME ' + item_id, unidade: 'un', quantidade, ...extra });
const nenhum = new Map();

confere('o estoque cobre: nada a avisar', () => {
  assert.deepEqual(S.faltasDaOp(op([linha('a', 4), linha('b', 3)]), ITENS, nenhum), []);   // 3 de 3 cobre (igual não é falta)
});
confere('item que o estoque não cobre: diz quanto precisa, quanto há e quanto falta', () => {
  const f = S.faltasDaOp(op([linha('a', 4), linha('b', 5)]), ITENS, nenhum);
  assert.deepEqual(f, [{ item_id: 'b', codigo: 'Cb', nome: 'ITEM b', unidade: 'un', precisa: 5, saldo: 3, falta: 2 }]);
});
confere('item sem controle de estoque nunca acusa falta (o saldo dele não vale)', () => {
  assert.deepEqual(S.faltasDaOp(op([linha('c', 50)]), ITENS, nenhum), []);
});
confere('item que não veio na leitura, ou digitado à mão (sem cadastro), não acusa', () => {
  assert.deepEqual(S.faltasDaOp(op([linha('x', 50), { nome: 'PARAFUSO À MÃO', quantidade: 9 }]), ITENS, nenhum), []);
});
confere('os itens iguais da lista se somam antes de comparar (a lista tem o mesmo material em várias linhas)', () => {
  const f = S.faltasDaOp(op([linha('a', 6, { pai_nome: 'SIRENE' }), linha('a', 6, { pai_nome: 'AZUL' })]), ITENS, nenhum);
  assert.equal(f.length, 1); assert.equal(f[0].precisa, 12); assert.equal(f[0].falta, 2);
});
confere('o que a OP já baixou (kit reaberto) não conta de novo', () => {
  assert.deepEqual(S.faltasDaOp(op([linha('b', 5)]), ITENS, new Map([['b', 3]])), []);                  // precisa 5 − já baixou 3 = 2, há 3: cobre
  assert.equal(S.faltasDaOp(op([linha('b', 9)]), ITENS, new Map([['b', 3]]))[0].falta, 3);              // precisa 6, há 3: faltam 3
});
confere('quantidade e saldo em texto com vírgula são lidos como número', () => {
  const f = S.faltasDaOp(op([linha('d', '3,25', { unidade: 'm' })]), ITENS, nenhum);
  assert.equal(f.length, 1); assert.equal(f[0].saldo, 2.5); assert.equal(f[0].precisa, 3.25); assert.equal(f[0].falta, 0.75);
});
confere('só entra a OP na etapa de separar, com lista de material, fora Venda para Envio e Telecom', () => {
  const lista = [linha('b', 9)];
  assert.equal(S.faltasDaOp(op(lista), ITENS, nenhum).length, 1);
  assert.deepEqual(S.faltasDaOp(op(lista, { status_geral: 'Aguardando Embalagem' }), ITENS, nenhum), []);
  assert.deepEqual(S.faltasDaOp(op(lista, { status_geral: 'Em Espera PCP' }), ITENS, nenhum), []);
  assert.deepEqual(S.faltasDaOp(op(lista, { tipo_projeto: 'Venda para Envio' }), ITENS, nenhum), []);
  assert.deepEqual(S.faltasDaOp(op(lista), ITENS, nenhum, true), []);                          // Telecom
  assert.deepEqual(S.faltasDaOp(op([]), ITENS, nenhum), []); assert.deepEqual(S.faltasDaOp(op(null), ITENS, nenhum), []); assert.deepEqual(S.faltasDaOp(null, ITENS, nenhum), []);
  // quem entra na conta (a função que a leitura consulta antes de pedir os cadastros)
  assert.equal(S.entraNoSinalDeEstoque(op([linha('b', 1)]), false), true);
  assert.equal(S.entraNoSinalDeEstoque(op([]), false), false); assert.equal(S.entraNoSinalDeEstoque(op(null), false), false); assert.equal(S.entraNoSinalDeEstoque(op(undefined), false), false);
  assert.equal(S.entraNoSinalDeEstoque(null, false), false); assert.equal(S.entraNoSinalDeEstoque(op([linha('b', 1)]), true), false);
  assert.deepEqual(S.itensQueAsOpsPedem([op(null), op([])], false), []);
});
confere('os cadastros a ler: só os itens da lista das OPs que entram, sem repetir', () => {
  const ops = [op([linha('a', 1), linha('b', 1)]), op([linha('b', 2), linha('c', 1)], { id: 'op2' }), op([linha('z', 1)], { id: 'op3', status_geral: 'Em Producao' }), op([linha('y', 1)], { id: 'op4', tipo_projeto: 'Venda para Envio' })];
  assert.deepEqual(S.itensQueAsOpsPedem(ops, false).sort(), ['a', 'b', 'c']);
  assert.deepEqual(S.itensQueAsOpsPedem(ops, true), []);
});
confere('o mapa da tela: só as OPs com falta, pelo id', () => {
  const ops = [op([linha('b', 9)]), op([linha('a', 1)], { id: 'op2' })];
  const m = S.sinaisDeEstoque(ops, ITENS, new Map([['op2', new Map()]]));
  assert.deepEqual([...m.keys()], ['op1']); assert.equal(m.get('op1')[0].falta, 6);
  const comBaixa = S.sinaisDeEstoque(ops, ITENS, new Map([['op1', new Map([['b', 6]])]]));
  assert.equal(comBaixa.size, 0, 'a OP que já baixou 6 de 9 precisa de 3 e há 3');
});
confere('o selo: um item pelo nome, vários pela contagem; o detalhe diz o que falta', () => {
  const um = S.resumoDoSinalDeEstoque([{ item_id: 'b', codigo: 'Cb', nome: 'CABO', unidade: 'm', precisa: 5, saldo: 3, falta: 2 }]);
  assert.equal(um.texto, 'Estoque não cobre: CABO');
  assert.match(um.title, /CABO \(cód Cb\): precisa de 5 m, há 3 m — faltam 2/);
  assert.match(um.title, /É só um aviso/);
  const dois = S.resumoDoSinalDeEstoque([{ item_id: 'a', codigo: '', nome: 'A', unidade: '', precisa: 1.5, saldo: 0, falta: 1.5 }, { item_id: 'b', codigo: 'Cb', nome: 'B', unidade: 'un', precisa: 5, saldo: 3, falta: 2 }]);
  assert.equal(dois.texto, 'Estoque não cobre 2 itens');
  assert.match(dois.title, /A: precisa de 1,50, há 0 — faltam 1,50/);
});
confere('no PCP (4.6) entra a OP "Em Espera PCP" com lista, e só ela', () => {
  const o = op([linha('b', 9)], { status_geral: 'Em Espera PCP' });
  assert.equal(S.faltasDaOp(o, ITENS, nenhum, false, 'Em Espera PCP').length, 1);
  assert.deepEqual(S.faltasDaOp(o, ITENS, nenhum), []);                                                        // a fila do Almoxarifado continua só com "Aguardando Almox"
  assert.deepEqual(S.faltasDaOp(op([linha('b', 9)]), ITENS, nenhum, false, 'Em Espera PCP'), []);
  assert.deepEqual(S.itensQueAsOpsPedem([o], false, 'Em Espera PCP'), ['b']);
  assert.equal(S.sinaisDeEstoque([o], ITENS, new Map(), false, 'Em Espera PCP').size, 1);
});
confere('no PCP o selo diz que é o saldo livre e que o kiting pede o que faltar', () => {
  const f = S.faltasDaOp(op([linha('b', 9)], { status_geral: 'Em Espera PCP' }), ITENS, nenhum, false, 'Em Espera PCP');
  const r = S.resumoDoSinalDeEstoque(f, 'Em Espera PCP');
  assert.match(r.title, /há 3 un livre — faltam 6/); assert.match(r.title, /ao liberar o kiting, o sistema pede o que faltar/);
  assert.doesNotMatch(S.resumoDoSinalDeEstoque(f).title, /livre/);
});

console.log(`\n${certas} conferências certas, 0 falha(s)`);
