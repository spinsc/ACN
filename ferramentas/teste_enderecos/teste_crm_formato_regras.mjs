// Prova as contas de tela do CRM (08/12/2026): src/CrmFormato.ts (o valor em reais do cartão e quantos dias faltam para a data).
// Rodar: node teste_crm_formato_regras.mjs   (o Node lê o .ts direto; não precisa de build)
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const C = await import(pathToFileURL(process.env.MODULO_CRM_FORMATO || `${RAIZ}/CrmFormato.ts`).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
// o Intl separa "R$" do número com espaço comum aqui, mas o milhar e a vírgula são os do pt-BR
const m = v => C.fmtMoeda(v);

t('valor redondo sai sem centavos', () => {
  assert.equal(m(3500), 'R$ 3.500');
  assert.equal(m(0), 'R$ 0');
  assert.equal(m(1234567), 'R$ 1.234.567');
});
t('valor com centavos sai sempre com duas casas (o defeito era "R$ 53.180,5")', () => {
  assert.equal(m(53180.5), 'R$ 53.180,50');
  assert.equal(m(0.07), 'R$ 0,07');
  assert.equal(m(99.99), 'R$ 99,99');
});
t('soma que deixa sujeira na conta do computador não vira casa a mais', () => {
  assert.equal(m(0.1 + 0.2), 'R$ 0,30');
  assert.equal(m(1000.0000000001), 'R$ 1.000');
  assert.equal(m(10.005 + 0.000001), 'R$ 10,01');
});
t('o valor que vem do banco como texto também vale; sem valor é travessão', () => {
  assert.equal(m('280000.5'), 'R$ 280.000,50');
  assert.equal(m(null), '—');
  assert.equal(m(undefined), '—');
});
t('hoje é 0, amanhã é 1 e ontem é -1, seja que hora for (a conta é de dia, não de relógio)', () => {
  assert.equal(C.diasAteADataDoCard('2026-12-08', '2026-12-08'), 0);
  assert.equal(C.diasAteADataDoCard('2026-12-09', '2026-12-08'), 1);
  assert.equal(C.diasAteADataDoCard('2026-12-07', '2026-12-08'), -1);
});
t('virada de mês, de ano e 29 de fevereiro', () => {
  assert.equal(C.diasAteADataDoCard('2027-01-01', '2026-12-31'), 1);
  assert.equal(C.diasAteADataDoCard('2028-03-01', '2028-02-28'), 2);
  assert.equal(C.diasAteADataDoCard('2027-12-08', '2026-12-08'), 365);
});
t('data com hora junto vale pelo dia escrito', () => {
  assert.equal(C.diasAteADataDoCard('2026-12-09T23:59:00+00:00', '2026-12-08'), 1);
});
t('sem data (ou data ilegível) não há número: nunca vira "Hoje"', () => {
  for (const v of [null, undefined, '', 'amanhã', '08/12/2026']) assert.equal(C.diasAteADataDoCard(v, '2026-12-08'), null);
  assert.equal(C.diasAteADataDoCard('2026-12-08', ''), null);
});

console.log(`${ok} conferências passaram${process.exitCode ? ' (com falhas acima)' : ''}`);
