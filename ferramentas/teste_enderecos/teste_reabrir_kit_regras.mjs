// "Reabrir meu kit" (Onda 2 do Almoxarifado, item 2.6, 15/12/2026): quando se reabre, o que se grava e a lista. Sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_reabrir_kit_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const K = await import(pathToFileURL(process.env.MODULO_REABRIR || (RAIZ + '/ReabrirKit.ts')).href);   // MODULO_REABRIR: a cópia com defeito que o plantador confere

let certas = 0;
const confere = (nome, fn) => { try { fn(); certas++; console.log('  ok', nome); } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const AGORA = new Date('2026-12-15T15:00:00Z');
const op = (extra) => ({ status_geral: 'Aguardando Inicio Producao', status_almox: 'Kit OK', data_kiting: '2026-12-15T10:00:00Z', pausa_comercial_em: null, saida_conjunta_id: null, partes_adaptacao: null, excluida_em: null, ...extra });

confere('reabre o kit fechado enquanto o PCP e a Produção ainda não pegaram a OP', () => {
  assert.equal(K.motivoQueNaoReabre(op()), '');
  assert.equal(K.motivoQueNaoReabre(op({ status_geral: 'Kit OK - Aguardando PCP' })), '');
  assert.equal(K.motivoQueNaoReabre(op({ status_almox: 'Liberado com Pendencia' })), '');
});
confere('depois que a Produção pegou a OP não reabre', () => {
  for (const e of ['Em Producao', 'Aguardando CQ', 'Aguardando Liberacao Comercial', 'Faturado', 'Cancelado', 'Aguardando Almox', 'Em Espera PCP', 'Aguardando Embalagem'])
    assert.match(K.motivoQueNaoReabre(op({ status_geral: e })), /já passou da etapa/, e);
});
confere('só o kit fechado reabre', () => {
  for (const s of [null, undefined, 'Falta de Material', 'Pendente'])
    assert.match(K.motivoQueNaoReabre(op({ status_almox: s })), /não está fechado/, String(s));
});
confere('OP pausada, em saída conjunta, mista ou excluída não reabre por aqui', () => {
  assert.match(K.motivoQueNaoReabre(op({ pausa_comercial_em: '2026-12-14T10:00:00Z' })), /pausada/);
  assert.match(K.motivoQueNaoReabre(op({ saida_conjunta_id: 'g1' })), /saída conjunta/);
  assert.match(K.motivoQueNaoReabre(op({ partes_adaptacao: { kit: { Telecom: { concluida_em: 'x' } }, instalacao: {} } })), /mista/);
  assert.match(K.motivoQueNaoReabre(op({ excluida_em: '2026-12-14T10:00:00Z' })), /excluída/);
  assert.equal(K.motivoQueNaoReabre(op({ partes_adaptacao: { kit: {}, instalacao: {} } })), '');   // fases vazias não são OP mista
  assert.match(K.motivoQueNaoReabre(null), /Não achei/);
});
confere('o motivo precisa de 5 letras', () => {
  assert.match(K.erroDoMotivoDaReabertura(''), /motivo/); assert.match(K.erroDoMotivoDaReabertura('  ab  '), /motivo/); assert.match(K.erroDoMotivoDaReabertura(null), /motivo/);
  assert.equal(K.erroDoMotivoDaReabertura(' serial trocado '), '');
});
confere('o que se grava: volta à fila, kit aberto, observação com quem e por quê', () => {
  const p = K.patchDaReabertura({ nome: 'ZZ FULANO', motivo: '  serial trocado na unidade 2 ', agora: '2026-12-15T15:00:00Z' });
  assert.deepEqual(p, { status_geral: 'Aguardando Almox', status_almox: null, obs_almox: 'Kit reaberto por ZZ FULANO: serial trocado na unidade 2', data_kiting: '2026-12-15T15:00:00Z' });
});
confere('o texto do histórico diz a etapa em que a OP estava', () => {
  assert.equal(K.textoDaReabertura({ nome: 'ZZ FULANO', motivo: ' x erro ', etapaAntes: 'Aguardando Inicio Producao' }), 'Kit reaberto pelo Almoxarifado (ZZ FULANO), que estava em "Aguardando Inicio Producao". Motivo: x erro');
  assert.equal(K.rotuloDaEtapa('Kit OK - Aguardando PCP'), 'esperando o PCP liberar'); assert.equal(K.rotuloDaEtapa('Aguardando Inicio Producao'), 'esperando a Produção começar');
});
confere('há quantos dias o kit fechou', () => {
  assert.equal(K.diasDesdeOFechamento(op({ data_kiting: '2026-12-15T10:00:00Z' }), AGORA), 0);
  assert.equal(K.diasDesdeOFechamento(op({ data_kiting: '2026-12-12T10:00:00Z' }), AGORA), 3);
  assert.equal(K.diasDesdeOFechamento(op({ data_kiting: null }), AGORA), null); assert.equal(K.diasDesdeOFechamento(op({ data_kiting: 'x' }), AGORA), null);
  assert.equal(K.diasDesdeOFechamento(op({ data_kiting: '2026-12-16T10:00:00Z' }), AGORA), 0);   // relógio adiantado não dá número negativo
});
confere('a lista: só o que reabre, os últimos 7 dias, do mais novo para o mais antigo', () => {
  const lista = [
    op({ id: 'a', data_kiting: '2026-12-10T10:00:00Z' }),                 // 5 dias
    op({ id: 'b', data_kiting: '2026-12-15T09:00:00Z' }),                 // hoje
    op({ id: 'c', data_kiting: '2026-12-01T10:00:00Z' }),                 // 14 dias: fora
    op({ id: 'd', data_kiting: null }),                                    // sem data: só em "todos"
    op({ id: 'e', data_kiting: '2026-12-14T10:00:00Z', status_geral: 'Em Producao' }),   // não reabre
    op({ id: 'f', data_kiting: '2026-12-13T10:00:00Z', pausa_comercial_em: 'x' }),      // pausada
  ];
  assert.deepEqual(K.kitsReabriveis(lista, { agora: AGORA }).map(o => o.id), ['b', 'a']);
  assert.deepEqual(K.kitsReabriveis(lista, { dias: null, agora: AGORA }).map(o => o.id), ['b', 'a', 'c', 'd']);
  assert.deepEqual(K.kitsReabriveis(lista, { dias: 1, agora: AGORA }).map(o => o.id), ['b']);
  assert.deepEqual(K.kitsReabriveis([], { agora: AGORA }), []);
  assert.equal(K.DIAS_DOS_KITS_FECHADOS, 7);
});
console.log(`\n${certas} conferências certas, 0 falha(s)`);
