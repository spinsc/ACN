// Regras do número da NF no recebimento (pedido do Matheus em 14/12/2026): zeros não são número de nota; quem não tem o número marca a caixa e grava "SEM NF".
// Uso: node teste_recebimento_nf_regras.mjs   (sem banco e sem navegador)
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const carregar = (arq) => import(pathToFileURL(RAIZ + '/' + arq).href);

const nf = await carregar('RecebimentoNf.ts');
const lotes = await carregar('RecebimentoLotes.ts');
const historico = await carregar('RecebimentoNoHistorico.ts');

let n = 0;
const ok = (nome, f) => { f(); n++; };

ok('zeros não são número', () => { for (const z of ['0000', '000', '00000', '0', '0,000', '0.000', ' 0000 ', '000000']) { assert.equal(nf.temNumeroDeNota(z), false, z); assert.equal(nf.ehNumeroZerado(z), true, z); } });
ok('número de verdade passa', () => { for (const v of ['4321', '0004321', '1', 'NF 12', '5001 / 5002', '12.345']) { assert.equal(nf.temNumeroDeNota(v), true, v); assert.equal(nf.ehNumeroZerado(v), false, v); } });
ok('texto sem dígito não é número nem zerado', () => { for (const v of ['', 'SEM NF', 'x', '-', null, undefined]) { assert.equal(nf.temNumeroDeNota(v), false, String(v)); assert.equal(nf.ehNumeroZerado(v), false, String(v)); } });
ok('janela: vazio pede o número ou a caixa', () => { assert.match(nf.erroDoNumeroDaNf('  ', false), /Informe o número da NF.*Chegou sem o número da nota/); });
ok('janela: zeros são recusados e a frase aponta a caixa', () => { assert.match(nf.erroDoNumeroDaNf('0000', false), /"0000" não é um número de nota.*Chegou sem o número da nota/); assert.match(nf.erroDoNumeroDaNf('sem', false), /não é um número de nota/); });
ok('janela: com número ou com a caixa, grava', () => { assert.equal(nf.erroDoNumeroDaNf('004821', false), ''); assert.equal(nf.erroDoNumeroDaNf('', true), ''); assert.equal(nf.erroDoNumeroDaNf('0000', true), ''); });
ok('o que vai para o banco', () => { assert.equal(nf.numeroParaGravar(' 004821 ', false), '004821'); assert.equal(nf.numeroParaGravar('004821', true), 'SEM NF'); assert.equal(nf.numeroParaGravar('', true), nf.SEM_NF); });
ok('SEM NF é reconhecido', () => { assert.equal(nf.ehSemNf('SEM NF'), true); assert.equal(nf.ehSemNf(' sem nf '), true); assert.equal(nf.ehSemNf('SEM NF 2'), false); assert.equal(nf.ehSemNf(''), false); assert.equal(nf.ehSemNf(null), false); });
ok('rótulo na frase', () => { assert.equal(nf.rotuloDaNf('123'), 'NF 123'); assert.equal(nf.rotuloDaNf('SEM NF'), 'sem número de NF'); assert.equal(nf.rotuloDaNf(''), ''); assert.equal(nf.rotuloDaNf(null), ''); assert.equal(nf.rotuloDaNf('5001 / 5002'), 'NF 5001 / 5002'); });
ok('o lote sem nota não vira "NF SEM NF"', () => {
  const l = [{ numero_nf: 'SEM NF', dia: '2026-12-14', itens: [], quantidade: 2 }, { numero_nf: '123', dia: '2026-12-14', itens: [], quantidade: 1 }];
  const texto = lotes.textoDosLotes(l) + ' | ' + lotes.resumoDosLotes(l);
  assert.doesNotMatch(texto, /NF SEM NF/); assert.match(texto, /sem número de NF em 14\/12/); assert.match(texto, /NF 123/);
});
ok('o histórico do Compras diz "sem número de NF"', () => {
  const r = historico.registroDoRecebimento({ confere: true, fechou: true, fornecedor: 'ZZ', varias: false, faltam: [], numeroNf: 'SEM NF', dia: '2026-12-14', quantidade: 2, quemNome: 'ZZ', quemEmail: null, caminho: 'janela' });
  assert.match(r.motivo, /sem número de NF/); assert.doesNotMatch(r.motivo, /NF SEM NF/); assert.equal(r.dados.numero_nf, 'SEM NF');
});

console.log(n + ' conferências do número da NF ok');
