// Fila leve do Almoxarifado (6.1, 14/12/2026): as regras puras. Sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_fila_leve_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const F = await import(pathToFileURL(RAIZ + '/FilaLeve.ts').href);

let certas = 0;
const confere = (nome, fn) => { fn(); certas++; console.log('  ok', nome); };
const op = (id, extra) => ({ id, status_geral: 'Aguardando Almox', data_entrada: '2026-12-01', ...extra });
const ETAPAS = ['Aguardando Almox', 'Aguardando Embalagem'];
const vazio = new Map();

confere('na primeira vez baixa todas', () => assert.deepEqual(F.idsQueMudaram([{ id: 'a', marca: '1' }, { id: 'b', marca: '2' }], vazio), ['a', 'b']));
const g1 = F.atualizarGuardadas([{ id: 'a', marca: '1' }, { id: 'b', marca: '2' }], vazio, [op('a'), op('b')]);
confere('sem mudança não baixa nada; só a mudada ou nova é baixada', () => {
  assert.deepEqual(F.idsQueMudaram([{ id: 'a', marca: '1' }, { id: 'b', marca: '2' }], g1), []);
  assert.deepEqual(F.idsQueMudaram([{ id: 'a', marca: '1' }, { id: 'b', marca: '3' }, { id: 'c', marca: '9' }], g1), ['b', 'c']);
});
confere('o que saiu da fila é esquecido; o igual fica sem baixar; o mudado troca', () => {
  const g = F.atualizarGuardadas([{ id: 'b', marca: '3' }, { id: 'c', marca: '9' }], g1, [op('b', { obs: 'nova' }), op('c')]);
  assert.deepEqual([...g.keys()], ['b', 'c']);
  assert.equal(g.get('b').linha.obs, 'nova');
  const h = F.atualizarGuardadas([{ id: 'a', marca: '1' }], g1, []);
  assert.equal(h.get('a').linha, g1.get('a').linha);
});
confere('mudou e não veio (excluída no meio do caminho): não fica a linha velha', () => assert.equal(F.atualizarGuardadas([{ id: 'a', marca: '7' }], g1, []).size, 0));
confere('a fila sai da entrada mais recente para a mais antiga, sem data no começo, e só com as etapas pedidas', () => {
  const g = F.atualizarGuardadas(['a', 'b', 'c', 'd'].map((id) => ({ id, marca: id })), vazio,
    [op('a', { data_entrada: '2026-12-01' }), op('b', { data_entrada: '2026-12-09' }), op('c', { data_entrada: null }), op('d', { status_geral: 'Em Producao' })]);
  assert.deepEqual(F.montarFila(g, ETAPAS).map((o) => o.id), ['c', 'b', 'a']);
});
console.log(`\n${certas} conferências certas, 0 falha(s)`);
