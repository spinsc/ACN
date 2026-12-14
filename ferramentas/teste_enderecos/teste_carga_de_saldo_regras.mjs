// Carga do saldo por planilha (14/12/2026): as regras puras. Sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_carga_de_saldo_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const C = await import(pathToFileURL(RAIZ + '/CargaDeSaldo.ts').href);

let certas = 0;
const confere = (nome, fn) => { fn(); certas++; console.log('  ok', nome); };
const item = (codigo, extra = {}) => ({ id: 'id-' + codigo, codigo, nome: 'ZZ ITEM ' + codigo, unidade: 'UN', categoria: null, ativo: true, controla_estoque: true, estoque_atual: 0, local_estoque: null, tem_inacabado: false, eh_conjunto_instalacao: false, ...extra });
const ITENS = [
  item('10', { estoque_atual: 5, local_estoque: 'A-1' }),
  item('11', { controla_estoque: false }),
  item('12', { ativo: false }),
  item('13', { unidade: 'MT' }),
  item('14', { categoria: 'ATIVO IMOBILIZADO' }),
  item('15', { tem_inacabado: true }),
  item('16', { eh_conjunto_instalacao: true }),
  item('17'), item('18'),
];
const linha = (codigo, quantidade, extra = {}) => ({ linha: 2, codigo, quantidade, local: '', unidade: '', ...extra });
const um = (l) => C.conferir([l], ITENS);
const motivo = (l) => um(l).problemas[0]?.motivo || '';

// ── ler ──
confere('texto colado do Excel (tabulação) com títulos, em qualquer ordem', () => {
  const r = C.lerLinhas(C.celulasDoTexto('Local\tCódigo\tItem\tUnidade\tQuantidade contada\nA-1\t10\tqualquer\tUN\t7\n\n\t11\t\t\t2,5\n'));
  assert.equal(r.erro, '');
  assert.deepEqual(r.linhas, [
    { linha: 2, codigo: '10', quantidade: '7', local: 'A-1', unidade: 'UN' },
    { linha: 4, codigo: '11', quantidade: '2,5', local: '', unidade: '' },
  ]);
});
confere('CSV brasileiro (ponto e vírgula), com aspas e marca de início', () => {
  const r = C.lerLinhas(C.celulasDoTexto('﻿"Codigo";"Quantidade"\r\n"10";"1.000"\r\n'));
  assert.deepEqual(r.linhas, [{ linha: 2, codigo: '10', quantidade: '1.000', local: '', unidade: '' }]);
});
confere('sem títulos: código, quantidade e endereço separados por espaço', () => {
  const r = C.lerLinhas(C.celulasDoTexto('10 7 a-2 alto\n11 3'));
  assert.deepEqual(r.linhas.map((l) => [l.codigo, l.quantidade, l.local]), [['10', '7', 'a-2 alto'], ['11', '3', '']]);
});
confere('sem títulos com mais de três colunas é recusado (não adivinha)', () => assert.match(C.lerLinhas(C.celulasDoTexto('10\tZZ PARAFUSO\tUN\t7')).erro, /linha de títulos/));
confere('títulos sem a coluna da quantidade é recusado', () => assert.match(C.lerLinhas(C.celulasDoTexto('Código\tLocal\n10\tA-1')).erro, /coluna da quantidade/));
confere('planilha vazia e só com títulos', () => { assert.match(C.lerLinhas([]).erro, /nada para ler/); assert.match(C.lerLinhas(C.celulasDoTexto('Código\tQuantidade')).erro, /nenhuma linha/); });
confere('planilha do Excel: números continuam números e o código numérico vira texto', () => {
  const r = C.lerLinhas([['Código', 'Item', 'Unidade', 'Local', 'Quantidade contada'], [10, 'x', 'UN', '', 2.5], [11, 'y', 'UN', '', 0], [13, 'z', 'MT', '', '']]);
  assert.deepEqual(r.linhas.map((l) => [l.linha, l.codigo, l.quantidade]), [[2, '10', 2.5], [3, '11', 0], [4, '13', '']]);
});
confere('passar do limite de linhas é recusado', () => assert.match(C.lerLinhas([['Código', 'Quantidade'], ...Array.from({ length: 5001 }, (_, i) => [i + 1, 1])]).erro, /5000/));

// ── conferir ──
confere('quantidade em branco NÃO vale zero: a linha fica de fora', () => { const r = um(linha('10', '')); assert.equal(r.prontas.length, 0); assert.equal(r.problemas.length, 0); assert.equal(r.semQuantidade, 1); });
confere('zero contado vale', () => { const r = um(linha('10', 0)); assert.equal(r.prontas[0].contado, 0); assert.equal(r.prontas[0].diferenca, -5); assert.equal(um(linha('10', '0')).prontas[0].contado, 0); });
confere('"1.000" é mil, "12,5" é doze e meio', () => { assert.equal(um(linha('17', '1.000')).prontas[0].contado, 1000); assert.equal(um(linha('17', '12,5')).prontas[0].contado, 12.5); });
confere('negativo e texto são inválidos', () => { assert.match(motivo(linha('10', -1)), /inválida/); assert.match(motivo(linha('10', '-1')), /inválida/); assert.match(motivo(linha('10', 'muito')), /inválida/); });
confere('código que não existe, desativado, Conjunto Elétrico e linha sem código', () => {
  assert.match(motivo(linha('999', 1)), /não encontrado/); assert.match(motivo(linha('12', 1)), /desativado/); assert.match(motivo(linha('16', 1)), /Conjunto Elétrico/); assert.match(motivo(linha('', 1)), /sem código/);
});
confere('código repetido: TODAS as linhas ficam de fora', () => { const r = C.conferir([linha('10', 1), { ...linha('10', 2), linha: 3 }, { ...linha('17', 1), linha: 4 }], ITENS); assert.equal(r.problemas.length, 2); assert.deepEqual(r.prontas.map((p) => p.codigo), ['17']); });
confere('repetido com uma das linhas em branco não é repetido', () => { const r = C.conferir([linha('10', 1), linha('10', '')], ITENS); assert.equal(r.prontas.length, 1); assert.equal(r.problemas.length, 0); });
confere('item desativado e ativo com o mesmo código: vale o ativo', () => { const r = C.conferir([linha('50', 1)], [item('50', { ativo: false }), item('50', { id: 'vivo' }), item('50', { ativo: false, id: 'outro' })]); assert.equal(r.prontas[0].itemId, 'vivo'); });
confere('unidade diferente barra; escrita diferente da mesma unidade passa', () => {
  assert.match(motivo(linha('13', 1, { unidade: 'UN' })), /Unidade diferente/);
  for (const u of ['MT', 'm', 'Metros', 'mt.']) assert.equal(um(linha('13', 1, { unidade: u })).prontas.length, 1, u);
  for (const u of ['und', 'Unid.', 'UNIDADE', '']) assert.equal(um(linha('10', 1, { unidade: u })).prontas.length, 1, u);
  assert.equal(C.unidadeCanonica('M²'), 'M2');
});
confere('entra no controle, diferença e endereço', () => {
  const r = C.conferir([linha('11', 3, { local: ' b-2 ' }), linha('10', 7)], ITENS);
  const [novo, velho] = r.prontas;
  assert.ok(novo.entra && !velho.entra);
  assert.equal(novo.local, 'B-2'); assert.equal(velho.local, null); assert.equal(velho.localAtual, 'A-1');
  assert.equal(velho.saldoVisto, 5); assert.equal(velho.diferenca, 2);
  assert.deepEqual(C.resumoDaConferencia(r), { prontas: 2, problemas: 0, semQuantidade: 0, entram: 1, mudam: 2, enderecos: 1 });
});
confere('avisa (sem barrar): ativo imobilizado, peça inacabada, endereço comprido, quantidade quebrada', () => {
  assert.match(um(linha('14', 1)).prontas[0].avisos.join(), /ATIVO IMOBILIZADO/);
  assert.match(um(linha('15', 1)).prontas[0].avisos.join(), /acabada/);
  assert.match(um(linha('10', 1, { local: 'x'.repeat(25) })).prontas[0].avisos.join(), /cortado/);
  assert.match(um(linha('10', 1.5)).prontas[0].avisos.join(), /quebrada/);
  assert.equal(um(linha('13', 1.5)).prontas[0].avisos.length, 0);
});

// ── gravar ──
confere('os blocos levam o saldo visto e o endereço só quando veio', () => {
  const prontas = C.conferir([linha('10', 7), linha('11', 3, { local: 'b-2' }), linha('17', 1)], ITENS).prontas;
  const blocos = C.blocosParaGravar(prontas, 2);
  assert.equal(blocos.length, 2);
  assert.deepEqual(blocos[0], [{ item_id: 'id-10', quantidade: 7, local: null, saldo_visto: 5 }, { item_id: 'id-11', quantidade: 3, local: 'B-2', saldo_visto: 0 }]);
  assert.equal(blocos[1].length, 1);
});
const gravada = (extra) => ({ item_id: 'x', saldo_anterior: 0, saldo_depois: 1, entrou: false, no_minimo: false, ...extra });
confere('texto do fim: tudo certo, entrou no controle e mínimo (sem pedir nada sozinho)', () => {
  const t = C.textoDoResultado({ gravadas: [gravada({ entrou: true }), gravada({ no_minimo: true })], total: 2, erro: '' });
  assert.match(t, /gravado para 2 itens/); assert.match(t, /1 item entrou no controle/); assert.match(t, /1 item ficou no mínimo/); assert.match(t, /Nada foi pedido sozinho/);
});
confere('texto do fim: parou no meio e nada gravado', () => {
  assert.match(C.textoDoResultado({ gravadas: [gravada()], total: 3, erro: 'caiu.' }), /Gravei 1 de 3 itens e parei: caiu\./);
  assert.equal(C.textoDoResultado({ gravadas: [], total: 3, erro: 'caiu.' }), 'Nada foi gravado: caiu.');
});

console.log(`\n${certas} conferências certas, 0 falha(s)`);
