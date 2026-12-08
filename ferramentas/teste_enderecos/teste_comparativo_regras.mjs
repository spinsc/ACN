// Prova as contas da Mesa de Cotações com vários itens (src/ComparativoDeCotacoes.ts, pedido do diretor em 08/12/2026): trocar a vencedora de um item
// de uma cotação para outra (o travamento do PC-00242) e o quadro comparativo itens × cotações. Os números são os do pedido que travou.
// Rodar: node teste_comparativo_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const Q = await import(pathToFileURL(process.env.MODULO_COMPARATIVO || (RAIZ + '/ComparativoDeCotacoes.ts')).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const it = (indice, quantidade, valor_unitario) => ({ indice, nome: 'i' + indice, quantidade, valor_unitario });
const cot = (id, fornecedor_nome, itens, valor, extra = {}) => ({ id, fornecedor_nome, itens, valor, servicos: [], criado_em: '2026-11-17T15:00:00Z', ...extra });
const ITENS = [0, 1, 2, 3].map((indice) => ({ indice, nome: 'i' + indice, quantidade: 2 }));
const COTS = [
  cot('multi1', 'multiturbo', [it(0, 2, 180)], 360),
  cot('fjsVelha', 'FJS', [it(1, 2, 558), it(2, 2, 358)], 1832),
  cot('multi2', 'multiturbo', [it(0, 2, 200)], 400, { criado_em: '2026-12-02T13:55:00Z' }),
  cot('fjsNova', 'FJS', [it(1, 2, 481.28), it(2, 2, 350.96)], 1664.48, { criado_em: '2026-12-02T13:56:00Z' }),
  cot('sl', 'SL ANTENAS', [it(3, 2, 68.26)], 136.52),
];
const ESCOLHA = [{ cotacao_id: 'multi1', fornecedor: 'multiturbo', valor: 360, itens: [0] }, { cotacao_id: 'fjsVelha', fornecedor: 'FJS', valor: 1832, itens: [1, 2] }];
const NOVA = { cotacao_id: 'fjsNova', fornecedor: 'FJS', valor: 1664.48, itens: [1, 2] };

t('a cotação nova fica com os itens e a antiga deixa de ser vencedora (o caso que travou)', () => {
  const r = Q.trocarVencedoras(ESCOLHA, COTS, NOVA);
  assert.deepEqual(r.lista.map((v) => v.cotacao_id), ['multi1', 'fjsNova']);
  assert.deepEqual(r.lista[1].itens, [1, 2]);
  assert.deepEqual(r.sairam, [{ fornecedor: 'FJS', quantos: 2 }]);
});
t('troca de um item só: a antiga fica com o outro e o valor dela é refeito pela fatia', () => {
  const r = Q.trocarVencedoras(ESCOLHA, COTS, { ...NOVA, itens: [2], valor: 701.92 });
  const velha = r.lista.find((v) => v.cotacao_id === 'fjsVelha');
  assert.deepEqual(velha.itens, [1]);
  assert.equal(velha.valor, 1116);
  assert.deepEqual(r.sairam, [{ fornecedor: 'FJS', quantos: 1 }]);
});
t('sem sobreposição nada sai', () => {
  const r = Q.trocarVencedoras(ESCOLHA, COTS, { cotacao_id: 'sl', fornecedor: 'SL ANTENAS', valor: 136.52, itens: [3] });
  assert.equal(r.lista.length, 3); assert.deepEqual(r.sairam, []);
});
t('escolher de novo a mesma cotação substitui a escolha dela, sem repetir', () => {
  const r = Q.trocarVencedoras(ESCOLHA, COTS, { cotacao_id: 'multi1', fornecedor: 'multiturbo', valor: 360, itens: [0] });
  assert.equal(r.lista.filter((v) => v.cotacao_id === 'multi1').length, 1); assert.deepEqual(r.sairam, []);
});
t('sem a cotação antiga para refazer o valor, não grava', () => {
  const r = Q.trocarVencedoras(ESCOLHA, COTS.filter((c) => c.id !== 'fjsVelha'), { ...NOVA, itens: [2] });
  assert.match(r.erro, /Não achei a cotação de FJS/);
});
t('quem é dono de cada item muda o texto de conferência', () => {
  assert.equal(Q.donosDosItens(ESCOLHA, [1, 2, 3]), 'fjsVelha|fjsVelha|');
  assert.notEqual(Q.donosDosItens(ESCOLHA, [1]), Q.donosDosItens([], [1]));
});

const q = Q.montarComparativo(ITENS, COTS, ESCOLHA, null);
t('uma coluna por cotação e uma linha por item', () => { assert.equal(q.colunas.length, 5); assert.equal(q.linhas.length, 4); });
t('menor preço unitário marcado em cada item', () => {
  const menores = q.linhas.map((l) => q.colunas.filter((_, i) => l.celulas[i]?.menor).map((c) => c.id));
  assert.deepEqual(menores, [['multi1'], ['fjsNova'], ['fjsNova'], []]);   // um preço só não é "menor"
});
t('célula traz total = unitário × quantidade e marca a escolhida', () => {
  assert.equal(q.linhas[1].celulas[3].total, 962.56);
  assert.equal(q.linhas[1].celulas[1].escolhida, true);
  assert.equal(q.linhas[1].celulas[3].escolhida, false);
  assert.equal(q.linhas[1].celulas[0], null);
});
t('fornecedor repetido leva a data da cotação; o único não', () => {
  assert.deepEqual(q.colunas.map((c) => c.quando), ['17/11', '17/11', '02/12', '02/12', '']);
});
t('menor preço item a item e a escolha atual comparada nos mesmos itens', () => {
  assert.deepEqual(q.menorPreco, { total: 2161, itens: 4 });
  assert.deepEqual(q.escolha, { total: 2192, menor: 2024.48, itens: 3 });
});
t('não existe "menor total" entre cotações que cobrem itens diferentes', () => { assert.ok(q.colunas.every((c) => !c.menorTotal)); });
t('"menor total" só entre quem cota tudo', () => {
  const duas = [cot('a', 'A', [it(0, 1, 10), it(1, 1, 10)], 20), cot('b', 'B', [it(0, 1, 9), it(1, 1, 9)], 18), cot('c', 'C', [it(0, 1, 1)], 1)];
  const r = Q.montarComparativo(ITENS.slice(0, 2), duas, [], null);
  assert.deepEqual(r.colunas.map((c) => c.menorTotal), [false, true, false]);
});
t('frete pago, serviços, taxas e desconto no rodapé; frete grátis não soma', () => {
  const r = Q.montarComparativo(ITENS.slice(0, 2), [cot('a', 'A', [it(0, 1, 10)], 30, { frete_tipo: 'pago', frete_valor: 15, servicos: [{ valor: 4 }], outras_taxas: 3, desconto_valor: 2 }), cot('b', 'B', [it(0, 1, 11)], 11, { frete_tipo: 'gratis', frete_valor: 99 })], [], null);
  assert.deepEqual([r.colunas[0].frete, r.colunas[0].extras, r.colunas[0].desconto, r.colunas[1].frete], [15, 7, 2, 0]);
});
t('pedido de um item só usa o preço unitário da cotação', () => {
  const r = Q.montarComparativo([{ indice: 0, nome: 'chapa', quantidade: 3 }], [cot('a', 'A', null, 300, { quantidade: 3, valor_unitario: 100 }), cot('b', 'B', null, 270, { quantidade: 3 })], [], 'b');
  assert.deepEqual(r.linhas[0].celulas.map((x) => [x.unitario, x.menor, x.escolhida]), [[100, false, false], [90, true, true]]);
  assert.deepEqual(r.colunas.map((c) => c.menorTotal), [false, true]);
});
t('cotação antiga sem itens, num pedido de vários, mostra só o total', () => {
  const r = Q.montarComparativo(ITENS.slice(0, 2), [cot('a', 'A', null, 100), cot('b', 'B', [it(0, 2, 10)], 20)], [], null);
  assert.equal(r.linhas[0].celulas[0], null); assert.equal(r.colunas[0].porItens, false); assert.equal(r.colunas[0].total, 100);
});

console.log(`${ok} conferências certas${process.exitCode ? ' (houve falha)' : ''}`);
