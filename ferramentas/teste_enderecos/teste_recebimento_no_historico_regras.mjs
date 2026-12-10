// Prova a linha do recebimento no histórico da requisição (src/RecebimentoNoHistorico.ts, pedido do Matheus em 10/12/2026: quem recebeu tem de aparecer no histórico do Compras).
// Os números são os do PC-00274 (recebido em 02/12/2026, NF 229 série 1, 6 unidades, fornecedor FJS).
// Rodar: node teste_recebimento_no_historico_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const R = await import(pathToFileURL(process.env.MODULO_RECEBIMENTO || (RAIZ + '/RecebimentoNoHistorico.ts')).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const base = { confere: true, fechou: true, fornecedor: 'FJS', varias: false, faltam: [], numeroNf: '229 serie 1', dia: '2026-12-02', quantidade: 6, quemNome: 'JAIRO BORGES', quemEmail: 'almox@teste.invalid', caminho: 'janela' };

t('o recebimento que fecha o pedido avança de Comprado para Recebido e diz quem recebeu, o fornecedor, a NF, o dia e a quantidade', () => {
  const r = R.registroDoRecebimento(base);
  assert.equal(r.tipo, 'avanco');
  assert.equal(r.de, 'Comprado');
  assert.equal(r.para, 'Recebido');
  assert.equal(r.motivo, 'Recebido por JAIRO BORGES — fornecedor FJS, NF 229 serie 1, chegada em 02/12/2026, quantidade 6. Conferido.');
  assert.equal(r.dados.recebido_por, 'JAIRO BORGES');
  assert.equal(r.dados.recebido_por_email, 'almox@teste.invalid');
  assert.equal(r.dados.numero_nf, '229 serie 1');
  assert.equal(r.dados.data_recebimento, '2026-12-02');
  assert.equal(r.dados.quantidade, 6);
  assert.equal(r.dados.conferido, true);
  assert.equal(r.dados.caminho, 'janela');
});

t('o último de vários fornecedores diz que todos foram recebidos', () => {
  const r = R.registroDoRecebimento({ ...base, varias: true });
  assert.equal(r.para, 'Recebido');
  assert.match(r.motivo, /Era o último fornecedor: todos foram recebidos\.$/);
});

t('um fornecedor recebido com outros faltando fica em Comprado, com a lista do que falta', () => {
  const r = R.registroDoRecebimento({ ...base, fechou: false, varias: true, faltam: ['ACME', ' ', 'BETA'] });
  assert.equal(r.tipo, 'recebimento');
  assert.equal(r.para, 'Comprado');
  assert.equal(r.motivo, 'Recebido por JAIRO BORGES — fornecedor FJS, NF 229 serie 1, chegada em 02/12/2026, quantidade 6. Conferido. Ainda faltam: ACME, BETA. A compra continua em Comprado.');
  assert.deepEqual(r.dados.faltam, ['ACME', 'BETA']);
});

t('a divergência fica em Comprado, com o texto da divergência, e nunca diz "Conferido"', () => {
  const r = R.registroDoRecebimento({ ...base, confere: false, fechou: false, divergencia: 'vieram 5, não 6' });
  assert.equal(r.tipo, 'recebimento_divergencia');
  assert.equal(r.para, 'Comprado');
  assert.equal(r.motivo, 'Recebido por JAIRO BORGES com divergência — fornecedor FJS, NF 229 serie 1, chegada em 02/12/2026, quantidade 6. Divergência: vieram 5, não 6. A compra continua em Comprado até resolver.');
  assert.doesNotMatch(r.motivo, /Conferido/);
  assert.equal(r.dados.conferido, false);
});

t('divergência ganha de "fechou": quem não confere nunca avança para Recebido', () => {
  const r = R.registroDoRecebimento({ ...base, confere: false, fechou: true });
  assert.equal(r.para, 'Comprado');
  assert.equal(r.tipo, 'recebimento_divergencia');
});

t('sem nome, vale o e-mail; sem nenhum dos dois, diz que não foi identificado (nunca fica em branco)', () => {
  assert.match(R.registroDoRecebimento({ ...base, quemNome: '  ' }).motivo, /^Recebido por almox@teste\.invalid —/);
  assert.match(R.registroDoRecebimento({ ...base, quemNome: null, quemEmail: null }).motivo, /^Recebido por não identificado —/);
});

t('o nome de reserva "Fornecedor" (pedido sem o nome) não entra no texto, e o que falta não deixa vírgula sobrando', () => {
  const r = R.registroDoRecebimento({ ...base, fornecedor: 'Fornecedor', numeroNf: '', quantidade: null });
  assert.equal(r.motivo, 'Recebido por JAIRO BORGES — chegada em 02/12/2026. Conferido.');
  assert.equal(r.dados.fornecedor, null);
  const nada = R.registroDoRecebimento({ ...base, fornecedor: null, numeroNf: null, dia: null, quantidade: null });
  assert.equal(nada.motivo, 'Recebido por JAIRO BORGES. Conferido.');
});

t('o dia é lido do texto (sem fuso) e a quantidade sai no jeito brasileiro', () => {
  assert.equal(R.diaBr('2026-12-01'), '01/12/2026');
  assert.equal(R.diaBr('2026-12-01T23:30:00-03:00'), '01/12/2026');
  assert.equal(R.diaBr(''), '');
  assert.equal(R.diaBr('lixo'), '');
  assert.match(R.registroDoRecebimento({ ...base, quantidade: 1250.5 }).motivo, /quantidade 1\.250,5\./);
});

t('o "+ Novo Registro" da Logística fica marcado como tal', () => {
  assert.equal(R.registroDoRecebimento({ ...base, caminho: 'novo_registro' }).dados.caminho, 'novo_registro');
});

console.log(`${ok} conferências ok${process.exitCode ? ' (com falhas acima)' : ''}`);
