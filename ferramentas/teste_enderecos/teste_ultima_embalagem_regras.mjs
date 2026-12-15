// "Repetir a embalagem da unidade anterior" (Onda 4 do Almoxarifado, item 4.3, 15/12/2026): o que se guarda, quando serve para a próxima unidade e a memória da sessão. Sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_ultima_embalagem_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const U = await import(pathToFileURL(process.env.MODULO_ULTIMA || (RAIZ + '/UltimaEmbalagem.ts')).href);   // MODULO_ULTIMA: a cópia com defeito que o plantador confere

let certas = 0;
const confere = (nome, fn) => { try { fn(); certas++; console.log('  ok', nome); } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const AGORA = new Date('2026-12-15T15:00:00Z');
const CAIXA = { peso: '5,5', altura: '40', largura: '30', comprimento: '20' };
const armazemEmMemoria = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, _m: m }; };

confere('a venda é o número da OP sem a parte do lote', () => {
  assert.equal(U.vendaDaOp('A1801.2610/03'), 'A1801.2610'); assert.equal(U.vendaDaOp('A1801.2610'), 'A1801.2610'); assert.equal(U.vendaDaOp(' a1801.2610/04 '), 'A1801.2610');
  assert.equal(U.vendaDaOp(''), ''); assert.equal(U.vendaDaOp(null), '');
});
confere('guarda a embalagem completa, só os volumes', () => {
  const g = U.paraGuardar('A1801.2610/03', [CAIXA], AGORA);
  assert.deepEqual(g, { venda: 'A1801.2610', opl: 'A1801.2610/03', caixas: [CAIXA], guardadaEm: AGORA.toISOString() });
});
confere('não guarda volume incompleto, sem OP ou sem volume', () => {
  assert.equal(U.paraGuardar('A1.2610/01', [{ ...CAIXA, peso: '' }], AGORA), null);
  assert.equal(U.paraGuardar('A1.2610/01', [{ ...CAIXA, altura: '0' }], AGORA), null);
  assert.equal(U.paraGuardar('A1.2610/01', [CAIXA, { peso: '1', altura: '', largura: '', comprimento: '' }], AGORA), null);   // um volume completo e outro não
  assert.equal(U.paraGuardar('', [CAIXA], AGORA), null); assert.equal(U.paraGuardar('A1.2610/01', [], AGORA), null); assert.equal(U.paraGuardar('A1.2610/01', null, AGORA), null);
});
confere('guarda várias caixas e apara os espaços', () => {
  const g = U.paraGuardar('A1.2610/01', [{ peso: ' 3 ', altura: ' 10', largura: '10 ', comprimento: '10' }, CAIXA], AGORA);
  assert.equal(g.caixas.length, 2); assert.equal(g.caixas[0].peso, '3'); assert.equal(g.caixas[0].altura, '10');
});
confere('serve para a OUTRA unidade da mesma venda', () => {
  const g = U.paraGuardar('A1801.2610/03', [CAIXA], AGORA);
  assert.equal(U.serveParaARepeticao(g, 'A1801.2610/04', AGORA), true);
  assert.equal(U.serveParaARepeticao(g, 'a1801.2610/10', AGORA), true);
});
confere('não serve para a mesma OP, nem para outra venda', () => {
  const g = U.paraGuardar('A1801.2610/03', [CAIXA], AGORA);
  assert.equal(U.serveParaARepeticao(g, 'A1801.2610/03', AGORA), false);
  assert.equal(U.serveParaARepeticao(g, 'a1801.2610/03', AGORA), false);
  assert.equal(U.serveParaARepeticao(g, 'A1802.2610/01', AGORA), false);
  assert.equal(U.serveParaARepeticao(g, '', AGORA), false); assert.equal(U.serveParaARepeticao(null, 'A1801.2610/04', AGORA), false);
});
confere('a validade é de 12 horas', () => {
  const g = U.paraGuardar('A1801.2610/03', [CAIXA], AGORA);
  assert.equal(U.VALIDADE_EM_HORAS, 12);
  assert.equal(U.serveParaARepeticao(g, 'A1801.2610/04', new Date(AGORA.getTime() + 11 * 3600000)), true);
  assert.equal(U.serveParaARepeticao(g, 'A1801.2610/04', new Date(AGORA.getTime() + 12 * 3600000)), false);
  assert.equal(U.serveParaARepeticao(g, 'A1801.2610/04', new Date(AGORA.getTime() - 3600000)), false);   // relógio voltou: não vale
  assert.equal(U.serveParaARepeticao({ ...g, guardadaEm: 'ontem' }, 'A1801.2610/04', AGORA), false);
});
confere('repetir copia os volumes (mexer na cópia não mexe na guardada)', () => {
  const g = U.paraGuardar('A1801.2610/03', [CAIXA], AGORA);
  const c = U.caixasParaRepetir(g); c[0].peso = '99';
  assert.equal(g.caixas[0].peso, '5,5');
});
confere('a janela já mexida: mais de um volume ou algum campo digitado', () => {
  const vazia = { peso: '', altura: '', largura: '', comprimento: '' };
  assert.equal(U.embalagemJaMexida([vazia]), false); assert.equal(U.embalagemJaMexida([]), false); assert.equal(U.embalagemJaMexida(null), false);
  assert.equal(U.embalagemJaMexida([{ ...vazia, peso: '2' }]), true);
  assert.equal(U.embalagemJaMexida([{ ...vazia, comprimento: ' ' }]), false);   // só espaço não conta
  assert.equal(U.embalagemJaMexida([vazia, vazia]), true);
});
confere('a frase do botão: a OP, os volumes e o peso total', () => {
  assert.equal(U.textoDoBotao(U.paraGuardar('A1801.2610/03', [CAIXA], AGORA)), 'Repetir a embalagem da OP A1801.2610/03 (1 volume, 5,5 kg no total)');
  assert.equal(U.textoDoBotao(U.paraGuardar('A1801.2610/03', [CAIXA, { ...CAIXA, peso: '2' }], AGORA)), 'Repetir a embalagem da OP A1801.2610/03 (2 volumes, 7,5 kg no total)');
});
confere('a memória da sessão: guarda, lê de volta e a leitura de lixo devolve nada', () => {
  const a = armazemEmMemoria();
  assert.equal(U.lerGuardada(a), null);
  assert.equal(U.guardarDepoisDeEmbalar('A1801.2610/03', [CAIXA], a, AGORA), true);
  assert.deepEqual(U.lerGuardada(a), { venda: 'A1801.2610', opl: 'A1801.2610/03', caixas: [CAIXA], guardadaEm: AGORA.toISOString() });
  a.setItem('acn_almox_ultima_embalagem', '{lixo'); assert.equal(U.lerGuardada(a), null);
  a.setItem('acn_almox_ultima_embalagem', JSON.stringify({ venda: 'X' })); assert.equal(U.lerGuardada(a), null);
});
confere('a última embalagem substitui a anterior; embalagem inválida não apaga a guardada', () => {
  const a = armazemEmMemoria();
  U.guardarDepoisDeEmbalar('A1801.2610/03', [CAIXA], a, AGORA);
  U.guardarDepoisDeEmbalar('A1801.2610/04', [{ ...CAIXA, peso: '9' }], a, AGORA);
  assert.equal(U.lerGuardada(a).opl, 'A1801.2610/04'); assert.equal(U.lerGuardada(a).caixas[0].peso, '9');
  assert.equal(U.guardarDepoisDeEmbalar('A1801.2610/05', [{ peso: '', altura: '', largura: '', comprimento: '' }], a, AGORA), false);
  assert.equal(U.lerGuardada(a).opl, 'A1801.2610/04');
});
confere('sem memória disponível ou com ela recusando, guardar nunca quebra', () => {
  assert.equal(U.guardarDepoisDeEmbalar('A1.2610/01', [CAIXA], null, AGORA), false);
  const cheia = { getItem: () => null, setItem: () => { throw new Error('cota'); }, removeItem: () => {} };
  assert.equal(U.guardarDepoisDeEmbalar('A1.2610/01', [CAIXA], cheia, AGORA), false);
  assert.equal(U.lerGuardada({ getItem: () => { throw new Error('bloqueado'); }, setItem: () => {}, removeItem: () => {} }), null);
});
console.log(`\n${certas} conferências certas, 0 falha(s)`);
