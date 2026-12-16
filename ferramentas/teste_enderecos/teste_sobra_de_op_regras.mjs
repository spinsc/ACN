// Regras da sobra de OP cancelada ou devolvida (SobraDeOp.ts, 5.11, 16/12/2026). Sem banco e sem navegador: node ferramentas/teste_enderecos/teste_sobra_de_op_regras.mjs
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('./resolver_ts.mjs', import.meta.url);
import { fileURLToPath, pathToFileURL } from 'node:url';
const alvo = process.env.MODULO_SOBRA || fileURLToPath(new URL('../../src/SobraDeOp.ts', import.meta.url));
const { lerSobras, situacaoDaSobra, podeFicarGuardado, resumoDaSobra, camposIniciais, montarDevolucao, perguntaDaDevolucao, perguntaSemDevolver } = await import(pathToFileURL(alvo).href);

let n = 0;
const t = (nome, fn) => { try { fn(); n++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const op = (extra = {}) => ({ opl_id: 'o1', opl: 'A100.2612', cliente: 'ZZ', status: 'Cancelado', excluida: false, itens: [
  { item_id: 'a', codigo: '1', nome: 'CABO', unidade: 'M', quantidade: 2.5 }, { item_id: 'b', codigo: '2', nome: 'LUVA', unidade: 'PAR', quantidade: 1000 }], ...extra });

t('resposta certa é lida, com a quantidade como número', () => {
  const r = lerSobras({ ok: true, ops: [{ ...op(), itens: [{ item_id: 'a', quantidade: '2.5' }] }] });
  assert.equal(r.erro, '');
  assert.equal(r.ops[0].itens[0].quantidade, 2.5);
});
t('resposta errada é erro, nunca "nenhuma sobra"', () => {
  for (const x of [null, [], {}, { ok: true }, { ok: true, ops: 'x' }, { ok: false, ops: [] }, { ok: true, ops: [{ opl_id: 'o1' }] }, { ok: true, ops: [{ itens: [] }] }]) {
    assert.match(lerSobras(x).erro, /não respondeu o que era esperado/, JSON.stringify(x));
  }
  assert.equal(lerSobras({ erro: 'Sua sessão expirou.' }).erro, 'Sua sessão expirou.');
});
t('nome da situação e quem pode ficar guardado', () => {
  assert.equal(situacaoDaSobra({ status: 'Cancelado', excluida: false }), 'Cancelada');
  assert.equal(situacaoDaSobra({ status: 'Cancelado', excluida: true }), 'Excluída');
  assert.equal(situacaoDaSobra({ status: 'Devolvida PCP' }), 'Devolvida ao PCP');
  assert.equal(situacaoDaSobra({ status: 'Devolvida Comercial' }), 'Devolvida ao Comercial');
  assert.equal(podeFicarGuardado({ status: 'Cancelado' }), false);
  assert.equal(podeFicarGuardado({ status: 'Devolvida PCP' }), true);
  assert.equal(podeFicarGuardado({ status: 'Devolvida Comercial' }), true);
});
t('resumo e o que já vem escrito (tudo o que está baixado, com vírgula)', () => {
  assert.equal(resumoDaSobra(op()), '2,5 M CABO · 1.000 PAR LUVA');
  assert.deepEqual(camposIniciais(op()), { a: '2,5', b: '1000' });
});
t('devolver o que já vem escrito leva tudo', () => {
  const d = montarDevolucao(op(), camposIniciais(op()));
  assert.equal(d.erro, '');
  assert.deepEqual(d.linhas, [{ item_id: 'a', quantidade: 2.5 }, { item_id: 'b', quantidade: 1000 }]);
});
t('o zero fica de fora da lista', () => {
  assert.deepEqual(montarDevolucao(op(), { a: '0', b: '3' }).linhas, [{ item_id: 'b', quantidade: 3 }]);
});
t('campo vazio não vale zero', () => {
  assert.match(montarDevolucao(op(), { a: '', b: '3' }).erro, /quanto voltou de CABO/);
  assert.match(montarDevolucao(op(), { b: '3' }).erro, /quanto voltou de CABO/);
});
t('o que não é número e o que é mais que o baixado são recusados', () => {
  assert.match(montarDevolucao(op(), { a: 'dois', b: '3' }).erro, /CABO não é um número/);
  assert.match(montarDevolucao(op(), { a: '-1', b: '3' }).erro, /não é um número/);
  assert.match(montarDevolucao(op(), { a: '2,6', b: '3' }).erro, /só há 2,5 M baixado/);
  assert.equal(montarDevolucao(op(), { a: '2,5', b: '1.000' }).erro, '');
  assert.equal(montarDevolucao(op(), { a: '2,5', b: '1.000' }).linhas[1].quantidade, 1000);
});
t('tudo zero não é devolução: manda usar o outro botão', () => {
  const c = montarDevolucao(op(), { a: '0', b: '0' });
  assert.equal(c.linhas.length, 0);
  assert.match(c.erro, /"Nada voltou"/);
  assert.match(montarDevolucao(op({ status: 'Devolvida PCP' }), { a: '0', b: '0' }).erro, /"Fica guardado com a OP"/);
});
t('a pergunta diz o que entra e o que acontece com o resto', () => {
  const tudo = perguntaDaDevolucao(op(), [{ item_id: 'a', quantidade: 2.5 }, { item_id: 'b', quantidade: 1000 }]);
  assert.match(tudo, /OP A100\.2612/);
  assert.match(tudo, /2,5 M CABO\n1\.000 PAR LUVA/);
  assert.doesNotMatch(tudo, /não voltou/);
  assert.match(perguntaDaDevolucao(op(), [{ item_id: 'a', quantidade: 1 }]), /não voltou fica como usado/);
  assert.doesNotMatch(perguntaDaDevolucao(op(), [{ item_id: 'a', quantidade: 1 }]), /LUVA/);
  assert.match(perguntaDaDevolucao(op({ status: 'Devolvida PCP' }), [{ item_id: 'a', quantidade: 1 }]), /continua guardado com a OP/);
});
t('a pergunta de quem não devolve nada', () => {
  assert.match(perguntaSemDevolver(op()), /voltou à prateleira: ele fica como usado/);
  assert.match(perguntaSemDevolver(op({ status: 'Devolvida Comercial' })), /fica guardado com ela/);
});

console.log(`${n} grupos certos` + (process.exitCode ? ' (houve falhas)' : ''));
