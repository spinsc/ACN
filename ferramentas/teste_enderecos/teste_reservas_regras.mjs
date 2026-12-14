// Reservas que fecham e "pendência sanada" (Almoxarifado 5.6, 14/12/2026): as regras puras. Sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_reservas_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const P = await import(pathToFileURL(RAIZ + '/PendenciaSanadaPeloPcp.ts').href);
const R = await import(pathToFileURL(RAIZ + '/ReservasAbertas.ts').href);

let certas = 0;
const confere = (nome, fn) => { fn(); certas++; console.log('  ok', nome); };
const agora = new Date(2026, 11, 14, 9, 5);

confere('o aviso diz quem, quando e o que faltava', () => assert.equal(P.obsAoAvisar(' FALTA CABO ', 'ZZ', agora), 'PCP: pendência sanada (ZZ, 14/12 09:05). Falta o Almoxarifado fechar o kit. Faltava: FALTA CABO'));
confere('avisar de novo não empilha o texto', () => assert.ok(!P.obsAoAvisar(P.obsAoAvisar('X', 'A', agora), 'B', agora).includes('Faltava')));
confere('só conta como avisado enquanto a pendência está aberta', () => {
  const obs = P.obsAoAvisar(null, 'ZZ', agora);
  assert.ok(P.foiAvisado({ status_almox: 'Falta de Material', obs_almox: obs }));
  assert.ok(P.foiAvisado({ status_almox: 'Liberado com Pendencia', obs_almox: obs }));
  assert.ok(!P.foiAvisado({ status_almox: 'Kit OK', obs_almox: obs }));
  assert.ok(!P.foiAvisado({ status_almox: 'Falta de Material', obs_almox: 'FALTA CABO' }));
  assert.ok(!P.foiAvisado(null));
});
confere('fechar o kit: na fila segue o caminho de sempre; fora dela a etapa não muda', () => {
  assert.equal(P.etapaAoFecharOKit({ status_geral: 'Aguardando Almox' }, 'Kit OK - Aguardando PCP'), 'Kit OK - Aguardando PCP');
  assert.equal(P.etapaAoFecharOKit({ status_geral: 'Aguardando Embalagem' }, 'X'), 'X');
  for (const e of ['Em Producao', 'Aguardando CQ', 'Aguardando Inicio Producao']) assert.equal(P.etapaAoFecharOKit({ status_geral: e }, 'Kit OK - Aguardando PCP'), e, e);
});
confere('por que a reserva está presa', () => {
  assert.match(R.porQueEstaPresa(undefined), /não existe/);
  assert.match(R.porQueEstaPresa({ status_geral: 'Faturado' }), /faturada/);
  assert.match(R.porQueEstaPresa({ status_geral: 'Faturado e Disponivel para Entrega' }), /faturada/);
  assert.match(R.porQueEstaPresa({ status_geral: 'Cancelado' }), /cancelada/);
  assert.match(R.porQueEstaPresa({ status_geral: 'Em Producao', status_almox: 'Kit OK' }), /kit já foi fechado/);
  assert.equal(R.porQueEstaPresa({ status_geral: 'Aguardando Almox', status_almox: null }), '');
  assert.equal(R.porQueEstaPresa({ status_geral: 'Aguardando Almox', status_almox: 'Liberado com Pendencia' }), '');
});
confere('presas no alto; o que já saiu não conta como reservado', () => {
  const r = R.montarReservas(
    [{ id: 'r1', item_id: 'i1', opl_id: 'o1', quantidade: 4 }, { id: 'r2', item_id: 'i2', opl_id: 'o2', quantidade: 5, quantidade_consumida: 2 }, { id: 'r3', item_id: 'x', opl_id: 'z', numero_opl: 'A9', quantidade: 1 }],
    [{ id: 'o1', opl: 'A1', status_geral: 'Aguardando Almox' }, { id: 'o2', opl: 'A2', status_geral: 'Aguardando CQ', status_almox: 'Kit OK' }],
    [{ id: 'i1', codigo: '1', nome: 'AAA', controla_estoque: true }, { id: 'i2', codigo: '2', nome: 'BBB', controla_estoque: false }]);
  assert.deepEqual(r.map((l) => [l.id, !!l.presa]), [['r2', true], ['r3', true], ['r1', false]]);
  assert.equal(r[0].aberta, 3); assert.ok(r[0].foraDoControle); assert.equal(r[1].opl, 'A9'); assert.equal(r[1].nome, 'item não encontrado');
});
confere('soltar: sem nada baixado vira liberada; com parte baixada fecha como consumida no que saiu', () => {
  const a = R.mudancaAoSoltar(0, 'ZZ', '  sobrou  ', agora);
  assert.equal(a.situacao, 'liberada'); assert.equal(a.motivo_encerramento, 'sobrou'); assert.equal(a.encerrada_por, 'ZZ'); assert.ok(!('quantidade' in a));
  const b = R.mudancaAoSoltar(2, null, 'motivo', agora);
  assert.equal(b.situacao, 'consumida'); assert.equal(b.quantidade, 2); assert.equal(b.encerrada_por, '—');
});
console.log(`\n${certas} conferências certas, 0 falha(s)`);
