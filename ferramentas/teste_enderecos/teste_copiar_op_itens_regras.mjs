// Prova as regras puras de "Copiar OP: copiar ou não os ITENS VENDIDOS" (src/CopiarOpItens.ts, pedido do usuário em 11/12/2026, depois de um lote copiado com os itens errados) e confere que a cópia
// (CopiarOpOs.ts) e a janela (CopiarOpModal.tsx) usam a regra de um lugar só: sem os itens saem também a lista de material (BOM), o kit e as respostas sobre o carro; o valor e a quantidade ficam; sem
// resposta (undefined) a cópia é a de sempre; a janela só pergunta quando a OP tem itens e só deixa criar depois da escolha.
// Rodar: node teste_copiar_op_itens_regras.mjs   (o Node lê o .ts direto; não precisa de build)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
// MODULO_COPIAR_OP_ITENS: um caminho de arquivo .ts no lugar do código de verdade; é como `plantar_defeitos_copiar_op_itens.mjs` prova que este teste pega cada defeito
const C = await import(pathToFileURL(process.env.MODULO_COPIAR_OP_ITENS || `${RAIZ}/CopiarOpItens.ts`).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const fonte = (arq) => fs.readFileSync(`${RAIZ}/${arq}`, 'utf8').replace(/\r\n/g, '\n');

const dadosDaCopia = () => ({
  cliente_nome: 'BREITKOPF', valor_total: 120000, quantidade: 18, fluxo_entrega: 'adaptacao_matriz',
  itens_vendidos: [{ nome: 'BARRA LED', quantidade: 1, setor: 'Almoxarifado' }, { nome: 'SIRENE', quantidade: 1 }],
  bom_itens: [{ item_id: 'a', quantidade: 4 }], composicao_comercial: [{ x: 1 }],
  kit_produto_id: 'k1', kit_nome: 'KIT X', kit_itens: [{ item: 'y' }],
});
const COLUNAS = ['itens_vendidos', 'bom_itens', 'composicao_comercial', 'kit_produto_id', 'kit_nome', 'kit_itens', 'bom_estrutura'];

// ── as colunas que nascem dos itens ──
t('as colunas dos itens são as sete (itens, BOM, composição, as três do kit e a foto da estrutura)', () => assert.deepEqual([...C.CAMPOS_DOS_ITENS_VENDIDOS].sort(), [...COLUNAS].sort()));
t('cada coluna dos itens tem o seu vazio', () => { const v = C.vazioDosItensVendidos(); for (const c of C.CAMPOS_DOS_ITENS_VENDIDOS) assert.ok(c in v, c); assert.deepEqual(Object.keys(v).sort(), [...COLUNAS].sort()); });
t('o vazio das listas é lista vazia e o do kit é nulo', () => {
  const v = C.vazioDosItensVendidos();
  for (const c of ['itens_vendidos', 'bom_itens', 'composicao_comercial']) assert.deepEqual(v[c], [], c);
  for (const c of ['kit_produto_id', 'kit_nome', 'kit_itens', 'bom_estrutura']) assert.equal(v[c], null, c);
});
t('o vazio é novo a cada chamada (as OPs do lote não dividem a mesma lista)', () => {
  const a = C.vazioDosItensVendidos(), b = C.vazioDosItensVendidos();
  assert.notEqual(a.itens_vendidos, b.itens_vendidos); assert.notEqual(a.bom_itens, b.bom_itens);
  a.itens_vendidos.push('x'); assert.deepEqual(b.itens_vendidos, []);
});

// ── tirar os itens da cópia ──
t('copiar = true deixa os dados como estão', () => assert.deepEqual(C.semItensSeForOCaso(dadosDaCopia(), true), dadosDaCopia()));
t('sem resposta (undefined) a cópia é a de sempre: leva os itens', () => assert.deepEqual(C.semItensSeForOCaso(dadosDaCopia(), undefined), dadosDaCopia()));
t('copiar = false zera os itens, a BOM, a composição e o kit', () => {
  const r = C.semItensSeForOCaso(dadosDaCopia(), false);
  for (const c of ['itens_vendidos', 'bom_itens', 'composicao_comercial']) assert.deepEqual(r[c], [], c);
  for (const c of ['kit_produto_id', 'kit_nome', 'kit_itens']) assert.equal(r[c], null, c);
});
t('copiar = false mantém o resto da venda: cliente, valor, quantidade, fluxo', () => {
  const r = C.semItensSeForOCaso(dadosDaCopia(), false);
  assert.equal(r.cliente_nome, 'BREITKOPF'); assert.equal(r.valor_total, 120000); assert.equal(r.quantidade, 18); assert.equal(r.fluxo_entrega, 'adaptacao_matriz');
});
t('copiar = false não mexe nos dados que recebeu (devolve um objeto novo)', () => {
  const d = dadosDaCopia(), antes = JSON.stringify(d);
  const r = C.semItensSeForOCaso(d, false);
  assert.equal(JSON.stringify(d), antes); assert.notEqual(r, d);
});
t('copiar = false põe as colunas dos itens mesmo quando a origem não as tinha', () => {
  const r = C.semItensSeForOCaso({ cliente_nome: 'X' }, false);
  assert.deepEqual(r.itens_vendidos, []); assert.deepEqual(r.bom_itens, []); assert.equal(r.kit_nome, null);
});
t('cada OP do lote ganha a sua lista vazia', () => {
  const a = C.semItensSeForOCaso({}, false), b = C.semItensSeForOCaso({}, false);
  a.itens_vendidos.push('x'); assert.deepEqual(b.itens_vendidos, []);
});

// ── as respostas sobre o carro ──
t('as respostas sobre o carro vão com os itens', () => { assert.equal(C.copiaAsRespostas(true), true); assert.equal(C.copiaAsRespostas(undefined), true); });
t('sem os itens, as respostas não vão', () => assert.equal(C.copiaAsRespostas(false), false));

// ── a janela só pergunta quando há o que copiar ──
t('quantos itens vendidos a OP tem', () => assert.equal(C.quantosItensVendidos({ itens_vendidos: [{}, {}, {}] }), 3));
t('OP sem itens, sem a coluna ou nula tem zero', () => {
  for (const o of [{ itens_vendidos: [] }, {}, null, undefined, { itens_vendidos: null }]) assert.equal(C.quantosItensVendidos(o), 0, JSON.stringify(o));
});
t('coluna que não é lista conta zero (texto e objeto não são itens)', () => {
  for (const o of [{ itens_vendidos: 'abc' }, { itens_vendidos: { length: 5 } }, { itens_vendidos: 7 }]) assert.equal(C.quantosItensVendidos(o), 0, JSON.stringify(o));
});

// ── o texto da janela ──
const junta = (xs) => xs.join(' | ');
t('com os itens: a janela diz que leva itens, BOM e respostas', () => {
  const l = junta(C.levaDaOp(true));
  assert.match(l, /itens vendidos \(com quem separa cada linha\)/); assert.match(l, /lista de material \(BOM\) e as respostas sobre o carro/);
});
t('sem resposta o texto é o de sempre (com os itens)', () => assert.deepEqual(C.levaDaOp(undefined), C.levaDaOp(true)));
t('sem os itens: a janela NÃO diz que leva itens, BOM nem respostas', () => {
  const l = junta(C.levaDaOp(false));
  assert.doesNotMatch(l, /itens vendidos/); assert.doesNotMatch(l, /BOM/); assert.doesNotMatch(l, /respostas/);
  assert.match(l, /cliente, empresa/); assert.match(l, /quantidade, valores/); assert.match(l, /veículo do catálogo/);
});
t('sem os itens: o "não leva" começa dizendo que a OP nasce sem itens, BOM e respostas, e onde lançar', () => {
  const n = C.naoLevaDaOp(false);
  assert.match(n[0], /itens vendidos/); assert.match(n[0], /BOM/); assert.match(n[0], /respostas sobre o carro/); assert.match(n[0], /Editar OP/);
});
t('com os itens: o "não leva" é o de sempre, sem a linha dos itens', () => {
  for (const n of [C.naoLevaDaOp(true), C.naoLevaDaOp(undefined)]) { assert.doesNotMatch(junta(n), /Editar OP/); assert.equal(n.length, 3); }
});
t('o "não leva" sempre diz o que é de cada carro (chassi, placa, fotos, andamento)', () => {
  for (const v of [true, false, undefined]) { const n = junta(C.naoLevaDaOp(v)); assert.match(n, /chassi, placa, seriais/); assert.match(n, /fotos/); assert.match(n, /andamento/); }
});
t('o histórico da OP nova diz de onde veio e, sem os itens, que os itens ficaram para trás', () => {
  assert.equal(C.eventoDaCopia('A1801.2612', true), 'OP criada como cópia da OP A1801.2612');
  assert.equal(C.eventoDaCopia('A1801.2612', undefined), 'OP criada como cópia da OP A1801.2612');
  assert.match(C.eventoDaCopia('A1801.2612', false), /^OP criada como cópia da OP A1801\.2612 \(sem os itens vendidos/);
});

// ── a cópia e a janela usam a regra (nada refaz a conta por conta própria) ──
const op = fonte('CopiarOpOs.ts');
t('CopiarOpOs.ts: todas as colunas dos itens são colunas que a cópia leva (o vazio vale sobre o que é copiado)', () => {
  const lista = op.slice(op.indexOf('export const CAMPOS_COPIADOS_DA_OP'), op.indexOf('];', op.indexOf('export const CAMPOS_COPIADOS_DA_OP')));
  for (const c of COLUNAS) assert.ok(lista.includes(`'${c}'`), `${c} não está em CAMPOS_COPIADOS_DA_OP`);
});
t('CopiarOpOs.ts: o payload da cópia tira os itens pela regra', () => assert.ok(op.includes('...semItensSeForOCaso(p, copiarItens)')));
t('CopiarOpOs.ts: a gravação manda a escolha para cada OP', () => assert.ok(op.includes('crmPorNumero ? crmPorNumero[n] : undefined, copiarItens)')));
t('CopiarOpOs.ts: sem os itens as respostas sobre o carro nem são lidas', () => assert.ok(op.includes('copiaAsRespostas(copiarItens)')));
t('CopiarOpOs.ts: o histórico da OP nova diz se os itens ficaram', () => assert.ok(op.includes('evento: frases?.nova ?? eventoDaCopia(lida.opl, copiarItens)')));
t('CopiarOpOs.ts: copiarOp aceita a escolha e payloadDaCopiaDaOp também', () => {
  assert.ok(/export async function copiarOp\(\{[^\n]*copiarItens[^\n]*\}: \{[^\n]*copiarItens\?: boolean/.test(op), 'copiarOp sem o parâmetro copiarItens');
  assert.ok(/export function payloadDaCopiaDaOp\([^\n]*copiarItens\?: boolean\)/.test(op), 'payloadDaCopiaDaOp sem o parâmetro copiarItens');
});
const modal = fonte('CopiarOpModal.tsx');
t('CopiarOpModal.tsx: a escolha é mandada à cópia', () => assert.ok(modal.includes('crmPorNumero, copiarItens })')));
t('CopiarOpModal.tsx: só pergunta quando a OP tem itens', () => { assert.ok(modal.includes('const perguntaDosItens = itensVendidos > 0;')); assert.ok(modal.includes('{perguntaDosItens && (')); });
t('CopiarOpModal.tsx: não há resposta de partida (nula) e o botão de criar espera a escolha', () => {
  assert.ok(modal.includes("useState<'sim' | 'nao' | null>(null)"));
  assert.ok(modal.includes('const itensEscolhidos = !perguntaDosItens || escolhaItens !== null;'));
  assert.ok(/const pronto = [^\n]*&& itensEscolhidos;/.test(modal));
});
t('CopiarOpModal.tsx: o texto do que a cópia leva vem das funções da regra, não de listas fixas', () => {
  assert.ok(modal.includes('levaDaOp(!semOsItens)') && modal.includes('naoLevaDaOp(!semOsItens)'));
  assert.ok(!modal.includes('LEVA_DA_OP') && !modal.includes('NAO_LEVA_DA_OP'));
});
t('CopiarOpModal.tsx: depois de criar sem os itens, avisa que falta lançá-los', () => assert.ok(/if \(semOsItens\) mostrarAviso\([^\n]*SEM os itens vendidos/.test(modal)));

console.log(`${ok} conferências passaram` + (process.exitCode ? ' (e houve falhas acima)' : ''));
