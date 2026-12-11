// Prova as regras de "o que deve chegar em cada linha do recebimento" (src/RecebimentoItens.ts, pedido do Matheus em 11/12/2026:
// a linha mostra os itens daquela entrega e a janela de receber confere item a item; o que não bate vira divergência).
// Pedidos INVENTADOS, no formato dos reais (itens com nome, quantidade, quantidade_comprada, produto_codigo e item_id; vencedoras com as posições).
// Rodar: node teste_recebimento_itens_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const R = await import(pathToFileURL(process.env.MODULO_RECEBIMENTO_ITENS || (RAIZ + '/RecebimentoItens.ts')).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const PEDIDO = {
  id: 'p1', numero_pedido: 'PC-ZZ001',
  itens: [
    { nome: 'Parafuso M6', quantidade: 10, quantidade_comprada: 12, produto_codigo: '305', item_id: 'i305', descricao: 'inox' },
    { nome: 'Cabo PP 2x1', quantidade: 5, quantidade_comprada: 5, produto_codigo: '', item_id: null },
    { nome: '', quantidade: 1 },                       // linha sem nome: sai da lista, mas não muda a posição das outras
    { nome: 'Suporte de teto', quantidade: '2', produto_codigo: '819', item_id: 'i819' },   // pedido antigo: sem quantidade_comprada
  ],
};
const UN = new Map([['i305', 'un'], ['i819', 'pç']]);

t('os itens numerados mantêm a posição da lista (a linha sem nome sai, a posição das outras não muda)', () => {
  const l = R.itensNumerados(PEDIDO, UN);
  assert.deepEqual(l.map((i) => i.indice), [0, 1, 3]);
  assert.equal(l[0].esperado, 12, 'a quantidade COMPRADA vale sobre a pedida');
  assert.equal(l[2].esperado, 2, 'sem quantidade_comprada vale a pedida');
  assert.equal(l[0].unidade, 'un');
  assert.equal(l[1].unidade, '', 'item sem cadastro fica sem unidade (nunca inventada)');
  assert.equal(l[0].codigo, '305');
  assert.equal(l[0].descricao, 'inox');
});

t('pedido de um fornecedor só: a entrega é o pedido inteiro, mesmo que a linha da entrega aponte posições', () => {
  const r = R.itensDaEntrega(PEDIDO, { itens: [0, 1, 2, 3, 9] }, false, UN);
  assert.equal(r.itens.length, 3);
  assert.deepEqual(r.perdidas, []);
  assert.equal(r.semDivisao, false);
});

t('vários fornecedores: só os itens da entrega; a posição que não existe mais vai para "perdidas" (caso PC-00354)', () => {
  const r = R.itensDaEntrega(PEDIDO, { itens: [3, 14, 15] }, true, UN);
  assert.deepEqual(r.itens.map((i) => i.nome), ['Suporte de teto']);
  assert.deepEqual(r.perdidas, [14, 15]);
  assert.equal(R.posicoesParaPessoa(r.perdidas), '15, 16', 'a pessoa conta do 1');
  const so = R.itensDaEntrega(PEDIDO, { itens: [14, 15, 16] }, true, UN);
  assert.equal(so.itens.length, 0, 'entrega sem nenhum item que exista: lista vazia (a janela volta ao número único)');
  assert.equal(so.perdidas.length, 3);
});

t('vários fornecedores e a entrega sem lista de itens: o pedido inteiro, com o aviso de que não há divisão', () => {
  const r = R.itensDaEntrega(PEDIDO, { itens: null }, true, UN);
  assert.equal(r.itens.length, 3);
  assert.equal(r.semDivisao, true);
});

t('o resumo da linha mostra os primeiros itens com quantidade e unidade e conta o resto', () => {
  const l = R.itensNumerados(PEDIDO, UN);
  assert.equal(R.resumoDosItens(l), '12 un Parafuso M6 · 5× Cabo PP 2x1 · 2 pç Suporte de teto');
  assert.equal(R.resumoDosItens(l, 1), '12 un Parafuso M6 · e mais 2 itens');
  assert.equal(R.resumoDosItens(l, 2), '12 un Parafuso M6 · 5× Cabo PP 2x1 · e mais 1 item');
  assert.equal(R.resumoDosItens([]), '');
});

t('a quantidade digitada é lida como no resto do sistema ("1.000" é mil, "12,5" é doze e meio)', () => {
  assert.equal(R.lerQuantidade('10'), 10);
  assert.equal(R.lerQuantidade('12,5'), 12.5);
  assert.equal(R.lerQuantidade('1.000'), 1000);
  assert.equal(R.lerQuantidade('1.250,5'), 1250.5);
  assert.equal(R.lerQuantidade(' 0 '), 0);
  assert.equal(R.lerQuantidade(''), null);
  assert.ok(Number.isNaN(R.lerQuantidade('dez')));
  assert.ok(Number.isNaN(R.lerQuantidade('-3')), 'negativo não é quantidade');
  assert.ok(Number.isNaN(R.lerQuantidade('1,2,3')));
});

const itens = R.itensNumerados(PEDIDO, UN);
const tudoComprado = { 0: '12', 1: '5', 3: '2' };

t('tudo como comprado: bate, o total é a soma e não há divergência', () => {
  const c = R.conferir(itens, tudoComprado);
  assert.equal(c.bate, true);
  assert.equal(c.total, 19);
  assert.equal(c.diferentes.length, 0);
  assert.equal(R.textoDaDivergencia(c), '');
  assert.equal(R.erroDaConferencia(c), '');
});

t('item a menos, a mais e que não chegou viram divergência, escrita item a item', () => {
  const c = R.conferir(itens, { 0: '8', 1: '0', 3: '3' });
  assert.equal(c.bate, false);
  assert.equal(c.total, 11);
  assert.equal(c.diferentes.length, 3);
  assert.equal(R.textoDaDivergencia(c), 'Parafuso M6: chegaram 8 de 12 un (faltam 4); Cabo PP 2x1: não chegou (comprado 5); Suporte de teto: chegaram 3 de 2 pç (1 a mais)');
});

t('a divergência completa junta o item a item e o que a pessoa escreveu', () => {
  const c = R.conferir(itens, { 0: '8', 1: '5', 3: '2' });
  assert.equal(R.divergenciaCompleta(c, '  caixa amassada '), 'Parafuso M6: chegaram 8 de 12 un (faltam 4) — caixa amassada');
  assert.equal(R.divergenciaCompleta(R.conferir(itens, tudoComprado), 'item trocado'), 'item trocado', 'sem item diferente, só o texto da pessoa');
});

t('campo vazio ou que não é número barra a gravação com a frase certa (vazio não vale como zero)', () => {
  const vazio = R.conferir(itens, { 0: '12', 1: '', 3: '2' });
  assert.equal(vazio.total, null);
  assert.equal(vazio.bate, false);
  assert.equal(R.erroDaConferencia(vazio), 'Informe quanto chegou de Cabo PP 2x1 (0 se não chegou).');
  const invalido = R.conferir(itens, { 0: 'doze', 1: '5', 3: '2' });
  assert.match(R.erroDaConferencia(invalido), /^A quantidade de Parafuso M6 não é um número/);
});

t('decimais não viram diferença por arredondamento (0,1 + 0,2)', () => {
  const lista = [{ indice: 0, nome: 'Fio', descricao: '', codigo: '', itemId: null, esperado: 0.3, unidade: 'm' }];
  const c = R.conferir(lista, { 0: '0,3' });
  assert.equal(c.bate, true);
  const soma = R.conferir([{ ...lista[0], esperado: 0.1 }, { ...lista[0], indice: 1, esperado: 0.2 }], { 0: '0,1', 1: '0,2' });
  assert.equal(soma.total, 0.3);
});

t('o comprovante (manifesto) e o histórico guardam o que chegou de cada item', () => {
  const c = R.conferir(itens, { 0: '8', 1: '5', 3: '2' });
  assert.equal(R.descricaoDoRecebido(c), '8 un Parafuso M6; 5× Cabo PP 2x1; 2 pç Suporte de teto');
  const h = R.itensParaOHistorico(c);
  assert.deepEqual(h[0], { posicao: 0, nome: 'Parafuso M6', codigo: '305', unidade: 'un', comprado: 12, recebido: 8 });
  assert.equal(h[1].codigo, null);
  assert.equal(h[1].unidade, null);
});

t('quantidade em português, até 3 casas', () => {
  assert.equal(R.quantidadeBr(1250), '1.250');
  assert.equal(R.quantidadeBr(12.5), '12,5');
  assert.equal(R.quantidadeBr(0.125), '0,125');
  assert.equal(R.quantidadeBr(null), '—');
});

console.log(`${ok} conferências ok${process.exitCode ? ' — HÁ FALHAS' : ''}`);
