// Prova o que a venda de origem preenche na ficha de garantia (src/GarantiaModelo.ts, pedido do Matheus em 14/12/2026): só o que está em branco,
// placa e chassi só quando válidos, o veículo em par, e trocar de venda não deixa na ficha os dados da anterior.
// Rodar: node teste_garantia_origem_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const M = await import(pathToFileURL(process.env.MODULO_GARANTIA || (RAIZ + '/GarantiaModelo.ts')).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const vazia = () => ({ cliente_nome: '', cliente_contato: '', veiculo_id: '', veiculo_nome: '', placa: '', chassi: '' });
const OP_A = { cliente_nome: 'Prefeitura A', veiculo_id: 'v1', veiculo_nome: 'Toyota Hilux', placa: 'abc-1d23', chassi: '9BR AAA111 22233344' };
const OP_B = { cliente_nome: 'Defesa Civil B', placa: 'A DEFINIR', chassi: '' };

t('ficha em branco recebe cliente, veículo, placa e chassi normalizados', () => {
  const f = M.preencherPelaOrigem(vazia(), OP_A);
  assert.equal(f.cliente_nome, 'Prefeitura A');
  assert.equal(f.veiculo_id, 'v1'); assert.equal(f.veiculo_nome, 'Toyota Hilux');
  assert.equal(f.placa, 'ABC1D23'); assert.equal(f.chassi, '9BRAAA11122233344');
});
t('o que a pessoa já digitou não é trocado', () => {
  const f = M.preencherPelaOrigem({ ...vazia(), cliente_nome: 'Digitado', placa: 'XYZ1A11', veiculo_id: 'v9', veiculo_nome: 'Outro' }, OP_A);
  assert.equal(f.cliente_nome, 'Digitado'); assert.equal(f.placa, 'XYZ1A11'); assert.equal(f.veiculo_id, 'v9'); assert.equal(f.veiculo_nome, 'Outro');
});
t('placa ou chassi fora do formato não entram', () => {
  const f = M.preencherPelaOrigem(vazia(), OP_B);
  assert.equal(f.placa, ''); assert.equal(f.chassi, '');
});
t('veículo sem nome não entra pela metade', () => {
  const f = M.preencherPelaOrigem(vazia(), { veiculo_id: 'v1' });
  assert.equal(f.veiculo_id, ''); assert.equal(f.veiculo_nome, '');
});
t('trocar de venda tira o que veio da anterior', () => {
  const f = M.semOQueVeioDaOrigem(M.preencherPelaOrigem(vazia(), OP_A));
  for (const campo of Object.keys(vazia())) assert.equal(f[campo], '', campo);
});
t('trocar de venda mantém o que a pessoa corrigiu', () => {
  const corrigida = { ...M.preencherPelaOrigem(vazia(), OP_A), chassi: '9BRZZZ11122233344', veiculo_id: 'v2', veiculo_nome: 'Toyota Hilux' };
  const f = M.semOQueVeioDaOrigem(corrigida);
  assert.equal(f.chassi, '9BRZZZ11122233344');
  assert.equal(f.veiculo_id, 'v2'); assert.equal(f.veiculo_nome, 'Toyota Hilux');   // o par fica junto, mesmo com o nome igual ao de antes
  assert.equal(f.cliente_nome, '');
});
t('o veículo que chega depois soma ao que já veio', () => {
  let f = M.preencherPelaOrigem(vazia(), { cliente_nome: 'Prefeitura A' });
  f = M.preencherPelaOrigem(f, { veiculo_id: 'v1', veiculo_nome: 'Toyota Hilux' });
  const limpa = M.semOQueVeioDaOrigem(f);
  assert.equal(limpa.cliente_nome, ''); assert.equal(limpa.veiculo_id, '');
});
t('a anotação do que veio da venda não vai ao banco', () => {
  const f = M.preencherPelaOrigem({ ...vazia(), origem_tipo: 'op', responsavel: { email: 'a@b', nome: 'A' } }, OP_A);
  assert.equal('_vindo' in M.cargaDaGarantia(f), false);
});

console.log(`${ok} conferências ok`);
