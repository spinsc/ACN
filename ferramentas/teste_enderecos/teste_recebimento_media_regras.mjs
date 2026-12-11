// Prova as regras das melhorias de MÉDIA prioridade da aba "Aguardando Recebimento" (pedido do Matheus em 11/12/2026): receber várias linhas da mesma NF
// em sequência (src/RecebimentoFila.ts), para onde levar o que chegou (src/RecebimentoDestino.ts), as etiquetas em folha A4 (src/RecebimentoEtiquetas.ts)
// e a lista "Recebidos hoje" (src/RecebidosDoDia.ts). Pedidos, OPs e notas INVENTADOS.
// Rodar: node teste_recebimento_media_regras.mjs   (as variáveis MODULO_* trocam o arquivo, para plantar defeitos)
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const carregar = (env, arq) => import(pathToFileURL(process.env[env] || (RAIZ + '/' + arq)).href);
const F = await carregar('MODULO_RECEBIMENTO_FILA', 'RecebimentoFila.ts');
const D = await carregar('MODULO_RECEBIMENTO_DESTINO', 'RecebimentoDestino.ts');
const E = await carregar('MODULO_RECEBIMENTO_ETIQUETAS', 'RecebimentoEtiquetas.ts');
const R = await carregar('MODULO_RECEBIDOS_DO_DIA', 'RecebidosDoDia.ts');

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const linha = (fornecedor, extra = {}) => ({ pedidoId: 'p', cotacaoId: null, numeroPedido: 'PC-1', numeroOc: '', codigoAntigo: '', fornecedor, nome: '', itens: [], para: '', previsao: null, coletada: false, divergencia: false, parcial: false, criadoEm: null, ...extra });

// ── receber em sequência (item 6) ──
t('uma linha só não basta: o motivo diz para marcar duas ou mais', () => {
  assert.match(F.motivoQueNaoRecebeJuntos([linha('ZZ Ferragens')]), /duas ou mais/);
  assert.match(F.motivoQueNaoRecebeJuntos([]), /duas ou mais/);
});
t('duas ou mais do mesmo fornecedor podem (o nome é comparado sem acento nem maiúscula)', () => {
  assert.equal(F.motivoQueNaoRecebeJuntos([linha('ZZ Elétrica Ltda'), linha('zz eletrica ltda'), linha('ZZ ELÉTRICA LTDA ')]), '');
});
t('fornecedores diferentes não podem, e o motivo diz quais (cada um uma vez)', () => {
  const m = F.motivoQueNaoRecebeJuntos([linha('ZZ Elétrica'), linha('ZZ Ferragens'), linha('zz eletrica')]);
  assert.match(m, /fornecedores diferentes/);
  assert.match(m, /\(ZZ Elétrica, ZZ Ferragens\)/, 'cada fornecedor uma vez, como na primeira linha');
  assert.match(m, /Uma NF é de um fornecedor só/);
});
t('linha marcada sem fornecedor não entra na sequência', () => {
  assert.match(F.motivoQueNaoRecebeJuntos([linha('ZZ Elétrica'), linha('  ')]), /sem fornecedor/);
});
t('o título da sequência diz em que pedido se está', () => {
  assert.equal(F.textoDaSequencia(2, 3), 'Recebimento em sequência: 2 de 3 (mesma NF)');
});

// ── para onde levar (item 9) ──
const base = { vinculoTipo: null, vinculoDescricao: null, opl: null, quemPediu: null, setoresDaOp: null };
t('reposição de estoque vai para o Almoxarifado', () => {
  const d = D.destinoDaCompra({ ...base, vinculoTipo: 'estoque', vinculoDescricao: 'ZZ Parafuso M6' });
  assert.deepEqual(d, { setor: 'Almoxarifado', detalhe: 'Estoque — ZZ Parafuso M6', certo: true });
  assert.equal(D.destinoDaCompra({ ...base, vinculoTipo: 'estoque_minimo' }).setor, 'Almoxarifado');
});
t('compra de OP vai para quem separa a OP (um setor só: certo)', () => {
  assert.deepEqual(D.destinoDaCompra({ ...base, vinculoTipo: 'op', opl: 'ZZ0001.2612', setoresDaOp: ['Telecom'] }), { setor: 'Telecom', detalhe: 'OP ZZ0001.2612', certo: true });
  assert.equal(D.destinoDaCompra({ ...base, vinculoTipo: 'op', opl: 'ZZ0002.2612', setoresDaOp: ['Almoxarifado'] }).setor, 'Almoxarifado');
});
t('OP com parte de cada setor: os dois, e pede para conferir com o PCP', () => {
  const d = D.destinoDaCompra({ ...base, vinculoTipo: 'op', opl: 'ZZ0003.2612', setoresDaOp: ['Almoxarifado', 'Telecom'] });
  assert.equal(d.setor, 'Almoxarifado ou Telecom');
  assert.equal(d.certo, false);
  assert.match(d.detalhe, /confira com o PCP/);
});
t('OP não lida não vira Almoxarifado calado: diz que não leu e pede conferência', () => {
  for (const setores of [null, []]) {
    const d = D.destinoDaCompra({ ...base, vinculoTipo: 'op', opl: 'ZZ0004.2612', setoresDaOp: setores });
    assert.equal(d.setor, 'Quem separa a OP');
    assert.equal(d.certo, false);
    assert.match(d.detalhe, /OP ZZ0004\.2612 — não consegui ler a OP/);
  }
});
t('pedido antigo só com o número da OP (sem vínculo) também é de OP', () => {
  assert.equal(D.destinoDaCompra({ ...base, opl: 'ZZ0005.2612', setoresDaOp: ['Almoxarifado'] }).setor, 'Almoxarifado');
});
t('OS vai para o SAC e PV para o Comercial', () => {
  assert.deepEqual(D.destinoDaCompra({ ...base, vinculoTipo: 'os', vinculoDescricao: 'OS-0099' }), { setor: 'SAC', detalhe: 'OS OS-0099', certo: true });
  assert.deepEqual(D.destinoDaCompra({ ...base, vinculoTipo: 'pv', vinculoDescricao: '1838' }), { setor: 'Comercial', detalhe: 'PV 1838', certo: true });
});
t('demanda geral vai para quem pediu; sem quem pediu, pede conferência', () => {
  assert.deepEqual(D.destinoDaCompra({ ...base, quemPediu: 'Pessoa ZZ' }), { setor: 'Pessoa ZZ', detalhe: 'Demanda geral — entregar a quem pediu', certo: true });
  const d = D.destinoDaCompra({ ...base, quemPediu: '  ' });
  assert.equal(d.setor, 'Quem pediu');
  assert.equal(d.certo, false);
});
t('o item que a Engenharia espera vai para a Engenharia; o resto segue o pedido', () => {
  const b = { setor: 'Almoxarifado', detalhe: 'OP ZZ', certo: true };
  assert.deepEqual(D.destinoDoItem(b, ['Suporte da barra', 'Suporte da barra', ' ']), { setor: 'Engenharia', detalhe: 'Desenvolvimento espera: Suporte da barra', certo: true });
  assert.equal(D.destinoDoItem(b, []), b);
  assert.equal(D.destinoDoItem(b, undefined), b);
});
t('a frase da linha conta os itens da Engenharia', () => {
  const b = { setor: 'Almoxarifado', detalhe: '', certo: true };
  assert.equal(D.textoDoDestino(b, 0), 'Almoxarifado');
  assert.equal(D.textoDoDestino(b, 1), 'Almoxarifado (e Engenharia: 1 item)');
  assert.equal(D.textoDoDestino(b, 3), 'Almoxarifado (e Engenharia: 3 itens)');
});
t('a espera casa pelo item na mesma posição e com o mesmo nome', () => {
  const esp = [
    { demanda: { titulo: 'Suporte da barra' }, item: { chave: 'i1', nome: 'ZZ Rack de teto' } },
    { demanda: { titulo: 'Outro projeto' }, item: { chave: 'i2', nome: 'ZZ Rack de teto' } },
    { demanda: { titulo: '' }, item: { chave: 'i1', nome: 'zz rack de teto ' } },
  ];
  assert.deepEqual(D.esperasDoItem(esp, { indice: 1, nome: 'ZZ RACK DE TETO' }), ['Suporte da barra', 'desenvolvimento sem título']);
  assert.deepEqual(D.esperasDoItem(esp, { indice: 0, nome: 'ZZ Rack de teto' }), []);
  assert.deepEqual(D.esperasDoItem(esp, { indice: 1, nome: 'ZZ Outro item' }), [], 'mesmo lugar, nome diferente: a lista mudou');
});

// ── etiquetas (item 9) ──
const destA = { setor: 'Almoxarifado', detalhe: 'OP ZZ0001', certo: true };
t('uma etiqueta por item, cada uma com o destino do item', () => {
  const ets = E.etiquetasDaEntrega({
    pedido: 'PC-ZZ1', oc: 'OC-1', fornecedor: 'ZZ Forn', quemPediu: 'Pessoa', destino: destA, nomeDoPedido: 'Material', quantidadeSemItens: '',
    itens: [{ nome: 'Parafuso', quantidade: '12 un', destino: destA }, { nome: 'Rack', quantidade: '1', destino: { setor: 'Engenharia', detalhe: 'espera', certo: true } }],
  });
  assert.equal(ets.length, 2);
  assert.deepEqual(ets.map((e) => [e.levarPara, e.item, e.quantidade, e.pedido, e.nf]), [['Almoxarifado', 'Parafuso', '12 un', 'PC-ZZ1', ''], ['Engenharia', 'Rack', '1', 'PC-ZZ1', '']]);
  assert.deepEqual(ets.map((e) => e.confira), [false, false]);
  const incerta = E.etiquetasDaEntrega({ pedido: 'PC', oc: '', fornecedor: 'F', destino: destA, nomeDoPedido: 'M', quantidadeSemItens: '', itens: [{ nome: 'X', quantidade: '1', destino: { setor: 'Almoxarifado ou Telecom', detalhe: 'd', certo: false } }] });
  assert.equal(incerta[0].confira, true, 'o item de destino incerto pede conferência');
});
t('pedido sem lista de itens: uma etiqueta só, com o nome do pedido; destino incerto marca "confira"', () => {
  const ets = E.etiquetasDaEntrega({ pedido: 'PC-ZZ2', oc: '', fornecedor: 'F', nf: '4821', dia: '2026-12-10', destino: { setor: 'Quem pediu', detalhe: 'x', certo: false }, nomeDoPedido: 'ZZ EPI', quantidadeSemItens: '10', itens: [] });
  assert.equal(ets.length, 1);
  assert.equal(ets[0].item, 'ZZ EPI');
  assert.equal(ets[0].quantidade, '10');
  assert.equal(ets[0].confira, true);
  assert.equal(ets[0].nf, '4821');
});
t('a folha leva no máximo 8 etiquetas; a 9ª vai para a folha seguinte', () => {
  const um = { levarPara: 'Almoxarifado', detalhe: '', confira: false, pedido: 'PC', oc: '', item: 'I', quantidade: '1', fornecedor: 'F', nf: '', dia: '', quemPediu: '' };
  const h8 = E.htmlDasEtiquetas(Array(8).fill(um));
  assert.equal((h8.match(/<section class="folha/g) || []).length, 1);
  assert.equal((h8.match(/class="etq"/g) || []).length, 8);
  const h9 = E.htmlDasEtiquetas(Array(9).fill(um));
  assert.equal((h9.match(/<section class="folha/g) || []).length, 2);
  assert.equal((h9.match(/folha quebra/g) || []).length, 1, 'só a primeira quebra página');
  assert.equal(E.ETIQUETAS_POR_FOLHA, 8);
});
t('a etiqueta escapa o texto, deixa linha para escrever a NF e diz "confira" quando incerto', () => {
  const h = E.htmlDasEtiquetas([{ levarPara: '<b>X</b>', detalhe: 'd', confira: true, pedido: 'PC', oc: 'OC', item: 'Cabo "PP"', quantidade: '5', fornecedor: 'F&F', nf: '', dia: '', quemPediu: '' }]);
  assert.ok(h.includes('&lt;b&gt;X&lt;/b&gt;') && !h.includes('<b>X</b>'));
  assert.ok(h.includes('F&amp;F') && h.includes('Cabo &quot;PP&quot;'));
  assert.match(h, /NF __________ · Chegou ___\/___\/______/);
  assert.match(h, /\(confira\)/);
  const h2 = E.htmlDasEtiquetas([{ levarPara: 'A', detalhe: 'd', confira: false, pedido: 'PC', oc: '', item: 'I', quantidade: '1', fornecedor: 'F', nf: '4821', dia: '2026-12-10', quemPediu: 'Q' }]);
  assert.match(h2, /NF 4821 · Chegou 10\/12\/2026/);
  assert.ok(!/\(confira\)/.test(h2));
  assert.match(h2, /Pedido por: Q/);
  assert.ok(!/R\$/.test(h + h2), 'sem dinheiro na etiqueta');
});

// ── Recebidos hoje (item 7) ──
const MAN = { id: 'm1', data: '2026-12-11', data_criacao: '2026-12-11T13:05:00Z', remetente: 'ZZ Forn', nf_referencia: '004821', descricao: 'Parafuso: 12 un', quantidade: '12', nf_conferida: true, pedido_compra_id: 'p1', criado_por: 'a@b', criado_por_nome: 'Pessoa ZZ', fotos: ['privado:logistica/recebimento/1.jpg'], observacoes: null };
t('a situação do comprovante: lote parcial, sem pedido, divergência ou confere', () => {
  assert.equal(R.situacaoDoManifesto({ ...MAN, descricao: 'Lote parcial: 6× Parafuso' }), 'parcial');
  assert.equal(R.situacaoDoManifesto({ ...MAN, descricao: 'lote parcial: x', nf_conferida: false }), 'parcial');
  assert.equal(R.situacaoDoManifesto({ ...MAN, pedido_compra_id: null }), 'avulso');
  assert.equal(R.situacaoDoManifesto({ ...MAN, nf_conferida: false }), 'divergencia');
  assert.equal(R.situacaoDoManifesto(MAN), 'confere');
  assert.equal(R.situacaoDoManifesto({ ...MAN, nf_conferida: null }), 'confere', 'sem a marca, conta como conferido (o "+ Novo Registro" antigo)');
});
t('a hora é a de Brasília', () => {
  assert.equal(R.horaDeBrasilia('2026-12-11T13:05:00Z'), '10:05');
  assert.equal(R.horaDeBrasilia('2026-12-12T02:30:00Z'), '23:30');
  assert.equal(R.horaDeBrasilia(''), '');
  assert.equal(R.horaDeBrasilia('não é data'), '');
});
t('o comprovante lido traz o número do pedido, a NF, quem registrou e as fotos', () => {
  const r = R.lerRecebido(MAN, new Map([['p1', { numero_pedido: 'PC-ZZ1', numero_oc: 'OC-9' }]]));
  assert.deepEqual([r.hora, r.diaDaChegada, r.numeroPedido, r.oc, r.fornecedor, r.nf, r.situacao, r.quem, r.fotos.length], ['10:05', '2026-12-11', 'PC-ZZ1', 'OC-9', 'ZZ Forn', '004821', 'confere', 'Pessoa ZZ', 1]);
  const semPedido = R.lerRecebido({ ...MAN, pedido_compra_id: 'p9', criado_por_nome: null, fotos: null }, new Map());
  assert.equal(semPedido.numeroPedido, '');
  assert.equal(semPedido.quem, 'a@b');
  assert.deepEqual(semPedido.fotos, []);
});
t('o resumo conta as notas diferentes (fornecedor + número, sem os zeros da frente) e o que pede atenção', () => {
  const l = [
    R.lerRecebido(MAN, new Map()),
    R.lerRecebido({ ...MAN, id: 'm2', nf_referencia: '4821', descricao: 'Lote parcial: x' }, new Map()),
    R.lerRecebido({ ...MAN, id: 'm3', remetente: 'Outro', nf_referencia: '4821', nf_conferida: false }, new Map()),
    R.lerRecebido({ ...MAN, id: 'm4', nf_referencia: '', pedido_compra_id: null }, new Map()),
  ];
  assert.deepEqual(R.resumoDoDia(l), { total: 4, notas: 2, divergencias: 1, parciais: 1, avulsos: 1, semNf: 1 });
  assert.deepEqual(R.resumoDoDia([]), { total: 0, notas: 0, divergencias: 0, parciais: 0, avulsos: 0, semNf: 0 });
});
t('o dia do filtro: "hoje", ou um dia que existe e não está no futuro', () => {
  assert.equal(R.diaDoFiltroValido('hoje', '2026-12-11'), true);
  assert.equal(R.diaDoFiltroValido('2026-12-10', '2026-12-11'), true);
  assert.equal(R.diaDoFiltroValido('2026-12-11', '2026-12-11'), true);
  assert.equal(R.diaDoFiltroValido('2026-12-12', '2026-12-11'), false, 'futuro');
  assert.equal(R.diaDoFiltroValido('2026-02-30', '2026-12-11'), false, 'dia que não existe');
  assert.equal(R.diaDoFiltroValido('ontem', '2026-12-11'), false);
  assert.equal(R.diaDoFiltro('hoje', '2026-12-11'), '2026-12-11');
  assert.equal(R.diaDoFiltro('2026-12-01', '2026-12-11'), '2026-12-01');
  assert.equal(R.diaDoFiltro('2027-01-01', '2026-12-11'), '2026-12-11', 'inválido vale como hoje');
});
t('o dia anterior e o intervalo do dia em Brasília', () => {
  assert.equal(R.diaAnterior('2026-12-01'), '2026-11-30');
  assert.equal(R.diaAnterior('2027-01-01'), '2026-12-31');
  assert.deepEqual(R.intervaloDoDia('2026-12-31'), { de: '2026-12-31T00:00:00-03:00', ate: '2027-01-01T00:00:00-03:00' });
  assert.equal(R.diaExiste('2028-02-29'), true);
  assert.equal(R.diaExiste('2026-02-29'), false);
});
t('a folha do dia lista cada registro, diz quando chegou em outro dia e não leva dinheiro', () => {
  const l = [R.lerRecebido(MAN, new Map([['p1', { numero_pedido: 'PC-ZZ1' }]])), R.lerRecebido({ ...MAN, id: 'm2', data: '2026-12-09', remetente: 'A<B' }, new Map())];
  const h = R.htmlDosRecebidos(l, '2026-12-11', new Date('2026-12-11T20:00:00Z'));
  assert.match(h, /Recebidos em 11\/12\/2026/);
  assert.match(h, /2 registro\(s\) · 2 nota\(s\) diferente\(s\)/);
  assert.match(h, /chegou em 09\/12\/2026/);
  assert.ok(h.includes('A&lt;B') && !h.includes('A<B'));
  assert.equal((h.match(/<tr>\s*<td>/g) || []).length, 2, 'uma linha por registro');
  assert.match(R.htmlDosRecebidos([], '2026-12-11'), /Nada foi registrado neste dia/);
});

console.log(`${ok} conferências das regras de média prioridade do recebimento`);
