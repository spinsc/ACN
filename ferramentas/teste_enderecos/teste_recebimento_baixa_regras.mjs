// Prova as regras das melhorias de BAIXA prioridade da aba "Aguardando Recebimento" (pedido do Matheus em 11/12/2026): a NF lida que não é de nenhum pedido aberto
// (src/RecebimentoNotaSemPedido.ts) e o número de série por item (src/RecebimentoSeriais.ts). Notas, fornecedores e itens INVENTADOS.
// Rodar: node teste_recebimento_baixa_regras.mjs   (as variáveis MODULO_* trocam o arquivo, para plantar defeitos)
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const carregar = (env, arq) => import(pathToFileURL(process.env[env] || (RAIZ + '/' + arq)).href);
const N = await carregar('MODULO_RECEBIMENTO_NOTA', 'RecebimentoNotaSemPedido.ts');
const S = await carregar('MODULO_RECEBIMENTO_SERIAIS', 'RecebimentoSeriais.ts');

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

// ── os números de nota de um texto ──
t('o número da nota sem os zeros da frente, e várias notas juntas', () => {
  assert.deepEqual(N.numerosDaNota('004821'), ['4821']);
  assert.deepEqual(N.numerosDaNota('4821'), ['4821']);
  assert.deepEqual(N.numerosDaNota('5001 / 5002 / 5003'), ['5001', '5002', '5003']);
  assert.deepEqual(N.numerosDaNota('5001, 5001; 0005001'), ['5001'], 'a mesma nota escrita de três jeitos conta uma vez');
  assert.deepEqual(N.numerosDaNota('004821 série 1'), ['4821'], 'a série não vira outra nota');
});
t('texto sem número não cita nota nenhuma (e zero não é nota)', () => {
  for (const v of ['', '   ', 'sem NF', '0000', null, undefined, 0]) assert.deepEqual(N.numerosDaNota(v), [], `valor ${JSON.stringify(v)}`);
});

// ── a nota já recebida ──
const C = (o) => ({ id: 'c' + Math.random(), dia: '2026-12-09', nf: '4321', fornecedor: 'ZZ Ferragens Ltda', pedidoId: 'p1', numeroPedido: 'PC-ZZ1', ...o });
const NOMES = ['ZZ FERRAGENS LTDA'];
t('acha a nota do mesmo fornecedor, sem acento nem maiúscula, e com os zeros da frente diferentes', () => {
  assert.equal(N.jaRecebidaComEssaNota(4321, [C({ nf: '0004321' })], NOMES)?.numeroPedido, 'PC-ZZ1');
  assert.equal(N.jaRecebidaComEssaNota(4321, [C({ fornecedor: 'zz ferragens ltda' })], NOMES)?.numeroPedido, 'PC-ZZ1');
  assert.equal(N.jaRecebidaComEssaNota(4321, [C({ fornecedor: 'ZZ FERRAGÊNS LTDA' })], NOMES)?.numeroPedido, 'PC-ZZ1');
});
t('o mesmo número de OUTRO fornecedor não é a mesma nota', () => {
  assert.equal(N.jaRecebidaComEssaNota(4321, [C({ fornecedor: 'ZZ Outro Fornecedor' })], NOMES), null);
});
t('nota que cita várias (recebimento final de lotes) também vale', () => {
  assert.ok(N.jaRecebidaComEssaNota(5002, [C({ nf: '5001 / 5002 / 5003' })], NOMES));
  assert.equal(N.jaRecebidaComEssaNota(5004, [C({ nf: '5001 / 5002 / 5003' })], NOMES), null);
});
t('número parecido não é o mesmo ("14321" e "432" não são a 4321)', () => {
  assert.equal(N.jaRecebidaComEssaNota(4321, [C({ nf: '14321' }), C({ nf: '432' })], NOMES), null);
});
t('sem nome do fornecedor no cadastro ou número inválido não se afirma nada', () => {
  assert.equal(N.jaRecebidaComEssaNota(4321, [C()], []), null);
  assert.equal(N.jaRecebidaComEssaNota(4321, [C()], ['  ']), null);
  assert.equal(N.jaRecebidaComEssaNota(0, [C({ nf: '0' })], NOMES), null);
  assert.equal(N.jaRecebidaComEssaNota(-5, [C()], NOMES), null);
});
t('com mais de um comprovante, vale o mais novo', () => {
  const r = N.jaRecebidaComEssaNota(4321, [C({ dia: '2026-12-01', numeroPedido: 'PC-VELHO' }), C({ dia: '2026-12-10', numeroPedido: 'PC-NOVO' }), C({ dia: '2026-12-05', numeroPedido: 'PC-MEIO' })], NOMES);
  assert.equal(r.numeroPedido, 'PC-NOVO');
});
t('a frase diz o dia e o pedido; comprovante com pedido não lido não diz "sem pedido"; sem pedido nenhum, diz', () => {
  assert.equal(N.textoDaJaRecebida(C()), 'Esta nota já foi recebida em 09/12/2026 (PC-ZZ1)');
  assert.equal(N.textoDaJaRecebida(C({ numeroPedido: '' })), 'Esta nota já foi recebida em 09/12/2026');
  assert.equal(N.textoDaJaRecebida(C({ numeroPedido: '', pedidoId: null })), 'Esta nota já foi recebida em 09/12/2026 (comprovante sem pedido)');
});
t('o motivo da nota sem pedido: já recebida, sem cadastro, leitura que falhou ou sem pedido aberto', () => {
  const base = { fornecedorNoCadastro: true, jaRecebida: null, leituraDasRecebidasFalhou: false };
  assert.match(N.motivoDaNotaSemPedido({ ...base, jaRecebida: C() }), /Esta nota já foi recebida em 09\/12\/2026 \(PC-ZZ1\): confira se não é a mesma nota lida duas vezes/);
  assert.match(N.motivoDaNotaSemPedido({ ...base, fornecedorNoCadastro: false }), /CNPJ desta nota não está no cadastro de fornecedores do Compras/);
  assert.match(N.motivoDaNotaSemPedido({ ...base, leituraDasRecebidasFalhou: true }), /Não consegui conferir se a nota já foi recebida antes/);
  assert.match(N.motivoDaNotaSemPedido(base), /pode não ter sido comprado ainda, ou a nota é de uma compra sem pedido/);
  assert.match(N.motivoDaNotaSemPedido({ ...base, fornecedorNoCadastro: false, jaRecebida: C() }), /já foi recebida/, 'já recebida ganha do resto');
});
t('o rascunho do Novo Registro leva a NF, o fornecedor (só se for um) e a origem', () => {
  const r = N.rascunhoDoNovoRegistro({ numero: 4321, serie: 1, cnpjFormatado: '12.345.678/0001-95', nomesDoFornecedor: ['ZZ Ferragens'] });
  assert.deepEqual([r.tipo, r.remetente, r.nf_referencia, r.destinatario, r.tipo_mercadoria], ['Recebimento', 'ZZ Ferragens', '4321', 'ACN Sinal Verde', 'Materiais']);
  assert.match(r.observacoes, /NF-e 4321 \(série 1\) do CNPJ 12\.345\.678\/0001-95, lida pela chave da DANFE, sem pedido de compra em aberto\.$/);
  const repetido = N.rascunhoDoNovoRegistro({ numero: 7, serie: 2, cnpjFormatado: 'X', nomesDoFornecedor: ['ZZ Ferragens', 'zz  FERRAGENS'] });
  assert.equal(repetido.remetente, 'ZZ Ferragens', 'o mesmo nome lido duas vezes é um fornecedor só');
  const dois = N.rascunhoDoNovoRegistro({ numero: 7, serie: 2, cnpjFormatado: 'X', nomesDoFornecedor: ['A', 'B'] });
  assert.equal(dois.remetente, '', 'dois cadastros com o mesmo CNPJ: a pessoa escolhe');
  assert.match(dois.observacoes, /fornecedor a preencher/);
  const nenhum = N.rascunhoDoNovoRegistro({ numero: 7, serie: 2, cnpjFormatado: 'X', nomesDoFornecedor: [] });
  assert.equal(nenhum.remetente, '');
  assert.match(nenhum.observacoes, /fornecedor a preencher/);
});

// ── número de série por item ──
t('a lista de séries separa por vírgula, ponto e vírgula e linha, sem vazios nem repetidos', () => {
  assert.deepEqual(S.listaDeSeriais('SN1, SN2;SN3\nSN4'), ['SN1', 'SN2', 'SN3', 'SN4']);
  assert.deepEqual(S.listaDeSeriais(' SN1 ,, SN1 , '), ['SN1']);
  assert.deepEqual(S.listaDeSeriais(''), []);
  assert.deepEqual(S.listaDeSeriais(null), []);
});
t('só os itens ligados a um item do cadastro MARCADO levam o campo', () => {
  const itens = [{ itemId: 'a', nome: 'A' }, { itemId: 'b', nome: 'B' }, { itemId: null, nome: 'digitado à mão' }, { itemId: 'c', nome: 'C' }];
  assert.deepEqual(S.itensComSerial(itens, new Set(['a', 'c'])).map((i) => i.nome), ['A', 'C']);
  assert.deepEqual(S.itensComSerial(itens, new Set()), []);
  assert.deepEqual(S.itensComSerial(itens, new Set(['null'])), [], 'item sem cadastro nunca casa');
});
t('o texto do comprovante: uma linha por item com série, depois os outros', () => {
  const txt = S.textoDosSeriaisDoRecebimento([{ nome: 'Roteador', seriais: 'A1, A2' }, { nome: 'Antena', seriais: '' }, { nome: 'Rádio', seriais: 'R9\nR9; R10' }], 'SN-GERAL\n\n  SN-OUTRO ');
  assert.equal(txt, 'Roteador: A1, A2\nRádio: R9, R10\nSN-GERAL\nSN-OUTRO');
  assert.equal(S.textoDosSeriaisDoRecebimento([], ''), '');
  assert.equal(S.textoDosSeriaisDoRecebimento([{ nome: 'X', seriais: '' }], '  '), '');
  assert.equal(S.textoDosSeriaisDoRecebimento([], 'SN-GERAL'), 'SN-GERAL', 'sem item marcado, o texto é o do campo geral, como era');
});
t('o aviso da contagem: só avisa quando se digitou série e a quantidade não bate', () => {
  assert.equal(S.avisoDaContagemDeSeries('', 5), '', 'nada digitado: é opcional');
  assert.equal(S.avisoDaContagemDeSeries('A1, A2', 2), '');
  assert.equal(S.avisoDaContagemDeSeries('A1, A2', 5), '2 de 5 séries');
  assert.equal(S.avisoDaContagemDeSeries('A1, A2, A3', 1), '3 de 1 série');
  assert.equal(S.avisoDaContagemDeSeries('A1', 0), '1 de 0 séries', 'série para o que não chegou');
  assert.equal(S.avisoDaContagemDeSeries('A1, A1', 2), '1 de 2 séries', 'repetida conta uma');
  assert.equal(S.avisoDaContagemDeSeries('A1', null), '', 'sem quantidade válida, a conferência é que cobra');
  assert.equal(S.avisoDaContagemDeSeries('A1', NaN), '');
  assert.equal(S.avisoDaContagemDeSeries('A1', -1), '');
  assert.equal(S.avisoDaContagemDeSeries('A1, A2', 2.5), '2 séries para 2,5 que chegaram', 'quantidade fracionada só diz o que se digitou');
});

console.log(`${ok} conferências das regras de baixa prioridade do recebimento`);
