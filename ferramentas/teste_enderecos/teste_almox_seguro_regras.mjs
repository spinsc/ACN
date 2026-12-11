// As regras puras da Onda 0 do Almoxarifado (src/AlmoxarifadoSeguro.ts, plano de 11/12/2026): uma ação por vez, a OP que mudou, a baixa que falhou, o digitado que não se perde,
// o lote que para no meio e o frete que não abriu. Sem abrir o sistema nem o banco.
// Rodar: node ferramentas/teste_enderecos/teste_almox_seguro_regras.mjs   (o Node lê o .ts direto; `resolver_ts.mjs` acha os vizinhos sem a extensão)
// MODULO_ALMOX: um .ts no lugar do de verdade (é assim que plantar_defeitos_almox_seguro.mjs prova que este teste pega cada defeito).
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const S = await import(pathToFileURL(process.env.MODULO_ALMOX || (RAIZ + '/AlmoxarifadoSeguro.ts')).href);

let ok = 0;
const ts = [];
const t = (nome, fn) => { ts.push([nome, fn]); };
const esperar = (ms) => new Promise(r => setTimeout(r, ms));

// ── 0.1 uma ação por vez ──
t('o segundo clique, com o primeiro ainda em curso, não roda e devolve undefined', async () => {
  const trava = S.criarTrava(); let corridas = 0;
  const lenta = () => S.rodarUmaVez(trava, 'kit', async () => { corridas++; await esperar(20); return 'gravou'; });
  const [a, b, c] = await Promise.all([lenta(), lenta(), lenta()]);
  assert.equal(corridas, 1, 'a ação rodou uma vez só');
  assert.equal(a, 'gravou'); assert.equal(b, undefined); assert.equal(c, undefined);
});
t('a trava se solta quando a ação termina: dá para repetir depois', async () => {
  const trava = S.criarTrava(); let corridas = 0;
  await S.rodarUmaVez(trava, 'kit', async () => { corridas++; });
  await S.rodarUmaVez(trava, 'kit', async () => { corridas++; });
  assert.equal(corridas, 2); assert.equal(trava.size, 0);
});
t('a trava se solta também quando a ação FALHA (senão o botão ficava morto até recarregar a página)', async () => {
  const trava = S.criarTrava();
  await assert.rejects(() => S.rodarUmaVez(trava, 'kit', async () => { throw new Error('banco fora'); }), /banco fora/);
  assert.equal(trava.size, 0);
  assert.equal(await S.rodarUmaVez(trava, 'kit', async () => 'de novo'), 'de novo');
});
t('ações diferentes seguem em paralelo (a trava é por ação)', async () => {
  const trava = S.criarTrava(); const dentro = [];
  await Promise.all(['kit', 'falta', 'embalar'].map(k => S.rodarUmaVez(trava, k, async () => { dentro.push(k); await esperar(10); })));
  assert.deepEqual(dentro.sort(), ['embalar', 'falta', 'kit']);
});
t('o aviso de mudança leva a lista de ações em curso (é ele que desliga o botão): entra e sai', async () => {
  const trava = S.criarTrava(); const vistas = [];
  await S.rodarUmaVez(trava, 'kit', async () => { await esperar(5); }, l => vistas.push([...l]));
  assert.deepEqual(vistas, [['kit'], []]);
});
t('ação recusada não mexe no aviso (a tela não pisca)', async () => {
  const trava = S.criarTrava(); const vistas = [];
  const p1 = S.rodarUmaVez(trava, 'kit', async () => { await esperar(15); }, l => vistas.push([...l]));
  await S.rodarUmaVez(trava, 'kit', async () => {}, l => vistas.push(['recusada']));
  await p1;
  assert.equal(vistas.some(v => v[0] === 'recusada'), false);
});

// ── 0.2 a OP mudou ──
t('a frase da OP que mudou diz o número, que nada foi gravado e é vermelha (não foi possível)', () => {
  const f = S.FRASE_OP_MUDOU('A1234.2612');
  assert.match(f, /A1234\.2612/); assert.match(f, /Nada foi gravado/); assert.match(f, /Não foi possível/);
});
t('só confere a etapa quando a OP tem etapa lida (nunca barrar por falta de dado)', () => {
  assert.equal(S.deveConferirEtapa('Aguardando Almox'), true);
  for (const v of [null, undefined, '', '   ', 3, {}]) assert.equal(S.deveConferirEtapa(v), false, String(v));
});

// ── 0.6 a baixa falhou ──
t('baixa sem erro ou sem resposta não é falha', () => {
  for (const b of [null, undefined, {}, { erros: [] }, { erros: undefined }]) assert.equal(S.baixaFalhou(b), false, JSON.stringify(b));
  assert.equal(S.baixaFalhou({ erros: ['x'] }), true);
});
t('marca da baixa: só existe com falha, leva quando, quem e os erros como texto', () => {
  assert.equal(S.marcaDaBaixa({ erros: [] }, '2026-12-11T10:00:00Z', 'Maria'), null);
  const m = S.marcaDaBaixa({ erros: ['Cabo: sem saldo', 7] }, '2026-12-11T10:00:00Z', 'Maria');
  assert.deepEqual(m, { em: '2026-12-11T10:00:00Z', por: 'Maria', erros: ['Cabo: sem saldo', '7'] });
  assert.equal(S.marcaDaBaixa({ erros: ['x'] }, 'agora', undefined).por, null);
});
t('sem falha o que vai gravar fica EXATAMENTE como veio (mesmo objeto)', () => {
  const extra = { seriais_equipamentos: 'A', kit_conferencia: { linhas: [] } };
  assert.equal(S.comMarcaDaBaixa(extra, { erros: [] }, 'agora', 'Maria'), extra);
  assert.equal(S.comMarcaDaBaixa(extra, null, 'agora', 'Maria'), extra);
});
t('com falha a marca entra DENTRO da conferência, sem perder o resto e sem mexer no original', () => {
  const extra = { seriais_equipamentos: 'A', kit_conferencia: { linhas: [{ nome: 'Cabo' }], divergente: false } };
  const r = S.comMarcaDaBaixa(extra, { erros: ['Cabo: sem saldo'] }, 'agora', 'Maria');
  assert.deepEqual(r.kit_conferencia.baixa_pendente, { em: 'agora', por: 'Maria', erros: ['Cabo: sem saldo'] });
  assert.deepEqual(r.kit_conferencia.linhas, [{ nome: 'Cabo' }]); assert.equal(r.kit_conferencia.divergente, false);
  assert.equal(r.seriais_equipamentos, 'A');
  assert.equal(extra.kit_conferencia.baixa_pendente, undefined, 'o original não foi mexido');
});
t('com falha mas sem conferência para levar a marca, não inventa uma', () => {
  const extra = { seriais_equipamentos: 'A' };
  assert.equal(S.comMarcaDaBaixa(extra, { erros: ['x'] }, 'agora', 'Maria'), extra);
});
t('ler a marca da OP: só vale com erros em lista e não vazia (resposta estranha vira "sem marca")', () => {
  const op = (m) => ({ kit_conferencia: { linhas: [], baixa_pendente: m } });
  assert.deepEqual(S.baixaPendenteDaOp(op({ em: 'e', por: 'Ana', erros: ['a', 'b'] })), { em: 'e', por: 'Ana', erros: ['a', 'b'] });
  for (const ruim of [undefined, null, 'texto', 5, {}, { erros: [] }, { erros: 'x' }, { erros: {} }]) assert.equal(S.baixaPendenteDaOp(op(ruim)), null, JSON.stringify(ruim));
  for (const o of [null, undefined, {}, { kit_conferencia: null }, { kit_conferencia: 'x' }, 7]) assert.equal(S.baixaPendenteDaOp(o), null);
  assert.equal(S.baixaPendenteDaOp(op({ erros: ['a'] })).por, null);
});
t('tirar a marca deixa o resto da conferência', () => {
  const r = S.semMarcaDaBaixa({ linhas: [1], divergente: true, baixa_pendente: { erros: ['x'] } });
  assert.deepEqual(r, { linhas: [1], divergente: true });
  assert.deepEqual(S.semMarcaDaBaixa(null), {}); assert.deepEqual(S.semMarcaDaBaixa('x'), {});
});
t('o aviso vermelho da baixa diz a OP, o erro e o caminho (refazer a baixa); sem falha é vazio', () => {
  assert.equal(S.avisoDaBaixa({ erros: [] }, 'A1'), ''); assert.equal(S.avisoDaBaixa(null, 'A1'), '');
  const a = S.avisoDaBaixa({ erros: ['Cabo: sem saldo', 'Fita: erro'] }, 'A1234.2612');
  assert.match(a, /falha/); assert.match(a, /A1234\.2612/); assert.match(a, /Cabo: sem saldo · Fita: erro/); assert.match(a, /Refazer a baixa/); assert.match(a, /NÃO baixou/);
});
t('o texto da faixa junta os erros', () => { assert.equal(S.textoDaBaixaPendente({ em: '', por: null, erros: ['a', 'b'] }), 'a · b'); });

// ── 0.3 não perder o digitado ──
const linhas = () => [{ item_id: 'i1', nome: 'Cabo', separado: 0, seriais: '', obs: '' }, { item_id: 'i2', nome: 'Fita', separado: 2, seriais: 'SN1', obs: '' }];
t('o retrato é igual para a mesma conferência e muda com o que a pessoa mexe', () => {
  const base = S.retratoDaConferencia(linhas(), '');
  assert.equal(S.retratoDaConferencia(linhas(), ''), base);
  const a = linhas(); a[0].separado = 1; assert.notEqual(S.retratoDaConferencia(a, ''), base, 'separado');
  const b = linhas(); b[0].seriais = 'SN9'; assert.notEqual(S.retratoDaConferencia(b, ''), base, 'serial');
  const c = linhas(); c[1].obs = 'faltou'; assert.notEqual(S.retratoDaConferencia(c, ''), base, 'observação');
  assert.notEqual(S.retratoDaConferencia(linhas(), 'SN7'), base, 'outros seriais');
});
t('espaço sobrando e vazio nulo não contam como mexido', () => {
  const base = S.retratoDaConferencia(linhas(), '');
  const a = linhas(); a[1].seriais = '  SN1 '; a[0].obs = '   ';
  assert.equal(S.retratoDaConferencia(a, '  '), base);
  assert.equal(S.retratoDaConferencia(linhas(), null), base);
  assert.doesNotThrow(() => S.retratoDaConferencia(null, undefined));
});
t('o lote que para depois de 2 deixa as OPs e as linhas que faltam, na mesma ordem', () => {
  const r = S.restoDoLote(['SN1', 'SN2', 'SN3', 'SN4'], ['a', 'b', 'c', 'd'], 2);
  assert.deepEqual(r.linhas, ['SN3', 'SN4']); assert.deepEqual(r.irmaos, ['c', 'd']); assert.equal(r.texto, 'SN3\nSN4');
});
t('lote que não gravou nenhuma mantém tudo; que gravou todas não deixa nada; valor absurdo não quebra', () => {
  assert.deepEqual(S.restoDoLote(['x', 'y'], [1, 2], 0).irmaos, [1, 2]);
  assert.deepEqual(S.restoDoLote(['x', 'y'], [1, 2], 9).irmaos, []);
  assert.deepEqual(S.restoDoLote(['x', 'y'], [1, 2], -1).irmaos, [1, 2], 'negativo vale zero');
  assert.deepEqual(S.restoDoLote(['x', 'y'], [1, 2], Number.NaN).irmaos, [1, 2]);
  assert.equal(S.restoDoLote([], [1, 2], 1).texto, '', 'lote sem linhas coladas (OP mista do Almoxarifado)');
});
t('a frase do lote que parou diz onde, quantas fecharam e que o resto continua como estava', () => {
  const f = S.frasePararDoLote('A1.2612/03', 2, 'fecharam o kit');
  assert.match(f, /Não foi possível/); assert.match(f, /A1\.2612\/03/); assert.match(f, /2 unidade\(s\) fecharam o kit/); assert.match(f, /continuam como estavam/);
});

// ── 0.4 o frete que não abriu ──
const frete = (opId, extra = {}) => ({ opId, numeroOp: 'A' + opId, payload: {}, remessaId: null, numeroRemessa: null, motivo: 'sem conexão', ...extra });
t('o texto do frete por abrir diz que NÃO abriu, a OP, o motivo e (se há) a remessa', () => {
  const a = S.textoDoFretePorAbrir(frete('1'));
  assert.match(a, /NÃO foi aberto/); assert.match(a, /OP A1/); assert.match(a, /sem conexão/); assert.doesNotMatch(a, /remessa/);
  assert.match(S.textoDoFretePorAbrir(frete('1', { numeroRemessa: 3 })), /remessa 3/);
});
t('depois de uma tentativa que deu certo a OP sai da lista; as outras ficam', () => {
  const l = [frete('1'), frete('2')];
  assert.deepEqual(S.fretesQueSobram(l, '1', true).map(f => f.opId), ['2']);
});
t('depois de uma tentativa que falhou a OP continua, com o motivo novo, e só ela muda', () => {
  const l = [frete('1'), frete('2')];
  const r = S.fretesQueSobram(l, '1', false, 'timeout');
  assert.equal(r.length, 2); assert.equal(r[0].motivo, 'timeout'); assert.equal(r[1].motivo, 'sem conexão');
  assert.equal(S.fretesQueSobram(l, '1', false)[0].motivo, 'sem conexão', 'sem motivo novo mantém o anterior');
  assert.equal(l[0].motivo, 'sem conexão', 'a lista original não é mexida');
});

for (const [nome, fn] of ts) { try { await fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } }
console.log(`${ok} de ${ts.length} conferências passaram`);
