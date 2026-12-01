// Prova as regras puras das notas fiscais das atas e contratos das licitações (src/ContratosNotas.ts, L4b, 01/12/2026) sem abrir o sistema nem o banco: a situação do pagamento (derivada das datas),
// as somas em centavos, os filtros e a busca, as recusas que a tela repete antes de ir ao banco (LN005 e LN010 a LN030), o que vai ao banco numa nota nova e numa correção, os arquivos (PDF e XML),
// o cancelamento (LN040 a LN042) e as frases que a tela mostra. Confere também que a tela e o banco concordam nos códigos de erro que o banco devolve.
// Rodar: node teste_contratos_notas_regras.mjs   (o Node lê o .ts direto; `resolver_ts.mjs` só ensina a achar os vizinhos sem a extensão; não precisa de build)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const SQL = fileURLToPath(new URL('../../supabase/sql/licitacoes_instrumentos_l4b.sql', import.meta.url));
// MODULO_CONTRATOS_NOTAS: um caminho de arquivo .ts no lugar do código de verdade; é como `plantar_defeitos_contratos_notas.mjs` prova que este teste pega cada defeito
// (a cópia com defeito fica fora de src/)
const N = await import(pathToFileURL(process.env.MODULO_CONTRATOS_NOTAS || (RAIZ + '/ContratosNotas.ts')).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const HOJE = '2026-12-01';
let contador = 0;
const nota = (extra = {}) => ({ id: 'n' + (++contador), instrumento_id: 'I1', empenho_id: 'E1', entrega_id: null, empresa: 'ACN', numero: '1234', serie: null, data_emissao: '2026-11-20',
  pagamento_previsto_em: null, pago_em: null, observacao: null, pdf_arquivo: null, pdf_nome: null, xml_arquivo: null, xml_nome: null, situacao: 'ativa', motivo_cancelamento: null,
  cancelado_em: null, cancelado_por_nome: null, historico: [], criado_por_nome: 'X', criado_em: '2026-11-20T10:00:00Z', atualizado_por_nome: 'X', atualizado_em: '2026-11-20T10:00:00Z',
  valor_total: 5000, valor_pago: null, ...extra });
const entrega = (extra = {}) => ({ id: 'g' + (++contador), instrumento_id: 'I1', empenho_id: 'E1', numero: 1, data_entrega: '2026-11-25', quem_recebeu: null, observacao: null, situacao: 'ativa',
  motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null, historico: [], criado_por_nome: 'X', criado_em: '2026-11-25T10:00:00Z', atualizado_por_nome: 'X',
  atualizado_em: '2026-11-25T10:00:00Z', linhas: [], ...extra });
const G1 = entrega({ id: 'g1', numero: 1 });
const G2 = entrega({ id: 'g2', numero: 2, data_entrega: '2026-11-28' });
const G3 = entrega({ id: 'g3', numero: 3, situacao: 'cancelada' });
const E1 = { id: 'E1', numero_ne: '2026NE0001', situacao: 'ativo', entregas: [G2, G3, G1] };
const E2 = { id: 'E2', numero_ne: '2026NE0002', situacao: 'cancelado', entregas: [] };
const E3 = { id: 'E3', numero_ne: '2026NE0003', situacao: 'ativo', entregas: [entrega({ id: 'g9', empenho_id: 'E3', numero: 1 })] };
const ctx = (extra = {}) => ({ empenhos: [E1, E2, E3], original: null, veValores: true, hoje: HOJE, notas: [], ...extra });
// um formulário válido de nota nova (o que a pessoa digitaria), para cada teste mexer só no que quer provar
const fN = (extra = {}) => ({ empenho_id: 'E1', entrega_id: '', empresa: 'ACN', numero: '1234', serie: '', data_emissao: '2026-11-20', valor_total: '5000', pagamento_previsto_em: '', pago_em: '', valor_pago: '', observacao: '', ...extra });
const erro = (extra = {}, c = ctx()) => N.erroDaNota(fN(extra), c);

// ── nome e chave ──
t('nomeDaNota: "Nota 1234" e, com a série, "Nota 1234 (série 1)"; série vazia ou nula não aparece', () => {
  assert.equal(N.nomeDaNota({ numero: '1234', serie: null }), 'Nota 1234');
  assert.equal(N.nomeDaNota({ numero: '1234', serie: '' }), 'Nota 1234');
  assert.equal(N.nomeDaNota({ numero: '1234', serie: '1' }), 'Nota 1234 (série 1)');
});
t('chaveDaNota: só dígitos vale sem os zeros à esquerda; com letra ou símbolo vale sem maiúscula; vazio vale vazio', () => {
  assert.equal(N.chaveDaNota('001234'), '1234'); assert.equal(N.chaveDaNota('1234'), '1234'); assert.equal(N.chaveDaNota(' 0012 '), '12');
  assert.equal(N.chaveDaNota('000'), '0'); assert.equal(N.chaveDaNota('0'), '0');
  assert.equal(N.chaveDaNota('AB-12'), 'ab-12'); assert.equal(N.chaveDaNota('A001'), 'a001');
  assert.equal(N.chaveDaNota('  '), ''); assert.equal(N.chaveDaNota(null), ''); assert.equal(N.chaveDaNota(undefined), '');
});
t('EMPRESAS_DA_NOTA: ACN e Detech', () => assert.deepEqual(N.EMPRESAS_DA_NOTA, ['ACN', 'Detech']));

// ── as notas juntas ──
t('ordenarNotas: a emissão mais nova primeiro; no mesmo dia, a lançada por último; sem mexer na lista de origem', () => {
  const a = nota({ id: 'a', data_emissao: '2026-11-10' }), b = nota({ id: 'b', data_emissao: '2026-11-20', criado_em: '2026-11-20T09:00:00Z' }), c = nota({ id: 'c', data_emissao: '2026-11-20', criado_em: '2026-11-21T09:00:00Z' });
  const lista = [a, b, c];
  assert.deepEqual(N.ordenarNotas(lista).map(x => x.id), ['c', 'b', 'a']); assert.deepEqual(lista.map(x => x.id), ['a', 'b', 'c']);
});
t('ordenarNotas: empate total se resolve pelo código (a ordem não muda de uma leitura para outra)', () => {
  const x = nota({ id: 'x' }), y = nota({ id: 'y' });
  assert.deepEqual(N.ordenarNotas([y, x]).map(n => n.id), ['x', 'y']);
});
t('notasDoEmpenho e notasAtivasPorEmpenho: só as do empenho; a cancelada não conta como ativa', () => {
  const lista = [nota({ id: 'a', empenho_id: 'E1' }), nota({ id: 'b', empenho_id: 'E1', situacao: 'cancelada' }), nota({ id: 'c', empenho_id: 'E3' }), nota({ id: 'd', empenho_id: 'E1' })];
  assert.deepEqual(N.notasDoEmpenho(lista, 'E1').map(n => n.id), ['a', 'b', 'd']);
  assert.deepEqual([...N.notasAtivasPorEmpenho(lista)], [['E1', 2], ['E3', 1]]);
  assert.deepEqual([...N.notasAtivasPorEmpenho([])], []);
});

// ── a situação do pagamento (derivada das datas, nunca gravada) ──
t('situacaoDoPagamento: paga tem o dia do pagamento (mesmo com o previsto vencido); cancelada não deve nada', () => {
  assert.equal(N.situacaoDoPagamento(nota({ pago_em: '2026-11-25', pagamento_previsto_em: '2026-11-20' }), HOJE), 'paga');
  assert.equal(N.situacaoDoPagamento(nota({ situacao: 'cancelada', pago_em: '2026-11-25' }), HOJE), 'cancelada');
  assert.equal(N.situacaoDoPagamento(nota({ situacao: 'cancelada', pagamento_previsto_em: '2026-11-01' }), HOJE), 'cancelada');
});
t('situacaoDoPagamento: atrasada só quando o previsto JÁ passou (o dia previsto ainda não é atraso); sem previsto ou com dia que não existe fica a receber', () => {
  assert.equal(N.situacaoDoPagamento(nota({ pagamento_previsto_em: '2026-11-30' }), HOJE), 'atrasada');
  assert.equal(N.situacaoDoPagamento(nota({ pagamento_previsto_em: HOJE }), HOJE), 'a_receber');
  assert.equal(N.situacaoDoPagamento(nota({ pagamento_previsto_em: '2026-12-02' }), HOJE), 'a_receber');
  assert.equal(N.situacaoDoPagamento(nota({}), HOJE), 'a_receber');
  assert.equal(N.situacaoDoPagamento(nota({ pagamento_previsto_em: '2026-02-30' }), HOJE), 'a_receber');
});
t('diasDeAtraso: conta os dias desde o previsto; 0 se não está atrasada (paga, cancelada, no prazo)', () => {
  assert.equal(N.diasDeAtraso(nota({ pagamento_previsto_em: '2026-11-30' }), HOJE), 1);
  assert.equal(N.diasDeAtraso(nota({ pagamento_previsto_em: '2026-11-28' }), HOJE), 3);
  assert.equal(N.diasDeAtraso(nota({ pagamento_previsto_em: HOJE }), HOJE), 0);
  assert.equal(N.diasDeAtraso(nota({ pagamento_previsto_em: '2026-11-01', pago_em: '2026-11-25' }), HOJE), 0);
  assert.equal(N.diasDeAtraso(nota({ pagamento_previsto_em: '2026-11-01', situacao: 'cancelada' }), HOJE), 0);
});
t('textoDoPagamento: cancelada e paga (com os dias depois do previsto, no singular e no plural)', () => {
  assert.deepEqual(N.textoDoPagamento(nota({ situacao: 'cancelada' }), HOJE), { selo: 'Cancelada', familia: 'neutro', detalhe: '' });
  assert.deepEqual(N.textoDoPagamento(nota({ pago_em: '2026-11-25' }), HOJE), { selo: 'Paga', familia: 'ok', detalhe: 'em 25/11/2026' });
  assert.equal(N.textoDoPagamento(nota({ pago_em: '2026-11-25', pagamento_previsto_em: '2026-11-25' }), HOJE).detalhe, 'em 25/11/2026');
  assert.equal(N.textoDoPagamento(nota({ pago_em: '2026-11-25', pagamento_previsto_em: '2026-11-30' }), HOJE).detalhe, 'em 25/11/2026');
  assert.equal(N.textoDoPagamento(nota({ pago_em: '2026-11-26', pagamento_previsto_em: '2026-11-25' }), HOJE).detalhe, 'em 26/11/2026 · 1 dia depois do previsto');
  assert.equal(N.textoDoPagamento(nota({ pago_em: '2026-11-28', pagamento_previsto_em: '2026-11-25' }), HOJE).detalhe, 'em 28/11/2026 · 3 dias depois do previsto');
});
t('textoDoPagamento: atrasada (venceu ontem; venceu em tal dia há N dias) é vermelha', () => {
  assert.deepEqual(N.textoDoPagamento(nota({ pagamento_previsto_em: '2026-11-30' }), HOJE), { selo: 'Atrasada', familia: 'erro', detalhe: 'venceu ontem (30/11/2026)' });
  assert.deepEqual(N.textoDoPagamento(nota({ pagamento_previsto_em: '2026-11-28' }), HOJE), { selo: 'Atrasada', familia: 'erro', detalhe: 'venceu em 28/11/2026 · há 3 dias' });
});
t('textoDoPagamento: a receber (sem data, vence hoje, amanhã, em N dias)', () => {
  assert.deepEqual(N.textoDoPagamento(nota({}), HOJE), { selo: 'A receber', familia: 'info', detalhe: 'sem data prevista' });
  assert.deepEqual(N.textoDoPagamento(nota({ pagamento_previsto_em: HOJE }), HOJE), { selo: 'Vence hoje', familia: 'atencao', detalhe: 'previsto para hoje (01/12/2026)' });
  assert.deepEqual(N.textoDoPagamento(nota({ pagamento_previsto_em: '2026-12-02' }), HOJE), { selo: 'A receber', familia: 'info', detalhe: 'previsto até 02/12/2026 · amanhã' });
  assert.deepEqual(N.textoDoPagamento(nota({ pagamento_previsto_em: '2026-12-06' }), HOJE), { selo: 'A receber', familia: 'info', detalhe: 'previsto até 06/12/2026 · em 5 dias' });
  assert.equal(N.textoDoPagamento(nota({ pagamento_previsto_em: '2026-02-30' }), HOJE).detalhe, 'sem data prevista');
});

// ── os totais (em centavos inteiros) ──
const LISTA = [
  nota({ id: 'n1', valor_total: 1000, pagamento_previsto_em: '2026-12-10' }),                       // a receber, no prazo
  nota({ id: 'n2', valor_total: 2000, pagamento_previsto_em: '2026-11-25' }),                       // atrasada
  nota({ id: 'n3', valor_total: 3000, pago_em: '2026-11-28', valor_pago: 2900 }),                   // paga com retenção
  nota({ id: 'n4', valor_total: 500, pago_em: '2026-11-29' }),                                      // paga, sem valor recebido: vale o da nota
  nota({ id: 'n5', valor_total: 999, situacao: 'cancelada' }),                                      // cancelada: fora de todas as somas
  nota({ id: 'n6', valor_total: null, pagamento_previsto_em: '2026-12-05' }),                       // a receber, sem valor
];
t('resumoDasNotas: conta ativas, canceladas, a receber (com as atrasadas), atrasadas e pagas', () => {
  const r = N.resumoDasNotas(LISTA, HOJE);
  assert.equal(r.total, 6); assert.equal(r.ativas, 5); assert.equal(r.canceladas, 1); assert.equal(r.aReceber, 3); assert.equal(r.atrasadas, 1); assert.equal(r.pagas, 2);
});
t('resumoDasNotas: faturado, recebido, falta receber e atrasado somam em reais; a nota sem valor entra em semValor; a cancelada não entra em soma nenhuma', () => {
  const r = N.resumoDasNotas(LISTA, HOJE);
  assert.equal(r.faturado, 6500); assert.equal(r.recebido, 3400); assert.equal(r.faltaReceber, 3000); assert.equal(r.atrasado, 2000); assert.equal(r.semValor, 1);
});
t('resumoDasNotas: a próxima a vencer é a de pagamento previsto mais perto dentro do prazo (a atrasada e a paga não contam)', () => {
  const r = N.resumoDasNotas(LISTA, HOJE);
  assert.equal(r.proxima.dia, '2026-12-05'); assert.equal(r.proxima.nota.id, 'n6');
  assert.equal(N.resumoDasNotas([nota({ pagamento_previsto_em: '2026-11-01' }), nota({ pago_em: '2026-11-25' }), nota({})], HOJE).proxima, null);
});
t('resumoDasNotas: soma sem erro de ponto flutuante (0,1 + 0,2 = 0,3; e 0,57 + 1,15 = 1,72, que sem arredondar os centavos sai 1,7199999999999998)', () => {
  const r = N.resumoDasNotas([nota({ valor_total: 0.1 }), nota({ valor_total: 0.2 })], HOJE);
  assert.equal(r.faturado, 0.3); assert.equal(r.faltaReceber, 0.3);
  const s = N.resumoDasNotas([nota({ valor_total: 0.57 }), nota({ valor_total: 1.15 }), nota({ valor_total: 8.2, pago_em: '2026-11-30', valor_pago: 8.2 })], HOJE);
  assert.equal(s.faturado, 9.92); assert.equal(s.faltaReceber, 1.72); assert.equal(s.recebido, 8.2);
});
t('resumoDasNotas: quem não vê valores (valor ausente) tem tudo em semValor e as contas de dinheiro em zero; as contagens seguem certas', () => {
  const sem = LISTA.map(n => { const { valor_total, valor_pago, ...resto } = n; return resto; });
  const r = N.resumoDasNotas(sem, HOJE);
  assert.equal(r.semValor, 5); assert.equal(r.faturado, 0); assert.equal(r.recebido, 0); assert.equal(r.faltaReceber, 0); assert.equal(r.ativas, 5); assert.equal(r.atrasadas, 1);
});
t('resumoDasNotas: lista vazia', () => {
  assert.deepEqual(N.resumoDasNotas([], HOJE), { total: 0, ativas: 0, canceladas: 0, aReceber: 0, atrasadas: 0, pagas: 0, faturado: 0, recebido: 0, faltaReceber: 0, atrasado: 0, semValor: 0, proxima: null });
});
t('textoDoResumoDeNotas: "Nenhuma nota ativa", singular e plural, com a conta de a receber, atrasadas e pagas', () => {
  const r = (extra) => ({ total: 0, ativas: 0, canceladas: 0, aReceber: 0, atrasadas: 0, pagas: 0, faturado: 0, recebido: 0, faltaReceber: 0, atrasado: 0, semValor: 0, proxima: null, ...extra });
  assert.equal(N.textoDoResumoDeNotas(r({})), 'Nenhuma nota ativa');
  assert.equal(N.textoDoResumoDeNotas(r({ total: 2, canceladas: 2 })), 'Nenhuma nota ativa');
  assert.equal(N.textoDoResumoDeNotas(r({ ativas: 1, aReceber: 1 })), '1 nota · 1 a receber');
  assert.equal(N.textoDoResumoDeNotas(r({ ativas: 1, pagas: 1 })), '1 nota · 1 paga');
  assert.equal(N.textoDoResumoDeNotas(r({ ativas: 3, aReceber: 2, atrasadas: 1, pagas: 1 })), '3 notas · 2 a receber (1 atrasada) · 1 paga');
  assert.equal(N.textoDoResumoDeNotas(r({ ativas: 5, aReceber: 3, atrasadas: 2, pagas: 2 })), '5 notas · 3 a receber (2 atrasadas) · 2 pagas');
});

// ── os filtros e a busca ──
t('FILTROS_DE_PAGAMENTO: todos, a receber, atrasadas e pagas', () => assert.deepEqual(N.FILTROS_DE_PAGAMENTO.map(f => f.id), ['todos', 'a_receber', 'atrasadas', 'pagas']));
t('passaNoFiltroDeNotas: "Mostrar" separa ativas de canceladas (ou junta as duas)', () => {
  const a = nota({}), c = nota({ situacao: 'cancelada' });
  assert.deepEqual([N.passaNoFiltroDeNotas(a, 'ativas', 'todos', HOJE), N.passaNoFiltroDeNotas(c, 'ativas', 'todos', HOJE)], [true, false]);
  assert.deepEqual([N.passaNoFiltroDeNotas(a, 'canceladas', 'todos', HOJE), N.passaNoFiltroDeNotas(c, 'canceladas', 'todos', HOJE)], [false, true]);
  assert.deepEqual([N.passaNoFiltroDeNotas(a, 'todas', 'todos', HOJE), N.passaNoFiltroDeNotas(c, 'todas', 'todos', HOJE)], [true, true]);
});
t('passaNoFiltroDeNotas: "A receber" inclui as atrasadas; "Atrasadas" só elas; "Pagas" só as com o dia do pagamento; a cancelada nunca entra nos três', () => {
  const noPrazo = nota({ pagamento_previsto_em: '2026-12-10' }), atrasada = nota({ pagamento_previsto_em: '2026-11-25' }), paga = nota({ pago_em: '2026-11-28' }), cancelada = nota({ situacao: 'cancelada' });
  const f = (n, pg) => N.passaNoFiltroDeNotas(n, 'todas', pg, HOJE);
  assert.deepEqual([noPrazo, atrasada, paga, cancelada].map(n => f(n, 'a_receber')), [true, true, false, false]);
  assert.deepEqual([noPrazo, atrasada, paga, cancelada].map(n => f(n, 'atrasadas')), [false, true, false, false]);
  assert.deepEqual([noPrazo, atrasada, paga, cancelada].map(n => f(n, 'pagas')), [false, false, true, false]);
  assert.deepEqual([noPrazo, atrasada, paga, cancelada].map(n => f(n, 'todos')), [true, true, true, true]);
});
t('notaCombinaComABusca: procura em número, série, empresa, empenho, entrega, dias, observação e nome dos arquivos, sem acento nem maiúscula; todas as palavras têm de aparecer', () => {
  const n = nota({ numero: '1234', serie: 'A1', empresa: 'Detech', entrega_id: 'g2', pagamento_previsto_em: '2026-12-10', pago_em: '2026-11-30', observacao: 'Retenção de ISS', pdf_nome: 'Danfe-Final.pdf', xml_nome: 'nfe.xml' });
  const b = (x) => N.notaCombinaComABusca(n, x, [E1, E3]);
  assert.equal(b(''), true); assert.equal(b('   '), true);
  assert.equal(b('1234'), true); assert.equal(b('a1'), true); assert.equal(b('DETECH'), true); assert.equal(b('ne0001'), true); assert.equal(b('entrega 2'), true);
  assert.equal(b('20/11/2026'), true); assert.equal(b('10/12/2026'), true); assert.equal(b('30/11/2026'), true);
  assert.equal(b('retencao'), true); assert.equal(b('RETENÇÃO iss'), true); assert.equal(b('danfe'), true); assert.equal(b('nfe.xml'), true);
  // cada palavra é procurada à parte (não importa a ordem nem se estão juntas): "entrega 7" falha porque nenhum "7" aparece em lugar nenhum da nota
  assert.equal(b('ne0001 detech 1234'), true); assert.equal(b('ne0001 xxxx'), false); assert.equal(b('9999'), false); assert.equal(b('entrega 7'), false); assert.equal(b('ne0003'), false);
  // sem entrega a nota não casa com "entrega 2"; empenho que a leitura não trouxe não derruba a busca
  assert.equal(N.notaCombinaComABusca(nota({}), 'entrega', [E1]), false);
  assert.equal(N.notaCombinaComABusca(nota({ empenho_id: 'sumiu' }), '1234', [E1]), true);
});

// ── o formulário ──
t('formDaNovaNota: a empresa é a da ata, o dia é hoje e o resto nasce vazio; o empenho já vem escolhido se só há um ativo', () => {
  assert.deepEqual(N.formDaNovaNota({ empresa: 'Detech' }, HOJE, [E1, E2], ''), { empenho_id: 'E1', entrega_id: '', empresa: 'Detech', numero: '', serie: '', data_emissao: HOJE, valor_total: '', pagamento_previsto_em: '', pago_em: '', valor_pago: '', observacao: '' });
  assert.equal(N.formDaNovaNota({ empresa: 'ACN' }, HOJE, [E1, E3], '').empenho_id, '');
  assert.equal(N.formDaNovaNota({ empresa: 'ACN' }, HOJE, [E1, E3], 'E3').empenho_id, 'E3');
  assert.equal(N.formDaNovaNota({ empresa: 'ACN' }, HOJE, [E1, E2, E3], 'E2').empenho_id, '');
  assert.equal(N.formDaNovaNota({ empresa: 'ACN' }, HOJE, [E2], '').empenho_id, '');
  assert.equal(N.formDaNovaNota({ empresa: 'ACN' }, HOJE, [], '').empenho_id, '');
});
t('formDaNota: tudo como texto (o que é nulo vira vazio) e formDaNotaMudou só diz "mudou" quando alguém digita', () => {
  const f = N.formDaNota(nota({ serie: null, valor_total: 5000.5, valor_pago: null, pago_em: null }));
  assert.deepEqual(f, { empenho_id: 'E1', entrega_id: '', empresa: 'ACN', numero: '1234', serie: '', data_emissao: '2026-11-20', valor_total: '5000.5', pagamento_previsto_em: '', pago_em: '', valor_pago: '', observacao: '' });
  assert.equal(N.formDaNotaMudou(f, { ...f }), false); assert.equal(N.formDaNotaMudou(f, { ...f, observacao: 'x' }), true);
  assert.equal(N.formDaNota(nota({ valor_total: undefined })).valor_total, '');
});
t('notaRepetida: mesma empresa, série e número (sem contar zeros à esquerda nem maiúscula); ela mesma, a cancelada, outra empresa e outra série não contam', () => {
  const ja = [nota({ id: 'a', numero: '001234' }), nota({ id: 'b', numero: 'AB-9', serie: 'X' }), nota({ id: 'c', numero: '77', situacao: 'cancelada' }), nota({ id: 'd', numero: '55', empresa: 'Detech' })];
  assert.equal(N.notaRepetida({ empresa: 'ACN', numero: '1234', serie: '' }, ja, null).id, 'a');
  assert.equal(N.notaRepetida({ empresa: 'ACN', numero: 'ab-9', serie: 'x' }, ja, null).id, 'b');
  assert.equal(N.notaRepetida({ empresa: 'ACN', numero: '1234', serie: '' }, ja, 'a'), null);
  assert.equal(N.notaRepetida({ empresa: 'ACN', numero: '77', serie: '' }, ja, null), null);
  assert.equal(N.notaRepetida({ empresa: 'ACN', numero: '55', serie: '' }, ja, null), null);
  assert.equal(N.notaRepetida({ empresa: 'Detech', numero: '55', serie: '' }, ja, null).id, 'd');
  assert.equal(N.notaRepetida({ empresa: 'ACN', numero: '1234', serie: '2' }, ja, null), null);
  assert.equal(N.notaRepetida({ empresa: 'ACN', numero: '  ', serie: '' }, ja, null), null);
});

// ── a recusa da nota nova ──
t('erroDaNota: uma nota completa e certa não tem erro', () => assert.equal(erro(), ''));
t('erroDaNota (LN001 e LN005): o empenho é obrigatório, tem de existir e estar ativo', () => {
  assert.equal(erro({ empenho_id: '' }), 'Escolha o empenho a que a nota pertence.');
  assert.equal(erro({ empenho_id: 'fantasma' }), 'Não achei este empenho (talvez a lista esteja antiga). Releia e faça de novo.');
  assert.equal(erro({ empenho_id: 'E2' }), 'O empenho 2026NE0002 está cancelado: não se lança nota nele.');
  assert.equal(erro({ empenho_id: 'E3' }), '');
});
t('erroDaNota (LN010 a LN012): número obrigatório e até 20; série até 10; os espaços das pontas não contam', () => {
  assert.equal(erro({ numero: '' }), 'O número da nota é obrigatório.'); assert.equal(erro({ numero: '   ' }), 'O número da nota é obrigatório.');
  assert.equal(erro({ numero: 'x'.repeat(20) }), ''); assert.equal(erro({ numero: 'x'.repeat(21) }), 'O número da nota aceita até 20 letras ou números.');
  assert.equal(erro({ numero: ' ' + 'x'.repeat(20) + ' ' }), '');
  assert.equal(erro({ serie: 'x'.repeat(10) }), ''); assert.equal(erro({ serie: 'x'.repeat(11) }), 'A série da nota aceita até 10 letras ou números.');
});
t('erroDaNota (LN017): a empresa é ACN ou Detech', () => {
  assert.equal(erro({ empresa: '' }), 'Diga qual empresa emitiu a nota: ACN ou Detech.'); assert.equal(erro({ empresa: 'Outra' }), 'Diga qual empresa emitiu a nota: ACN ou Detech.');
  assert.equal(erro({ empresa: 'Detech' }), '');
});
t('erroDaNota (LN013 e LN014): a emissão é obrigatória, existe, não é no futuro nem antes de 2000; hoje vale', () => {
  assert.equal(erro({ data_emissao: '' }), 'O dia da emissão da nota é obrigatório.');
  assert.equal(erro({ data_emissao: '2026-02-30' }), 'O dia da emissão não é uma data válida.');
  assert.equal(erro({ data_emissao: 'ontem' }), 'O dia da emissão não é uma data válida.');
  assert.equal(erro({ data_emissao: '2026-12-02' }), 'O dia da emissão (02/12/2026) não pode ser no futuro nem antes de 2000. Confira o dia.');
  assert.equal(erro({ data_emissao: '1999-12-31' }), 'O dia da emissão (31/12/1999) não pode ser no futuro nem antes de 2000. Confira o dia.');
  assert.equal(erro({ data_emissao: HOJE }), ''); assert.equal(erro({ data_emissao: '2000-01-01' }), '');
});
t('erroDaNota (LN015 e LN016): o pagamento previsto existe, não é antes da emissão e não passa de 3 anos', () => {
  assert.equal(erro({ pagamento_previsto_em: '2026-02-30' }), 'O pagamento previsto não é uma data válida.');
  assert.equal(erro({ pagamento_previsto_em: '2026-11-19' }), 'O pagamento previsto não pode ser antes da emissão da nota.');
  assert.equal(erro({ pagamento_previsto_em: '2026-11-20' }), '');
  assert.equal(erro({ pagamento_previsto_em: '2029-11-20' }), '');
  assert.equal(erro({ pagamento_previsto_em: '2029-11-21' }), 'O pagamento previsto (21/11/2029) está a mais de 3 anos da emissão: confira o ano.');
  assert.equal(erro({ pagamento_previsto_em: '' }), '');
});
t('erroDaNota (LN018 e LN019): o dia do pagamento existe, não é antes da emissão e não é no futuro; hoje vale', () => {
  assert.equal(erro({ pago_em: '2026-02-30' }), 'O dia do pagamento não é uma data válida.');
  assert.equal(erro({ pago_em: '2026-11-19' }), 'O dia do pagamento não pode ser antes da emissão da nota.');
  assert.equal(erro({ pago_em: '2026-12-02' }), 'O dia do pagamento está no futuro. Registre só o pagamento que já aconteceu.');
  assert.equal(erro({ pago_em: HOJE }), ''); assert.equal(erro({ pago_em: '2026-11-20' }), '');
});
t('erroDaNota (LN025): a observação aceita até 2.000 letras', () => {
  assert.equal(erro({ observacao: 'x'.repeat(2000) }), ''); assert.equal(erro({ observacao: 'x'.repeat(2001) }), 'A observação da nota aceita até 2.000 letras.');
});
t('erroDaNota (LN022 e LN023): a entrega tem de ser do mesmo empenho e estar valendo; sem entrega é permitido', () => {
  assert.equal(erro({ entrega_id: '' }), '');
  assert.equal(erro({ entrega_id: 'g2' }), ''); assert.equal(erro({ entrega_id: 'g1' }), '');
  assert.equal(erro({ entrega_id: 'g9' }), 'Escolha uma entrega deste mesmo empenho (talvez a lista de entregas esteja antiga). Releia e faça de novo.');
  assert.equal(erro({ entrega_id: 'fantasma' }), 'Escolha uma entrega deste mesmo empenho (talvez a lista de entregas esteja antiga). Releia e faça de novo.');
  assert.equal(erro({ entrega_id: 'g3' }), 'A entrega 3 está cancelada: escolha outra ou deixe a nota sem entrega.');
  assert.equal(erro({ empenho_id: 'E3', entrega_id: 'g9' }), '');
});
t('erroDaNota (LN020, LN026 a LN030): o valor da nota é obrigatório e maior que zero; o recebido não tem letra nem mais de 2 casas e pede o dia do pagamento', () => {
  assert.equal(erro({ valor_total: '' }), 'Diga o valor da nota.');
  assert.equal(erro({ valor_total: 'abc' }), 'O valor da nota "abc" não é um número válido.');
  assert.equal(erro({ valor_total: '-5' }), 'O valor da nota "-5" não é um número válido.');
  assert.equal(erro({ valor_total: '0' }), 'O valor da nota tem de ser maior que zero.');
  assert.equal(erro({ valor_total: '5000.5' }), ''); assert.equal(erro({ valor_total: '5.000,50' }), ''); assert.equal(erro({ valor_total: '0.01' }), '');
  assert.equal(erro({ valor_total: '10,123' }), 'Os valores aceitam no máximo 2 casas decimais (centavos).');
  assert.equal(erro({ pago_em: HOJE, valor_pago: 'x' }), 'O valor recebido "x" não é um número válido.');
  assert.equal(erro({ pago_em: HOJE, valor_pago: '10,123' }), 'Os valores aceitam no máximo 2 casas decimais (centavos).');
  assert.equal(erro({ pago_em: HOJE, valor_pago: '4900' }), ''); assert.equal(erro({ pago_em: HOJE, valor_pago: '0' }), ''); assert.equal(erro({ pago_em: HOJE, valor_pago: '' }), '');
  assert.equal(erro({ valor_pago: '4900' }), 'Diga o dia do pagamento para registrar o valor recebido.');
  // o recebido acima do valor da nota não é erro (só o banco avisa depois de gravar: juros ou multa pagos pelo órgão)
  assert.equal(erro({ pago_em: HOJE, valor_pago: '9999' }), '');
});
t('erroDaNota: quem NÃO vê valores não tem nenhuma regra de dinheiro (nem o valor sabe que existe)', () => {
  const c = ctx({ veValores: false });
  assert.equal(erro({ valor_total: '' }, c), ''); assert.equal(erro({ valor_total: 'abc' }, c), ''); assert.equal(erro({ valor_total: '0', valor_pago: '1' }, c), '');
});
t('erroDaNota (LN021): a mesma nota (empresa, série e número) já lançada recusa e diz onde; a cancelada, outra empresa e outra série não impedem; sem a lista da ata não confere', () => {
  const ja = [nota({ id: 'a', numero: '001234', empenho_id: 'E1' })];
  // a frase diz a nota que JÁ existe, escrita do jeito que foi lançada (001234), como a do banco
  assert.equal(erro({ numero: '1234' }, ctx({ notas: ja })), 'A nota 001234 da ACN já está lançada nesta ata ou contrato, empenho 2026NE0001. Confira o número, a série ou a empresa.');
  assert.equal(erro({ numero: '1234', empresa: 'Detech' }, ctx({ notas: ja })), '');
  assert.equal(erro({ numero: '1234', serie: '1' }, ctx({ notas: ja })), '');
  assert.equal(erro({ numero: '1234' }, ctx({ notas: [nota({ id: 'a', numero: '1234', situacao: 'cancelada' })] })), '');
  assert.equal(erro({ numero: '1234' }, ctx({ notas: undefined })), '');
  const comSerie = [nota({ id: 'b', numero: '55', serie: '3', empenho_id: 'E3' })];
  assert.equal(erro({ numero: '55', serie: '3' }, ctx({ notas: comSerie })), 'A nota 55 (série 3) da ACN já está lançada nesta ata ou contrato, empenho 2026NE0003. Confira o número, a série ou a empresa.');
});

// ── a correção de uma nota que já existe ──
t('erroDaNota (correção): a nota antiga SEM valor corrige outro campo sem pedir o valor; apagar o valor que já existia é recusado', () => {
  const semValor = nota({ valor_total: null });
  const f = { ...N.formDaNota(semValor), observacao: 'conferida' };
  assert.equal(N.erroDaNota(f, ctx({ original: semValor })), '');
  const comValor = nota({ valor_total: 5000 });
  assert.equal(N.erroDaNota({ ...N.formDaNota(comValor), valor_total: '' }, ctx({ original: comValor })), 'Diga o valor da nota.');
  assert.equal(N.erroDaNota({ ...N.formDaNota(comValor), valor_total: '5000.00' }, ctx({ original: comValor })), '');
});
t('erroDaNota (correção): o empenho da nota cancelado depois e a entrega cancelada depois NÃO travam a correção; escolher uma entrega cancelada agora continua recusado', () => {
  const noCancelado = nota({ empenho_id: 'E2' });
  assert.equal(N.erroDaNota({ ...N.formDaNota(noCancelado), observacao: 'x' }, ctx({ original: noCancelado })), '');
  const naCancelada = nota({ entrega_id: 'g3' });
  assert.equal(N.erroDaNota({ ...N.formDaNota(naCancelada), observacao: 'x' }, ctx({ original: naCancelada })), '');
  const livre = nota({});
  assert.equal(N.erroDaNota({ ...N.formDaNota(livre), entrega_id: 'g3' }, ctx({ original: livre })), 'A entrega 3 está cancelada: escolha outra ou deixe a nota sem entrega.');
});
t('erroDaNota (correção): a repetição só é conferida se mexeu em empresa, número ou série (a nota antiga duplicada não trava outra correção)', () => {
  const a = nota({ id: 'a', numero: '1234' }), b = nota({ id: 'b', numero: '1234' });
  assert.equal(N.erroDaNota({ ...N.formDaNota(a), observacao: 'x' }, ctx({ original: a, notas: [a, b] })), '');
  assert.equal(N.erroDaNota({ ...N.formDaNota(a), numero: '9999' }, ctx({ original: a, notas: [a, b] })), '');
  const c = nota({ id: 'c', numero: '5555' });
  assert.match(N.erroDaNota({ ...N.formDaNota(c), numero: '1234' }, ctx({ original: c, notas: [a, c] })), /^A nota 1234 da ACN já está lançada/);
  // mexer SÓ na empresa ou SÓ na série também confere (o número é o mesmo da outra nota)
  const deOutra = nota({ id: 'd', numero: '1234', empresa: 'Detech' });
  assert.match(N.erroDaNota({ ...N.formDaNota(deOutra), empresa: 'ACN' }, ctx({ original: deOutra, notas: [a, deOutra] })), /^A nota 1234 da ACN já está lançada/);
  const comSerie = nota({ id: 'e', numero: '1234', serie: '2' });
  assert.match(N.erroDaNota({ ...N.formDaNota(comSerie), serie: '' }, ctx({ original: comSerie, notas: [a, comSerie] })), /^A nota 1234 da ACN já está lançada/);
  // a nota não se repete contra ela mesma
  assert.equal(N.erroDaNota({ ...N.formDaNota(a), serie: '' }, ctx({ original: a, notas: [a] })), '');
});
t('erroDaNota (correção): registrar o pagamento exige o dia; tirar o pagamento é permitido', () => {
  const n = nota({});
  assert.equal(N.erroDaNota({ ...N.formDaNota(n), pago_em: '2026-11-30', valor_pago: '4900' }, ctx({ original: n })), '');
  assert.equal(N.erroDaNota({ ...N.formDaNota(n), valor_pago: '4900' }, ctx({ original: n })), 'Diga o dia do pagamento para registrar o valor recebido.');
  const paga = nota({ pago_em: '2026-11-30', valor_pago: 4900 });
  assert.equal(N.erroDaNota({ ...N.formDaNota(paga), pago_em: '', valor_pago: '' }, ctx({ original: paga })), '');
});

// ── os arquivos da nota ──
t('erroDoArquivoDaNota: a extensão tem de ser a do tipo (maiúscula vale), não pode estar vazio, passar de 20 MB nem ter nome de mais de 200 letras', () => {
  const MB = 1024 * 1024;
  assert.equal(N.erroDoArquivoDaNota('pdf', { name: 'nota.pdf', size: 1000 }), ''); assert.equal(N.erroDoArquivoDaNota('pdf', { name: 'NOTA.PDF', size: 1000 }), '');
  assert.equal(N.erroDoArquivoDaNota('xml', { name: 'nfe.xml', size: 1000 }), '');
  assert.equal(N.erroDoArquivoDaNota('pdf', { name: 'nota.txt', size: 1000 }), 'O PDF da nota tem de ser um arquivo .pdf.');
  assert.equal(N.erroDoArquivoDaNota('xml', { name: 'nota.pdf', size: 1000 }), 'O XML da nota tem de ser um arquivo .xml.');
  assert.equal(N.erroDoArquivoDaNota('pdf', { name: 'pdf', size: 1000 }), 'O PDF da nota tem de ser um arquivo .pdf.');
  assert.equal(N.erroDoArquivoDaNota('pdf', { name: 'nota.pdf', size: 0 }), 'O arquivo "nota.pdf" está vazio.');
  assert.equal(N.erroDoArquivoDaNota('pdf', { name: 'nota.pdf', size: 20 * MB }), ''); assert.equal(N.erroDoArquivoDaNota('pdf', { name: 'nota.pdf', size: 20 * MB + 1 }), 'O PDF tem mais de 20 MB. Reduza o arquivo.');
  assert.equal(N.erroDoArquivoDaNota('xml', { name: 'nfe.xml', size: 20 * MB + 1 }), 'O XML tem mais de 20 MB. Reduza o arquivo.');
  assert.equal(N.erroDoArquivoDaNota('pdf', { name: 'x'.repeat(196) + '.pdf', size: 10 }), ''); assert.equal(N.erroDoArquivoDaNota('pdf', { name: 'x'.repeat(197) + '.pdf', size: 10 }), 'O nome do arquivo aceita até 200 letras.');
  assert.equal(N.LIMITE_DO_ARQUIVO_DA_NOTA_MB, 20);
});
t('caminhoDoArquivoDaNota: dentro da pasta DESTA ata (é a que o banco aceita), com a hora no nome e o nome sem acento nem símbolo', () => {
  const c = N.caminhoDoArquivoDaNota('L1', 'I1', 'pdf', 'Nota Fiscal nº 12.pdf', 1700000000000);
  assert.equal(c, 'licitacoes/L1/instrumentos/I1/notas/1700000000000_pdf_Nota_Fiscal_n_12.pdf');
  assert.equal(N.caminhoDoArquivoDaNota('L1', 'I1', 'xml', 'NFe — Prefeitura (1).XML', 5), 'licitacoes/L1/instrumentos/I1/notas/5_xml_NFe_Prefeitura_1.xml');
  assert.notEqual(N.caminhoDoArquivoDaNota('L1', 'I1', 'pdf', 'a.pdf', 1), N.caminhoDoArquivoDaNota('L1', 'I1', 'pdf', 'a.pdf', 2));
  assert.notEqual(N.caminhoDoArquivoDaNota('L1', 'I1', 'pdf', 'a.pdf', 1), N.caminhoDoArquivoDaNota('L1', 'I1', 'xml', 'a.xml', 1));
});

// ── o que vai ao banco ──
t('payloadDaNota (nota nova): leva o empenho e todos os campos, sem os espaços das pontas; o dinheiro só para quem vê valores', () => {
  const f = fN({ numero: ' 1234 ', serie: ' 1 ', observacao: ' ok ', valor_total: ' 5000 ', pago_em: '2026-11-30', valor_pago: ' 4900 ', pagamento_previsto_em: '2026-12-10', entrega_id: 'g1' });
  assert.deepEqual(N.payloadDaNota(f, { original: null, veValores: true }), { empenho_id: 'E1', empresa: 'ACN', numero: '1234', serie: '1', data_emissao: '2026-11-20', entrega_id: 'g1',
    pagamento_previsto_em: '2026-12-10', pago_em: '2026-11-30', observacao: 'ok', valor_total: '5000', valor_pago: '4900' });
  const sem = N.payloadDaNota(f, { original: null, veValores: false });
  assert.equal('valor_total' in sem, false); assert.equal('valor_pago' in sem, false); assert.equal(sem.empenho_id, 'E1');
});
t('payloadDaNota (correção): nada mudou = nada vai; vai só o que mudou e o empenho nunca vai', () => {
  const o = nota({ serie: '1', observacao: 'a' });
  const base = N.formDaNota(o);
  assert.deepEqual(N.payloadDaNota(base, { original: o, veValores: true }), {});
  assert.deepEqual(N.payloadDaNota({ ...base, observacao: ' b ' }, { original: o, veValores: true }), { observacao: 'b' });
  assert.deepEqual(N.payloadDaNota({ ...base, numero: '99', empenho_id: 'E3' }, { original: o, veValores: true }), { numero: '99' });
  assert.deepEqual(N.payloadDaNota({ ...base, pago_em: '2026-11-30', valor_pago: '4900' }, { original: o, veValores: true }), { pago_em: '2026-11-30', valor_pago: '4900' });
});
t('payloadDaNota (correção): o mesmo dinheiro escrito de outro jeito não conta como mudança; outro valor conta; sem "Ver valores" o dinheiro nunca vai', () => {
  const o = nota({ valor_total: 5000, pago_em: '2026-11-30', valor_pago: 4900.5 });
  const base = N.formDaNota(o);
  assert.deepEqual(N.payloadDaNota({ ...base, valor_total: '5000.00', valor_pago: '4.900,50' }, { original: o, veValores: true }), {});
  assert.deepEqual(N.payloadDaNota({ ...base, valor_total: '5100' }, { original: o, veValores: true }), { valor_total: '5100' });
  assert.deepEqual(N.payloadDaNota({ ...base, valor_total: '5100', observacao: 'x' }, { original: o, veValores: false }), { observacao: 'x' });
  // vazio e zero NÃO são o mesmo valor: a nota antiga sem valor que ganha "0" tem de mandar o 0 (para o banco recusar com a frase certa)
  const semValor = nota({ valor_total: null });
  assert.deepEqual(N.payloadDaNota({ ...N.formDaNota(semValor), valor_total: '0' }, { original: semValor, veValores: true }), { valor_total: '0' });
  assert.deepEqual(N.payloadDaNota(N.formDaNota(semValor), { original: semValor, veValores: true }), {});
});
t('payloadDaNota (correção): tirar o pagamento leva o dia e o valor recebido vazios', () => {
  const o = nota({ pago_em: '2026-11-30', valor_pago: 4900 });
  assert.deepEqual(N.payloadDaNota({ ...N.formDaNota(o), pago_em: '', valor_pago: '' }, { original: o, veValores: true }), { pago_em: '', valor_pago: '' });
});
t('payloadDaNota (arquivos): o arquivo novo leva o endereço e o nome; retirar só vale na correção; "não mexe" não leva nada', () => {
  const novo = { valor: 'privado:licitacoes/L1/instrumentos/I1/notas/1_pdf_a.pdf', nome: 'a.pdf' };
  const o = nota({ pdf_arquivo: 'privado:x', pdf_nome: 'x.pdf', xml_arquivo: 'privado:y', xml_nome: 'y.xml' });
  assert.deepEqual(N.payloadDaNota(N.formDaNota(o), { original: o, veValores: true, pdf: novo }), { pdf_arquivo: novo.valor, pdf_nome: 'a.pdf' });
  assert.deepEqual(N.payloadDaNota(N.formDaNota(o), { original: o, veValores: true, xml: null }), { xml_arquivo: null });
  assert.deepEqual(N.payloadDaNota(N.formDaNota(o), { original: o, veValores: true, pdf: undefined, xml: undefined }), {});
  const nova = N.payloadDaNota(fN(), { original: null, veValores: true, pdf: novo, xml: null });
  assert.equal(nova.pdf_arquivo, novo.valor); assert.equal(nova.pdf_nome, 'a.pdf'); assert.equal('xml_arquivo' in nova, false);
});

// ── as entregas que a nota pode cobrir ──
t('entregasParaANota: as ativas em ordem de número; a que a nota já cobria continua na lista mesmo cancelada; sem empenho, vazio', () => {
  assert.deepEqual(N.entregasParaANota(E1, null).map(g => g.id), ['g1', 'g2']);
  assert.deepEqual(N.entregasParaANota(E1, 'g3').map(g => g.id), ['g1', 'g2', 'g3']);
  assert.deepEqual(N.entregasParaANota(undefined, null), []); assert.deepEqual(N.entregasParaANota({ entregas: [] }, 'g1'), []);
  assert.deepEqual(E1.entregas.map(g => g.id), ['g2', 'g3', 'g1']);
});
t('rotuloDaEntregaDaNota: "Entrega 2 · 28/11/2026" e, se cancelada, "(cancelada)"', () => {
  assert.equal(N.rotuloDaEntregaDaNota(G2), 'Entrega 2 · 28/11/2026'); assert.equal(N.rotuloDaEntregaDaNota(G3), 'Entrega 3 · 25/11/2026 (cancelada)');
});

// ── cancelar e lançar ──
t('erroDoMotivoDoCancelamentoDaNota (LN040): 5 letras ou mais, sem contar os espaços das pontas', () => {
  const msg = 'Diga o motivo do cancelamento (5 letras ou mais).';
  assert.equal(N.erroDoMotivoDoCancelamentoDaNota(''), msg); assert.equal(N.erroDoMotivoDoCancelamentoDaNota('abcd'), msg); assert.equal(N.erroDoMotivoDoCancelamentoDaNota(' abcd '), msg);
  assert.equal(N.erroDoMotivoDoCancelamentoDaNota('abcde'), ''); assert.equal(N.erroDoMotivoDoCancelamentoDaNota('  digitada errado '), '');
});
t('motivoQueNaoCancelaANota (LN041 e LN042): a cancelada e a PAGA não se cancelam; a ativa sem pagamento sim', () => {
  assert.equal(N.motivoQueNaoCancelaANota({ situacao: 'cancelada', numero: '1', pago_em: null }), 'Esta nota já está cancelada.');
  assert.equal(N.motivoQueNaoCancelaANota({ situacao: 'ativa', numero: '1234', pago_em: '2026-11-30' }), 'A nota 1234 tem o pagamento registrado (30/11/2026). Tire o pagamento (editando a nota) antes de cancelar.');
  assert.equal(N.motivoQueNaoCancelaANota({ situacao: 'ativa', numero: '1234', pago_em: null }), '');
});
t('motivoQueNaoCancelaOEmpenhoPorNotas (LE044): só a nota ATIVA do próprio empenho trava; uma nota no singular, várias no plural, os números em ordem, até 5 e "e mais N"', () => {
  const E = { id: 'E1', numero_ne: '2026NE0001' };
  const fim = 'Cancele as notas dele primeiro (cada uma com o motivo) e depois cancele o empenho.';
  assert.equal(N.motivoQueNaoCancelaOEmpenhoPorNotas(E, []), '');
  assert.equal(N.motivoQueNaoCancelaOEmpenhoPorNotas(E, [nota({ situacao: 'cancelada' }), nota({ empenho_id: 'E2' })]), '', 'a cancelada e a de outro empenho não travam');
  assert.equal(N.motivoQueNaoCancelaOEmpenhoPorNotas(E, [nota({ numero: '1001' })]), `O empenho 2026NE0001 tem uma nota fiscal lançada (1001). ${fim}`);
  assert.equal(N.motivoQueNaoCancelaOEmpenhoPorNotas(E, [nota({ numero: '1002' }), nota({ numero: '1001' }), nota({ numero: '1000', situacao: 'cancelada' })]), `O empenho 2026NE0001 tem 2 notas fiscais lançadas (1001, 1002). ${fim}`);
  const cinco = ['5', '4', '3', '2', '1'].map(n => nota({ numero: n }));
  assert.equal(N.motivoQueNaoCancelaOEmpenhoPorNotas(E, cinco), `O empenho 2026NE0001 tem 5 notas fiscais lançadas (1, 2, 3, 4, 5). ${fim}`, 'com 5 não há "e mais"');
  assert.equal(N.motivoQueNaoCancelaOEmpenhoPorNotas(E, [...cinco, nota({ numero: '6' }), nota({ numero: '7' })]), `O empenho 2026NE0001 tem 7 notas fiscais lançadas (1, 2, 3, 4, 5 e mais 2). ${fim}`);
});
t('motivoQueNaoCancelaAEntregaPorNotas (LG042): só a nota ATIVA ligada à própria entrega trava; "à nota fiscal" no singular, "a N notas fiscais (…)" no plural, até 5 e "e mais N"', () => {
  const G = { id: 'g1', numero: 1 };
  const fim = 'Tire a ligação (editando a nota) ou cancele a nota antes de cancelar a entrega.';
  assert.equal(N.motivoQueNaoCancelaAEntregaPorNotas(G, []), '');
  assert.equal(N.motivoQueNaoCancelaAEntregaPorNotas(G, [nota({ entrega_id: 'g1', situacao: 'cancelada' }), nota({ entrega_id: 'g2' }), nota({ entrega_id: null })]), '', 'a cancelada, a de outra entrega e a sem entrega não travam');
  assert.equal(N.motivoQueNaoCancelaAEntregaPorNotas(G, [nota({ entrega_id: 'g1', numero: '1001' })]), `A entrega 1 está ligada à nota fiscal 1001. ${fim}`);
  assert.equal(N.motivoQueNaoCancelaAEntregaPorNotas({ id: 'g1', numero: 3 }, [nota({ entrega_id: 'g1', numero: '1002' }), nota({ entrega_id: 'g1', numero: '1001' })]), `A entrega 3 está ligada a 2 notas fiscais (1001, 1002). ${fim}`);
  const seis = ['6', '5', '4', '3', '2', '1'].map(n => nota({ entrega_id: 'g1', numero: n }));
  assert.equal(N.motivoQueNaoCancelaAEntregaPorNotas(G, seis), `A entrega 1 está ligada a 6 notas fiscais (1, 2, 3, 4, 5 e mais 1). ${fim}`);
});
t('motivoQueNaoLancaNota: sem empenho ATIVO não há contra o que lançar (a ata encerrada recebe nota)', () => {
  const msg = 'Esta ata ou contrato não tem empenho ativo. A nota é lançada contra um empenho: registre o empenho primeiro, na aba Empenhos e entregas.';
  assert.equal(N.motivoQueNaoLancaNota([]), msg); assert.equal(N.motivoQueNaoLancaNota([E2]), msg);
  assert.equal(N.motivoQueNaoLancaNota([E1, E2]), ''); assert.equal(N.motivoQueNaoLancaNota([E3]), '');
});

// ── o que fazer com a tela quando o banco recusa ──
t('modoDeReleituraDaNota: a tela estava velha (atualiza sem fechar), a nota mudou (fecha e lê) ou o erro é do que foi digitado (nada)', () => {
  for (const c of ['LN001', 'LN005', 'LN022', 'LN023', 'LN042', 'LN052']) assert.equal(N.modoDeReleituraDaNota(c, true), 'atualizar', c);
  for (const c of ['LN001', 'LN005', 'LN022', 'LN023', 'LN042', 'LN052']) assert.equal(N.modoDeReleituraDaNota(c, false), 'atualizar', c + ' (mesmo sem o aviso de reler)');
  for (const c of ['LN002', 'LN003', 'LN004']) assert.equal(N.modoDeReleituraDaNota(c, true), 'fechar', c);
  for (const c of ['LN010', 'LN014', 'LN021', 'LN030', 'LN040', 'LN041', 'LN050']) assert.equal(N.modoDeReleituraDaNota(c, false), '', c);
  assert.equal(N.modoDeReleituraDaNota(undefined, false), ''); assert.equal(N.modoDeReleituraDaNota(undefined, true), 'fechar'); assert.equal(N.modoDeReleituraDaNota('LN999', true), 'fechar');
});
t('textoDaEntradaDaNota: o texto que o banco escreveu vale; sem ele, a frase de reserva de cada ação', () => {
  assert.equal(N.textoDaEntradaDaNota({ em: '', por: 'X', acao: 'criada', texto: 'lançou a nota 5' }), 'lançou a nota 5');
  assert.equal(N.textoDaEntradaDaNota({ em: '', por: 'X', acao: 'criada' }), 'lançou a nota');
  assert.equal(N.textoDaEntradaDaNota({ em: '', por: 'X', acao: 'cancelada', motivo: 'duplicada' }), 'cancelou a nota (duplicada)');
  assert.equal(N.textoDaEntradaDaNota({ em: '', por: 'X', acao: 'cancelada' }), 'cancelou a nota (sem motivo informado)');
  assert.equal(N.textoDaEntradaDaNota({ em: '', por: 'X', acao: 'editada', campos: ['observação', 'valor'] }), 'editou a nota: observação, valor');
  assert.equal(N.textoDaEntradaDaNota({ em: '', por: 'X', acao: 'editada' }), 'editou a nota: dados');
});

// ── a tela e o banco concordam ──
t('os códigos de erro que a tela conhece existem no SQL da L4b e o banco manda reler os mesmos que a tela atualiza ou fecha', () => {
  const sql = fs.readFileSync(SQL, 'utf8');
  for (const c of ['LN001', 'LN002', 'LN003', 'LN004', 'LN005', 'LN010', 'LN011', 'LN012', 'LN013', 'LN014', 'LN015', 'LN016', 'LN017', 'LN018', 'LN019', 'LN020', 'LN021', 'LN022', 'LN023', 'LN025', 'LN026', 'LN027', 'LN029', 'LN030', 'LN040', 'LN041', 'LN042', 'LN052']) {
    assert.ok(sql.includes(`'${c}|`) || sql.includes(`'${c}'`), `o SQL não tem o código ${c}`);
  }
  assert.ok(sql.includes("in ('LN001', 'LN002', 'LN003', 'LN004', 'LN005', 'LN022', 'LN023')"), 'a lista de códigos que mandam reler mudou no SQL: reveja modoDeReleituraDaNota');
});
t('as frases do LE044 e do LG042 são as mesmas na tela e no SQL, e o banco manda reler nos dois (o empenho e a entrega travados por nota)', () => {
  const sql = fs.readFileSync(SQL, 'utf8');
  // a tela monta a frase com as mesmas peças que o SQL (se uma mudar de um lado só, a pessoa leria duas frases diferentes antes e depois do clique)
  for (const peca of ["'LE044|O empenho '", "' tem '", "'uma nota fiscal lançada'", "' notas fiscais lançadas'", "' e mais '", "'). Cancele as notas dele primeiro (cada uma com o motivo) e depois cancele o empenho.'",
    "'LG042|A entrega '", "' está ligada '", "'à nota fiscal '", "' notas fiscais ('", "'. Tire a ligação (editando a nota) ou cancele a nota antes de cancelar a entrega.'"]) {
    assert.ok(sql.includes(peca), `o SQL não tem a peça da frase: ${peca}`);
  }
  // o banco só lista até 5 números e eles vêm em ordem
  assert.equal((sql.match(/order by n\.numero limit 5/g) || []).length, 2, 'as duas frases listam no máximo 5 números, em ordem');
  // e os dois mandam reler (a tela estava velha: a nota é de depois que a janela abriu)
  assert.match(sql, /in \('LE002', 'LE003', 'LE042', 'LE044'\)/); assert.match(sql, /in \('LG002', 'LG003', 'LG042'\)/);
});
t('os limites da tela são os do SQL (número 20, série 10, observação 2000, 3 anos de previsto, motivo de 5 letras)', () => {
  const sql = fs.readFileSync(SQL, 'utf8');
  assert.match(sql, /length\(v_novo\.numero\) > 20/); assert.match(sql, /length\(coalesce\(v_novo\.serie, ''\)\) > 10/); assert.match(sql, /length\(coalesce\(v_novo\.observacao, ''\)\) > 2000/);
  assert.match(sql, /data_emissao \+ interval '3 years'/); assert.match(sql, /length\(v_motivo\) < 5/); assert.match(sql, /length\(coalesce\(v_novo\.pdf_nome, ''\)\) > 200/);
});

console.log(`${ok} conferências passaram` + (process.exitCode ? ', COM FALHAS' : ''));
