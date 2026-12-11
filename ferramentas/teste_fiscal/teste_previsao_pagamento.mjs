// Prova as regras puras da previsão de pagamento pelos pedidos de compra sem nota (src/PrevisaoDePagamento.ts, P3a das contas a pagar, 10/12/2026), sem abrir o sistema e sem banco.
// Só pedidos INVENTADOS. Rode da raiz: node ferramentas/teste_fiscal/teste_previsao_pagamento.mjs
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const P = await import(pathToFileURL(RAIZ + '/PrevisaoDePagamento.ts').href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const HOJE = '2026-12-10';
let seq = 0;
const bruto = (o = {}) => ({ pedido_id: 'P' + (++seq), numero_pedido: 'PC-0' + (100 + seq), numero_oc: 'OC-' + seq, status_compra: 'Recebido', empresa: 'ACN', descricao: 'PEÇA',
  cotacao_id: 'C' + seq, fornecedor: 'FORNECEDOR ' + seq, fornecedor_cadastro_id: null, cnpj: '99999999000188', valor: 1000, condicao: '28 dd', situacao_entrega: 'recebida',
  data_recebimento: '2026-12-05', data_prevista: null, centro_custo: null, dispensa: null, ...o });
const pv = (o = {}) => P.lerPrevisao(bruto(o));

// ── Ler a resposta ──
t('resposta sem a lista não vale como "nenhuma previsão"', () => { assert.equal(P.lerPrevisoes({}), null); assert.equal(P.lerPrevisoes(null), null); assert.equal(P.lerPrevisoes({ previsoes: 'x' }), null); });
t('lista vazia é vazia, com o "pode" e o dia de hoje', () => assert.deepEqual(P.lerPrevisoes({ pode: true, hoje: HOJE, inicio: '2026-12-01', previsoes: [] }), { pode: true, hoje: HOJE, inicio: '2026-12-01', previsoes: [] }));
t('linha sem o pedido invalida a leitura inteira', () => assert.equal(P.lerPrevisoes({ previsoes: [bruto(), bruto({ pedido_id: null })] }), null));
t('valor em texto vira número; vazio fica nulo (nunca zero)', () => { assert.equal(pv({ valor: '1234.5' }).valor, 1234.5); assert.equal(pv({ valor: null }).valor, null); });
t('a dispensa é lida com motivo e quem; sem id não vale', () => {
  assert.deepEqual(pv({ dispensa: { id: 'D1', motivo: 'pago no cartão', em: '2026-12-10T10:00:00Z', por: 'Fulano' } }).dispensa, { id: 'D1', motivo: 'pago no cartão', em: '2026-12-10T10:00:00Z', por: 'Fulano' });
  assert.equal(pv({ dispensa: { motivo: 'x' } }).dispensa, null);
});
t('a empresa ausente fica nula (nunca ACN)', () => assert.equal(pv({ empresa: null }).empresa, null));

// ── A condição de pagamento ──
const c = (s) => P.lerCondicao(s);
t('"28 dd" e "28 dias" são 28 dias', () => { assert.deepEqual(c('28 dd'), { tipo: 'dias', dias: [28] }); assert.deepEqual(c('28 dias'), { tipo: 'dias', dias: [28] }); });
t('"30/60/90" são três parcelas; "28/56 dd" duas; "28 / 45 dd" duas', () => {
  assert.deepEqual(c('30/60/90'), { tipo: 'dias', dias: [30, 60, 90] }); assert.deepEqual(c('28/56 dd'), { tipo: 'dias', dias: [28, 56] }); assert.deepEqual(c('28 / 45 dd'), { tipo: 'dias', dias: [28, 45] });
});
t('"28 dd - nsk" é 28 dias (o resto é anotação)', () => assert.deepEqual(c('28 dd - nsk'), { tipo: 'dias', dias: [28] }));
t('à vista, "A VISTA", Pix e "c/ apres" são à vista', () => { for (const s of ['a vista', 'À VISTA', 'pix', 'c/ apres', 'antecipado']) assert.deepEqual(c(s), { tipo: 'a_vista' }, s); });
t('cartão (até escrito "carão" ou "4 x carão cred.") é cartão', () => { for (const s of ['cartão cred', 'cartão credito', '4 x carão cred. mercado pago - link', 'carão cred.']) assert.deepEqual(c(s), { tipo: 'cartao' }, s); });
t('"3x", "boleto" e uma data escrita não se leem', () => { for (const s of ['3x', '3 x sem juros', 'boleto', 'dia 10/12/2026']) assert.deepEqual(c(s), { tipo: 'nao_lida' }, s); });
t('vazio é "sem condição"', () => { assert.deepEqual(c(''), { tipo: 'sem' }); assert.deepEqual(c(null), { tipo: 'sem' }); assert.deepEqual(c('   '), { tipo: 'sem' }); });
t('"entrada + 30/60" põe a entrada no dia', () => assert.deepEqual(c('entrada + 30/60'), { tipo: 'dias', dias: [0, 30, 60] }));
t('mais de 24 parcelas não se lê', () => assert.deepEqual(c(Array.from({ length: 25 }, (_, i) => (i + 1) * 10).join('/')), { tipo: 'nao_lida' }));
t('o texto da condição', () => {
  assert.equal(P.textoDaCondicao({ tipo: 'dias', dias: [28] }), '28 dias'); assert.equal(P.textoDaCondicao({ tipo: 'dias', dias: [30, 60, 90] }), '3 parcelas (30/60/90 dias)');
  assert.equal(P.textoDaCondicao({ tipo: 'nao_lida' }), 'condição não lida'); assert.equal(P.textoDaCondicao({ tipo: 'sem' }), 'sem condição de pagamento');
});

// ── As parcelas previstas ──
t('a base é o recebimento real; sem ele, o previsto; sem os dois, sem data', () => {
  assert.equal(P.desenhoDaPrevisao(pv({ data_recebimento: '2026-12-05', data_prevista: '2026-12-01' })).base, '2026-12-05');
  const d = P.desenhoDaPrevisao(pv({ data_recebimento: null, data_prevista: '2026-12-20' })); assert.equal(d.base, '2026-12-20'); assert.equal(d.baseEh, 'previsto');
  const s = P.desenhoDaPrevisao(pv({ data_recebimento: null, data_prevista: null })); assert.equal(s.base, null); assert.equal(s.parcelas[0].dia, null);
});
t('"30/60/90" sobre R$ 1.000,00 divide igual, com o resto na última', () => {
  const d = P.desenhoDaPrevisao(pv({ condicao: '30/60/90', valor: 1000, data_recebimento: '2026-12-05' }));
  assert.deepEqual(d.parcelas.map(x => [x.dia, x.centavos]), [['2027-01-04', 33333], ['2027-02-03', 33333], ['2027-03-05', 33334]]);
  assert.equal(d.parcelas.reduce((s, x) => s + x.centavos, 0), 100000);
});
t('à vista, cartão, sem condição e não lida: uma parcela no dia da base', () => {
  for (const cond of ['a vista', 'cartão', null, 'boleto']) { const d = P.desenhoDaPrevisao(pv({ condicao: cond, data_recebimento: '2026-12-05' })); assert.equal(d.parcelas.length, 1, String(cond)); assert.equal(d.parcelas[0].dia, '2026-12-05'); }
});
t('sem valor: parcela de zero e a marca "sem valor"', () => { const d = P.desenhoDaPrevisao(pv({ valor: null })); assert.equal(d.semValor, true); assert.equal(d.centavos, 0); });
t('os dias cruzam o ano e o mês curto certo', () => { assert.equal(P.somarDiasAoDia('2026-12-31', 1), '2027-01-01'); assert.equal(P.somarDiasAoDia('2028-02-28', 1), '2028-02-29'); assert.equal(P.diasEntreDias('2026-12-10', '2026-12-01'), -9); });

// ── Prazo e selos ──
t('prazo: data passou, hoje, 7 dias, 30 dias, depois, sem data', () => {
  assert.equal(P.prazoDaParcela('2026-12-09', HOJE), 'atrasada'); assert.equal(P.prazoDaParcela(HOJE, HOJE), 'hoje'); assert.equal(P.prazoDaParcela('2026-12-17', HOJE), 'semana');
  assert.equal(P.prazoDaParcela('2026-12-18', HOJE), 'mes'); assert.equal(P.prazoDaParcela('2027-01-09', HOJE), 'mes'); assert.equal(P.prazoDaParcela('2027-01-10', HOJE), 'depois'); assert.equal(P.prazoDaParcela(null, HOJE), 'sem_data');
});
const selos = (o) => P.selosDaPrevisao(pv(o), HOJE).map(s => `${s.texto}:${s.familia}`);
t('sem empresa e a data que passou sem a nota são vermelhos', () => {
  assert.ok(selos({ empresa: null }).includes('Sem empresa:erro'));
  assert.ok(selos({ condicao: 'a vista', data_recebimento: '2026-12-05' }).includes('A data passou e a nota não chegou:erro'));
  assert.ok(!selos({ condicao: '28 dd', data_recebimento: '2026-12-05' }).some(s => s.startsWith('A data passou')));
});
t('condição não lida, sem condição e cartão são âmbar', () => {
  assert.ok(selos({ condicao: 'boleto' }).includes('Condição não lida:atencao')); assert.ok(selos({ condicao: null }).includes('Sem condição de pagamento:atencao')); assert.ok(selos({ condicao: 'cartão' }).includes('Cartão: confira a fatura:atencao'));
});
t('o comprado ainda não recebido diz isso; a dispensada só diz "Dispensada"', () => {
  assert.ok(selos({ status_compra: 'Comprado', data_recebimento: null, data_prevista: '2026-12-20' }).includes('Ainda não recebido:neutro'));
  assert.deepEqual(selos({ empresa: null, dispensa: { id: 'D', motivo: 'pago no cartão', em: '', por: null } }), ['Dispensada:neutro']);
});

// ── Os números ──
t('o resumo soma por parcela, tira a dispensada e conta o pedido uma vez', () => {
  const ps = [pv({ pedido_id: 'X', cotacao_id: 'A', valor: 100, condicao: '10/20', data_recebimento: '2026-12-05' }), pv({ pedido_id: 'X', cotacao_id: 'B', valor: 50, condicao: 'a vista', data_recebimento: '2026-12-09' }),
    pv({ valor: 999, dispensa: { id: 'D', motivo: 'xxxxx', em: '', por: null } })];
  const r = P.resumoDaPrevisao(ps, HOJE);
  assert.equal(r.total.centavos, 15000); assert.equal(r.total.qtd, 3); assert.equal(r.pedidos, 1); assert.equal(r.dispensadas, 1);
  assert.equal(r.atrasadas.centavos, 5000);   // a à vista de 09/12
  assert.equal(r.semana.centavos, 5000);      // 05/12 + 10 = 15/12
  assert.equal(r.mes.centavos, 10000);        // 15/12 + 25/12 (20 dias)
});
t('"Próximos 30 dias" conta o hoje e a semana', () => { const r = P.resumoDaPrevisao([pv({ condicao: 'a vista', data_recebimento: HOJE, valor: 10 }), pv({ condicao: '3 dd', data_recebimento: HOJE, valor: 20 })], HOJE); assert.equal(r.mes.centavos, 3000); assert.equal(r.hoje.centavos, 1000); });
t('por empresa só o que diz a empresa; o sem empresa é contado à parte (nunca vira ACN)', () => {
  const r = P.resumoDaPrevisao([pv({ empresa: 'ACN', valor: 10 }), pv({ empresa: 'DETECH', valor: 20 }), pv({ empresa: null, valor: 40 })], HOJE);
  assert.equal(r.porEmpresa.ACN.centavos, 1000); assert.equal(r.porEmpresa.DETECH.centavos, 2000); assert.equal(r.semEmpresa, 1); assert.equal(r.total.centavos, 7000); assert.equal(Object.keys(r.porEmpresa).length, 2);
});
t('sem data entra em "sem data"; condição não lida e sem condição contam para conferir', () => {
  const r = P.resumoDaPrevisao([pv({ data_recebimento: null, data_prevista: null, valor: 5 }), pv({ condicao: 'boleto' }), pv({ condicao: null })], HOJE);
  assert.equal(r.semData.centavos, 500); assert.equal(r.naoLidas, 2);
});

// ── Filtro, busca e ordem ──
t('filtros: data passou, sem empresa, condição não lida, dispensadas; "Todas" não traz a dispensada', () => {
  const lista = [pv({ condicao: 'a vista', data_recebimento: '2026-12-01' }), pv({ empresa: null }), pv({ condicao: 'boleto', data_recebimento: HOJE }), pv({ dispensa: { id: 'D', motivo: 'xxxxx', em: '', por: null } })];
  const f = m => lista.filter(p => P.passaNoMostrarPrevisao(p, m, HOJE)).length;
  assert.equal(f('todas'), 3); assert.equal(f('atrasadas'), 1); assert.equal(f('sem_empresa'), 1); assert.equal(f('nao_lida'), 1); assert.equal(f('dispensadas'), 1);
});
t('a busca acha o fornecedor sem acento, o pedido e o CNPJ', () => {
  const p = pv({ fornecedor: 'ELÉTRICA BRAVORTE', numero_pedido: 'PC-00777', cnpj: '12345678000199' });
  assert.ok(P.previsaoCombinaComABusca(p, 'eletrica')); assert.ok(P.previsaoCombinaComABusca(p, 'pc-00777')); assert.ok(P.previsaoCombinaComABusca(p, '12.345.678')); assert.ok(!P.previsaoCombinaComABusca(p, 'zzz'));
});
t('a ordem é pela primeira parcela; sem data por último', () => {
  const o = P.ordenarPrevisoes([pv({ numero_pedido: 'C', data_recebimento: null, data_prevista: null }), pv({ numero_pedido: 'B', condicao: 'a vista', data_recebimento: '2026-12-08' }), pv({ numero_pedido: 'A', condicao: 'a vista', data_recebimento: '2026-12-02' })]);
  assert.deepEqual(o.map(x => x.numero_pedido), ['A', 'B', 'C']);
});

// ── Dispensar ──
t('o motivo da dispensa tem 5 letras ou mais', () => { assert.match(P.erroDoMotivoDaDispensa('abc'), /5 letras/); assert.equal(P.erroDoMotivoDaDispensa('pago no cartão'), ''); });
t('recusas da lista velha pedem reler; a falta de permissão e o motivo não', () => {
  for (const k of ['PV003', 'PV004', 'PV005']) assert.equal(P.traduzirErroDaPrevisao(k, 'x').reler, true, k);
  for (const k of ['PV001', 'PV002', 'PV006']) assert.equal(P.traduzirErroDaPrevisao(k, 'x').reler, false, k);
  assert.equal(P.traduzirErroDaPrevisao(null, '').texto, 'Não foi possível gravar. Tente de novo.');
});
t('o nome da linha', () => assert.equal(P.nomeDaPrevisao(pv({ numero_pedido: 'PC-00001', fornecedor: 'ALFA' })), 'PC-00001 · ALFA'));

console.log(`${ok} conferências OK${process.exitCode ? ' (com falhas acima)' : ''}`);
