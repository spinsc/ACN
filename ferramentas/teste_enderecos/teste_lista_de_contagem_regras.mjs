// Lista de contagem (Almoxarifado 5.4, 14/12/2026): as regras puras e a folha impressa. Sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_lista_de_contagem_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const L = await import(pathToFileURL(RAIZ + '/ListaDeContagem.ts').href);
const C = await import(pathToFileURL(RAIZ + '/CargaDeSaldo.ts').href);

let certas = 0;
const confere = (nome, fn) => { fn(); certas++; console.log('  ok', nome); };
const item = (codigo, extra = {}) => ({ id: 'id-' + codigo, codigo, nome: 'ZZ ITEM ' + codigo, unidade: 'UN', local_estoque: null, categoria_estoque_id: null, ativo: true, eh_conjunto_instalacao: false, ...extra });
const ITENS = [
  item('1', { nome: 'ZZ PARAFUSO', local_estoque: 'A-10', categoria_estoque_id: 'fix' }),
  item('2', { nome: 'ZZ SIRENE', local_estoque: 'A-2' }),
  item('3', { nome: 'ZZ CHICOTE' }),
  item('4', { nome: 'ZZ ABRACADEIRA' }),
  item('5', { nome: 'ZZ LAMPADA', local_estoque: 'B-1', categoria_estoque_id: 'fix' }),
];
const codigos = (lista) => lista.map((i) => i.codigo).join();

confere('a ordem é a do caminho (A-2, A-10, B-1) e, sem endereço, por nome no fim', () => assert.equal(codigos(L.escolherItens(ITENS)), '2,1,5,4,3'));
confere('o começo do endereço filtra a prateleira, sem diferenciar maiúscula', () => { assert.equal(codigos(L.escolherItens(ITENS, { local: ' a' })), '2,1'); assert.equal(codigos(L.escolherItens(ITENS, { local: 'b-' })), '5'); assert.equal(codigos(L.escolherItens(ITENS, { local: 'z' })), ''); });
confere('grupo do estoque e "sem categoria"', () => { assert.equal(codigos(L.escolherItens(ITENS, { grupo: 'fix' })), '1,5'); assert.equal(codigos(L.escolherItens(ITENS, { grupo: 'sem' })), '2,4,3'); assert.equal(codigos(L.escolherItens(ITENS, { grupo: 'fix', local: 'B' })), '5'); });
confere('códigos colados: coluna do Excel, várias colunas, lista na mesma linha, sem repetir e sem o título', () => {
  assert.deepEqual(L.codigosColados('Código\n10\n11\n\n10\n'), ['10', '11']);
  assert.deepEqual(L.codigosColados('10\tZZ PARAFUSO 8 MM\t5\n11\tZZ 2\t3'), ['10', '11']);
  assert.deepEqual(L.codigosColados('10, 11; 12 13'), ['10', '11', '12', '13']);
  assert.deepEqual(L.codigosColados('10;ZZ A;UN\r\n11;ZZ B;UN'), ['10', '11']);
  assert.deepEqual(L.codigosColados('   \n'), []);
});
confere('o que não dá para contar volta como faltando: inexistente, desativado e Conjunto Elétrico', () => {
  const lidos = [...ITENS, item('6', { ativo: false }), item('7', { eh_conjunto_instalacao: true })];
  const r = L.itensDosCodigos(['1', '6', '999', '7', '2'], lidos);
  assert.equal(codigos(r.itens), '2,1'); assert.deepEqual(r.faltam, ['6', '999', '7']);
});
confere('a planilha sai no formato que "Carregar planilha" lê de volta, com a quantidade em branco', () => {
  const linhas = [L.COLUNAS_DA_CONTAGEM.map((c) => c.rotulo), ...L.linhasDaPlanilhaDeContagem(L.escolherItens(ITENS))];
  const vazia = C.lerLinhas(linhas);
  assert.equal(vazia.erro, ''); assert.equal(vazia.linhas.length, 5); assert.ok(vazia.linhas.every((l) => l.quantidade === ''));
  linhas[1][4] = 7;
  const lida = C.lerLinhas(linhas).linhas[0];
  assert.deepEqual([lida.codigo, lida.quantidade, lida.local, lida.unidade], ['2', 7, 'A-2', 'UN']);
});
confere('a folha impressa é CEGA: não leva saldo, mínimo nem a palavra "saldo"', () => {
  const com = ITENS.map((i) => ({ ...i, estoque_atual: 987654, estoque_minimo: 876543, estoque_ideal: 765432 }));
  const h = L.htmlDaListaDeContagem(com, { descricao: 'Itens sob controle de estoque', agora: new Date(2026, 11, 14, 10, 0) });
  assert.ok(!/987654|876543|765432|987\.654|saldo/i.test(h));
});
confere('a folha tem os itens na ordem, quem contou, quem conferiu e o espaço para achados fora da lista', () => {
  const h = L.htmlDaListaDeContagem(L.escolherItens(ITENS), { descricao: 'Itens sob controle de estoque' });
  assert.deepEqual([...h.matchAll(/<td class="nome">(ZZ [A-Z]+)/g)].map((m) => m[1]), ['ZZ SIRENE', 'ZZ PARAFUSO', 'ZZ LAMPADA', 'ZZ ABRACADEIRA', 'ZZ CHICOTE']);
  assert.ok(h.includes('Contado por:') && h.includes('Conferido por:') && h.includes('<b>5 itens</b>') && h.includes('fora da lista'));
});
confere('o que vem do cadastro é escapado', () => assert.ok(!L.htmlDaListaDeContagem([item('1', { nome: '<script>x</script>', local_estoque: '<B>' })]).includes('<script>x')));

console.log(`\n${certas} conferências certas, 0 falha(s)`);
