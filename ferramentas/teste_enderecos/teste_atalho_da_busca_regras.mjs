// Atalho "/" da busca da fila (Onda 4 do Almoxarifado, item 4.2, 15/12/2026): quando a barra leva o cursor à busca e quando NUNCA deve levar. Sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_atalho_da_busca_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const A = await import(pathToFileURL(process.env.MODULO_ATALHO || (RAIZ + '/AtalhoDaBusca.ts')).href);   // MODULO_ATALHO: a cópia com defeito que o plantador confere

let certas = 0;
const confere = (nome, fn) => { try { fn(); certas++; console.log('  ok', nome); } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const barra = (extra = {}) => ({ key: '/', alvoTag: 'BODY', ...extra });

confere('a barra solta na tela leva à busca', () => { assert.equal(A.deveFocarABusca(barra()), true); });
confere('a barra num botão ou num link também leva à busca', () => {
  assert.equal(A.deveFocarABusca(barra({ alvoTag: 'BUTTON' })), true); assert.equal(A.deveFocarABusca(barra({ alvoTag: 'A' })), true);
});
confere('outra tecla não leva', () => { assert.equal(A.deveFocarABusca({ key: 'a', alvoTag: 'BODY' }), false); assert.equal(A.deveFocarABusca({ key: '?', alvoTag: 'BODY' }), false); });
confere('digitando num campo, a barra é texto: não leva (input, área de texto, lista)', () => {
  for (const t of ['INPUT', 'TEXTAREA', 'SELECT', 'input', 'textarea']) assert.equal(A.deveFocarABusca(barra({ alvoTag: t })), false, t);
});
confere('campo editável que não é input (contenteditable) também não leva', () => { assert.equal(A.deveFocarABusca(barra({ alvoTag: 'DIV', alvoEditavel: true })), false); });
confere('com janela aberta não leva (a busca está atrás dela)', () => { assert.equal(A.deveFocarABusca(barra({ janelaAberta: true })), false); });
confere('com Ctrl, Alt ou Cmd não leva (são outros atalhos)', () => {
  assert.equal(A.deveFocarABusca(barra({ ctrlKey: true })), false); assert.equal(A.deveFocarABusca(barra({ altKey: true })), false); assert.equal(A.deveFocarABusca(barra({ metaKey: true })), false);
});
confere('tecla que outra peça já tratou não leva', () => { assert.equal(A.deveFocarABusca(barra({ defaultPrevented: true })), false); });
confere('evento sem informação do alvo vale como tela solta', () => { assert.equal(A.deveFocarABusca({ key: '/' }), true); });
console.log(`\n${certas} conferências certas, 0 falha(s)`);
