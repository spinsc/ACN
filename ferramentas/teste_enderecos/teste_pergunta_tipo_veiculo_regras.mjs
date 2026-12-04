// Prova a regra de 04/12/2026: a pergunta do cadastro de itens pode valer só para um tipo de veículo (`quando_veiculo_tipo`). Caso real: "Quantos no retrovisor? (moto, total da OP)"
// aparecia na OP A1841.2612 (Hyundai Creta, carro). Sem tipo na pergunta, ou sem tipo conhecido do veículo, a pergunta aparece como sempre.
// Rodar: node teste_pergunta_tipo_veiculo_regras.mjs   (lê o .ts direto; sem build nem banco)
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
register('./resolver_banco_falso.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
// MODULO_ESTRUTURA: caminho de um .ts no lugar do código de verdade (o plantador de defeitos prova que este teste pega cada defeito)
const E = await import(pathToFileURL(process.env.MODULO_ESTRUTURA || (RAIZ + '/ConfigEstrutura.ts')).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const vend = new Set(['a', 'b']);
const p = (extra = {}) => ({ id: 'p1', texto: 'Quantos no retrovisor? (moto, total da OP)', ...extra });

t('pergunta só de moto aparece em moto', () => assert.equal(E.perguntaCabeNaVenda(p({ quando_veiculo_tipo: ['motos'] }), vend, 'motos'), true));
t('pergunta só de moto NÃO aparece em carro (a A1841)', () => assert.equal(E.perguntaCabeNaVenda(p({ quando_veiculo_tipo: ['motos'] }), vend, 'carros'), false));
t('pergunta só de moto NÃO aparece em caminhão (a A1804)', () => assert.equal(E.perguntaCabeNaVenda(p({ quando_veiculo_tipo: ['motos'] }), vend, 'caminhoes'), false));
t('pergunta de moto ou carro aparece nos dois', () => {
  const q = p({ quando_veiculo_tipo: ['motos', 'carros'] });
  assert.equal(E.perguntaCabeNaVenda(q, vend, 'motos'), true);
  assert.equal(E.perguntaCabeNaVenda(q, vend, 'carros'), true);
  assert.equal(E.perguntaCabeNaVenda(q, vend, 'caminhoes'), false);
});
t('OP ainda sem veículo (tipo desconhecido): a pergunta aparece', () => {
  assert.equal(E.perguntaCabeNaVenda(p({ quando_veiculo_tipo: ['motos'] }), vend, null), true);
  assert.equal(E.perguntaCabeNaVenda(p({ quando_veiculo_tipo: ['motos'] }), vend), true);
});
t('pergunta sem condição de tipo vale em qualquer veículo', () => {
  for (const q of [p(), p({ quando_veiculo_tipo: null }), p({ quando_veiculo_tipo: [] })]) {
    assert.equal(E.perguntaCabeNaVenda(q, vend, 'carros'), true);
    assert.equal(E.perguntaCabeNaVenda(q, vend, 'motos'), true);
  }
});
t('as condições de itens continuam valendo junto com a de tipo', () => {
  const q = p({ quando_veiculo_tipo: ['motos'], quando_itens: ['a', 'z'] });
  assert.equal(E.perguntaCabeNaVenda(q, vend, 'motos'), false);   // falta o item z
  assert.equal(E.perguntaCabeNaVenda(p({ quando_veiculo_tipo: ['motos'], quando_itens: ['a'] }), vend, 'motos'), true);
  assert.equal(E.perguntaCabeNaVenda(p({ quando_veiculo_tipo: ['motos'], quando_algum_item: ['b'] }), vend, 'carros'), false);
});
t('a condição de itens sozinha segue como antes (sem tipo no cadastro)', () => {
  assert.equal(E.perguntaCabeNaVenda(p({ quando_itens: ['a'] }), vend, 'carros'), true);
  assert.equal(E.perguntaCabeNaVenda(p({ quando_itens: ['z'] }), vend, 'carros'), false);
});

console.log(ok === 0 ? 'nenhuma conferência rodou' : `${ok} conferências passaram${process.exitCode ? ', mas houve falhas' : ''}`);
