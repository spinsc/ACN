// Retirada de balcão (Almoxarifado 5.7, 14/12/2026): as regras puras. Sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_retirada_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const R = await import(pathToFileURL(RAIZ + '/RetiradaDeBalcao.ts').href);

let certas = 0;
const confere = (nome, fn) => { fn(); certas++; console.log('  ok', nome); };
const CENTROS = ['PROD-006', 'PROD-007.01', 'PROD-008.01', 'PROD-008.02', 'PROD-008.03', 'PROD-008.04', 'PROD-008.05'].map((codigo) => ({ codigo }));
const codigo = (setores, centros = CENTROS) => R.centroSugerido(centros, setores)?.codigo ?? null;

confere('cada setor com centro próprio cai no seu', () => {
  assert.equal(codigo(['SERRALHERIA']), 'PROD-008.01');
  assert.equal(codigo(['PRODUÇÃO']), 'PROD-008.02');
  assert.equal(codigo(['Chicotes']), 'PROD-008.03');
  assert.equal(codigo([' engenharia ']), 'PROD-008.04');
  assert.equal(codigo(['RÁDIO']), 'PROD-006');
});
confere('setor sem centro, sem setor ou gente de fora: uso geral', () => {
  for (const s of [['COMERCIAL'], ['FINANCEIRO/RH'], [], [null], [undefined, '']]) assert.equal(codigo(s), 'PROD-008.05', JSON.stringify(s));
});
confere('quem tem dois setores leva o primeiro que tem centro', () => assert.equal(codigo(['ADMINISTRATIVO', 'SERRALHERIA', 'PRODUÇÃO']), 'PROD-008.01'));
confere('centro do setor que não recebe mais lançamento cai no uso geral; sem nenhum dos dois, nada é sugerido', () => {
  assert.equal(codigo(['SERRALHERIA'], [{ codigo: 'PROD-008.05' }]), 'PROD-008.05');
  assert.equal(codigo(['SERRALHERIA'], [{ codigo: 'ADM-001' }]), null);
  assert.equal(codigo(['SERRALHERIA'], []), null);
});
confere('o nome: o da lista ou o digitado para quem é de fora', () => {
  assert.equal(R.nomeDeQuemRetirou('MARIA SILVA', 'sobra'), 'MARIA SILVA');
  assert.equal(R.nomeDeQuemRetirou(R.OUTRA_PESSOA, '  Motorista  '), 'Motorista');
  assert.equal(R.nomeDeQuemRetirou('', 'digitado sem escolher'), '');
});
confere('o que falta: pessoa, item e destino (obrigatório)', () => {
  const base = { quem: 'A', itens: 1, destino: 'centro', oplId: '', centroId: 'c' };
  assert.equal(R.faltaNaRetirada(base), '');
  assert.match(R.faltaNaRetirada({ ...base, quem: '  ' }), /quem retirou/);
  assert.match(R.faltaNaRetirada({ ...base, itens: 0 }), /ao menos um item/);
  assert.match(R.faltaNaRetirada({ ...base, centroId: '' }), /centro de custo/);
  assert.match(R.faltaNaRetirada({ ...base, destino: 'op' }), /a OP/);
  assert.equal(R.faltaNaRetirada({ ...base, destino: 'op', oplId: 'x', centroId: '' }), '');
});
console.log(`\n${certas} conferências certas, 0 falha(s)`);
