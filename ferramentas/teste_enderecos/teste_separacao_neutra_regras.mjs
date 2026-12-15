// Checklist de separação NEUTRO (Onda 4 do Almoxarifado, item 4.4, 15/12/2026): quando a linha é âmbar, quando a observação é obrigatória e como se pinta o quadro. Sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_separacao_neutra_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const S = await import(pathToFileURL(process.env.MODULO_NEUTRA || (RAIZ + '/SeparacaoNeutra.ts')).href);   // MODULO_NEUTRA: a cópia com defeito que o plantador confere

let certas = 0;
const confere = (nome, fn) => { try { fn(); certas++; console.log('  ok', nome); } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const L = (planejado, separado, obs) => ({ planejado, separado, obs });

confere('o estado da linha: completo, em zero, parcial e a mais', () => {
  assert.equal(S.estadoDaSeparacao(L(5, 5)), 'completo');
  assert.equal(S.estadoDaSeparacao(L(5, 0)), 'nao_separado');
  assert.equal(S.estadoDaSeparacao(L(5, 3)), 'parcial');
  assert.equal(S.estadoDaSeparacao(L(5, 7)), 'a_mais');
});
confere('os números em texto com vírgula e ponto de milhar são lidos como no checklist', () => {
  assert.equal(S.estadoDaSeparacao(L('2,5', '2,5')), 'completo');
  assert.equal(S.estadoDaSeparacao(L('2,5', '1,5')), 'parcial'); assert.equal(S.estadoDaSeparacao(L('2,5', '3,5')), 'a_mais');   // a vírgula decimal é lida (senão tudo viraria zero e "completo")
  assert.equal(S.estadoDaSeparacao(L('1.000,5', '1000,5')), 'completo');   // com vírgula, o ponto é milhar (mesma conta do checklist)
  assert.equal(S.estadoDaSeparacao(L('1.5', 1.5)), 'completo');           // sem vírgula, o ponto é decimal
});
confere('separado em branco ou texto inválido conta como zero', () => {
  assert.equal(S.estadoDaSeparacao(L(5, '')), 'nao_separado'); assert.equal(S.estadoDaSeparacao(L(5, undefined)), 'nao_separado'); assert.equal(S.estadoDaSeparacao(L(5, 'abc')), 'nao_separado');
});
confere('item que a BOM não pede (0) e nada separado está completo; separar sem a BOM pedir é "a mais"', () => {
  assert.equal(S.estadoDaSeparacao(L(0, 0)), 'completo'); assert.equal(S.estadoDaSeparacao(L(0, 2)), 'a_mais');
});
confere('só parcial e a mais pedem explicação logo', () => {
  assert.equal(S.pedeExplicacaoJa('parcial'), true); assert.equal(S.pedeExplicacaoJa('a_mais'), true);
  assert.equal(S.pedeExplicacaoJa('nao_separado'), false); assert.equal(S.pedeExplicacaoJa('completo'), false);
});
confere('observação em falta: item em zero NÃO fica vermelho antes de tentar confirmar', () => {
  assert.equal(S.observacaoEmFalta(L(5, 0, '')), false);
  assert.equal(S.observacaoEmFalta(L(5, 0, ''), { tentouConfirmar: false }), false);
});
confere('observação em falta: depois de tentar confirmar, o item em zero sem motivo fica vermelho', () => {
  assert.equal(S.observacaoEmFalta(L(5, 0, ''), { tentouConfirmar: true }), true);
  assert.equal(S.observacaoEmFalta(L(5, 0, '   '), { tentouConfirmar: true }), true);
});
confere('observação em falta: parcial e a mais ficam vermelhas na hora, sem precisar tentar', () => {
  assert.equal(S.observacaoEmFalta(L(5, 3, '')), true); assert.equal(S.observacaoEmFalta(L(5, 7, '')), true);
});
confere('com a explicação escrita nada fica vermelho; linha completa nunca fica', () => {
  assert.equal(S.observacaoEmFalta(L(5, 3, 'faltou na prateleira')), false);
  assert.equal(S.observacaoEmFalta(L(5, 0, 'não chegou'), { tentouConfirmar: true }), false);
  assert.equal(S.observacaoEmFalta(L(5, 5, ''), { tentouConfirmar: true }), false);
});
confere('a dica da observação: neutra em zero, "obrigatório" na diferença e depois da tentativa', () => {
  assert.equal(S.dicaDaObservacao(L(5, 0, '')), '');
  assert.equal(S.dicaDaObservacao(L(5, 5, '')), '');
  assert.equal(S.dicaDaObservacao(L(5, 3, '')), 'Obrigatório: por que mudou?');
  assert.equal(S.dicaDaObservacao(L(5, 7, '')), 'Obrigatório: por que mudou?');
  assert.equal(S.dicaDaObservacao(L(5, 0, ''), { tentouConfirmar: true }), 'Obrigatório: por que não foi separado?');
  assert.equal(S.dicaDaObservacao(L(5, 5, ''), { tentouConfirmar: true }), '');
});
confere('o quadro recém-aberto (tudo em zero) é neutro: sem âmbar e sem borda de pendência', () => {
  const r = S.resumoDaSeparacao([L(5, 0), L(2, 0), L(1, 0)]);
  assert.deepEqual([r.prontas, r.total, r.parciais, r.aMais, r.naoSeparados, r.tudo, r.titulo, r.quadro], [0, 3, 0, 0, 3, false, 'neutro', '']);
});
confere('com item parcial ou a mais o quadro fica âmbar', () => {
  const r = S.resumoDaSeparacao([L(5, 5), L(2, 1), L(1, 0)]);
  assert.deepEqual([r.prontas, r.parciais, r.naoSeparados, r.titulo, r.quadro], [1, 1, 1, 'atencao', 'pendente']);
  const m = S.resumoDaSeparacao([L(5, 6)]);
  assert.deepEqual([m.aMais, m.titulo, m.quadro], [1, 'atencao', 'pendente']);
});
confere('tudo separado sem diferença: verde; separado a mais ainda conta como pronto, mas pinta de âmbar', () => {
  const r = S.resumoDaSeparacao([L(5, 5), L(2, 2)]);
  assert.deepEqual([r.prontas, r.tudo, r.titulo, r.quadro], [2, true, 'ok', 'tom-ok']);
  const m = S.resumoDaSeparacao([L(5, 5), L(2, 3)]);
  assert.deepEqual([m.prontas, m.tudo, m.aMais, m.titulo, m.quadro], [2, true, 1, 'atencao', 'pendente']);
});
confere('item que a BOM não pede (planejado 0) não conta como pronto', () => {
  const r = S.resumoDaSeparacao([L(0, 0), L(5, 0)]);
  assert.equal(r.prontas, 0); assert.equal(r.tudo, false);
});
confere('uma lista vazia não quebra', () => {
  const r = S.resumoDaSeparacao([]); assert.equal(r.total, 0); assert.equal(r.tudo, true);
  assert.equal(S.resumoDaSeparacao(null).total, 0);
});
console.log(`\n${certas} conferências certas, 0 falha(s)`);
