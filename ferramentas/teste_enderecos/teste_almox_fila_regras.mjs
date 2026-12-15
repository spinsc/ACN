// Onda 1 do Almoxarifado (14/12/2026): prazo, dias na fila, ordem, filtros e serial repetido. Sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_almox_fila_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const F = await import(pathToFileURL(RAIZ + '/AlmoxFila.ts').href);
const R = await import(pathToFileURL(RAIZ + '/RelogioDoPcp.ts').href);

let certas = 0;
const confere = (nome, fn) => { fn(); certas++; console.log('  ok', nome); };
const HOJE = '2026-12-14';

confere('dia: data pura fica como está; carimbo com hora vira o dia daqui', () => {
  assert.equal(F.diaDe('2026-12-10'), '2026-12-10');
  assert.equal(F.diaDe('2026-12-11T15:00:00+00:00'), '2026-12-11');
  assert.equal(F.diaDe(null), null); assert.equal(F.diaDe('abc'), null);
});
confere('dias entre datas, atravessando mês e ano', () => { assert.equal(F.diasEntre('2026-12-31', '2027-01-02'), 2); assert.equal(F.diasEntre('2026-12-14', '2026-11-27'), -17); });
confere('entrada na fila: a do PCP desta vez, senão a liberação do PCP, senão a entrada da OP', () => {
  assert.equal(F.entradaNaFila({ data_liberacao_almox: 'a', data_liberacao_pcp: 'b', data_entrada: 'c' }), 'a');
  assert.equal(F.entradaNaFila({ data_liberacao_pcp: 'b', data_entrada: 'c' }), 'b');
  assert.equal(F.entradaNaFila({ data_entrada: 'c' }), 'c');
  assert.equal(F.entradaNaFila({}), null);
});
confere('texto de quanto espera', () => {
  assert.equal(F.textoNaFila({ data_entrada: '2026-12-14' }, HOJE), 'hoje');
  assert.equal(F.textoNaFila({ data_entrada: '2026-12-13' }, HOJE), '1 dia');
  assert.equal(F.textoNaFila({ data_entrada: '2026-12-01' }, HOJE), '13 dias');
  assert.equal(F.textoNaFila({ data_entrada: '2026-12-20' }, HOJE), 'hoje');
  assert.equal(F.textoNaFila({}, HOJE), '—');
});
confere('prazo: vermelho vencido ou hoje, âmbar até 3 dias, neutro depois', () => {
  assert.deepEqual(F.situacaoDoPrazo('2026-11-27', HOJE), { dia: '2026-11-27', tom: 'erro', aviso: 'atrasada 17 dias' });
  assert.equal(F.situacaoDoPrazo('2026-12-13', HOJE).aviso, 'atrasada 1 dia');
  assert.deepEqual(F.situacaoDoPrazo('2026-12-14', HOJE), { dia: '2026-12-14', tom: 'erro', aviso: 'vence hoje' });
  assert.equal(F.situacaoDoPrazo('2026-12-15', HOJE).aviso, 'vence amanhã');
  assert.deepEqual(F.situacaoDoPrazo('2026-12-17', HOJE), { dia: '2026-12-17', tom: 'atencao', aviso: 'vence em 3 dias' });
  assert.deepEqual(F.situacaoDoPrazo('2026-12-18', HOJE), { dia: '2026-12-18', tom: 'neutro', aviso: '' });
  assert.equal(F.situacaoDoPrazo(null, HOJE).aviso, 'sem prazo');
});
const itens = [
  { n: 'novo', u: [{ data_prevista_entrega: '2027-01-10', data_entrada: '2026-12-13' }] },
  { n: 'semPrazo', u: [{ data_entrada: '2026-09-01' }] },
  { n: 'atrasado', u: [{ data_prevista_entrega: '2026-11-27', data_entrada: '2026-12-11' }] },
  { n: 'pausada', u: [{ data_prevista_entrega: '2026-10-01', data_entrada: '2026-09-01', pausa_comercial_em: '2026-12-01' }] },
  { n: 'lote', u: [{ data_prevista_entrega: '2027-02-01', data_entrada: '2026-12-12' }, { data_prevista_entrega: '2026-12-15', data_entrada: '2026-12-02' }] },
];
const nomes = (ordem) => F.ordenarFila(itens, (i) => i.u, ordem).map((i) => i.n);
confere('por prazo: o mais vencido primeiro, sem prazo depois, pausada no fim; o lote vale pela unidade mais apertada', () => assert.deepEqual(nomes('prazo'), ['atrasado', 'lote', 'novo', 'semPrazo', 'pausada']));
confere('mais antigas: quem espera há mais tempo, pausada no fim', () => assert.deepEqual(nomes('antigas'), ['semPrazo', 'lote', 'atrasado', 'novo', 'pausada']));
confere('a ordem não muda a lista original', () => assert.equal(itens[0].n, 'novo'));
const s = { pausada: false, esperandoMaterial: false, statusAlmox: null, envio: false, semBom: false, feita: false };
confere('posso fechar agora: fora pausada, esperando material, sem BOM, já feita e com falta', () => {
  assert.equal(F.passaNoFiltro('posso', s), true);
  for (const k of ['pausada', 'esperandoMaterial', 'semBom', 'feita']) assert.equal(F.passaNoFiltro('posso', { ...s, [k]: true }), false, k);
  assert.equal(F.passaNoFiltro('posso', { ...s, statusAlmox: 'Falta de Material' }), false);
  assert.equal(F.passaNoFiltro('posso', { ...s, statusAlmox: 'Liberado com Pendencia' }), true);
  assert.equal(F.passaNoFiltro('posso', { ...s, semEstoque: true }), false, 'o estoque não cobre a lista: a trava do kit não deixa fechar');
  assert.equal(F.passaNoFiltro('posso', { ...s, semEstoque: false }), true);
});
confere('os outros filtros', () => {
  assert.equal(F.passaNoFiltro('todas', { ...s, pausada: true }), true);
  assert.equal(F.passaNoFiltro('esperando', s), false); assert.equal(F.passaNoFiltro('esperando', { ...s, esperandoMaterial: true }), true);
  assert.equal(F.passaNoFiltro('falta', s), false);
  assert.equal(F.passaNoFiltro('falta', { ...s, statusAlmox: 'Falta de Material' }), true); assert.equal(F.passaNoFiltro('falta', { ...s, statusAlmox: 'Liberado com Pendencia' }), true);
  assert.equal(F.passaNoFiltro('envio', { ...s, envio: true }), true); assert.equal(F.passaNoFiltro('envio', s), false);
  assert.equal(F.passaNoFiltro('adaptacao', s), true); assert.equal(F.passaNoFiltro('adaptacao', { ...s, envio: true }), false);
});
confere('os ids dos filtros e das ordens são conferidos', () => { assert.equal(F.ehFiltroDaFila('posso'), true); assert.equal(F.ehFiltroDaFila('x'), false); assert.equal(F.ehOrdemDaFila('antigas'), true); assert.equal(F.ehOrdemDaFila(''), false); });
confere('serial repetido não olha maiúscula nem espaço, e ignora vazio', () => {
  const r = F.seriaisRepetidos(['AB1', ' ab1 ', 'CD2', '', '', 'EF3']);
  assert.deepEqual([...r], ['AB1']);
  assert.equal(F.estaRepetido('ab1', r), true); assert.equal(F.estaRepetido('cd2', r), false); assert.equal(F.estaRepetido('', r), false);
});
confere('motivo da espera: texto, detalhe e o que falta', () => {
  assert.equal(F.textoDoMotivo('material', ''), 'Falta de material');
  assert.equal(F.textoDoMotivo('comercial', ' ligar '), 'Aguardando Comercial ou cliente — ligar');
  assert.equal(F.textoDoMotivo('outro', 'ZZ pintura'), 'ZZ pintura');
  assert.equal(F.textoDoMotivo(null, 'x'), ''); assert.equal(F.textoDoMotivo('xyz', ''), '');
  assert.equal(F.erroDoMotivo('material', ''), ''); assert.ok(F.erroDoMotivo('', '')); assert.ok(F.erroDoMotivo('outro', ' a ')); assert.equal(F.erroDoMotivo('outro', 'abc'), '');
});
confere('mediana: par, ímpar e vazia', () => { assert.equal(F.mediana([5, 1, 3]), 3); assert.equal(F.mediana([1, 2, 3, 10]), 2.5); assert.equal(F.mediana([]), null); });
confere('resumo da fila: total, atrasadas, espera do meio e a mais antiga', () => {
  const r = F.resumoDaFila([{ opl: 'A', data_entrada: '2026-12-01', data_prevista_entrega: '2026-12-10' }, { opl: 'B', data_entrada: '2026-12-12', data_prevista_entrega: '2026-12-14' }, { opl: 'C', data_liberacao_almox: '2026-12-13', data_prevista_entrega: null }], HOJE);
  assert.deepEqual(r, { total: 3, atrasadas: 1, esperaMediana: 2, maisAntiga: { opl: 'A', dias: 13 } });
  assert.deepEqual(F.resumoDaFila([], HOJE), { total: 0, atrasadas: 0, esperaMediana: null, maisAntiga: null });
});
confere('relógio do PCP: para enquanto o kit está no Almoxarifado', () => {
  const t = (s) => '2026-12-' + s + ':00-03:00';
  const agora = new Date(t('11T10:00'));
  const chegada = { data_chegada_pcp: t('10T10:00') };
  assert.equal(R.tempoDoPcp(chegada, agora), 9.75);
  assert.equal(R.tempoDoPcp({ ...chegada, data_liberacao_almox: t('10T11:00'), data_recebimento_almox: t('10T15:00') }, agora), 5.75);
  // passagem de antes da chegada ao PCP (OP devolvida) não é descontada
  assert.equal(R.tempoDoPcp({ ...chegada, data_liberacao_almox: t('09T11:00'), data_recebimento_almox: t('09T15:00') }, agora), 9.75);
  // liberada com pendência, ainda na fila: desconta até agora
  assert.equal(R.tempoDoPcp({ ...chegada, status_geral: 'Aguardando Almox', data_liberacao_almox: t('10T11:00') }, agora), 1);
  assert.equal(R.tempoDoPcp({ ...chegada, status_geral: 'Em Producao', data_liberacao_almox: t('10T11:00') }, agora), 9.75);
  assert.equal(R.tempoDoPcp({ data_liberacao_bom: t('10T10:00') }, agora), 9.75);
  assert.equal(R.tempoDoPcp({}, agora), null);
  // Onda 2: devolvida ao PCP sem recomeçar a chegada — as passagens que já acabaram vêm somadas do banco, a em curso se soma aqui
  assert.equal(R.tempoDoPcp({ ...chegada, almox_horas_na_fila: 3 }, agora), 6.75);
  assert.equal(R.tempoDoPcp({ ...chegada, almox_horas_na_fila: '3.00' }, agora), 6.75);
  assert.equal(R.tempoDoPcp({ ...chegada, almox_horas_na_fila: 3, status_geral: 'Aguardando Almox', data_liberacao_almox: t('10T11:00') }, agora), 0);
  assert.equal(R.tempoDoPcp({ ...chegada, almox_horas_na_fila: 0 }, agora), 9.75);
  assert.equal(R.tempoDoPcp({ ...chegada, almox_horas_na_fila: 99 }, agora), 0);
  assert.equal(R.tempoDoPcp({ ...chegada, almox_horas_na_fila: null, data_liberacao_almox: t('10T11:00'), data_recebimento_almox: t('10T15:00') }, agora), 5.75);
});
confere('indicador do Almoxarifado: mediana dos kits, com o 0 h contando e o vazio de fora', () => {
  assert.deepEqual(F.medianaDosKits([{ tempo_almoxarifado_horas: 30 }, { tempo_almoxarifado_horas: 2 }, { tempo_almoxarifado_horas: '18' }, { tempo_almoxarifado_horas: 0 }, { tempo_almoxarifado_horas: null }, {}]), { mediana: 10, n: 4 });
  assert.deepEqual(F.medianaDosKits([]), { mediana: null, n: 0 });
  assert.equal(F.DIAS_DO_INDICADOR_DO_ALMOX, 30);
  assert.equal(F.desdeDoIndicadorDoAlmox(new Date('2026-12-14T12:00:00Z')), '2026-11-14T12:00:00.000Z');
});
console.log(`\n${certas} conferências certas, 0 falha(s)`);
