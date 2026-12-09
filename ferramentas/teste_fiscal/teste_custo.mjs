// Prova as regras puras do histórico de custo das notas de entrada (src/FiscalCusto.ts, E5), sem abrir o sistema e sem banco. Só notas e itens INVENTADOS.
// Rode da raiz: node ferramentas/teste_fiscal/teste_custo.mjs
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const C = await import(pathToFileURL(RAIZ + '/FiscalCusto.ts').href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const perto = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} não é ${b}`);

let seq = 0;
const linha = (o = {}) => ({
  item_id: 'item1', fator: 100, chave: 'K' + (++seq), n: 1, numero: 1000 + seq, serie: 1, emissao_dia: '2026-11-10', empresa: 'ACN', fornecedor: 'FORNECEDOR TESTE', cnpj: '11111111000191',
  tipo: 'industrializacao', codigo: 'F1', unidade: 'CE', descricao: 'PARAFUSO', quantidade: 2, ncm: '73181500', cest: null, cfop: '5102', origem: '0',
  valor_total: 200, valor_desconto: 15, valor_frete: 5, valor_outras: 0, valor_ipi: 10, valor_st: 0, ...o,
});

// ── A conta de uma linha ──
t('preço líquido = valor − desconto + frete, por unidade nossa (2 cento × 100)', () => {
  const c = C.custoDaLinha(linha());
  perto(c.quantidadeNossa, 200); perto(c.liquidoTotal, 190); perto(c.precoUnit, 0.95); perto(c.ipiUnit, 0.05); perto(c.stUnit, 0); perto(c.totalUnit, 1.0);
});
t('os componentes por unidade: bruto, desconto, frete e outras', () => {
  const c = C.custoDaLinha(linha({ valor_outras: 10 }));
  perto(c.brutoUnit, 1.0); perto(c.descontoUnit, 0.075); perto(c.freteOutrasUnit, 0.075); perto(c.precoUnit, 1.0);
});
t('IPI e ST no formato do cadastro reproduzem o custo total (a conta da formação)', () => {
  for (const o of [{}, { valor_ipi: 100, valor_st: 220, valor_total: 1000, valor_desconto: 0, valor_frete: 0 }, { valor_st: 50 }, { valor_ipi: 0, valor_st: 0 }, { valor_desconto: 0, valor_frete: 0, valor_outras: 30, valor_ipi: 7, valor_st: 9 }]) {
    const c = C.custoDaLinha(linha(o));
    perto(c.precoUnit * (1 + c.ipiPct / 100) * (1 + c.stPct / 100), c.totalUnit, 1e-9);
  }
});
t('IPI de 10% e ST de 20% sobre o preço com IPI', () => {
  const c = C.custoDaLinha(linha({ valor_total: 1000, valor_desconto: 0, valor_frete: 0, valor_ipi: 100, valor_st: 220, quantidade: 1, fator: 1 }));
  perto(c.ipiPct, 10); perto(c.stPct, 20); perto(c.totalUnit, 1320);
});
t('valores vazios de frete, desconto, IPI e ST valem zero', () => {
  const c = C.custoDaLinha(linha({ valor_desconto: null, valor_frete: null, valor_outras: '', valor_ipi: null, valor_st: undefined }));
  perto(c.precoUnit, 1.0); perto(c.totalUnit, 1.0); perto(c.ipiPct, 0); perto(c.stPct, 0);
});
t('número que chega como texto do banco (numeric) também conta', () => {
  const c = C.custoDaLinha(linha({ fator: '100.000000', quantidade: '2.0000', valor_total: '200.00', valor_desconto: '15.00', valor_frete: '5.00', valor_ipi: '10.00', valor_st: '0.00' }));
  perto(c.totalUnit, 1.0);
});
t('fator fracionário: 1 caixa traz 0,5 do nosso item', () => { perto(C.custoDaLinha(linha({ fator: 0.5, quantidade: 4, valor_total: 20, valor_desconto: 0, valor_frete: 0, valor_ipi: 0 })).precoUnit, 10); });
t('o que não dá para calcular devolve nulo, nunca um custo inventado', () => {
  for (const o of [{ quantidade: 0 }, { quantidade: null }, { quantidade: -1 }, { fator: 0 }, { fator: null }, { fator: -2 }, { valor_total: null }, { valor_total: 'abc' }, { valor_total: -5 },
    { valor_total: 0, valor_desconto: 0, valor_frete: 0 }, { valor_total: 10, valor_desconto: 10, valor_frete: 0 },
    { valor_total: null, valor_desconto: 0, valor_frete: 20 }, { valor_total: '', valor_desconto: 0, valor_frete: 20, valor_outras: 0 }])
    assert.equal(C.custoDaLinha(linha(o)), null, JSON.stringify(o));
});
t('fator e quantidade negativos juntos não viram quantidade positiva', () => {
  assert.equal(C.custoDaLinha(linha({ fator: -2, quantidade: -3 })), null);
  assert.equal(C.custoDaLinha(linha({ fator: 0, quantidade: 0 })), null);
  assert.equal(C.custoDaLinha(linha({ fator: -2, quantidade: 3 })), null);
  assert.equal(C.custoDaLinha(linha({ fator: 2, quantidade: -3 })), null);
});
t('bonificação (valor zero) não vira custo zero', () => { assert.equal(C.custoDaLinha(linha({ valor_total: 0, valor_desconto: 0, valor_frete: 0, valor_ipi: 0 })), null); });

// ── O histórico de um item ──
const L = {
  velha: linha({ chave: 'A', numero: 88001, emissao_dia: '2026-11-01' }),                                               // total 1,00 (ACN)
  nova: linha({ chave: 'B', numero: 88002, emissao_dia: '2026-11-20', quantidade: 3, valor_total: 330, valor_desconto: 0, valor_frete: 0, valor_ipi: 33 }),   // total 1,21 (ACN)
  detech: linha({ chave: 'C', numero: 88004, emissao_dia: '2026-11-22', empresa: 'DETECH', quantidade: 1, valor_total: 120, valor_desconto: 0, valor_frete: 0, valor_ipi: 0 }), // 1,20 (DETECH)
  outroItem: linha({ chave: 'D', item_id: 'item2', numero: 88005, emissao_dia: '2026-11-25' }),
  semValor: linha({ chave: 'E', numero: 88006, emissao_dia: '2026-11-26', valor_total: null }),
};
const todas = Object.values(L);
t('só as linhas do item pedido', () => { const r = C.custosDoItem(todas, 'item1'); assert.ok(r.entradas.every(e => e.item_id === 'item1')); assert.equal(r.entradas.length, 3); });
t('da mais nova para a mais velha, pelo DIA da nota (não pelo número)', () => { assert.deepEqual(C.custosDoItem(todas, 'item1').entradas.map(e => e.numero), [88004, 88002, 88001]); });
t('o dia manda mais que o número: nota de número alto e dia antigo fica por último', () => {
  const antiga = linha({ chave: 'Y', numero: 88999, emissao_dia: '2026-10-15' });
  assert.deepEqual(C.custosDoItem([...todas, antiga], 'item1').entradas.map(e => e.numero), [88004, 88002, 88001, 88999]);
});
t('no mesmo dia vale o número maior, e depois a posição', () => {
  const a = linha({ chave: 'X1', numero: 5, n: 1, emissao_dia: '2026-11-30' }), b = linha({ chave: 'X2', numero: 6, n: 1, emissao_dia: '2026-11-30' }), c = linha({ chave: 'X2', numero: 6, n: 2, emissao_dia: '2026-11-30' });
  assert.deepEqual(C.custosDoItem([a, b, c], 'item1').entradas.map(e => `${e.numero}/${e.n}`), ['6/2', '6/1', '5/1']);
});
t('nota sem dia vai para o fim', () => {
  const r = C.custosDoItem([linha({ chave: 'S', numero: 9999, emissao_dia: null }), L.velha], 'item1');
  assert.deepEqual(r.entradas.map(e => e.chave), ['A', 'S']);
});
t('a linha que não dá para calcular fica à parte e é contada', () => { const r = C.custosDoItem(todas, 'item1'); assert.equal(r.semCalculo.length, 1); assert.equal(r.semCalculo[0].chave, 'E'); });
t('variação sobre a entrada anterior da MESMA empresa', () => {
  const e = C.custosDoItem(todas, 'item1').entradas;
  const acnNova = e.find(x => x.numero === 88002), acnVelha = e.find(x => x.numero === 88001), detech = e.find(x => x.numero === 88004);
  perto(acnNova.variacaoPct, 21); assert.equal(acnVelha.variacaoPct, null); assert.equal(detech.variacaoPct, null);
});
t('a variação pula a nota de outra empresa', () => {
  const e = C.custosDoItem([L.velha, L.detech, linha({ chave: 'F', numero: 88010, emissao_dia: '2026-11-28', empresa: 'ACN', quantidade: 2, valor_total: 400, valor_desconto: 0, valor_frete: 0, valor_ipi: 0 })], 'item1').entradas;
  const ultima = e.find(x => x.chave === 'F'); perto(ultima.variacaoPct, ((2.0 - 1.0) / 1.0) * 100);   // 400/200 = 2,00 contra 1,00 da ACN anterior (a DETECH não conta)
});
t('item sem linha devolve vazio', () => { const r = C.custosDoItem(todas, 'nenhum'); assert.deepEqual(r, { entradas: [], semCalculo: [] }); });
t('lista vazia não quebra', () => { assert.deepEqual(C.custosDoItem([], 'item1'), { entradas: [], semCalculo: [] }); });

// ── A última de cada empresa ──
t('última entrada de cada empresa, na ordem do sistema', () => {
  const u = C.ultimaPorEmpresa(C.custosDoItem(todas, 'item1').entradas, ['ACN', 'DETECH']);
  assert.deepEqual(u.map(x => [x.empresa, x.entrada.numero]), [['ACN', 88002], ['DETECH', 88004]]);
});
t('a ordem das empresas segue a que o sistema manda', () => {
  const u = C.ultimaPorEmpresa(C.custosDoItem(todas, 'item1').entradas, ['DETECH', 'ACN']);
  assert.deepEqual(u.map(x => x.empresa), ['DETECH', 'ACN']);
});
t('nota sem empresa fica por último e nunca vira ACN', () => {
  const u = C.ultimaPorEmpresa(C.custosDoItem([...todas, linha({ chave: 'G', numero: 88020, emissao_dia: '2026-11-29', empresa: null })], 'item1').entradas, ['ACN', 'DETECH']);
  assert.deepEqual(u.map(x => x.empresa), ['ACN', 'DETECH', null]);
});
t('empresa desconhecida vem depois das conhecidas', () => {
  const u = C.ultimaPorEmpresa(C.custosDoItem([...todas, linha({ chave: 'H', numero: 88030, emissao_dia: '2026-11-29', empresa: 'OUTRA' })], 'item1').entradas, ['ACN', 'DETECH']);
  assert.deepEqual(u.map(x => x.empresa), ['ACN', 'DETECH', 'OUTRA']);
});
t('sem entradas, sem última', () => { assert.deepEqual(C.ultimaPorEmpresa([], ['ACN']), []); });

// ── Contra o cadastro ──
t('cadastro sem custo não se compara (37 de 4.721 têm custo)', () => {
  for (const custo_unit of [0, '', null, undefined, '0', -1]) assert.equal(C.compararComOCadastro({ custo_unit }, { totalUnit: 1.21 }).situacao, 'sem_custo', String(custo_unit));
});
t('moeda que não é real não se compara', () => { assert.equal(C.compararComOCadastro({ custo_unit: 1, moeda: 'USD' }, { totalUnit: 1.21 }).situacao, 'moeda_diferente'); });
t('REAL, BRL e moeda vazia comparam', () => { for (const moeda of ['REAL', 'real', 'BRL', '', null, undefined]) assert.equal(C.compararComOCadastro({ custo_unit: 1, moeda }, { totalUnit: 1.21 }).situacao, 'diferente', String(moeda)); });
t('custo igual ao do cadastro', () => { const r = C.compararComOCadastro({ custo_unit: 1.21 }, { totalUnit: 1.21 }); assert.equal(r.situacao, 'igual'); assert.equal(r.diferencaPct, 0); });
t('o cadastro conta com IPI e ST (a conta da formação)', () => {
  const r = C.compararComOCadastro({ custo_unit: 1, ipi_pct: 10, st_pct: 10 }, { totalUnit: 1.21 }); perto(r.cadastroTotal, 1.21); assert.equal(r.situacao, 'igual');
});
t('diferença de 21% só informa', () => { const r = C.compararComOCadastro({ custo_unit: 1 }, { totalUnit: 1.21 }); assert.equal(r.situacao, 'diferente'); perto(r.diferencaPct, 21); });
t('diferença de mais de 30%, para cima ou para baixo, trava', () => {
  assert.equal(C.compararComOCadastro({ custo_unit: 1 }, { totalUnit: 1.31 }).situacao, 'trava');
  assert.equal(C.compararComOCadastro({ custo_unit: 1 }, { totalUnit: 0.69 }).situacao, 'trava');
});
t('exatamente 30% ainda não trava', () => { assert.equal(C.compararComOCadastro({ custo_unit: 1 }, { totalUnit: 1.3 }).situacao, 'diferente'); assert.equal(C.compararComOCadastro({ custo_unit: 1 }, { totalUnit: 0.7 }).situacao, 'diferente'); });
t('a diferença para baixo é negativa', () => { perto(C.compararComOCadastro({ custo_unit: 2 }, { totalUnit: 1.5 }).diferencaPct, -25); });
t('o limite é 30', () => { assert.equal(C.LIMITE_DA_DIFERENCA_PCT, 30); });

// ── NCM, CEST e origem ──
const nota = (o = {}) => ({ ncm: '73181500', cest: null, origem: '0', ...o });
t('NCM igual, mesmo formatado de outro jeito, não avisa', () => { assert.deepEqual(C.avisosFiscais({ ncm: '7318.15.00' }, nota()), []); });
t('NCM diferente avisa', () => { const a = C.avisosFiscais({ ncm: '73182200' }, nota()); assert.equal(a.length, 1); assert.equal(a[0].campo, 'ncm'); assert.match(a[0].texto, /7318\.15\.00/); assert.match(a[0].texto, /7318\.22\.00/); });
t('cadastro sem NCM e nota com NCM avisa', () => { const a = C.avisosFiscais({ ncm: '' }, nota()); assert.equal(a[0].campo, 'ncm'); assert.match(a[0].texto, /sem NCM/); });
t('nota sem NCM não avisa nada', () => { assert.deepEqual(C.avisosFiscais({ ncm: '73182200' }, nota({ ncm: '' })), []); });
t('CEST diferente avisa; cadastro sem CEST e nota com CEST avisa', () => {
  assert.equal(C.avisosFiscais({ ncm: '73181500', cest: '1700300' }, nota({ cest: '1000100' }))[0].campo, 'cest');
  assert.match(C.avisosFiscais({ ncm: '73181500', cest: '' }, nota({ cest: '1700300' }))[0].texto, /sem CEST/);
});
t('CEST "não se aplica" no cadastro não pede o CEST da nota', () => { assert.deepEqual(C.avisosFiscais({ ncm: '73181500', cest: '', cest_nao_se_aplica: true }, nota({ cest: '1700300' })), []); });
t('CEST igual não avisa', () => { assert.deepEqual(C.avisosFiscais({ ncm: '73181500', cest: '17.003.00' }, nota({ cest: '1700300' })), []); });
t('origem diferente avisa', () => { const a = C.avisosFiscais({ ncm: '73181500', origem_fiscal: 0 }, nota({ origem: '1' })); assert.equal(a.length, 1); assert.equal(a[0].campo, 'origem'); });
t('origem 1 × 2 e 6 × 7 não são divergência', () => {
  for (const [cad, n] of [[2, '1'], [1, '2'], [7, '6'], [6, '7']]) assert.deepEqual(C.avisosFiscais({ ncm: '73181500', origem_fiscal: cad }, nota({ origem: n })), [], `${cad}/${n}`);
});
t('1 × 6 é divergência', () => { assert.equal(C.avisosFiscais({ ncm: '73181500', origem_fiscal: 6 }, nota({ origem: '1' })).length, 1); });
t('cadastro sem origem não avisa (o preenchimento é com o Fiscal)', () => { assert.deepEqual(C.avisosFiscais({ ncm: '73181500', origem_fiscal: null }, nota({ origem: '1' })), []); assert.deepEqual(C.avisosFiscais({ ncm: '73181500', origem_fiscal: '' }, nota()), []); });
t('origem 0 no cadastro e 0 na nota (número e texto) não avisa', () => { assert.deepEqual(C.avisosFiscais({ ncm: '73181500', origem_fiscal: 0 }, nota({ origem: '0' })), []); });
t('formatar o NCM e o CEST', () => { assert.equal(C.formatarNcm('73181500'), '7318.15.00'); assert.equal(C.formatarNcm('7318'), '7318'); assert.equal(C.formatarCestDaNota('1700300'), '17.003.00'); });

// ── Acesso, resumo e chave ──
t('quem pode ver o histórico', () => {
  assert.equal(C.situacaoDoAcesso({ pode_ler: true, ver_valores: true }), 'ok');
  assert.equal(C.situacaoDoAcesso({ pode_ler: false, ver_valores: true }), 'sem_aba');
  assert.equal(C.situacaoDoAcesso({ pode_ler: true, ver_valores: false }), 'sem_valores');
  assert.equal(C.situacaoDoAcesso({ pode_ler: false, ver_valores: false }), 'sem_aba');
});
t('resumo das entradas', () => {
  const r = C.resumoDasEntradas(C.custosDoItem(todas, 'item1').entradas);
  assert.equal(r.entradas, 3); assert.equal(r.fornecedores, 1); assert.equal(r.primeira, '2026-11-01'); assert.equal(r.ultima, '2026-11-22'); perto(r.menor, 1.0); perto(r.maior, 1.21);
});
t('o resumo conta os fornecedores diferentes', () => { assert.equal(C.resumoDasEntradas(C.custosDoItem([L.velha, linha({ chave: 'Z', cnpj: '22222222000191' })], 'item1').entradas).fornecedores, 2); });
t('o resumo ignora a nota sem dia nas datas', () => {
  const r = C.resumoDasEntradas(C.custosDoItem([...todas, linha({ chave: 'S', numero: 7, emissao_dia: null })], 'item1').entradas);
  assert.equal(r.entradas, 4); assert.equal(r.primeira, '2026-11-01'); assert.equal(r.ultima, '2026-11-22');
});
t('sem entradas, sem resumo', () => { assert.equal(C.resumoDasEntradas([]), null); });
t('chave da linha para a tela', () => { assert.equal(C.chaveDaLinha({ chave: 'K', n: 3 }), 'K|3'); });

console.log(`${ok} conferências, falhas: ${process.exitCode ? 'SIM' : 'nenhuma'}`);
