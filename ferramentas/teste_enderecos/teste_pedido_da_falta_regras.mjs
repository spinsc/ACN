// O pedido de compra da falta de material de uma OP (Onda 2 do Almoxarifado, item 2.3, 15/12/2026): o que o pedido leva (OP, prazo, prioridade "OP parada"), como a prioridade é lida e o texto do
// "aguardando PC-…, previsão". Sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_pedido_da_falta_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const P = await import(pathToFileURL(process.env.MODULO_PEDIDO_FALTA || (RAIZ + '/PedidoDaFaltaDaOp.ts')).href);   // MODULO_PEDIDO_FALTA: a cópia com defeito que o plantador confere

let certas = 0;
const confere = (nome, fn) => { try { fn(); certas++; console.log('  ok', nome); } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const HOJE = '2026-12-15';
const OP = { opl: 'A9841.2612', cliente_nome: 'ZZCLIENTE', data_prevista_entrega: '2026-12-30' };
const ITEM = { nome: 'ZZ CONECTOR', codigo: '9002' };
const ped = (extra) => ({ id: 'p1', numero_pedido: 'PC-00123', status_compra: 'Comprado', opl: 'A9841.2612', data_prevista_recebimento: '2026-12-20', itens: [{ nome: 'ZZ CONECTOR', quantidade: 6 }], ...extra });

confere('a prioridade é a quarta, acima da Alta', () => {
  assert.equal(P.PRIORIDADE_OP_PARADA, 'OP parada');
  assert.deepEqual([...P.PRIORIDADES_DO_PEDIDO], ['Alta', 'Média', 'Baixa', 'OP parada']);
});
confere('a prioridade é lida da linha das observações, as quatro', () => {
  for (const v of ['Alta', 'Média', 'Baixa', 'OP parada']) assert.equal(P.prioridadeDoPedido(`Prioridade: ${v}\noutra linha`), v, v);
  assert.equal(P.prioridadeDoPedido('texto antes\nPrioridade: OP parada'), 'OP parada');
  assert.equal(P.prioridadeDoPedido('Prioridade:   Alta'), 'Alta');
});
confere('sem a linha, ou com valor desconhecido, não há prioridade', () => {
  assert.equal(P.prioridadeDoPedido(''), ''); assert.equal(P.prioridadeDoPedido(null), ''); assert.equal(P.prioridadeDoPedido(undefined), '');
  assert.equal(P.prioridadeDoPedido('Prioridade: Urgentíssima'), '');
  assert.equal(P.prioridadeDoPedido('A Prioridade: Alta não está no começo da linha'), '');
});
confere('as observações sem a linha da prioridade', () => {
  assert.equal(P.observacoesSemPrioridade('Prioridade: OP parada\nPrimeira\nSegunda'), 'Primeira\nSegunda');
  assert.equal(P.observacoesSemPrioridade('Só isto'), 'Só isto'); assert.equal(P.observacoesSemPrioridade(null), '');
});
confere('o dia do prazo: coluna date ou ISO; dia inexistente ou texto qualquer vira nulo', () => {
  assert.equal(P.diaDoPrazo('2026-12-30'), '2026-12-30'); assert.equal(P.diaDoPrazo('2026-12-30T03:00:00+00:00'), '2026-12-30');
  assert.equal(P.diaDoPrazo('2026-02-30'), null); assert.equal(P.diaDoPrazo('2026-13-01'), null); assert.equal(P.diaDoPrazo('2026-00-10'), null); assert.equal(P.diaDoPrazo('2026-12-00'), null); assert.equal(P.diaDoPrazo('amanhã'), null); assert.equal(P.diaDoPrazo(null), null); assert.equal(P.diaDoPrazo(''), null);
});
confere('o pedido leva a OP, o prazo da OP e a prioridade "OP parada"', () => {
  const d = P.dadosDaRequisicaoDaFalta({ op: OP, item: ITEM });
  assert.equal(d.opl, 'A9841.2612'); assert.equal(d.prazo, '2026-12-30'); assert.equal(d.prioridade, 'OP parada');
  assert.equal(d.titulo, 'Falta para a OP A9841.2612 — ZZ CONECTOR');
});
confere('"OP parada" só com carro (chegou ou previsto) ou prazo (PCP 5.2, D11)', () => {
  assert.equal(P.temCarroOuPrazo({ data_prevista_entrega: '2026-12-30' }), true);
  assert.equal(P.temCarroOuPrazo({ veiculo_chegou_em: '2026-12-10T11:00:00+00:00' }), true);
  assert.equal(P.temCarroOuPrazo({ data_chegada_veiculo: '2026-12-22' }), true);
  assert.equal(P.temCarroOuPrazo({ data_prevista_entrega: null, veiculo_chegou_em: '', data_chegada_veiculo: null }), false);
  assert.equal(P.temCarroOuPrazo({ data_chegada_veiculo: '2026-02-30' }), false); assert.equal(P.temCarroOuPrazo(null), false);
  for (const op of [{ opl: 'A1.2612', veiculo_chegou_em: '2026-12-10T11:00:00+00:00' }, { opl: 'A1.2612', data_chegada_veiculo: '2026-12-22' }])
    assert.equal(P.dadosDaRequisicaoDaFalta({ op, item: ITEM }).prioridade, 'OP parada');
  const semNada = P.dadosDaRequisicaoDaFalta({ op: { opl: 'A1.2612' }, item: ITEM });
  assert.equal(semNada.prioridade, ''); assert.equal(semNada.opl, 'A1.2612'); assert.equal(semNada.titulo, 'Falta para a OP A1.2612 — ZZ CONECTOR');
  assert.match(semNada.observacoes, /ainda não tem carro nem prazo, por isso o pedido vai sem a prioridade "OP parada"/);
});
confere('a observação diz que foi automático, qual OP e cliente, a prioridade e o prazo', () => {
  const o = P.dadosDaRequisicaoDaFalta({ op: OP, item: ITEM }).observacoes;
  assert.match(o, /aberta automaticamente pelo controle de estoque — ninguém digitou/);
  assert.match(o, /falta para a OP A9841\.2612 \(ZZCLIENTE\)/); assert.match(o, /a OP tem carro ou prazo, por isso a prioridade é "OP parada"/); assert.match(o, /dia da entrega da OP \(30\/12\/2026\)/);
});
confere('OP sem data de entrega: pedido sem prazo, e a observação diz', () => {
  const d = P.dadosDaRequisicaoDaFalta({ op: { opl: 'A1.2612', data_prevista_entrega: null }, item: ITEM });
  assert.equal(d.prazo, null); assert.match(d.observacoes, /ainda não tem data de entrega/); assert.doesNotMatch(d.observacoes, /\(\)/);
});
confere('a observação não traz parênteses vazios quando não há cliente', () => {
  assert.doesNotMatch(P.dadosDaRequisicaoDaFalta({ op: { opl: 'A1.2612' }, item: ITEM }).observacoes, /OP A1\.2612 \(/);
});
confere('é pedido de falta de OP só quando liga a um item de estoque e leva a OP', () => {
  assert.equal(P.ehPedidoDeFaltaDeOp({ vinculo_tipo: 'estoque', opl: 'A1.2612' }), true);
  assert.equal(P.ehPedidoDeFaltaDeOp({ vinculo_tipo: 'estoque', opl: null }), false);       // reposição da prateleira
  assert.equal(P.ehPedidoDeFaltaDeOp({ vinculo_tipo: 'estoque', opl: '  ' }), false);
  assert.equal(P.ehPedidoDeFaltaDeOp({ vinculo_tipo: 'op', opl: 'A1.2612' }), false);       // pedido digitado pela OP
  assert.equal(P.ehPedidoDeFaltaDeOp(null), false);
});
confere('os pedidos encerrados não contam', () => {
  assert.deepEqual([...P.COMPRA_ENCERRADA], ['Recebido', 'Concluído', 'Descartada']);
  for (const s of ['Recebido', 'Concluído', 'Descartada']) assert.deepEqual(P.aguardandoDaOp([ped({ status_compra: s })], 'A9841.2612', HOJE), [], s);
});
confere('a OP espera o pedido comprado, com a previsão de chegada', () => {
  const [a] = P.aguardandoDaOp([ped()], 'A9841.2612', HOJE);
  assert.deepEqual(a, { id: 'p1', numero: 'PC-00123', status: 'Comprado', comprado: true, previsao: '2026-12-20', atrasado: false, itens: 'ZZ CONECTOR (6)' });
});
confere('pedido ainda em cotação ou aprovação: sem previsão ("em compra"), mesmo que a coluna tenha data', () => {
  for (const s of ['Pendente', 'Em Andamento', 'Aguardando Aprovação', 'Aprovado', 'Devolvida']) {
    const [a] = P.aguardandoDaOp([ped({ status_compra: s })], 'A9841.2612', HOJE);
    assert.equal(a.previsao, null, s); assert.equal(a.comprado, false, s);
  }
});
confere('só entram os pedidos desta OP', () => {
  assert.deepEqual(P.aguardandoDaOp([ped({ opl: 'A0000.2612' }), ped({ id: 'p2', numero_pedido: 'PC-9' })], 'A9841.2612', HOJE).map(a => a.numero), ['PC-9']);
  assert.deepEqual(P.aguardandoDaOp([ped()], '', HOJE), []); assert.deepEqual(P.aguardandoDaOp([ped()], null, HOJE), []);
  assert.deepEqual(P.aguardandoDaOp([ped({ opl: null })], 'A9841.2612', HOJE), []);
});
confere('a previsão que já passou, com o pedido ainda aberto, é atraso; hoje não é', () => {
  assert.equal(P.aguardandoDaOp([ped({ data_prevista_recebimento: '2026-12-14' })], 'A9841.2612', HOJE)[0].atrasado, true);
  assert.equal(P.aguardandoDaOp([ped({ data_prevista_recebimento: '2026-12-15' })], 'A9841.2612', HOJE)[0].atrasado, false);
});
confere('os pedidos saem em ordem de número', () => {
  assert.deepEqual(P.aguardandoDaOp([ped({ id: 'b', numero_pedido: 'PC-00200' }), ped({ id: 'a', numero_pedido: 'PC-00100' })], 'A9841.2612', HOJE).map(a => a.numero), ['PC-00100', 'PC-00200']);
});
confere('o selo de um pedido: número e previsão, ou "em compra"', () => {
  assert.equal(P.textoDoAguardando(P.aguardandoDaOp([ped()], 'A9841.2612', HOJE)).texto, 'Aguardando PC-00123 · prev. 20/12');
  assert.equal(P.textoDoAguardando(P.aguardandoDaOp([ped({ status_compra: 'Pendente' })], 'A9841.2612', HOJE)).texto, 'Aguardando PC-00123 · em compra');
  assert.equal(P.textoDoAguardando([]), null);
});
confere('o selo de vários pedidos: a contagem; com algum ainda em compra não promete data; com todos comprados diz a última chegada', () => {
  const mistos = P.aguardandoDaOp([ped(), ped({ id: 'p2', numero_pedido: 'PC-00124', data_prevista_recebimento: '2026-12-22' }), ped({ id: 'p3', numero_pedido: 'PC-00125', status_compra: 'Pendente' })], 'A9841.2612', HOJE);
  assert.equal(P.textoDoAguardando(mistos).texto, 'Aguardando 3 pedidos · 1 ainda em compra');
  const todosEmCompra = P.aguardandoDaOp([ped({ status_compra: 'Pendente' }), ped({ id: 'p2', numero_pedido: 'PC-2', status_compra: 'Pendente' })], 'A9841.2612', HOJE);
  assert.equal(P.textoDoAguardando(todosEmCompra).texto, 'Aguardando 2 pedidos · em compra');
  const todosComprados = P.aguardandoDaOp([ped(), ped({ id: 'p2', numero_pedido: 'PC-00124', data_prevista_recebimento: '2026-12-22' })], 'A9841.2612', HOJE);
  assert.equal(P.textoDoAguardando(todosComprados).texto, 'Aguardando 2 pedidos · o último chega 22/12');
  // o último que chega é o de data MAIS DISTANTE, qualquer que seja a ordem dos pedidos
  const invertidos = P.aguardandoDaOp([ped({ data_prevista_recebimento: '2026-12-22' }), ped({ id: 'p2', numero_pedido: 'PC-00124', data_prevista_recebimento: '2026-12-18' })], 'A9841.2612', HOJE);
  assert.equal(P.textoDoAguardando(invertidos).texto, 'Aguardando 2 pedidos · o último chega 22/12');
});
confere('previsão que passou: o selo começa com "Atrasado:" e marca atraso (um ou vários pedidos)', () => {
  const t = P.textoDoAguardando(P.aguardandoDaOp([ped({ data_prevista_recebimento: '2026-12-10' })], 'A9841.2612', HOJE));
  assert.equal(t.atrasado, true); assert.equal(t.texto, 'Atrasado: PC-00123 · prev. 10/12'); assert.match(t.title, /a previsão passou/);
  const v = P.textoDoAguardando(P.aguardandoDaOp([ped({ data_prevista_recebimento: '2026-12-10' }), ped({ id: 'p2', numero_pedido: 'PC-00124', data_prevista_recebimento: '2026-12-22' })], 'A9841.2612', HOJE));
  assert.equal(v.atrasado, true); assert.equal(v.texto, 'Atrasado: 2 pedidos · o último chega 22/12');
  assert.equal(P.textoDoAguardando(P.aguardandoDaOp([ped()], 'A9841.2612', HOJE)).atrasado, false);
});
confere('o detalhe lista cada pedido com o item, a situação e a chegada', () => {
  const t = P.textoDoAguardando(P.aguardandoDaOp([ped(), ped({ id: 'p2', numero_pedido: 'PC-00124', status_compra: 'Aprovado', itens: [{ nome: 'ZZ CABO', quantidade: 2 }] }), ped({ id: 'p3', numero_pedido: 'PC-00125', data_prevista_recebimento: null })], 'A9841.2612', HOJE));
  assert.match(t.title, /Material desta OP já pedido ao Compras/);
  assert.match(t.title, /PC-00123: ZZ CONECTOR \(6\) — chega 20\/12\/2026/);
  assert.match(t.title, /PC-00124: ZZ CABO \(2\) — ainda em compra \(Aprovado\)/);
  assert.match(t.title, /PC-00125: ZZ CONECTOR \(6\) — comprado, sem data de chegada/);
});
console.log(`\n${certas} conferências certas, 0 falha(s)`);
