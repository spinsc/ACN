// Endereço de prateleira (14/12/2026): as regras puras e a lista impressa na ordem do caminho. Sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_local_estoque_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const L = await import(pathToFileURL(RAIZ + '/LocalDeEstoque.ts').href);
const P = await import(pathToFileURL(RAIZ + '/ListaDeSeparacao.ts').href);

let certas = 0;
const confere = (nome, fn) => { fn(); certas++; console.log('  ok', nome); };

confere('normaliza: espaços sobrando, minúsculas', () => assert.equal(L.normalizarLocal('  a-03  -02 '), 'A-03 -02'));
confere('texto vazio apaga (null), nunca um endereço padrão', () => { assert.equal(L.normalizarLocal('   '), null); assert.equal(L.normalizarLocal(null), null); assert.equal(L.normalizarLocal(undefined), null); });
confere('corta em 20 caracteres', () => assert.equal(L.normalizarLocal('x'.repeat(30)), 'X'.repeat(20)));
confere('A-2 vem antes de A-10 (número como número)', () => assert.ok(L.compararLocais('A-2', 'A-10') < 0));
confere('sem endereço vai para o fim', () => { assert.ok(L.compararLocais(null, 'Z-99') > 0); assert.ok(L.compararLocais('Z-99', '') < 0); assert.equal(L.compararLocais('', null), 0); });
confere('não diferencia maiúscula', () => assert.equal(L.compararLocais('a-1', 'A-1'), 0));
confere('ordenar mantém a ordem de quem empata', () => {
  const itens = [{ n: 'sem1' }, { n: 'b', l: 'B-1' }, { n: 'a2', l: 'A-10' }, { n: 'sem2' }, { n: 'a1', l: 'A-2' }, { n: 'a1b', l: 'a-2' }];
  assert.deepEqual(L.ordenarPorLocal(itens, i => i.l).map(i => i.n), ['a1', 'a1b', 'a2', 'b', 'sem1', 'sem2']);
});

// ── a lista impressa ──
const OP = { opl: 'A9999.2612', cliente_nome: 'ZZTESTE' };
const LINHAS = [
  { item_id: 'i1', nome: 'ZZ PARAFUSO', codigo: '1', planejado: 4, unidade: 'UN' },
  { item_id: 'i2', nome: 'ZZ SIRENE', codigo: '2', planejado: 1, unidade: 'UN' },
  { item_id: 'i3', nome: 'ZZ CHICOTE', codigo: '3', planejado: 1, unidade: 'UN' },
];
const ordemDosNomes = (html) => [...html.matchAll(/<td class="nome">(?:<span class="seta">↳<\/span> )?(ZZ [A-Z]+)/g)].map(m => m[1]);
confere('sem nenhum endereço: a lista é a de sempre, sem a coluna Local', () => {
  const h = P.htmlDaListaDeSeparacao(OP, LINHAS, 'Almoxarifado', new Date(2026, 11, 14));
  assert.deepEqual(ordemDosNomes(h), ['ZZ PARAFUSO', 'ZZ SIRENE', 'ZZ CHICOTE']);
  assert.ok(!h.includes('<th>Local</th>') && !h.includes('ordem do endereço'));
});
confere('com endereço: coluna Local e ordem do caminho, sem endereço no fim', () => {
  const h = P.htmlDaListaDeSeparacao(OP, LINHAS, 'Almoxarifado', new Date(2026, 11, 14), { i2: 'A-10', i3: 'A-2' });
  assert.deepEqual(ordemDosNomes(h), ['ZZ CHICOTE', 'ZZ SIRENE', 'ZZ PARAFUSO']);
  assert.ok(h.includes('<th>Local</th>') && h.includes('na ordem do endereço de prateleira'));
  assert.ok(h.includes('<td class="loc">A-2</td>') && h.includes('<td class="loc">—</td>'));
});
confere('BOM em pai e filho: mostra o endereço, mas não embaralha a árvore', () => {
  const arvore = [{ item_id: 'i2', nome: 'ZZ SIRENE', planejado: 1 }, { item_id: 'i1', nome: 'ZZ PARAFUSO', planejado: 4, pai_item_id: 'i2', pai_nome: 'ZZ SIRENE' }];
  const h = P.htmlDaListaDeSeparacao(OP, arvore, 'Almoxarifado', new Date(2026, 11, 14), { i1: 'A-1', i2: 'Z-9' });
  assert.deepEqual(ordemDosNomes(h), ['ZZ SIRENE', 'ZZ PARAFUSO']);
  assert.ok(!h.includes('ordem do endereço'));
});
confere('o endereço é escapado no HTML', () => assert.ok(!P.htmlDaListaDeSeparacao(OP, LINHAS, 'Almoxarifado', new Date(), { i1: '<B>' }).includes('<B>')));

console.log(`\n${certas} conferências certas, 0 falha(s)`);
