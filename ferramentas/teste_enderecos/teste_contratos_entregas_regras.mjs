// Prova as regras puras das entregas dos empenhos das atas e contratos das licitações (src/ContratosEntregas.ts, L3b, 30/11/2026) sem abrir o sistema nem o banco. Confere também o que a L3b
// acrescentou em src/ContratosItens.ts: o empenho não pede menos do que as entregas já levaram (LE043 do banco) e o próximo prazo só dos empenhos que ainda têm o que entregar.
// Rodar: node teste_contratos_entregas_regras.mjs   (o Node lê o .ts direto; `resolver_ts.mjs` só ensina a achar os vizinhos sem a extensão; não precisa de build)
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
// MODULO_CONTRATOS_ENTREGAS e MODULO_CONTRATOS_ITENS: um caminho de arquivo .ts no lugar do código de verdade; é como `plantar_defeitos_contratos_entregas.mjs` prova que este teste pega cada defeito
// (a cópia com defeito fica fora de src/)
const E = await import(pathToFileURL(process.env.MODULO_CONTRATOS_ENTREGAS || (RAIZ + '/ContratosEntregas.ts')).href);
const I = await import(pathToFileURL(process.env.MODULO_CONTRATOS_ITENS || (RAIZ + '/ContratosItens.ts')).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const HOJE = '2026-11-30';   // uma segunda-feira
let contador = 0;
const item = (extra = {}) => ({ id: 'it' + (++contador), instrumento_id: 'I1', ordem: 1, numero: '1', descricao: 'Carreta', unidade: 'un', quantidade_registrada: 100, situacao: 'ativo', observacao: null,
  criado_por_nome: 'X', criado_em: '2026-11-01T10:00:00Z', atualizado_por_nome: 'X', atualizado_em: '2026-11-01T10:00:00Z', ...extra });
const linha = (item_id, quantidade, valor_unitario) => ({ id: 'ln' + (++contador), empenho_id: 'E', item_id, quantidade, ...(valor_unitario !== undefined ? { valor_unitario } : {}) });
const gl = (item_id, quantidade) => ({ id: 'gl' + (++contador), entrega_id: 'G', item_id, quantidade });
const ent = (extra = {}) => ({ id: 'g' + (++contador), instrumento_id: 'I1', empenho_id: 'E', numero: 1, data_entrega: '2026-11-20', quem_recebeu: null, observacao: null, situacao: 'ativa',
  motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null, historico: [], criado_por_nome: 'X', criado_em: '2026-11-20T10:00:00Z', atualizado_por_nome: 'X', atualizado_em: '2026-11-20T10:00:00Z', linhas: [], ...extra });
const emp = (extra = {}) => ({ id: 'em' + (++contador), instrumento_id: 'I1', numero_ne: '2026NE1', forma: 'gerenciador', orgao: null, data_emissao: null, recebida_em: '2026-11-02', prazo_dias: null, prazo_unidade: null, data_limite: '2026-12-10',
  local_entrega: null, observacao: null, situacao: 'ativo', motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null, historico: [],
  criado_por_nome: 'X', criado_em: '2026-11-01T10:00:00Z', atualizado_por_nome: 'X', atualizado_em: '2026-11-01T10:00:00Z', linhas: [], entregas: [], ...extra });

const IT1 = item({ id: 'i1', ordem: 1, numero: '1', descricao: 'Carreta' });
const IT2 = item({ id: 'i2', ordem: 2, numero: '2', descricao: 'Cabo', unidade: 'm', quantidade_registrada: 1000 });
const IT3 = item({ id: 'i3', ordem: 3, numero: '3', descricao: 'Placa' });
// o empenho de base: pede 10 do item 1 e 250,5 do item 2; duas entregas ativas (4 + 3 do item 1; 100 do item 2) e uma cancelada (9 do item 1, que não conta)
const E_BASE = () => emp({ id: 'eb', numero_ne: 'NE-BASE', linhas: [linha('i1', 10), linha('i2', 250.5)], entregas: [
  ent({ id: 'g1', numero: 1, linhas: [gl('i1', 4)] }), ent({ id: 'g2', numero: 2, linhas: [gl('i1', 3), gl('i2', 100)] }), ent({ id: 'g3', numero: 3, situacao: 'cancelada', linhas: [gl('i1', 9)] })] });
// o empenho todo entregue, com o prazo já vencido (entregue é entregue)
const E_COMPLETO = () => emp({ id: 'ec', numero_ne: 'NE-COMP', linhas: [linha('i1', 10)], data_limite: '2026-11-01', entregas: [
  ent({ id: 'c1', numero: 1, data_entrega: '2026-11-12', linhas: [gl('i1', 6)] }), ent({ id: 'c2', numero: 2, data_entrega: '2026-11-15', linhas: [gl('i1', 4)] })] });
// um item completo e outro sem nada entregue
const E_PARCIAL = (extra = {}) => emp({ id: 'ep', numero_ne: 'NE-PARC', linhas: [linha('i1', 10), linha('i2', 5)], entregas: [ent({ id: 'p1', linhas: [gl('i1', 10)] })], ...extra });

// ── o que falta entregar ──
t('entregasAtivas: só as ativas; o empenho lido sem a lista vale como nenhuma entrega', () => {
  const e = emp({ entregas: [ent({ id: 'a' }), ent({ id: 'b', situacao: 'cancelada' })] });
  assert.deepEqual(E.entregasAtivas(e).map(g => g.id), ['a']); assert.deepEqual(E.entregasAtivas({}), []); assert.deepEqual(E.entregasAtivas({ entregas: undefined }), []);
});
t('rotuloDaEntrega: "Entrega N" com o número da entrega', () => assert.equal(E.rotuloDaEntrega({ numero: 3 }), 'Entrega 3'));
t('faltaDoEmpenho: o pedido, o que as entregas ATIVAS levaram e o que falta; a entrega cancelada devolve o que tinha levado', () => {
  assert.deepEqual(E.faltaDoEmpenho(E_BASE()), [{ item_id: 'i1', pedido: 10, entregue: 7, falta: 3 }, { item_id: 'i2', pedido: 250.5, entregue: 100, falta: 150.5 }]);
});
t('faltaDoEmpenho: soma sem erro de ponto flutuante (0,1 + 0,2 = 0,3)', () => {
  const e = emp({ linhas: [linha('k', 0.3)], entregas: [ent({ linhas: [gl('k', 0.1)] }), ent({ numero: 2, linhas: [gl('k', 0.2)] })] });
  assert.deepEqual(E.faltaDoEmpenho(e), [{ item_id: 'k', pedido: 0.3, entregue: 0.3, falta: 0 }]);
});
t('faltaDoEmpenho: a falta nunca fica abaixo de zero (entrega gravada a mais não vira número negativo)', () => {
  const f = E.faltaDoEmpenho(emp({ linhas: [linha('k', 5)], entregas: [ent({ linhas: [gl('k', 8)] })] }))[0];
  assert.equal(f.falta, 0); assert.equal(f.entregue, 8);
});
t('faltaDoEmpenho: ignorar uma entrega (a que se corrige) devolve o que ela tinha levado', () => {
  assert.deepEqual(E.faltaDoEmpenho(E_BASE(), 'g2').map(x => [x.entregue, x.falta]), [[4, 6], [0, 250.5]]);
  assert.deepEqual(E.faltaDoEmpenho(E_BASE(), null).map(x => x.entregue), [7, 100]);
});
t('faltaDoEmpenho: empenho sem entrega e entrega sem a lista de linhas não derrubam', () => {
  assert.deepEqual(E.faltaDoEmpenho(emp({ linhas: [linha('i1', 4)] })), [{ item_id: 'i1', pedido: 4, entregue: 0, falta: 4 }]);
  assert.doesNotThrow(() => E.faltaDoEmpenho({ linhas: [linha('i1', 4)] }));
  assert.equal(E.faltaDoEmpenho(emp({ linhas: [linha('i1', 4)], entregas: [{ id: 'x', situacao: 'ativa' }] }))[0].falta, 4);
});

// ── a situação de entrega do empenho ──
t('situacaoDaEntrega: o empenho com item por entregar fica aberto; o prazo diz se está atrasado ou se vence hoje', () => {
  const e = E_BASE();   // limite 2026-12-10
  let s = E.situacaoDaEntrega(e, HOJE);
  assert.equal(s.aberto, true); assert.equal(s.completo, false); assert.equal(s.faltam, 2); assert.equal(s.linhas, 2); assert.equal(s.entregasAtivas, 2); assert.equal(s.semEntrega, false);
  assert.equal(s.dias, 10); assert.equal(s.atrasado, false); assert.equal(s.venceHoje, false);
  s = E.situacaoDaEntrega({ ...e, data_limite: '2026-11-29' }, HOJE); assert.equal(s.atrasado, true); assert.equal(s.dias, -1); assert.equal(s.venceHoje, false);
  s = E.situacaoDaEntrega({ ...e, data_limite: HOJE }, HOJE); assert.equal(s.venceHoje, true); assert.equal(s.atrasado, false); assert.equal(s.dias, 0);
  s = E.situacaoDaEntrega({ ...e, data_limite: null }, HOJE); assert.equal(s.dias, null); assert.equal(s.atrasado, false); assert.equal(s.venceHoje, false); assert.equal(s.aberto, true);
});
t('situacaoDaEntrega: o item só deixa de faltar quando as entregas alcançam o pedido (igual = entregue)', () => {
  const s = E.situacaoDaEntrega(E_PARCIAL(), HOJE);
  assert.equal(s.faltam, 1); assert.equal(s.linhas, 2); assert.equal(s.aberto, true); assert.equal(s.completo, false);
});
t('situacaoDaEntrega: tudo entregue = completo, nunca atrasado, mesmo com o prazo vencido', () => {
  const s = E.situacaoDaEntrega(E_COMPLETO(), HOJE);
  assert.equal(s.completo, true); assert.equal(s.aberto, false); assert.equal(s.atrasado, false); assert.equal(s.venceHoje, false); assert.equal(s.faltam, 0); assert.equal(s.dias, -29);
});
t('situacaoDaEntrega: o empenho cancelado não é aberto, nem completo, nem atrasa', () => {
  const s = E.situacaoDaEntrega(emp({ situacao: 'cancelado', linhas: [linha('i1', 5)], data_limite: '2026-11-01' }), HOJE);
  assert.equal(s.aberto, false); assert.equal(s.completo, false); assert.equal(s.atrasado, false); assert.equal(s.faltam, 1);
});
t('situacaoDaEntrega: empenho sem linhas não é aberto nem completo; sem entrega nenhuma ou só com entrega cancelada vale "sem entrega"', () => {
  const vazio = E.situacaoDaEntrega(emp({ linhas: [] }), HOJE);
  assert.equal(vazio.aberto, false); assert.equal(vazio.completo, false); assert.equal(vazio.linhas, 0);
  const sem = E.situacaoDaEntrega(emp({ linhas: [linha('i1', 5)] }), HOJE);
  assert.equal(sem.semEntrega, true); assert.equal(sem.entregasAtivas, 0);
  const cancelada = E.situacaoDaEntrega(emp({ linhas: [linha('i1', 5)], entregas: [ent({ situacao: 'cancelada', linhas: [gl('i1', 5)] })] }), HOJE);
  assert.equal(cancelada.semEntrega, true); assert.equal(cancelada.aberto, true);
});
t('ultimaEntrega: o dia mais recente entre as entregas ativas (a cancelada não conta)', () => {
  const e = emp({ entregas: [ent({ data_entrega: '2026-11-10' }), ent({ numero: 2, data_entrega: '2026-11-25' }), ent({ numero: 3, data_entrega: '2026-11-28', situacao: 'cancelada' })] });
  assert.equal(E.ultimaEntrega(e), '2026-11-25'); assert.equal(E.ultimaEntrega(emp()), '');
});

// ── o que a coluna "Entrega" diz ──
const texto = (e, hoje = HOJE) => E.textoDaSituacaoDeEntrega(e, E.situacaoDaEntrega(e, hoje));
t('textoDaSituacaoDeEntrega: Entregue (verde, com a última entrega), Parcial (âmbar) e Nada entregue (neutro)', () => {
  assert.deepEqual(texto(E_COMPLETO()), { selo: 'Entregue', familia: 'ok', detalhe: 'última entrega em 15/11/2026' });
  assert.deepEqual(texto(E_PARCIAL()), { selo: 'Parcial', familia: 'atencao', detalhe: '1 de 2 itens entregues' });
  assert.deepEqual(texto(emp({ linhas: [linha('i1', 10)] })), { selo: 'Nada entregue', familia: 'neutro', detalhe: '0 de 1 item entregue' });
  assert.equal(texto(emp({ linhas: [linha('i1', 10)], entregas: [ent({ situacao: 'cancelada', linhas: [gl('i1', 10)] })] })).selo, 'Nada entregue');
});
t('textoDaSituacaoDeEntrega: Atrasada e Vence hoje são vermelhos (alerta é vermelho); o detalhe diz há quantos dias o prazo passou', () => {
  assert.deepEqual(texto(E_PARCIAL({ data_limite: '2026-11-20' })), { selo: 'Atrasada', familia: 'erro', detalhe: '1 de 2 itens entregues · prazo há 10 dias' });
  assert.equal(texto(E_PARCIAL({ data_limite: '2026-11-29' })).detalhe, '1 de 2 itens entregues · prazo ontem');
  assert.deepEqual(texto(E_PARCIAL({ data_limite: HOJE })), { selo: 'Vence hoje', familia: 'erro', detalhe: '1 de 2 itens entregues' });
  assert.equal(texto(emp({ linhas: [linha('i1', 10)], data_limite: '2026-11-01' })).selo, 'Atrasada');
});
t('textoDaSituacaoDeEntrega: o empenho cancelado e o sem linhas não têm texto (a tela mostra "—")', () => {
  assert.equal(texto(emp({ situacao: 'cancelado', linhas: [linha('i1', 5)] })), null); assert.equal(texto(emp({ linhas: [] })), null);
});
t('motivoQueNaoRegistraEntrega: empenho cancelado, sem itens e tudo entregue são recusados; o resto pode', () => {
  const m = (e) => E.motivoQueNaoRegistraEntrega(e, E.situacaoDaEntrega(e, HOJE));
  assert.match(m(emp({ numero_ne: 'N9', situacao: 'cancelado', linhas: [linha('i1', 1)] })), /N9 está cancelado/);
  assert.match(m(emp({ numero_ne: 'N8', linhas: [] })), /N8 não tem itens/);
  assert.match(m(E_COMPLETO()), /Tudo o que o empenho pediu já foi entregue/);
  assert.equal(m(E_BASE()), ''); assert.equal(m(E_PARCIAL()), '');
});
t('motivoQueNaoCancelaOEmpenho: com entrega ativa não cancela (a frase é a do banco, LE042); só entrega cancelada não impede', () => {
  assert.equal(E.motivoQueNaoCancelaOEmpenho(E_BASE()), 'O empenho NE-BASE já tem entrega registrada. Cancele as entregas dele primeiro (cada uma com o motivo) e depois cancele o empenho.');
  assert.equal(E.motivoQueNaoCancelaOEmpenho(emp({ entregas: [ent({ situacao: 'cancelada' })] })), '');
  assert.equal(E.motivoQueNaoCancelaOEmpenho(emp()), ''); assert.equal(E.motivoQueNaoCancelaOEmpenho({ numero_ne: 'X' }), '');
});

// ── os totais da página e da lista ──
t('resumoDasEntregas: conta só os empenhos ativos (abertos, atrasados, completos) e as entregas ativas', () => {
  const lista = [E_BASE(), E_COMPLETO(), emp({ linhas: [linha('i1', 5)], data_limite: '2026-11-01' }), emp({ situacao: 'cancelado', linhas: [linha('i1', 5)], data_limite: '2026-11-01', entregas: [ent()] })];
  assert.deepEqual(E.resumoDasEntregas(lista, HOJE), { ativos: 3, abertos: 2, atrasados: 1, completos: 1, entregas: 4 });
  assert.deepEqual(E.resumoDasEntregas([], HOJE), { ativos: 0, abertos: 0, atrasados: 0, completos: 0, entregas: 0 });
});
t('entregasPorItem: soma os empenhos ativos (a adesão também); o cancelado e o item que ninguém pediu não entram', () => {
  const a = emp({ id: 'a', linhas: [linha('i1', 10), linha('i2', 5)], entregas: [ent({ linhas: [gl('i1', 4)] })] });
  const b = emp({ id: 'b', forma: 'adesao', orgao: 'Pref X', linhas: [linha('i1', 6)], entregas: [ent({ linhas: [gl('i1', 6)] })] });
  const c = emp({ id: 'c', situacao: 'cancelado', linhas: [linha('i3', 9)], entregas: [ent({ linhas: [gl('i3', 9)] })] });
  const m = E.entregasPorItem([a, b, c]);
  assert.deepEqual([...m.entries()], [['i1', { entregue: 10, aEntregar: 6 }], ['i2', { entregue: 0, aEntregar: 5 }]]);
  assert.equal(m.has('i3'), false);
});
t('passaNoFiltroDeEntrega: "todas" passa sempre; "abertas" e "atrasadas" dependem da leitura (sem ela não passam)', () => {
  assert.equal(E.passaNoFiltroDeEntrega(undefined, 'todas'), true);
  assert.equal(E.passaNoFiltroDeEntrega(undefined, 'abertas'), false); assert.equal(E.passaNoFiltroDeEntrega(undefined, 'atrasadas'), false);
  const r = { abertas: 2, atrasadas: 0, proxima: null };
  assert.equal(E.passaNoFiltroDeEntrega(r, 'abertas'), true); assert.equal(E.passaNoFiltroDeEntrega(r, 'atrasadas'), false);
  assert.equal(E.passaNoFiltroDeEntrega({ abertas: 1, atrasadas: 1, proxima: null }, 'atrasadas'), true);
  assert.equal(E.passaNoFiltroDeEntrega({ abertas: 0, atrasadas: 0, proxima: null }, 'abertas'), false);
  assert.equal(E.passaNoFiltroDeEntrega({ abertas: 0, atrasadas: 0, proxima: null }, 'todas'), true);
});
t('FILTROS_DE_ENTREGA: "todas" primeiro, depois as em aberto e as atrasadas, cada uma com a explicação', () => {
  assert.deepEqual(E.FILTROS_DE_ENTREGA.map(f => f.id), ['todas', 'abertas', 'atrasadas']);
  for (const f of E.FILTROS_DE_ENTREGA) { assert.ok(f.rotulo); assert.ok(f.ajuda); }
});
const SALDO = { itens: 3, esgotados: 0, unidades: 1, registrada: 30, empenhada: 10, adesao: 0, empenhos: 2 };
t('textoDasEntregasNaLista: sem itens ou sem o resumo, "—"; sem empenho; tudo entregue', () => {
  assert.deepEqual(E.textoDasEntregasNaLista(undefined, undefined, HOJE), { principal: '—', detalhe: '', familia: null });
  assert.equal(E.textoDasEntregasNaLista({ ...SALDO, itens: 0 }, { abertas: 3, atrasadas: 1, proxima: null }, HOJE).principal, '—');
  assert.deepEqual(E.textoDasEntregasNaLista({ ...SALDO, empenhos: 0 }, { abertas: 0, atrasadas: 0, proxima: null }, HOJE), { principal: 'Sem empenho', detalhe: '', familia: null });
  assert.deepEqual(E.textoDasEntregasNaLista(SALDO, { abertas: 0, atrasadas: 0, proxima: null }, HOJE), { principal: 'Tudo entregue', detalhe: '', familia: 'ok' });
});
t('textoDasEntregasNaLista: a falta do resumo das entregas nunca vira "tudo entregue"', () => assert.deepEqual(E.textoDasEntregasNaLista(SALDO, undefined, HOJE), { principal: '—', detalhe: '', familia: null }));
t('textoDasEntregasNaLista: em aberto (âmbar, com o próximo prazo) e atrasadas (vermelho, com o prazo mais antigo)', () => {
  assert.deepEqual(E.textoDasEntregasNaLista(SALDO, { abertas: 2, atrasadas: 0, proxima: '2026-12-10' }, HOJE), { principal: '2 empenhos em aberto', detalhe: 'próximo prazo 10/12/2026', familia: 'atencao' });
  assert.deepEqual(E.textoDasEntregasNaLista(SALDO, { abertas: 1, atrasadas: 0, proxima: null }, HOJE), { principal: '1 empenho em aberto', detalhe: 'sem data limite', familia: 'atencao' });
  assert.deepEqual(E.textoDasEntregasNaLista(SALDO, { abertas: 3, atrasadas: 2, proxima: '2026-11-10' }, HOJE), { principal: '2 atrasadas', detalhe: '3 empenhos em aberto · prazo 10/11/2026', familia: 'erro' });
  assert.equal(E.textoDasEntregasNaLista(SALDO, { abertas: 1, atrasadas: 1, proxima: null }, HOJE).principal, '1 atrasada');
  assert.equal(E.textoDasEntregasNaLista(SALDO, { abertas: 1, atrasadas: 1, proxima: null }, HOJE).detalhe, '1 empenho em aberto');
});

// ── a entrega: o formulário ──
const ctxE = (empenho, entregaId = null, hoje = HOJE) => ({ empenho, itens: [IT1, IT2, IT3], entregaId, hoje });
const fEnt = (extra = {}) => ({ data_entrega: HOJE, quem_recebeu: '', observacao: '', quantidades: {}, ...extra });
t('formDaNovaEntrega: o dia é hoje, ninguém recebeu ainda e nenhum item escolhido (cada formulário tem as suas quantidades)', () => {
  const f = E.formDaNovaEntrega(HOJE);
  assert.deepEqual(f, { data_entrega: HOJE, quem_recebeu: '', observacao: '', quantidades: {} });
  f.quantidades.x = '1'; assert.deepEqual(E.formDaNovaEntrega(HOJE).quantidades, {});
});
t('formDaEntrega: ida e volta, com as quantidades no texto da tela', () => {
  const g = ent({ data_entrega: '2026-11-18', quem_recebeu: 'Maria', observacao: 'obs', linhas: [gl('i1', 1250), gl('i2', 2.5)] });
  const f = E.formDaEntrega(g);
  assert.deepEqual(f, { data_entrega: '2026-11-18', quem_recebeu: 'Maria', observacao: 'obs', quantidades: { i1: '1.250', i2: '2,5' } });
  assert.equal(E.formDaEntregaMudou(f, E.formDaEntrega(g)), false); assert.equal(E.formDaEntregaMudou(f, { ...f, quantidades: { ...f.quantidades, i1: '1' } }), true);
  const sem = E.formDaEntrega(ent({ quem_recebeu: null, observacao: null })); assert.equal(sem.quem_recebeu, ''); assert.equal(sem.observacao, '');
});
t('itensDaEntrega: só os itens que o empenho pediu, na ordem da lista, com o que as outras entregas levaram e o que falta sem esta', () => {
  const r = E.itensDaEntrega(ctxE(E_BASE()));
  assert.deepEqual(r.map(x => [x.item.id, x.pedido, x.entregueNasOutras, x.faltaSemEsta]), [['i1', 10, 7, 3], ['i2', 250.5, 100, 150.5]]);
  const corrigindo = E.itensDaEntrega(ctxE(E_BASE(), 'g2'));
  assert.deepEqual(corrigindo.map(x => [x.item.id, x.entregueNasOutras, x.faltaSemEsta]), [['i1', 4, 6], ['i2', 0, 250.5]]);
  assert.deepEqual(E.itensDaEntrega(ctxE(emp({ linhas: [linha('zz', 3)] }))), []);   // item que o instrumento já não conhece não aparece
});

// ── a entrega: as recusas ──
const erro = (f, c) => E.erroDaEntrega(f, c);
t('erroDaEntrega: entrega válida (nova e corrigida) não tem erro; entregar exatamente o que falta vale', () => {
  assert.equal(erro(fEnt({ quantidades: { i1: '3', i2: '150,5' } }), ctxE(E_BASE())), '');
  assert.equal(erro(fEnt({ quantidades: { i1: '1' } }), ctxE(E_BASE())), '');
  assert.equal(erro(fEnt({ data_entrega: '2026-11-01', quantidades: { i1: '6', i2: '100' } }), ctxE(E_BASE(), 'g2')), '');
});
t('erroDaEntrega: sem dia, dia que não existe e ano que não parece certo', () => {
  const q = { i1: '1' };
  assert.equal(erro(fEnt({ data_entrega: '  ', quantidades: q }), ctxE(E_BASE())), 'Diga o dia em que a entrega foi feita.');
  assert.equal(erro(fEnt({ data_entrega: '2026-02-30', quantidades: q }), ctxE(E_BASE())), 'A data da entrega não é uma data válida.');
  assert.equal(erro(fEnt({ data_entrega: '30/11/2026', quantidades: q }), ctxE(E_BASE())), 'A data da entrega não é uma data válida.');
  assert.equal(erro(fEnt({ data_entrega: '1999-12-31', quantidades: q }), ctxE(E_BASE())), 'A data da entrega (31/12/1999) não parece certa. Confira o ano.');
  assert.equal(erro(fEnt({ data_entrega: '2000-01-01', quantidades: q }), ctxE(E_BASE())), '');
});
t('erroDaEntrega: o dia depois de hoje é recusado; hoje e ontem valem', () => {
  const q = { i1: '1' };
  assert.equal(erro(fEnt({ data_entrega: '2026-12-01', quantidades: q }), ctxE(E_BASE())), 'A data da entrega (01/12/2026) é depois de hoje. Registre a entrega no dia em que ela acontecer.');
  assert.equal(erro(fEnt({ data_entrega: HOJE, quantidades: q }), ctxE(E_BASE())), ''); assert.equal(erro(fEnt({ data_entrega: '2026-11-29', quantidades: q }), ctxE(E_BASE())), '');
});
t('erroDaEntrega: quantidade ilegível, zero e nenhuma linha preenchida (campo só com espaços não conta)', () => {
  assert.equal(erro(fEnt({ quantidades: { i1: 'abc' } }), ctxE(E_BASE())), 'A quantidade "abc" do Item 1 (Carreta) não é um número válido. Use a vírgula para as casas (2,5) e no máximo 3 casas.');
  assert.equal(erro(fEnt({ quantidades: { i1: '0' } }), ctxE(E_BASE())), 'A quantidade do Item 1 (Carreta) tem de ser maior que zero.');
  assert.equal(erro(fEnt({ quantidades: { i1: '1,2345' } }), ctxE(E_BASE())).includes('não é um número válido'), true);
  assert.equal(erro(fEnt({ quantidades: {} }), ctxE(E_BASE())), 'Escolha ao menos um item para a entrega e diga a quantidade.');
  assert.equal(erro(fEnt({ quantidades: { i1: '   ' } }), ctxE(E_BASE())), 'Escolha ao menos um item para a entrega e diga a quantidade.');
  assert.equal(erro(fEnt({ quantidades: { i3: '2' } }), ctxE(E_BASE())), 'Escolha ao menos um item para a entrega e diga a quantidade.');   // o item 3 não é do empenho
});
t('erroDaEntrega: passar do que falta é recusado e a frase diz quanto falta; pedir um milésimo a mais também', () => {
  assert.equal(erro(fEnt({ quantidades: { i1: '4' } }), ctxE(E_BASE())), 'Passou do que falta entregar do empenho NE-BASE. Item 1 (Carreta): você entrega 4 un e faltam 3 un.');
  assert.notEqual(erro(fEnt({ quantidades: { i1: '3,001' } }), ctxE(E_BASE())), '');
  assert.equal(erro(fEnt({ quantidades: { i1: '4', i2: '151' } }), ctxE(E_BASE())).includes('Item 2 (Cabo): você entrega 151 m e faltam 150,5 m.'), true);
});
t('erroDaEntrega: o empenho todo entregue não aceita mais nada; o que a entrega cancelada levou volta a faltar', () => {
  assert.match(erro(fEnt({ quantidades: { i1: '1' } }), ctxE(E_COMPLETO())), /Passou do que falta/);
  const so_cancelada = emp({ numero_ne: 'NE-C', linhas: [linha('i1', 5)], entregas: [ent({ situacao: 'cancelada', linhas: [gl('i1', 5)] })] });
  assert.equal(erro(fEnt({ quantidades: { i1: '5' } }), ctxE(so_cancelada)), '');
});
t('erroDaEntrega: ao corrigir, o que a entrega já levara volta para o que falta, e o item dela não sai', () => {
  const c = ctxE(E_BASE(), 'g2');   // sem g2: i1 falta 6, i2 falta 250,5
  assert.equal(erro(fEnt({ quantidades: { i1: '6', i2: '250,5' } }), c), '');
  assert.match(erro(fEnt({ quantidades: { i1: '7', i2: '1' } }), c), /Item 1 \(Carreta\): você entrega 7 un e faltam 6 un\./);
  assert.equal(erro(fEnt({ quantidades: { i1: '3' } }), c), 'Para tirar um item da entrega, cancele a entrega e registre de novo (nada se apaga).');
});
t('estourosDaEntrega: um por item que passa do que falta; item vazio ou ilegível não conta', () => {
  assert.equal(E.estourosDaEntrega(fEnt({ quantidades: { i1: '4', i2: '151' } }), ctxE(E_BASE())).length, 2);
  assert.deepEqual(E.estourosDaEntrega(fEnt({ quantidades: { i1: 'abc', i2: '0' } }), ctxE(E_BASE())), []);
  assert.deepEqual(E.estourosDaEntrega(fEnt({ quantidades: { i1: '3', i2: '150,5' } }), ctxE(E_BASE())), []);
});
t('payloadDaEntrega: aparado, quantidades canônicas, só os itens do empenho; o empenho só vai na entrega nova', () => {
  const f = fEnt({ quem_recebeu: ' João ', observacao: ' ok ', quantidades: { i1: '2,5', i2: ' 100 ', zz: '9', i3: '4' } });
  const p = E.payloadDaEntrega(f, ctxE(E_BASE()), 'EMP1');
  assert.deepEqual(p, { data_entrega: HOJE, quem_recebeu: 'João', observacao: 'ok', itens: [{ item_id: 'i1', quantidade: '2.5' }, { item_id: 'i2', quantidade: '100' }], empenho_id: 'EMP1' });
  assert.equal('empenho_id' in E.payloadDaEntrega(f, ctxE(E_BASE())), false);
  assert.equal(E.payloadDaEntrega(fEnt({ quantidades: { i1: '1.250' } }), ctxE(E_BASE())).itens[0].quantidade, '1250');
});
t('previaDaEntrega: o que falta antes, o que a entrega leva e o que falta depois; passar marca "estoura"', () => {
  const p = E.previaDaEntrega(fEnt({ quantidades: { i1: '4', i2: '50' } }), ctxE(E_BASE()));
  assert.deepEqual([p[0].faltaAntes, p[0].entrega, p[0].faltaDepois, p[0].estoura], [3, 4, -1, true]); assert.deepEqual([p[1].faltaAntes, p[1].entrega, p[1].faltaDepois, p[1].estoura], [150.5, 50, 100.5, false]);
  const exato = E.previaDaEntrega(fEnt({ quantidades: { i1: '3' } }), ctxE(E_BASE()))[0]; assert.equal(exato.faltaDepois, 0); assert.equal(exato.estoura, false);
  const vazio = E.previaDaEntrega(fEnt({ quantidades: { i1: '' } }), ctxE(E_BASE()))[0]; assert.equal(vazio.entrega, null); assert.equal(vazio.estoura, false); assert.equal(vazio.invalido, false);
  const inval = E.previaDaEntrega(fEnt({ quantidades: { i1: 'x' } }), ctxE(E_BASE()))[0]; assert.equal(inval.invalido, true); assert.equal(inval.faltaDepois, null); assert.equal(inval.estoura, false);
});
t('quantidadesDeTudoQueFalta: cada item que ainda tem o que entregar, com o que falta; o item completo fica de fora', () => {
  assert.deepEqual(E.quantidadesDeTudoQueFalta(ctxE(E_BASE())), { i1: '3', i2: '150,5' });
  assert.deepEqual(E.quantidadesDeTudoQueFalta(ctxE(E_PARCIAL())), { i2: '5' });
  assert.deepEqual(E.quantidadesDeTudoQueFalta(ctxE(E_COMPLETO())), {});
  assert.deepEqual(E.quantidadesDeTudoQueFalta(ctxE(E_BASE(), 'g2')), { i1: '6', i2: '250,5' });
});
t('avisosDaEntregaDoForm: avisa (sem barrar) a entrega antes de recebermos o empenho e a depois da data limite, com os dias de atraso', () => {
  const e = { recebida_em: '2026-11-10', data_limite: '2026-11-20' };
  assert.deepEqual(E.avisosDaEntregaDoForm(fEnt({ data_entrega: '2026-11-15' }), e), []);
  assert.deepEqual(E.avisosDaEntregaDoForm(fEnt({ data_entrega: '2026-11-10' }), e), []); assert.deepEqual(E.avisosDaEntregaDoForm(fEnt({ data_entrega: '2026-11-20' }), e), []);
  const antes = E.avisosDaEntregaDoForm(fEnt({ data_entrega: '2026-11-09' }), e); assert.equal(antes.length, 1); assert.match(antes[0], /09\/11\/2026\) é antes do dia em que recebemos o empenho \(10\/11\/2026\)/);
  const um = E.avisosDaEntregaDoForm(fEnt({ data_entrega: '2026-11-21' }), e); assert.equal(um.length, 1); assert.match(um[0], /depois da data limite do empenho \(20\/11\/2026\): 1 dia de atraso\./);
  assert.match(E.avisosDaEntregaDoForm(fEnt({ data_entrega: '2026-11-30' }), e)[0], /10 dias de atraso\./);
  assert.deepEqual(E.avisosDaEntregaDoForm(fEnt({ data_entrega: '2026-11-30' }), { recebida_em: null, data_limite: null }), []);
  assert.deepEqual(E.avisosDaEntregaDoForm(fEnt({ data_entrega: '' }), e), []); assert.deepEqual(E.avisosDaEntregaDoForm(fEnt({ data_entrega: '2026-02-30' }), e), []);
});

// ── a lista de entregas e o histórico ──
t('resumoDasLinhasDaEntrega: "nº: quantidade unidade", e o que passa do limite vira +N', () => {
  const its = [IT1, IT2, item({ id: 'i4', numero: '4', unidade: 'kg' }), item({ id: 'i5', numero: '5' })];
  const g = ent({ linhas: [gl('i1', 4), gl('i2', 250.5), gl('i4', 1), gl('i5', 2), gl('zz', 9)] });
  assert.equal(E.resumoDasLinhasDaEntrega(g, its), '1: 4 un · 2: 250,5 m · 4: 1 kg · +2');
  assert.equal(E.resumoDasLinhasDaEntrega(g, its, 10), '1: 4 un · 2: 250,5 m · 4: 1 kg · 5: 2 un · ?: 9');
  assert.equal(E.resumoDasLinhasDaEntrega(ent({ linhas: [gl('i1', 4), gl('zz', 1)] }), its), '1: 4 un · ?: 1');
  assert.equal(E.resumoDasLinhasDaEntrega(ent({ linhas: [] }), its), '');
});
t('textoDaEntradaDaEntrega: registrou, alterou e cancelou, cada um com o que importa', () => {
  const h = (extra) => E.textoDaEntradaDaEntrega({ em: 'x', por: 'a', ...extra });
  assert.equal(h({ acao: 'criada', itens: ['Item 1: 4'] }), 'registrou a entrega: Item 1: 4'); assert.equal(h({ acao: 'criada' }), 'registrou a entrega');
  assert.equal(h({ acao: 'editada', campos: ['dia'], itens: ['Item 2'] }), 'alterou: dia; Item 2'); assert.equal(h({ acao: 'editada' }), 'alterou: dados');
  assert.equal(h({ acao: 'cancelada', motivo: 'lançada em duplicidade' }), 'cancelou a entrega (lançada em duplicidade)'); assert.equal(h({ acao: 'cancelada' }), 'cancelou a entrega (sem motivo informado)');
});
t('entregasParaMostrar: as ativas primeiro, por número; as canceladas depois (a lista de origem não muda)', () => {
  // a entrega 1 foi cancelada e a 2 e a 4 valem: as que valem vêm primeiro, cada grupo por número
  const e = emp({ entregas: [ent({ id: 'n3', numero: 3, situacao: 'cancelada' }), ent({ id: 'n2', numero: 2 }), ent({ id: 'n1', numero: 1, situacao: 'cancelada' }), ent({ id: 'n4', numero: 4 })] });
  assert.deepEqual(E.entregasParaMostrar(e).map(g => g.id), ['n2', 'n4', 'n1', 'n3']); assert.deepEqual(e.entregas.map(g => g.id), ['n3', 'n2', 'n1', 'n4']);
  assert.deepEqual(E.entregasParaMostrar({}), []);
});

// ── o que a L3b mudou em ContratosItens.ts ──
const fEmp = (extra = {}) => ({ ...I.FORM_EMPENHO_VAZIO, quantidades: {}, numero_ne: '2026NE100', forma: 'gerenciador', recebida_em: '2026-11-30', ...extra });
const ctxI = (itens, entregue) => ({ tipo: 'ata_srp', itens, contasSemEste: I.contasDosItens(itens, [], null), jaNoEmpenho: ['i1'], ...(entregue ? { entregue } : {}) });
t('erroDoEmpenho (LE043): o empenho não pede menos do que as entregas já levaram do item; igual e mais valem; a frase é a do banco', () => {
  const c = ctxI([IT1, IT2], { i1: 7 });
  assert.equal(I.erroDoEmpenho(fEmp({ quantidades: { i1: '6' } }), c), 'O Item 1 (Carreta) já teve 7 un entregues: o empenho não pode pedir menos que isso. Se a entrega foi lançada por engano, cancele a entrega.');
  assert.equal(I.erroDoEmpenho(fEmp({ quantidades: { i1: '7' } }), c), '');
  assert.equal(I.erroDoEmpenho(fEmp({ quantidades: { i1: '9' } }), c), '');
  assert.notEqual(I.erroDoEmpenho(fEmp({ quantidades: { i1: '6,999' } }), c), '');
});
t('erroDoEmpenho (LE043): sem a leitura das entregas, ou em item que nada levou, não há o que conferir', () => {
  assert.equal(I.erroDoEmpenho(fEmp({ quantidades: { i1: '1' } }), ctxI([IT1, IT2])), '');
  assert.equal(I.erroDoEmpenho(fEmp({ quantidades: { i1: '1', i2: '5' } }), ctxI([IT1, IT2], { i2: 0 })), '');
  assert.equal(I.erroDoEmpenho(fEmp({ quantidades: { i1: '1', i2: '5' } }), ctxI([IT1, IT2], { i3: 50 })), '');
});
t('proximoPrazoDosEmpenhos: com o filtro "incluir" só conta o empenho que passa nele (o próximo prazo de ENTREGA ignora o que já foi todo entregue)', () => {
  const a = emp({ id: 'a', data_limite: '2026-12-05' }), b = emp({ id: 'b', data_limite: '2026-12-20' });
  assert.equal(I.proximoPrazoDosEmpenhos([a, b], HOJE).empenho.id, 'a');
  assert.equal(I.proximoPrazoDosEmpenhos([a, b], HOJE, e => e.id !== 'a').empenho.id, 'b');
  assert.equal(I.proximoPrazoDosEmpenhos([a, b], HOJE, () => false), null);
  assert.equal(I.proximoPrazoDosEmpenhos([E_COMPLETO(), E_BASE()], '2026-10-01', e => E.situacaoDaEntrega(e, '2026-10-01').aberto).empenho.id, 'eb');
});

console.log(`${ok} conferências passaram` + (process.exitCode ? ', COM FALHAS' : ''));
