// Prova as regras das melhorias da aba "Aguardando Recebimento" (pedido do Matheus em 11/12/2026): o lote parcial (src/RecebimentoLotes.ts),
// a fila com busca, filtros, ordem e a chave da DANFE (src/RecebimentoFila.ts), a folha de conferência (src/RecebimentoImpressao.ts) e a linha
// do lote no histórico do Compras (src/RecebimentoNoHistorico.ts). Pedidos e notas INVENTADOS.
// Rodar: node teste_recebimento_lotes_regras.mjs   (as variáveis MODULO_* trocam o arquivo, para plantar defeitos)
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const carregar = (env, arq) => import(pathToFileURL(process.env[env] || (RAIZ + '/' + arq)).href);
const I = await carregar('MODULO_RECEBIMENTO_ITENS', 'RecebimentoItens.ts');
const L = await carregar('MODULO_RECEBIMENTO_LOTES', 'RecebimentoLotes.ts');
const F = await carregar('MODULO_RECEBIMENTO_FILA', 'RecebimentoFila.ts');
const P = await carregar('MODULO_RECEBIMENTO_IMPRESSAO', 'RecebimentoImpressao.ts');
const H = await carregar('MODULO_RECEBIMENTO_HISTORICO', 'RecebimentoNoHistorico.ts');

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const PEDIDO = {
  id: 'p1', numero_pedido: 'PC-ZZ001',
  itens: [
    { nome: 'Parafuso M6', quantidade: 10, quantidade_comprada: 10, produto_codigo: '305', item_id: 'i305' },
    { nome: 'Cabo PP 2x1', quantidade: 5, quantidade_comprada: 5 },
    { nome: 'Suporte de teto', quantidade: 2, produto_codigo: '819', item_id: 'i819' },
  ],
};
const UN = new Map([['i305', 'un'], ['i819', 'pç']]);
const LOTE1 = { id: 'l1', pedido_id: 'p1', cotacao_id: null, fornecedor: 'Fixa Tudo Ltda', numero_nf: '1001', dia: '2026-12-09',
  itens: [{ posicao: 0, nome: 'Parafuso M6', recebido: 6 }, { posicao: 2, nome: 'Suporte de teto', recebido: 2 }], quantidade: 8, observacoes: null, fotos: [], encerrado_em: null, criado_em: '2026-12-09T10:00:00Z', criado_por_nome: 'Fulano' };

// ── lerLote ──
t('a linha do banco só vira lote com pedido, fornecedor, NF, dia e quantidade maior que zero', () => {
  assert.ok(L.lerLote({ ...LOTE1 }));
  for (const tira of ['id', 'pedido_id', 'fornecedor', 'numero_nf', 'dia']) assert.equal(L.lerLote({ ...LOTE1, [tira]: '' }), null, `sem ${tira}`);
  assert.equal(L.lerLote({ ...LOTE1, quantidade: 0 }), null, 'quantidade zero');
  assert.equal(L.lerLote({ ...LOTE1, quantidade: -2 }), null, 'quantidade negativa');
  assert.equal(L.lerLote(null), null);
});
t('item do lote sem posição válida ou sem quantidade sai da lista', () => {
  const l = L.lerLote({ ...LOTE1, itens: [{ posicao: 0, nome: 'A', recebido: 1 }, { posicao: -1, nome: 'B', recebido: 1 }, { posicao: 1.5, nome: 'C', recebido: 1 }, { posicao: 3, nome: 'D', recebido: 0 }] });
  assert.deepEqual(l.itens.map((i) => i.nome), ['A']);
});

// ── a entrega certa ──
t('pedido de um fornecedor só: todos os lotes abertos do pedido (o encerrado e o de outro pedido não)', () => {
  const lotes = [LOTE1, { ...LOTE1, id: 'l2', encerrado_em: '2026-12-10' }, { ...LOTE1, id: 'l3', pedido_id: 'p2' }];
  assert.deepEqual(L.lotesDaEntrega(lotes, 'p1', null, false).map((l) => l.id), ['l1']);
});
t('vários fornecedores: o lote é da mesma cotação; sem cotação, do mesmo fornecedor pelo nome sem acento', () => {
  const lotes = [{ ...LOTE1, id: 'a', cotacao_id: 'c1' }, { ...LOTE1, id: 'b', cotacao_id: 'c2' }, { ...LOTE1, id: 'c', cotacao_id: null, fornecedor: 'ELÉTRICA Sul' }];
  assert.deepEqual(L.lotesDaEntrega(lotes, 'p1', { cotacao_id: 'c1', fornecedor: 'x' }, true).map((l) => l.id), ['a']);
  assert.deepEqual(L.lotesDaEntrega(lotes, 'p1', { cotacao_id: null, fornecedor: 'eletrica sul' }, true).map((l) => l.id), ['c']);
});
t('os lotes vêm na ordem em que chegaram', () => {
  const lotes = [{ ...LOTE1, id: 'b', dia: '2026-12-10' }, { ...LOTE1, id: 'a', dia: '2026-12-08' }];
  assert.deepEqual(L.lotesDaEntrega(lotes, 'p1', null, false).map((l) => l.id), ['a', 'b']);
});

// ── o que falta ──
t('a lista do recebimento seguinte começa pelo que FALTA (comprado − o que os lotes trouxeram, nunca negativo)', () => {
  const itens = I.itensNumerados(PEDIDO, UN);
  const f = L.listaComFalta(itens, [LOTE1, { ...LOTE1, id: 'l2', itens: [{ posicao: 0, nome: 'Parafuso M6', recebido: 6 }] }]);
  assert.deepEqual(f.map((i) => [i.nome, i.comprado, i.jaChegou, i.esperado]), [['Parafuso M6', 10, 12, 0], ['Cabo PP 2x1', 5, 0, 5], ['Suporte de teto', 2, 2, 0]]);
});
t('a soma é em milésimos (0,1 + 0,2 não sobra resto)', () => {
  const lotes = [{ ...LOTE1, quantidade: 0.1, itens: [{ posicao: 1, nome: 'Cabo', recebido: 0.1 }] }, { ...LOTE1, id: 'x', quantidade: 0.2, itens: [{ posicao: 1, nome: 'Cabo', recebido: 0.2 }] }];
  assert.equal(L.recebidoPorPosicao(lotes).get(1), 0.3);
  assert.equal(L.totalDosLotes(lotes), 0.3);
  assert.equal(L.totalComLotes(lotes, 4.7), 5);
});

// ── o que dá para gravar como lote ──
const confDe = (lotes, digitado) => I.conferir(L.listaComFalta(I.itensNumerados(PEDIDO, UN), lotes), digitado);
t('lote parcial: pelo menos um item com quantidade e ainda faltando alguma coisa', () => {
  assert.equal(L.erroDoParcial(confDe([], { 0: '6', 1: '0', 2: '2' })), '');
  assert.match(L.erroDoParcial(confDe([], { 0: '0', 1: '0', 2: '0' })), /pelo menos um item/);
});
t('lote parcial com item a mais é recusado (a mais é divergência)', () => {
  assert.match(L.erroDoParcial(confDe([], { 0: '11', 1: '0', 2: '0' })), /Parafuso M6: chegou mais do que falta/);
});
t('lote parcial com tudo o que faltava manda escolher "Confere"', () => {
  assert.match(L.erroDoParcial(confDe([LOTE1], { 0: '4', 1: '5', 2: '0' })), /Confere com o pedido/);
});
t('lote parcial com campo vazio repete a trava da conferência', () => {
  assert.match(L.erroDoParcial(confDe([], { 0: '6', 2: '2' })), /Informe quanto chegou de Cabo PP 2x1/);
  assert.match(L.erroDoParcial(confDe([], { 0: '6', 1: 'abc', 2: '2' })), /não é um número/);
});
t('pedido sem lista: o número tem de ser maior que zero e menor que o que falta', () => {
  assert.match(L.erroDoParcialSemItens(null, 10), /maior que zero/);
  assert.match(L.erroDoParcialSemItens(0, 10), /maior que zero/);
  assert.match(L.erroDoParcialSemItens(11, 10), /mais do que falta/);
  assert.match(L.erroDoParcialSemItens(10, 10), /Confere/);
  assert.equal(L.erroDoParcialSemItens(4, 10), '');
  assert.equal(L.erroDoParcialSemItens(4, null), '', 'sem saber o que falta, só exige maior que zero');
});
t('só entra no lote o item que chegou', () => {
  assert.deepEqual(L.itensDoLote(confDe([], { 0: '6', 1: '0', 2: '2' })), [{ posicao: 0, nome: 'Parafuso M6', recebido: 6 }, { posicao: 2, nome: 'Suporte de teto', recebido: 2 }]);
});

// ── o recebimento final soma os lotes ──
t('as NFs dos lotes e a de agora, sem repetir, na ordem', () => {
  assert.equal(L.nfsJuntas([LOTE1, { ...LOTE1, numero_nf: '1002' }, { ...LOTE1, numero_nf: '1001' }], '1003'), '1001 / 1002 / 1003');
  assert.equal(L.nfsJuntas([LOTE1], ''), '1001');
  assert.equal(L.nfsJuntas([], '77'), '77');
});
t('o texto dos lotes e o resumo do selo dizem NF, dia e o que veio', () => {
  assert.equal(L.textoDosLotes([LOTE1]), 'NF 1001 em 09/12: 6× Parafuso M6, 2× Suporte de teto');
  assert.equal(L.resumoDosLotes([LOTE1]), '1 lote já chegou (NF 1001 em 09/12)');
  assert.match(L.resumoDosLotes([LOTE1, { ...LOTE1, numero_nf: '1002', dia: '2026-12-10' }]), /^2 lotes já chegaram \(NF 1001 em 09\/12, NF 1002 em 10\/12\)$/);
  assert.equal(L.resumoDosLotes([]), '');
});
t('a divergência depois de um lote fala do que faltava', () => {
  const c = confDe([LOTE1], { 0: '3', 1: '5', 2: '0' });
  assert.equal(L.textoDaDivergenciaComLotes(c), 'Parafuso M6: chegaram 3 dos 4 un que faltavam (já tinham chegado 6; ainda faltam 1)');
  assert.equal(L.divergenciaCompletaComLotes(c, '  caixa amassada '), 'Parafuso M6: chegaram 3 dos 4 un que faltavam (já tinham chegado 6; ainda faltam 1) — caixa amassada');
  const sem = I.conferir(I.itensNumerados(PEDIDO, UN), { 0: '8', 1: '5', 2: '2' });
  assert.equal(L.textoDaDivergenciaComLotes(sem), I.textoDaDivergencia(sem), 'sem lote, a frase é a de sempre');
});
t('o histórico guarda o comprado de verdade e o que já tinha chegado', () => {
  const h = L.itensParaOHistoricoComLotes(confDe([LOTE1], { 0: '4', 1: '5', 2: '0' }));
  assert.deepEqual(h[0], { posicao: 0, nome: 'Parafuso M6', codigo: '305', unidade: 'un', comprado: 10, ja_chegou: 6, recebido: 4 });
  const sem = I.conferir(I.itensNumerados(PEDIDO, UN), { 0: '8', 1: '5', 2: '2' });
  assert.deepEqual(L.itensParaOHistoricoComLotes(sem), I.itensParaOHistorico(sem), 'sem lote, a linha do histórico é a de sempre');
});

// ── a linha do lote no histórico do Compras ──
t('o lote vai ao histórico como recebimento (não avanço), dizendo o que falta e que a compra segue em Comprado', () => {
  const r = H.registroDoRecebimento({ confere: true, fechou: false, fornecedor: 'Fixa Tudo', varias: false, faltam: [], numeroNf: '1001', dia: '2026-12-09', quantidade: 8,
    quemNome: 'Fulano', quemEmail: null, caminho: 'janela', parcial: { falta: '4 un Parafuso M6', loteId: 'l1' } });
  assert.equal(r.tipo, 'recebimento');
  assert.match(r.motivo, /Lote parcial recebido por Fulano/);
  assert.match(r.motivo, /falta: 4 un Parafuso M6/);
  assert.match(r.motivo, /continua em Comprado/);
  assert.equal(r.dados.lote_id, 'l1');
});
t('o recebimento final diz os lotes que somou', () => {
  const r = H.registroDoRecebimento({ confere: true, fechou: true, fornecedor: 'Fixa Tudo', varias: false, faltam: [], numeroNf: '1001 / 1002', dia: '2026-12-10', quantidade: 17,
    quemNome: 'Fulano', quemEmail: null, caminho: 'janela', lotesAnteriores: 'NF 1001 em 09/12: 6× Parafuso M6' });
  assert.match(r.motivo, /Somando os lotes que já tinham chegado \(NF 1001 em 09\/12: 6× Parafuso M6\)/);
});

// ── a fila: filtros, ordem e busca ──
const HOJE = '2026-12-11';
const linha = (x) => ({ pedidoId: 'p', cotacaoId: null, numeroPedido: 'PC-00001', numeroOc: '', codigoAntigo: '', fornecedor: 'Fixa Tudo', nome: 'Parafusos', itens: [], para: '',
  previsao: null, coletada: false, divergencia: false, parcial: false, criadoEm: null, ...x });
t('atrasada = previsão antes de hoje e não coletada; hoje e os 7 dias também não contam a coletada', () => {
  assert.equal(F.estaAtrasada(linha({ previsao: '2026-12-10' }), HOJE), true);
  assert.equal(F.estaAtrasada(linha({ previsao: '2026-12-10', coletada: true }), HOJE), false);
  assert.equal(F.estaAtrasada(linha({ previsao: HOJE }), HOJE), false);
  assert.equal(F.estaAtrasada(linha({ previsao: null }), HOJE), false);
  assert.equal(F.passaNoFiltro(linha({ previsao: HOJE }), 'hoje', HOJE), true);
  assert.equal(F.passaNoFiltro(linha({ previsao: HOJE, coletada: true }), 'hoje', HOJE), false);
  assert.equal(F.passaNoFiltro(linha({ previsao: '2026-12-18' }), 'semana', HOJE), true);
  assert.equal(F.passaNoFiltro(linha({ previsao: '2026-12-19' }), 'semana', HOJE), false);
  assert.equal(F.passaNoFiltro(linha({ previsao: '2026-12-10' }), 'semana', HOJE), false, 'a atrasada não é "próximos 7 dias"');
});
t('coletadas, parciais e divergência; "todas" e filtro desconhecido mostram tudo', () => {
  assert.equal(F.passaNoFiltro(linha({ coletada: true }), 'coletadas', HOJE), true);
  assert.equal(F.passaNoFiltro(linha({}), 'coletadas', HOJE), false);
  assert.equal(F.passaNoFiltro(linha({ parcial: true }), 'parciais', HOJE), true);
  assert.equal(F.passaNoFiltro(linha({}), 'parciais', HOJE), false);
  assert.equal(F.passaNoFiltro(linha({ divergencia: true }), 'divergencia', HOJE), true);
  assert.equal(F.passaNoFiltro(linha({}), 'todas', HOJE), true);
  assert.equal(F.filtroDaFilaValido('parciais'), true);
  assert.equal(F.filtroDaFilaValido('zzz'), false);
  assert.equal(F.ordemDaFilaValida('fornecedor'), true);
  assert.equal(F.ordemDaFilaValida('valor'), false);
});
t('a contagem dos chips bate com o filtro', () => {
  const l = [linha({ previsao: '2026-12-01' }), linha({ previsao: HOJE, parcial: true }), linha({ coletada: true, divergencia: true })];
  const c = F.contarFiltros(l, HOJE);
  assert.deepEqual([c.todas, c.atrasadas, c.hoje, c.semana, c.coletadas, c.parciais, c.divergencia], [3, 1, 1, 1, 1, 1, 1]);
});
t('somarDias atravessa mês e ano', () => {
  assert.equal(F.somarDias('2026-12-28', 7), '2027-01-04');
  assert.equal(F.somarDias('2026-02-26', 3), '2026-03-01');
});
t('ordem por previsão: sem previsão vai para o fim; empate pelo número do pedido; a lista recebida não muda', () => {
  const l = [linha({ numeroPedido: 'PC-00010', previsao: null }), linha({ numeroPedido: 'PC-00009', previsao: '2026-12-12' }), linha({ numeroPedido: 'PC-00002', previsao: '2026-12-12' }), linha({ numeroPedido: 'PC-00003', previsao: '2026-12-01' })];
  const copia = [...l];
  assert.deepEqual(F.ordenarLinhas(l, 'previsao', (x) => x).map((x) => x.numeroPedido), ['PC-00003', 'PC-00002', 'PC-00009', 'PC-00010']);
  assert.deepEqual(F.ordenarLinhas(l, 'previsao_desc', (x) => x).map((x) => x.numeroPedido), ['PC-00002', 'PC-00009', 'PC-00003', 'PC-00010']);
  assert.deepEqual(l, copia);
});
t('ordem pelo pedido mais recente e pelo fornecedor (sem acento)', () => {
  const l = [linha({ numeroPedido: 'A', criadoEm: '2026-12-01', fornecedor: 'Zeta' }), linha({ numeroPedido: 'B', criadoEm: '2026-12-05', fornecedor: 'Ática' }), linha({ numeroPedido: 'C', criadoEm: null, fornecedor: 'beta' })];
  assert.deepEqual(F.ordenarLinhas(l, 'recentes', (x) => x).map((x) => x.numeroPedido), ['B', 'A', 'C']);
  assert.deepEqual(F.ordenarLinhas(l, 'fornecedor', (x) => x).map((x) => x.numeroPedido), ['B', 'C', 'A']);
});
t('a busca acha por pedido, OC, código antigo, fornecedor, item e para quem, sem acento, palavra a palavra', () => {
  const d = linha({ numeroPedido: 'PC-00354', numeroOc: 'OC-2026-0099', codigoAntigo: 'PC-QTL54M', fornecedor: 'Elétrica Sul', nome: 'Material elétrico', itens: ['Cabo PP 2x1'], para: 'OP A1896.2612' });
  for (const b of ['pc-00354', 'oc-2026', 'qtl54m', 'eletrica', 'cabo pp', 'a1896', 'sul cabo', '']) assert.equal(F.combinaComABusca(d, b), true, b);
  assert.equal(F.combinaComABusca(d, 'parafuso'), false);
  assert.equal(F.combinaComABusca(d, 'cabo parafuso'), false, 'todas as palavras têm de aparecer');
});

// ── a chave da DANFE ──
const comDv = (base43) => { let s = 0, p = 2; for (let i = 42; i >= 0; i--) { s += Number(base43[i]) * p; p = p === 9 ? 2 : p + 1; } const r = s % 11; return base43 + (r < 2 ? 0 : 11 - r); };
const BASE = '42' + '2612' + '12345678000195' + '55' + '001' + '000004321' + '1' + '12345678';
const CHAVE = comDv(BASE);
t('a chave de 44 dígitos com o dígito certo dá o CNPJ, a série e o número da nota', () => {
  assert.equal(CHAVE.length, 44);
  const c = F.lerChaveDaNfe(CHAVE);
  assert.deepEqual(c, { chave: CHAVE, cnpj: '12345678000195', modelo: '55', serie: 1, numero: 4321 });
});
t('aceita espaços, pontos e o "NFe" do começo', () => {
  assert.equal(F.lerChaveDaNfe('NFe' + CHAVE)?.numero, 4321);
  assert.equal(F.lerChaveDaNfe(CHAVE.replace(/(\d{4})/g, '$1 '))?.numero, 4321);
  assert.equal(F.lerChaveDaNfe(CHAVE.replace(/(\d{4})/g, '$1.'))?.numero, 4321);
});
t('dígito errado, tamanho errado ou texto com letra não é chave', () => {
  const errada = CHAVE.slice(0, 43) + String((Number(CHAVE[43]) + 1) % 10);
  assert.equal(F.lerChaveDaNfe(errada), null);
  assert.equal(F.lerChaveDaNfe(CHAVE.slice(0, 43)), null);
  assert.equal(F.lerChaveDaNfe('PC-' + CHAVE), null);
  assert.equal(F.lerChaveDaNfe('PC-00354'), null);
  assert.equal(F.pareceChaveErrada(errada), true, 'quase chave avisa');
  assert.equal(F.pareceChaveErrada(CHAVE), false);
  assert.equal(F.pareceChaveErrada('PC-00354'), false);
});
t('as linhas da nota são as do fornecedor que tem o CNPJ dela no cadastro (nome sem acento nem maiúscula)', () => {
  const l = [linha({ numeroPedido: '1', fornecedor: 'Elétrica Sul LTDA' }), linha({ numeroPedido: '2', fornecedor: 'Fixa Tudo' }), linha({ numeroPedido: '3', fornecedor: ' eletrica sul ltda ' })];
  assert.deepEqual(F.linhasDaChave(l, (x) => x, ['ELETRICA SUL LTDA']).map((x) => x.numeroPedido), ['1', '3']);
  assert.deepEqual(F.linhasDaChave(l, (x) => x, []), [], 'sem fornecedor com o CNPJ, nada');
});

// ── a folha de conferência ──
const FOLHA = { numeroPedido: 'PC-ZZ001', numeroOc: 'OC-2026-0001', fornecedor: 'Fixa <Tudo>', para: 'OP A1', previsao: '12/12/2026', nome: 'Parafusos', comprador: 'Beltrano',
  itens: [{ codigo: '305', nome: 'Parafuso M6', descricao: 'inox', comprado: 10, jaChegou: 0, aConferir: 10, unidade: 'un' }], quantidadeSemItens: null, lotes: '', itensForaDaLista: false };
t('a folha leva pedido, fornecedor (escapado), itens, a quantidade a conferir e o pé para a assinatura; nunca valor em reais', () => {
  const h = P.htmlDasListasDeConferencia([FOLHA], new Date('2026-12-11T12:00:00Z'));
  assert.match(h, /Conferência do recebimento — PC-ZZ001 · OC-2026-0001/);
  assert.match(h, /Fixa &lt;Tudo&gt;/);
  assert.match(h, /Parafuso M6/);
  assert.match(h, /<td class="q forte">10 un<\/td>/);
  assert.match(h, /Conferido por/);
  assert.doesNotMatch(h, /R\$/);
  assert.doesNotMatch(h, /Já chegou/, 'sem lote, sem as colunas do lote');
});
t('com lote, a folha mostra comprado, já chegou e o que falta, e avisa em vermelho', () => {
  const h = P.htmlDasListasDeConferencia([{ ...FOLHA, lotes: '1 lote já chegou (NF 1001 em 09/12)', itens: [{ ...FOLHA.itens[0], jaChegou: 6, aConferir: 4 }] }]);
  assert.match(h, /<th class="q">Já chegou<\/th>/);
  assert.match(h, /Já chegou parte desta entrega: 1 lote já chegou \(NF 1001 em 09\/12\)/);
  assert.match(h, /<td class="q forte">4 un<\/td>/);
});
t('várias folhas: uma por entrega, com quebra de página entre elas e a contagem no rodapé', () => {
  const h = P.htmlDasListasDeConferencia([FOLHA, { ...FOLHA, numeroPedido: 'PC-ZZ002' }]);
  assert.equal((h.match(/<section class="folha/g) || []).length, 2);
  assert.equal((h.match(/folha quebra/g) || []).length, 1);
  assert.match(h, /folha 2 de 2/);
});
t('pedido sem lista: uma linha com a quantidade; item fora da lista avisa', () => {
  const h = P.htmlDasListasDeConferencia([{ ...FOLHA, itens: [], quantidadeSemItens: 7, itensForaDaLista: true }]);
  assert.match(h, /<td class="q forte">7<\/td>/);
  assert.match(h, /não estão mais na lista do pedido/);
});

console.log(`${ok} conferências ok${process.exitCode ? ' (com falhas acima)' : ''}`);
