// Prova as regras puras do de-para do produto das notas de entrada (src/FiscalProduto.ts, E4), sem abrir o sistema e sem banco. Só produtos e itens INVENTADOS.
// Rode da raiz: node ferramentas/teste_fiscal/teste_produto.mjs
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const P = await import(pathToFileURL(RAIZ + '/FiscalProduto.ts').href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

let seq = 0;
const item = (nome, unidade = 'UN', ncm = '') => ({ id: 'i' + (++seq), codigo: String(1000 + seq), nome, unidade, ncm });
const I = {
  siliconeBranco: item('SILICONE PU BRANCO 380G'), siliconePreto: item('PU PRETO AUTOFIX 380GR'),
  parafuso6x20: item('PARAFUSO SEXT. 5.8 M6X20 MM ZB RI', 'UN', '73181500'), parafuso8x30: item('PARAFUSO SEXT. 5.8 M8X30 MM ZB RI', 'UN', '73181500'),
  porcaM6: item('PORCA SEXTAVADA TRAV M6 ZB', 'UN', '73181600'), porcaM10: item('PORCA SEXTAVADA TRAV M10 ZB', 'UN', '73181600'),
  arruelaLisa: item('ARRUELA LISA AÇO 1/4"P ZB', 'UN', '73182200'), arruelaPressao: item('ARRUELA PRESSAO AC 1/4POL ZB', 'UN', '73182200'), arruelaPressao516: item('ARRUELA PRESSAO AÇO 5/16" ZB', 'UN', '73182200'),
  arruela8: item('ARRUELA LISA AÇO 8MM DIN125 ZB', 'UN', '73182200'), arruela8inox: item('ARRUELA LISA INOX 8MM', 'UN', '73182200'),
  capa75: item('CAPA CROMADA INOX 75 MM CAPO'), capa86: item('CAPA CROMADA PARA ENGATE DE REBOQUE - 86 MM'),
  caboPreto: item('CABO FLEX 0,75 MM² PRETO', 'MT'), caboVermelho: item('CABO FLEX 0,75 MM² VERMELHO', 'MT'),
  faroLE: item('FAROL AUXILIAR LADO ESQUERDO'), faroLD: item('FAROL AUXILIAR LADO DIREITO'),
  chapaLote: item('GABARITO C129X0P027740'),
  abracadeira280: item('ABRACADEIRA DE NYLON PRETO 280 X 4,8'), abracadeira200: item('ABRACADEIRA DE NYLON PRETO 200 X 3,6'),
  calha: item('CALHA DE CHUVA - NISSAN FRONTIER', 'CJ', '87089990'), rack: item('RACK DE TETO FRONTIER PRETO'),
};
const indice = P.indiceDoCadastro(Object.values(I));
const prod = (descricao, o = {}) => ({ cnpj: '11111111000191', codigo: 'F1', unidade: 'UN', fornecedor: 'FORNECEDOR TESTE', descricao, ncm: '', ultima_quantidade: 2, notas: 1, numeros: [500], quantidade: 2, valor: 10, ultima: '2026-11-20', grupo: 'material', ...o });
const primeiro = (descricao, o, compras = [], ligacoes = []) => P.sugerir(prod(descricao, o), indice, compras, ligacoes)[0]?.item;
const todos = (descricao, o, compras = [], ligacoes = []) => P.sugerir(prod(descricao, o), indice, compras, ligacoes).map(s => s.item);

// ── Medida, cor, lado e formato descartam ──
t('silicone preto nunca sugere o branco', () => { const l = todos('SILICONE PU PRETO 380G - AUTOFIX'); assert.equal(l[0], I.siliconePreto); assert.ok(!l.includes(I.siliconeBranco)); });
t('parafuso 8x30 não sugere o 6x20', () => { const l = todos('PARAF SEXT ZB RI 8X30', { ncm: '73181500' }); assert.equal(l[0], I.parafuso8x30); assert.ok(!l.includes(I.parafuso6x20)); });
t('porca M6 de chave 10 não vira M10', () => { const l = todos('PO NY BX MA C.8 6 CHV 10 ZB', { ncm: '73181600' }); assert.equal(l[0], I.porcaM6); assert.ok(!l.includes(I.porcaM10)); });
t('arruela de pressão não vira lisa, e 1/4 não vira 5/16', () => { const l = todos('AR PR 1/4 ZB', { ncm: '73182200' }); assert.equal(l[0], I.arruelaPressao); assert.ok(!l.includes(I.arruelaLisa) && !l.includes(I.arruelaPressao516)); });
t('"MM 8" é a arruela de 8 mm, e zincada não vira inox', () => { const l = todos('AR LI MM 8 ZB', { ncm: '73182200' }); assert.equal(l[0], I.arruela8); assert.ok(!l.includes(I.arruela8inox) && !l.includes(I.arruelaLisa)); });
t('capa de 86 mm não sugere a de 75 mm', () => { const l = todos('Capa Cromada INOX 86 mm CAPO*'); assert.equal(l[0], I.capa86); assert.ok(!l.includes(I.capa75)); });
t('cabo vermelho abreviado casa com o vermelho', () => { assert.equal(primeiro('CABO FLEXIVEL 750V   0.75MM VM'), I.caboVermelho); assert.ok(!todos('CABO FLEXIVEL 750V   0.75MM VM').includes(I.caboPreto)); });
t('lado direito não sugere o esquerdo', () => { const l = todos('FAROL AUXILIAR LD'); assert.ok(l.includes(I.faroLD) && !l.includes(I.faroLE)); });
t('número de lote não casa produto', () => assert.ok(!todos('CHAPA C129X0P027740').includes(I.chapaLote)));
t('só a cadeia de medida já descarta (280x4,8 não é 200x3,6)', () => { const l = todos('ABRACADEIRA NYLON PRETA 280X4,8'); assert.equal(l[0], I.abracadeira280); assert.ok(!l.includes(I.abracadeira200)); });
t('o tamanho da chave não é palavra da peça', () => assert.ok(!P.palavras('PO NY 6 CHV 10 ZB', true).includes('10') && P.palavras('PO NY 6 CHV 10 ZB', true).includes('6')));
t('uma palavra em comum não basta para sugerir', () => assert.equal(P.sugerir(prod('RACK BICICLETA ENGATE ROTATIVO ALUMINIO'), indice, [], []).length, 0));
t('o conflito diz o motivo', () => assert.match(P.conflito(P.medidas('SILICONE PRETO'), P.medidas('SILICONE BRANCO')), /cor/));
t('sem nada dito dos dois lados não há conflito', () => assert.equal(P.conflito(P.medidas('CALHA DE CHUVA FRONTIER'), P.medidas('CALHA DE CHUVA - NISSAN FRONTIER')), null));

// ── De onde mais vem a sugestão ──
const compra = (item_id, nfs = []) => [{ cnpj: '11111111000191', item_id, pedido: 'PC-00001', nfs }];
t('o que já se comprou deste fornecedor entra mesmo com nome pouco parecido, e diz o pedido', () => {
  const s = P.sugerir(prod('CALHA FRONTIER 17/ FUME KIT'), indice, compra(I.calha.id), [])[0];
  assert.equal(s.item, I.calha); assert.ok(s.motivos.some(m => m.includes('já comprado deste fornecedor (PC-00001)')));
});
t('compra de outro fornecedor não conta', () => {
  const s = P.sugerir(prod('CALHA FRONTIER 17/ FUME KIT'), indice, [{ cnpj: '22222222000100', item_id: I.calha.id, pedido: 'PC-9', nfs: ['500'] }], []);
  assert.ok(s.every(x => !x.motivos.some(m => m.includes('PC-9'))));
});
t('o pedido que recebeu esta nota é reconhecido pelo número', () => {
  assert.deepEqual(P.itensDoPedidoDaNota(prod('x'), compra(I.rack.id, ['500'])), [{ item_id: I.rack.id, pedido: 'PC-00001' }]);
  assert.deepEqual(P.itensDoPedidoDaNota(prod('x'), compra(I.rack.id, ['501'])), []);
});
t('mesma medida descarta até o que já se comprou', () => assert.ok(!todos('Capa Cromada 86 mm', {}, compra(I.capa75.id, ['500'])).includes(I.capa75)));
const ligacao = (o) => ({ cnpj: '11111111000272', codigo: 'F1', unidade: 'UN', situacao: 'ligado', item_id: I.rack.id, fator: 1, descricao: 'outra coisa', ligado_em: 'x', quem: null, item_codigo: '1', item_nome: 'n', item_unidade: 'UN', item_ativo: true, ...o });
t('o mesmo código ligado noutra filial vem primeiro e já marcado', () => { const s = P.sugerir(prod('PECA QUALQUER'), indice, [], [ligacao()])[0]; assert.equal(s.item, I.rack); assert.equal(s.certa, true); });
t('a própria resposta do produto não vira "outra filial"', () => assert.equal(P.sugerir(prod('PECA QUALQUER'), indice, [], [ligacao({ cnpj: '11111111000191' })]).length, 0));
t('o mesmo código de OUTRA empresa não vale', () => assert.equal(P.sugerir(prod('PECA QUALQUER'), indice, [], [ligacao({ cnpj: '99999999000272' })]).length, 0));
t('a mesma descrição já ligada noutro fornecedor é sugerida', () => assert.equal(primeiro('SUPORTE ESPECIAL 7', { cnpj: '33333333000100' }, [], [ligacao({ descricao: 'SUPORTE ESPECIAL 7' })]), I.rack));
t('o que foi marcado "não é item" não vira sugestão', () => assert.equal(P.sugerir(prod('PECA QUALQUER'), indice, [], [ligacao({ situacao: 'nao_e_item', item_id: null })]).length, 0));
t('nome igual vem marcado como certo', () => assert.equal(P.sugerir(prod('RACK DE TETO FRONTIER PRETO'), indice, [], [])[0].certa, true));
t('nome só parecido não vem marcado', () => assert.equal(P.sugerir(prod('RACK TETO FRONTIER ALUMINIO REFORCADO'), indice, [], [])[0].certa, false));

// ── Unidade e fator ──
t('mesma unidade é 1, mesmo escrita de outro jeito', () => assert.deepEqual(P.fatorSugerido('PC', 'UN', 'x'), { fator: 1, origem: 'mesma' }));
t('cento são 100 e milheiro 1000', () => { assert.equal(P.fatorSugerido('CE', 'UN', 'x').fator, 100); assert.equal(P.fatorSugerido('MI', 'UN', 'x').fator, 1000); assert.equal(P.fatorSugerido('DZ', 'UN', 'x').fator, 12); });
t('kit com a quantidade na descrição usa a descrição', () => assert.deepEqual(P.fatorSugerido('KIT', 'UN', 'ABRACADEIRA KIT 100 PCS'), { fator: 100, origem: 'descricao' }));
t('"UN" com a descrição falando em 100 peças é dúvida: não chuta', () => assert.deepEqual(P.fatorSugerido('UN', 'UN', 'VALVULA (C) 100 Unidades'), { fator: null, origem: 'duvida', pacote: 100 }));
t('par, conjunto, quilo para metro e cento para metro ficam em branco', () => { for (const [a, b] of [['PAR', 'UN'], ['CJ', 'UN'], ['KG', 'MT'], ['CE', 'MT'], ['RL', 'MT']]) assert.equal(P.fatorSugerido(a, b, 'x').fator, null, `${a}>${b}`); });
t('item sem unidade não ganha fator', () => assert.equal(P.fatorSugerido('UN', '', 'x').fator, null));
t('a frase do fator', () => assert.equal(P.fraseDoFator('CE', 100, 'UN'), '1 CE = 100 UN'));

// ── A fila ──
const L = (o) => ligacao({ cnpj: '11111111000191', descricao: 'RACK DE TETO FRONTIER PRETO', ...o });
const p0 = prod('RACK DE TETO FRONTIER PRETO');
t('sem resposta é "a ligar"; desligado volta a ser', () => { assert.equal(P.situacaoDoProduto(p0, null).situacao, 'a_ligar'); assert.equal(P.situacaoDoProduto(p0, L({ situacao: 'desligado' })).situacao, 'a_ligar'); });
t('ligado vale sozinho na nota seguinte', () => assert.equal(P.situacaoDoProduto(p0, L()).situacao, 'ligado'));
t('item desativado pede conferência', () => assert.equal(P.situacaoDoProduto(p0, L({ item_ativo: false })).situacao, 'conferir'));
t('descrição que mudou pede conferência; só o lote não', () => {
  assert.equal(P.situacaoDoProduto(prod('PARAFUSO SEXT 8X30'), L()).situacao, 'conferir');
  assert.equal(P.descricaoMudou('CHAPA PISO 3,17 MM - C129X0P027740', 'CHAPA PISO 3,17 MM - C130X0P099999'), false);
  assert.equal(P.descricaoMudou('CABO PRETO 10MM', 'CABO PRETO 16MM'), true);
});
t('a remessa de veículo não entra na fila', () => assert.equal(P.montarLinhas([prod('carro', { grupo: 'remessa' }), p0], []).length, 1));
t('a ligação é do CNPJ + código + unidade', () => {
  const linhas = P.montarLinhas([p0, prod('RACK DE TETO FRONTIER PRETO', { unidade: 'CX' })], [L()]);
  assert.deepEqual(linhas.map(l => l.situacao), ['ligado', 'a_ligar']);
});
const linhas = P.montarLinhas([
  prod('A BARATO', { codigo: 'a', valor: 1 }), prod('B CARO', { codigo: 'b', valor: 100.1 }),
  prod('C OUTRO FORNECEDOR', { codigo: 'c', cnpj: '44444444000100', fornecedor: 'ZETA', valor: 50 }),
  prod('D USO', { codigo: 'd', grupo: 'outros', valor: 7 }), prod('E SEM TIPO', { codigo: 'e', grupo: 'sem_tipo', valor: 3 }),
], [L({ codigo: 'a', descricao: 'A BARATO' }), L({ codigo: 'b', situacao: 'nao_e_item', item_id: null })]);
t('o filtro de partida mostra só material a ligar', () => assert.deepEqual(P.filtrarLinhas(linhas, P.FILTRO_DE_PARTIDA).map(l => l.codigo), ['c']));
t('a busca acha pelo nome, pelo fornecedor, pelo item ligado e pelo CNPJ', () => {
  const f = (busca) => P.filtrarLinhas(linhas, { busca, situacao: 'todos', grupo: 'todos' }).map(l => l.codigo);
  assert.deepEqual(f('caro'), ['b']); assert.deepEqual(f('zeta'), ['c']); assert.deepEqual(f('44.444.444/0001-00'), ['c']); assert.deepEqual(f(L().item_codigo + ' barato'), ['a']);
});
t('os fornecedores vêm do que vale mais, e os produtos também', () => {
  const g = P.agruparPorFornecedor(linhas);
  assert.deepEqual(g.map(x => x.cnpj), ['11111111000191', '44444444000100']);
  assert.deepEqual(g[0].linhas.map(l => l.codigo), ['b', 'd', 'e', 'a']);
  assert.equal(g[0].valor, 111.1);
});
t('os números do alto são do grupo escolhido', () => {
  const r = P.resumoDosProdutos(linhas, 'material', true);
  assert.deepEqual([r.total, r.aLigar, r.ligados, r.naoEItem, r.semTipo, r.valorTotal, r.valorResolvido], [3, 1, 1, 1, 1, 151.1, 101.1]);
});
t('quem não vê valores não recebe zero, recebe vazio', () => { const r = P.resumoDosProdutos(linhas, 'material', false); assert.equal(r.valorTotal, null); assert.equal(r.valorResolvido, null); });

console.log(`${ok} conferências passaram${process.exitCode ? ' (HÁ FALHAS ACIMA)' : ''}.`);
