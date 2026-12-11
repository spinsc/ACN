// Prova as regras puras do quadro de pagamentos de terceiros (src/PagamentosTerceiros.ts) depois da P4 das contas a pagar (11/12/2026, decisão do Matheus: "ao aceitar, vira título"):
// o quadro é só a TRIAGEM. Aceitar (escolhendo quem paga) cria o título; programar e pagar é nas Contas a pagar; com título, o quadro só devolve, e só com o título fora da programação.
// A tabela de passos repete a da função do banco `terceiros_pagamento_mover` (supabase/sql/financeiro_titulos_p4.sql): se uma mudar, a outra muda junto.
// Rodar: node ferramentas/teste_enderecos/teste_pagamentos_terceiros_regras.mjs   (o Node lê o .ts direto; sem build e sem banco; só pedidos INVENTADOS)
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const P = await import(pathToFileURL(process.env.MODULO_PAGAMENTOS || (RAIZ + '/PagamentosTerceiros.ts')).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const HOJE = '2026-12-11';
const pedido = (o = {}) => ({ id: 'X', numero: 'PT-00099', status: 'solicitado', empresa: null, vencimento: '2026-12-20', programado_para: null, pago_em: null, status_desde: '2026-12-10T10:00:00Z',
  titulo_id: null, titulo_numero: null, favorecido: 'PRESTADOR INVENTADO', valor: 500, resumo: [], ...o });

// ── As colunas ──
t('as colunas: Solicitado, Em análise, Nas contas a pagar, Programado, Pago, Devolvido', () =>
  assert.deepEqual(P.COLUNAS_DO_QUADRO.map(c => c.id), ['solicitado', 'em_analise', 'aceito', 'programado', 'pago', 'devolvido']));
t('o cartão aceito (com título) está em aberto e o vencimento ainda preocupa', () => {
  assert.equal(P.estaEmAberto(pedido({ status: 'aceito' })), true);
  assert.equal(P.situacaoDoVencimento(pedido({ status: 'aceito', vencimento: '2026-12-11' }), HOJE).texto, 'Vence hoje');
  assert.equal(P.situacaoDoVencimento(pedido({ status: 'pago', vencimento: '2026-12-01' }), HOJE), null);
});
t('situacaoDe conhece a coluna nova e o que não conhece vale como Solicitado', () => {
  assert.equal(P.situacaoDe({ status: 'aceito' }), 'aceito'); assert.equal(P.situacaoDe({ status: 'qualquer' }), 'solicitado');
  assert.equal(P.FRASE_DA_SITUACAO.aceito, 'Nas contas a pagar');
});

// ── Os passos sem título (a triagem) ──
t('sem título: Solicitado vai a Em análise (direto), a "Nas contas a pagar" (aceitar) e a Devolvido (motivo)', () => {
  assert.deepEqual(P.passoAte('solicitado', 'em_analise'), { pode: true, pede: 'nada' });
  assert.deepEqual(P.passoAte('solicitado', 'aceito'), { pode: true, pede: 'aceitar' });
  assert.deepEqual(P.passoAte('em_analise', 'aceito'), { pode: true, pede: 'aceitar' });
  assert.deepEqual(P.passoAte('em_analise', 'devolvido'), { pode: true, pede: 'devolver' });
  assert.deepEqual(P.passoAte('em_analise', 'solicitado'), { pode: true, pede: 'nada' });
});
t('programar e pagar pelo quadro não existem mais: o caminho é aceitar', () => {
  for (const de of ['solicitado', 'em_analise']) for (const para of ['programado', 'pago']) {
    const p = P.passoAte(de, para); assert.equal(p.pode, false, `${de}→${para}`); assert.match(p.porque, /Contas a pagar/);
  }
});
t('o programado de antes da P4 (sem título) vai a "Nas contas a pagar" ou é devolvido', () => {
  assert.deepEqual(P.passoAte('programado', 'aceito'), { pode: true, pede: 'aceitar' });
  assert.deepEqual(P.passoAte('programado', 'devolvido'), { pode: true, pede: 'devolver' });
  assert.equal(P.passoAte('programado', 'pago').pode, false); assert.equal(P.passoAte('programado', 'em_analise').pode, false);
});
t('o pago de antes da P4 (sem título) só reabre para Em análise, com motivo', () => {
  assert.deepEqual(P.passoAte('pago', 'em_analise'), { pode: true, pede: 'reabrir' });
  assert.equal(P.passoAte('pago', 'programado').pode, false); assert.match(P.passoAte('pago', 'solicitado').porque, /reaberto para "Em análise"/);
});
t('devolvido e cancelado não andam; a mesma coluna não é passo', () => {
  assert.match(P.passoAte('devolvido', 'em_analise').porque, /outro cartão/); assert.match(P.passoAte('cancelado', 'em_analise').porque, /cancelado/);
  assert.match(P.passoAte('em_analise', 'em_analise').porque, /já está nesta coluna/);
});
t('os destinos sem título são os da função do banco', () => {
  assert.deepEqual(P.destinosDe('solicitado'), ['em_analise', 'aceito', 'devolvido']);
  assert.deepEqual(P.destinosDe('em_analise'), ['solicitado', 'aceito', 'devolvido']);
  assert.deepEqual(P.destinosDe('aceito'), ['devolvido']);
  assert.deepEqual(P.destinosDe('programado'), ['aceito', 'devolvido']);
  assert.deepEqual(P.destinosDe('pago'), ['em_analise']);
  assert.deepEqual(P.destinosDe('devolvido'), []); assert.deepEqual(P.destinosDe('cancelado'), []);
});

// ── Com título: o pagamento anda nas Contas a pagar ──
t('com título, o aceito só devolve (o banco cancela o título junto)', () => {
  assert.deepEqual(P.passoAte('aceito', 'devolvido', true), { pode: true, pede: 'devolver' });
  assert.deepEqual(P.destinosDe('aceito', true), ['devolvido']);
  for (const para of ['solicitado', 'em_analise', 'programado', 'pago']) assert.match(P.passoAte('aceito', para, true).porque, /anda nas Contas a pagar/, para);
});
t('com título programado ou pago, o quadro não devolve nem move', () => {
  assert.match(P.passoAte('programado', 'devolvido', true).porque, /tire da programação/);
  assert.match(P.passoAte('pago', 'devolvido', true).porque, /estornada/);
  assert.match(P.passoAte('pago', 'em_analise', true).porque, /anda nas Contas a pagar/);
  assert.deepEqual(P.destinosDe('programado', true), []); assert.deepEqual(P.destinosDe('pago', true), []);
});
t('temTitulo olha a ligação com o título', () => { assert.equal(P.temTitulo(pedido()), false); assert.equal(P.temTitulo(pedido({ titulo_id: 'T1' })), true); });

// ── O que a janela pede ──
t('aceitar pede a empresa que paga (sem padrão calado); devolver e reabrir pedem motivo', () => {
  assert.equal(P.passoPedeEmpresa('aceitar'), true); assert.equal(P.passoPedeEmpresa('devolver'), false); assert.equal(P.passoPedeEmpresa('reabrir'), false);
  assert.match(P.erroDoPasso('aceitar', {}), /empresa/i);
  assert.equal(P.erroDoPasso('aceitar', { empresa: 'DETECH' }), null);
  assert.match(P.erroDoPasso('devolver', { motivo: 'abc' }), /motivo da devolução/);
  assert.equal(P.erroDoPasso('devolver', { motivo: 'falta a nota' }), null);
  assert.match(P.erroDoPasso('reabrir', { motivo: '' }), /reabrir/);
});
t('o que vai ao banco: a empresa só no aceitar (é ela que faz o banco exigir), o motivo só onde se pede', () => {
  assert.deepEqual(P.dadosParaOBanco('aceitar', { empresa: 'ACN', motivo: 'x' }), { empresa: 'ACN' });
  assert.deepEqual(P.dadosParaOBanco('devolver', { empresa: 'ACN', motivo: ' falta a nota ' }), { motivo: 'falta a nota' });
  assert.deepEqual(P.dadosParaOBanco('nada', { empresa: 'ACN', motivo: 'x' }), {});
});
t('o vencimento que o título vai ter: o do pedido, ou hoje "a confirmar"', () => {
  assert.deepEqual(P.vencimentoDoTitulo(pedido({ vencimento: '2026-12-20' }), HOJE), { dia: '2026-12-20', aConfirmar: false });
  assert.deepEqual(P.vencimentoDoTitulo(pedido({ vencimento: null }), HOJE), { dia: HOJE, aConfirmar: true });
  assert.deepEqual(P.vencimentoDoTitulo(pedido({ vencimento: '2026-11-30' }), HOJE), { dia: HOJE, aConfirmar: true });   // antes do início das contas a pagar
  assert.deepEqual(P.vencimentoDoTitulo(pedido({ vencimento: '2026-12-01T00:00:00' }), HOJE), { dia: '2026-12-01', aConfirmar: false });
});

// ── Selos ──
t('o cartão com título mostra o número dele', () => {
  const s = P.selosDoCartao(pedido({ status: 'aceito', empresa: 'ACN', titulo_id: 'T1', titulo_numero: 'TP-00321' }), [{ tipo: 'nota_fiscal' }], HOJE, true);
  assert.ok(s.find(x => x.texto === 'TP-00321')); assert.ok(s.find(x => x.texto === 'ACN'));
});
t('o programado sem empresa avisa que ela é pedida ao aceitar', () => {
  const s = P.selosDoCartao(pedido({ status: 'programado' }), [{ tipo: 'nota_fiscal' }], HOJE, true);
  assert.match(s.find(x => x.texto === 'Sem empresa').dica, /ao aceitar/);
});

console.log(`${ok} conferências passaram${process.exitCode ? ' (com falhas acima)' : ''}.`);
