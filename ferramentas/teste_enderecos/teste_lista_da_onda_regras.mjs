// Lista junta de várias OPs e etiqueta da caixa do kit (item 5.10 do plano do Almoxarifado, 15/12/2026): as regras de src/ListaDaOnda.ts e src/EtiquetaDaCaixa.ts. Sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_lista_da_onda_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
// as variáveis são a cópia com defeito que o plantador confere
const L = await import(pathToFileURL(process.env.MODULO_LISTA_DA_ONDA || (RAIZ + '/ListaDaOnda.ts')).href);
const E = await import(pathToFileURL(process.env.MODULO_ETIQUETA_DA_CAIXA || (RAIZ + '/EtiquetaDaCaixa.ts')).href);

let certas = 0;
const confere = (nome, fn) => { try { fn(); certas++; console.log('  ok', nome); } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const item = (id, nome, quantidade, extra = {}) => ({ item_id: id, codigo: `C-${id}`, nome, unidade: 'un', quantidade, ...extra });
const op = (opl, bom, extra = {}) => ({ id: opl, opl, cliente_nome: 'Cliente Inventado', bom_itens: bom, ...extra });
const salvo = linhas => ({ agrupado: true, linhas });

confere('soma o mesmo item de várias OPs e diz quanto vai em cada uma', () => {
  const o = L.montarOnda([op('A1/01', [item('i1', 'CABO', 4), item('i2', 'CONECTOR', 2)]), op('A2', [item('i1', 'CABO', 3)])]);
  assert.deepEqual(o.ops, ['A1/01', 'A2']);
  assert.equal(o.linhas.length, 2);
  const cabo = o.linhas.find(l => l.itemId === 'i1');
  assert.equal(cabo.total, 7);
  assert.deepEqual(cabo.porOp, [{ opl: 'A1/01', quantidade: 4 }, { opl: 'A2', quantidade: 3 }]);
  assert.equal(cabo.codigo, 'C-i1');
  assert.equal(cabo.unidade, 'un');
});

confere('o mesmo item em duas linhas da mesma OP (pai e filho) entra uma vez, somado', () => {
  const o = L.montarOnda([op('A1', [item('i1', 'PARAFUSO', 2, { pai_nome: 'SIRENE' }), item('i1', 'PARAFUSO', 3, { pai_nome: 'INTERLED' })])]);
  assert.equal(o.linhas.length, 1);
  assert.equal(o.linhas[0].total, 5);
  assert.deepEqual(o.linhas[0].porOp, [{ opl: 'A1', quantidade: 5 }]);
});

confere('desconta o que já está salvo na separação de cada OP', () => {
  const o = L.montarOnda([
    op('A1', [item('i1', 'CABO', 4)], { kit_conferencia: salvo([item('i1', 'CABO', 4, { separado: 3 })]) }),
    op('A2', [item('i1', 'CABO', 4)]),
  ]);
  assert.equal(o.linhas[0].total, 5);
  assert.deepEqual(o.linhas[0].porOp, [{ opl: 'A1', quantidade: 1 }, { opl: 'A2', quantidade: 4 }]);
  assert.deepEqual(o.comSeparacaoSalva, ['A1']);
});

confere('o registro antigo (uma linha por linha da lista) também desconta', () => {
  const o = L.montarOnda([op('A1', [item('i1', 'CABO', 4)], { kit_conferencia: { linhas: [{ nome: 'CABO', separado: 1 }] } })]);
  assert.equal(o.linhas[0].total, 3);
});

confere('OP toda separada não pede nada e aparece como já separada', () => {
  const o = L.montarOnda([
    op('A1', [item('i1', 'CABO', 4)], { kit_conferencia: salvo([item('i1', 'CABO', 4, { separado: 4 })]) }),
    op('A2', [item('i2', 'FITA', 1)]),
  ]);
  assert.deepEqual(o.completas, ['A1']);
  assert.equal(o.linhas.length, 1);
  assert.equal(o.linhas[0].itemId, 'i2');
});

confere('separado a mais não vira quantidade negativa nem desconta das outras OPs', () => {
  const o = L.montarOnda([
    op('A1', [item('i1', 'CABO', 2)], { kit_conferencia: salvo([item('i1', 'CABO', 2, { separado: 5 })]) }),
    op('A2', [item('i1', 'CABO', 2)]),
  ]);
  assert.equal(o.linhas[0].total, 2);
  assert.deepEqual(o.linhas[0].porOp, [{ opl: 'A2', quantidade: 2 }]);
});

confere('OP sem lista de material fica fora da conta e é nomeada', () => {
  const o = L.montarOnda([op('A1', []), op('A2', null), op('A3', [item('i1', 'CABO', 1)]), op('A4', [{ nome: '   ', quantidade: 3 }])]);
  assert.deepEqual(o.semLista, ['A1', 'A2', 'A4']);
  assert.deepEqual(o.completas, []);
  assert.equal(o.linhas.length, 1);
});

confere('unidade diferente não se mistura; item digitado à mão junta pelo nome sem acento', () => {
  const o = L.montarOnda([
    op('A1', [item('i1', 'CABO', 2, { unidade: 'm' }), { nome: 'Fita Isolante', quantidade: 1, unidade: 'un' }]),
    op('A2', [item('i1', 'CABO', 1, { unidade: 'un' }), { nome: 'FITA ISOLANTE', quantidade: 2, unidade: 'un' }]),
  ]);
  assert.equal(o.linhas.length, 3);
  assert.equal(o.linhas.find(l => !l.itemId).total, 3);
});

confere('soma de decimais sem sobra de ponto flutuante', () => {
  const o = L.montarOnda([op('A1', [item('i1', 'MANGUEIRA', 0.1, { unidade: 'm' })]), op('A2', [item('i1', 'MANGUEIRA', 0.2, { unidade: 'm' })])]);
  assert.equal(o.linhas[0].total, 0.3);
});

confere('os itens para ler o endereço vêm sem repetir e sem os digitados à mão', () => {
  const o = L.montarOnda([op('A1', [item('i1', 'CABO', 1), { nome: 'AVULSO', quantidade: 1 }]), op('A2', [item('i1', 'CABO', 1, { unidade: 'm' })])]);
  assert.deepEqual(L.itensDaOnda(o), ['i1']);
});

confere('ordem das prateleiras: com endereço primeiro, na ordem do caminho, depois pelo nome', () => {
  const linhas = [
    { itemId: 'a', nome: 'ZINCO', codigo: '1' }, { itemId: 'b', nome: 'ALICATE', codigo: '2' },
    { itemId: 'c', nome: 'CABO', codigo: '3' }, { itemId: 'd', nome: 'BUCHA', codigo: '4' },
  ];
  const r = L.ordenarDaOnda(linhas, { a: 'A-02', c: 'A-10', d: 'A-02' });
  assert.deepEqual(r.map(l => l.itemId), ['d', 'a', 'c', 'b']);
  assert.deepEqual(linhas.map(l => l.itemId), ['a', 'b', 'c', 'd']);   // não mexe na lista de entrada
});

confere('a repartição junta quem leva a mesma quantidade', () => {
  assert.equal(L.reparticao([{ opl: 'A1', quantidade: 4 }]), 'A1: 4');
  assert.equal(L.reparticao([{ opl: 'A1', quantidade: 4 }, { opl: 'A2', quantidade: 4 }, { opl: 'A3', quantidade: 2 }]), '4 em cada: A1, A2 · A3: 2');
  assert.equal(L.reparticao([{ opl: 'A1', quantidade: 0.5 }, { opl: 'A2', quantidade: 1234 }]), 'A1: 0,5 · A2: 1.234');
});

confere('o papel da lista: OPs, total, quanto vai em cada, endereço e caixinha', () => {
  const o = L.montarOnda([op('A1', [item('i1', 'CABO <1mm>', 4)]), op('A2', [item('i1', 'CABO <1mm>', 2)]), op('A3', [])]);
  const h = L.htmlDaListaDaOnda(o, { i1: 'B-03' }, { agora: new Date('2026-12-15T17:00:00Z') });
  assert.match(h, /Lista de separação — 3 OPs/);
  assert.match(h, /<b>OPs:<\/b> A1, A2, A3/);
  assert.match(h, /Itens a pegar:<\/b> 1 · na ordem do endereço de prateleira/);
  assert.match(h, /<th>Local<\/th>/);
  assert.match(h, /B-03/);
  assert.match(h, /CABO &lt;1mm&gt;/);
  assert.match(h, /6 un/);
  assert.match(h, /A1: 4 · A2: 2/);
  assert.match(h, /Sem lista de material, não entram nesta lista:<\/b> A3/);
  assert.match(h, /class="caixa"/);
  assert.match(h, /window\.print\(\)/);
  assert.doesNotMatch(h, /NaN|undefined|R\$/);
});

confere('o papel diz quando não há endereço, quando não há o que pegar e o que já foi descontado', () => {
  const o = L.montarOnda([op('A1', [item('i1', 'CABO', 1)], { kit_conferencia: salvo([item('i1', 'CABO', 1, { separado: 1 })]) })]);
  const h = L.htmlDaListaDaOnda(o, {}, { semEnderecos: true });
  assert.doesNotMatch(h, /<th>Local<\/th>/);
  assert.match(h, /Lista de separação — 1 OP</);
  assert.match(h, /Não há nada a pegar para estas OPs/);
  assert.match(h, /colspan="6"/);
  assert.match(h, /Já separadas por completo:<\/b> A1/);
  assert.match(h, /Já descontado o que está salvo na separação de: A1/);
  assert.match(h, /endereços de prateleira não foram lidos/);
  assert.doesNotMatch(L.htmlDaListaDaOnda(o, {}), /endereços de prateleira não foram lidos/);
});

confere('as caixinhas: estado do grupo e marcar sem mexer nas outras', () => {
  assert.equal(L.estadoDoGrupo(['a', 'b'], new Set()), 'nenhuma');
  assert.equal(L.estadoDoGrupo(['a', 'b'], new Set(['a', 'z'])), 'algumas');
  assert.equal(L.estadoDoGrupo(['a', 'b'], new Set(['a', 'b', 'z'])), 'todas');
  assert.equal(L.estadoDoGrupo([], new Set(['a'])), 'nenhuma');
  const antes = new Set(['z']);
  const marcou = L.alternarGrupo(antes, ['a', 'b'], true);
  assert.deepEqual([...marcou].sort(), ['a', 'b', 'z']);
  assert.deepEqual([...antes], ['z']);
  assert.deepEqual([...L.alternarGrupo(marcou, ['a', 'z'], false)], ['b']);
});

confere('a etiqueta: OP, cliente, veículo e prazo, com a data sem mudar de dia', () => {
  const [e] = E.etiquetasDasOps([op('A1900.2612', [], { modelo: 'HILUX', placa: 'ABC1D23', data_prevista_entrega: '2026-12-01' })]);
  assert.deepEqual(e, { opl: 'A1900.2612', cliente: 'Cliente Inventado', veiculo: 'HILUX · ABC1D23', prazo: '01/12/2026' });
  const [vazia] = E.etiquetasDasOps([{ opl: 'A2', data_prevista_entrega: null }]);
  assert.deepEqual(vazia, { opl: 'A2', cliente: '', veiculo: '', prazo: '' });
});

confere('a folha de etiquetas: 8 por folha, volume para preencher, texto protegido e sem valor', () => {
  const uma = E.htmlDasEtiquetasDeCaixa(E.etiquetasDasOps([op('A<1>', [], { data_prevista_entrega: null })]));
  assert.match(uma, /Etiqueta da caixa — OP A&lt;1&gt;/);
  assert.match(uma, /<div class="op">A&lt;1&gt;<\/div>/);
  assert.match(uma, /Entrega: <b>___\/___\/______<\/b>/);
  assert.match(uma, /Volume ______ de ______/);
  assert.equal((uma.match(/class="etq"/g) || []).length, 1);
  assert.equal((uma.match(/<section/g) || []).length, 1);
  assert.doesNotMatch(uma, /class="folha quebra"/);
  const nove = E.htmlDasEtiquetasDeCaixa(E.etiquetasDasOps(Array.from({ length: 9 }, (_, i) => op(`A${i + 1}`, []))));
  assert.match(nove, /9 etiquetas de caixa/);
  assert.equal((nove.match(/class="etq"/g) || []).length, 9);
  assert.equal((nove.match(/<section/g) || []).length, 2);
  assert.equal((nove.match(/class="folha quebra"/g) || []).length, 1);
  assert.doesNotMatch(nove, /NaN|undefined|R\$/);
});

console.log(`\n${certas} conferências certas, ${process.exitCode ? 'com FALHA' : '0 falha(s)'}`);
