// PCP 3.3 (D10, 16/12/2026): quem da Engenharia é avisado, os textos e o resumo do pedido de desenvolvimento na triagem. Sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_pedido_dev_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const R = await import(pathToFileURL(process.env.MODULO_PEDIDO_DEV || (RAIZ + '/PedidoDevRegras.ts')).href);   // MODULO_PEDIDO_DEV: a cópia com defeito que o plantador confere

let certas = 0, falhas = 0;
const confere = (nome, fn) => { try { fn(); certas++; console.log('  ok', nome); } catch (e) { falhas++; console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const u = (id, extra) => ({ id, nome: 'Nome ' + id, ativo: true, perfil: 'Vendedor', abas_permitidas: [], ...extra });

confere('a Engenharia é o perfil; desativado e conta de teste ficam de fora; em ordem de nome', () => {
  const p = R.pessoasDaEngenharia([u('2', { perfil: 'Engenharia', nome: 'Zeca' }), u('1', { perfil: 'Engenharia', nome: 'Ana' }), u('3', { perfil: 'Engenharia', ativo: false }), u('4', { perfil: 'Engenharia', nome: 'ZZTESTE (x)' }),
    u('5', { abas_permitidas: ['engenharia'] })]);
  assert.deepEqual(p, [{ id: '1', nome: 'Ana' }, { id: '2', nome: 'Zeca' }]);
});
confere('sem ninguém no perfil, vale quem tem a aba, fora o Admin', () => {
  const p = R.pessoasDaEngenharia([u('1', { abas_permitidas: ['engenharia'] }), u('2', { perfil: 'Admin', abas_permitidas: ['engenharia'] }), u('3', { abas_permitidas: ['pcp'] }), u('4', { abas_permitidas: null })]);
  assert.deepEqual(p.map(x => x.id), ['1']);
});
confere('o texto do pedido leva OP, quantos itens, "preciso para" e a prioridade', () => {
  assert.equal(R.textoDoPedidoDeDesenvolvimento({ opl: 'A1.2612', itens: 2, precisoPara: '2026-12-30', prioridade: 'OP parada', resumo: '• a\n• b' }), 'PCP pediu desenvolvimento para a OP A1.2612 (2 itens), preciso para 30/12/2026 — OP parada.\n• a\n• b');
  assert.equal(R.textoDoPedidoDeDesenvolvimento({ opl: 'A1.2612', itens: 1, resumo: '• a' }), 'PCP pediu desenvolvimento para a OP A1.2612 (1 item).\n• a');
});
confere('o texto da entrega diz quanto falta, e no último que o PCP pode liberar', () => {
  assert.equal(R.textoDaEntregaDoItem({ opl: 'A1', item: 'suporte', entregues: 1, total: 2 }), 'Engenharia entregou "suporte" do pedido de desenvolvimento da OP A1 (1 de 2).');
  assert.match(R.textoDaEntregaDoItem({ opl: 'A1', item: 'suporte', entregues: 2, total: 2 }), /\(2 de 2\)\. Todos os itens entregues: o PCP pode liberar a pendência\.$/);
});

const P = (id, extra) => ({ id, opl_id: 'op1', opl_ids: ['op1'], preciso_para: null, previsao_entrega: null, prioridade: null, ...extra });
const I = (p, situacao, d = 'suporte') => ({ desenvolvimento_id: p, situacao, descricao: d });

confere('sem pedido da OP, ou só com itens cancelados, não há linha', () => {
  assert.equal(R.resumoDoDesenvolvimento([P('a', { opl_id: 'x', opl_ids: [] })], [I('a', 'pendente')], 'op1', '2026-12-16'), null);
  assert.equal(R.resumoDoDesenvolvimento([P('a')], [I('a', 'cancelado')], 'op1', '2026-12-16'), null);
});
confere('conta entregues de quantos, sem os cancelados, e a unidade do lote também vê', () => {
  const r = R.resumoDoDesenvolvimento([P('a', { opl_id: 'op0', opl_ids: ['op0', 'op1'] })], [I('a', 'entregue'), I('a', 'em_andamento', 'chicote'), I('a', 'cancelado'), I('b', 'pendente')], 'op1', '2026-12-16');
  assert.equal(r.texto, 'Desenv.: 1 de 2'); assert.equal(r.atrasado, false);
  assert.match(r.title, /• suporte: entregue\n• chicote: em andamento/); assert.match(r.title, /Sem data de "preciso para"/); assert.match(r.title, /ainda não deu previsão/);
});
confere('a previsão da Engenharia aparece; depois do "preciso para" é atraso', () => {
  const r = R.resumoDoDesenvolvimento([P('a', { preciso_para: '2026-12-20', previsao_entrega: '2026-12-22' })], [I('a', 'pendente')], 'op1', '2026-12-16');
  assert.equal(r.texto, 'Desenv.: 0 de 1 · prev. 22/12'); assert.equal(r.atrasado, true); assert.match(r.title, /depois do que o PCP precisa/);
  assert.equal(R.resumoDoDesenvolvimento([P('a', { preciso_para: '2026-12-22', previsao_entrega: '2026-12-20' })], [I('a', 'pendente')], 'op1', '2026-12-16').atrasado, false);
});
confere('sem previsão, o "preciso para" aparece e vencido é atraso; tudo entregue nunca é atraso', () => {
  const r = R.resumoDoDesenvolvimento([P('a', { preciso_para: '2026-12-15' })], [I('a', 'pendente')], 'op1', '2026-12-16');
  assert.equal(r.texto, 'Desenv.: 0 de 1 · preciso 15/12'); assert.equal(r.atrasado, true);
  assert.equal(R.resumoDoDesenvolvimento([P('a', { preciso_para: '2026-12-16' })], [I('a', 'pendente')], 'op1', '2026-12-16').atrasado, false);   // vence hoje ainda não atrasou
  assert.equal(R.resumoDoDesenvolvimento([P('a', { preciso_para: '2026-12-01', previsao_entrega: '2026-12-05' })], [I('a', 'entregue')], 'op1', '2026-12-16').atrasado, false);
});
confere('dois pedidos da mesma OP: o "preciso para" mais cedo e a previsão mais tarde', () => {
  const r = R.resumoDoDesenvolvimento([P('a', { preciso_para: '2026-12-28', previsao_entrega: '2026-12-18' }), P('b', { preciso_para: '2026-12-21', previsao_entrega: '2026-12-23' })], [I('a', 'pendente'), I('b', 'pendente', 'peça')], 'op1', '2026-12-16');
  assert.equal(r.texto, 'Desenv.: 0 de 2 · prev. 23/12'); assert.match(r.title, /Preciso para 21\/12\/2026/); assert.equal(r.atrasado, true);
});

console.log(`${certas} conferências certas, ${falhas} falha(s)`);
