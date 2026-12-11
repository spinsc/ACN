// Prova as regras puras da conta lançada à mão e da conta fixa (src/ContasAPagarAvulso.ts, P3b das contas a pagar, 11/12/2026), sem abrir o sistema e sem banco.
// Só dados INVENTADOS. Rode da raiz: node ferramentas/teste_fiscal/teste_contas_a_pagar_avulso.mjs
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const A = await import(pathToFileURL(RAIZ + '/ContasAPagarAvulso.ts').href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const HOJE = '2026-12-11';
const form = (o = {}) => ({ ...A.FORM_VAZIO, empresa: 'ACN', credor_nome: 'ZZ IMOBILIARIA', descricao: 'ZZ aluguel', valor: '90.00', vencimento: '2027-03-10', competencia: '2027-03',
  partes: [{ centro_custo_id: 'c1', pct: '100' }], ...o });
const rateio = (...p) => p.map(([id, pct]) => ({ centro_custo_id: id, percentual: pct }));

// ── datas ──
t('somar meses como o banco: 31 vira o último dia do mês curto', () => {
  assert.equal(A.somarMeses('2027-01-31', 1), '2027-02-28'); assert.equal(A.somarMeses('2028-01-31', 1), '2028-02-29');
  assert.equal(A.somarMeses('2027-01-31', 2), '2027-03-31'); assert.equal(A.somarMeses('2026-12-15', 1), '2027-01-15'); assert.equal(A.somarMeses('2027-03-01', -3), '2026-12-01');
});
t('o dia do mês: 31 em abril é 30', () => { assert.equal(A.vencimentoNoMes(2027, 4, 31), '2027-04-30'); assert.equal(A.vencimentoNoMes(2027, 2, 10), '2027-02-10'); });
t('primeiro dia do mês', () => { assert.equal(A.primeiroDiaDoMes('2027-03'), '2027-03-01'); assert.equal(A.primeiroDiaDoMes('2027-03-15'), '2027-03-01'); assert.equal(A.primeiroDiaDoMes('2027-13'), ''); assert.equal(A.primeiroDiaDoMes(''), ''); });
t('dia que não existe não é válido', () => { assert.equal(A.diaValido('2027-02-29'), false); assert.equal(A.diaValido('2028-02-29'), true); assert.equal(A.diaValido('x'), false); });

// ── dinheiro ──
t('centavos do valor digitado', () => {
  assert.equal(A.centavosDoValor('90.00'), 9000); assert.equal(A.centavosDoValor('1250.5'), 125050); assert.equal(A.centavosDoValor('0'), null);
  assert.equal(A.centavosDoValor(''), null); assert.equal(A.centavosDoValor('1,50'), null); assert.equal(A.centavosDoValor('1.505'), null);
});

// ── rateio ──
t('percentual digitado com vírgula', () => { assert.equal(A.lerPercentual('33,333'), 33.333); assert.equal(A.lerPercentual('60'), 60); assert.equal(A.lerPercentual('1,2345'), null); assert.equal(A.lerPercentual(''), null); });
t('a divisão de 33,34 em 60/40 dá 20,01 + 13,33 (o centavo vai para a parte maior, como no banco)', () => {
  assert.deepEqual(A.partesDoRateio(3334, rateio(['a', 60], ['b', 40])).map(p => p.centavos), [2001, 1333]);
});
t('a parte maior leva a sobra mesmo vindo depois; empate vai para a primeira', () => {
  assert.deepEqual(A.partesDoRateio(100, rateio(['a', 33.333], ['b', 33.333], ['c', 33.334])).map(p => p.centavos), [33, 33, 34]);
  assert.deepEqual(A.partesDoRateio(101, rateio(['a', 50], ['b', 50])).map(p => p.centavos), [51, 50]);
});
t('a soma fecha sempre exata', () => {
  for (const v of [1, 7, 99, 3334, 100001]) for (const r of [rateio(['a', 33.333], ['b', 33.333], ['c', 33.334]), rateio(['a', 70], ['b', 30]), rateio(['a', 100])]) {
    assert.equal(A.partesDoRateio(v, r).reduce((s, p) => s + p.centavos, 0), v);
  }
});
t('percentuais iguais: 3 → 33,333 · 33,333 · 33,334', () => { assert.deepEqual(A.percentuaisIguais(3), ['33,333', '33,333', '33,334']); assert.deepEqual(A.percentuaisIguais(2), ['50', '50']); });
t('um centro só vira 100%', () => assert.deepEqual(A.rateioParaGravar([{ centro_custo_id: 'c1', pct: '30' }], false), rateio(['c1', 100])));
t('as recusas do rateio (as mesmas do banco)', () => {
  assert.match(A.erroDoRateio([]), /Escolha o centro de custo/);
  assert.match(A.erroDoRateio(rateio(['a', 60], ['', 40])), /cada parte/);
  assert.match(A.erroDoRateio(rateio(['a', 50], ['a', 50])), /duas vezes/);
  assert.match(A.erroDoRateio(rateio(['a', 60], ['b', 30])), /somam 90%/);
  assert.match(A.erroDoRateio(rateio(['a', 0], ['b', 100])), /percentual de cada parte/);
  assert.equal(A.erroDoRateio(rateio(['a', 33.333], ['b', 33.333], ['c', 33.334])), '');
  assert.match(A.erroDoRateio(Array.from({ length: 11 }, (_, i) => ({ centro_custo_id: 'c' + i, percentual: 100 / 11 }))), /No máximo 10/);
});

// ── a conta ──
t('a conta bem preenchida passa', () => assert.equal(A.erroDaConta(form(), HOJE), ''));
t('sem empresa é recusada (nunca vira ACN)', () => assert.match(A.erroDaConta(form({ empresa: null }), HOJE), /empresa/));
t('sem credor, descrição curta, valor zero', () => {
  assert.match(A.erroDaConta(form({ credor_nome: 'Z' }), HOJE), /quem se paga/);
  assert.match(A.erroDaConta(form({ descricao: 'ab' }), HOJE), /Descreva/);
  assert.match(A.erroDaConta(form({ valor: '0' }), HOJE), /valor/);
});
t('CPF ou CNPJ com dígitos errados; vazio vale', () => {
  assert.match(A.erroDaConta(form({ credor_doc: '1234567890' }), HOJE), /CPF tem 11/); assert.match(A.erroDaConta(form({ credor_doc: '1234567890123' }), HOJE), /CPF tem 11/);
  assert.equal(A.erroDaConta(form({ credor_doc: '11.222.333/0001-81' }), HOJE), ''); assert.equal(A.erroDaConta(form({ credor_doc: '' }), HOJE), '');
});
t('vencimento antes de 01/12/2026 é recusado; dia 01/12/2026 vale', () => {
  assert.match(A.erroDaConta(form({ vencimento: '2026-11-30' }), HOJE), /01\/12\/2026/); assert.equal(A.erroDaConta(form({ vencimento: '2026-12-01' }), HOJE), '');
});
t('sem competência é recusado', () => assert.match(A.erroDaConta(form({ competencia: '' }), HOJE), /competência/));
t('o rateio entra na conferência da conta', () => assert.match(A.erroDaConta(form({ dividir: true, partes: [{ centro_custo_id: 'c1', pct: '60' }, { centro_custo_id: 'c2', pct: '30' }] }), HOJE), /somam 90%/));
t('parcelas: de 1 a 36, e o valor tem de dar um centavo por parcela', () => {
  assert.match(A.erroDaConta(form({ parcelas: '37' }), HOJE), /1 a 36/); assert.match(A.erroDaConta(form({ parcelas: '0' }), HOJE), /1 a 36/);
  assert.match(A.erroDaConta(form({ valor: '0.02', parcelas: '3' }), HOJE), /pequeno demais/); assert.equal(A.erroDaConta(form({ parcelas: '36' }), HOJE), '');
});
t('as parcelas mensais: mesmo dia (31 vira 28), competência anda junto, centavos na última', () => {
  const p = A.parcelasDaConta(form({ valor: '100.00', vencimento: '2027-01-31', competencia: '2027-01', parcelas: '3' }));
  assert.deepEqual(p.map(x => `${x.vencimento}=${x.centavos}@${x.competencia}#${x.n}/${x.de}`),
    ['2027-01-31=3333@2027-01-01#1/3', '2027-02-28=3333@2027-02-01#2/3', '2027-03-31=3334@2027-03-01#3/3']);
});
t('parcela única: uma linha com o valor inteiro', () => assert.deepEqual(A.parcelasDaConta(form()).map(x => x.centavos), [9000]));

// ── editar ──
const gravada = (o = {}) => ({ id: 'T1', atualizado_em: '2026-12-11T10:00:00Z', empresa: 'ACN', credor_nome: 'ZZ IMOBILIARIA', credor_doc: null, fornecedor_id: null, descricao: 'ZZ aluguel',
  categoria_id: null, valor: 90, vencimento: '2027-03-10', competencia: '2027-03-01', valor_a_confirmar: false, rateio: rateio(['c1', 100]), referente_tipo: null, referente_id: null,
  referente_descricao: null, anexo: null, anexo_nome: null, ...o });
t('o formulário da conta gravada traz o que ela tem', () => {
  const f = A.formDaContaGravada(gravada({ rateio: rateio(['c1', 60], ['c2', 40]), referente_tipo: 'op', referente_id: 'A1', referente_descricao: 'OP A1' }));
  assert.equal(f.valor, '90.00'); assert.equal(f.competencia, '2027-03'); assert.equal(f.dividir, true); assert.deepEqual(f.partes.map(p => p.pct), ['60', '40']);
  assert.deepEqual(f.referente, { tipo: 'op', id: 'A1', descricao: 'OP A1' });
});
t('mudar um valor já certo pede motivo; confirmar o "a confirmar" não', () => {
  assert.equal(A.pedeMotivoNaEdicao(gravada(), A.formDaContaGravada(gravada())), false);
  assert.equal(A.pedeMotivoNaEdicao(gravada(), { ...A.formDaContaGravada(gravada()), valor: '95.00' }), true);
  assert.equal(A.pedeMotivoNaEdicao(gravada({ valor_a_confirmar: true }), { ...A.formDaContaGravada(gravada()), valor: '612.40' }), false);
});
t('mudar o vencimento sempre pede motivo, mesmo no "a confirmar"', () => assert.equal(A.pedeMotivoNaEdicao(gravada({ valor_a_confirmar: true }), { ...A.formDaContaGravada(gravada()), vencimento: '2027-03-15' }), true));
t('sem o motivo pedido, a edição é recusada; com 5 letras passa', () => {
  const f = { ...A.formDaContaGravada(gravada()), valor: '95.00' };
  assert.match(A.erroDaConta(f, HOJE, gravada()), /motivo/); assert.match(A.erroDaConta({ ...f, motivo: 'reaj' }, HOJE, gravada()), /motivo/); assert.equal(A.erroDaConta({ ...f, motivo: 'reaju' }, HOJE, gravada()), '');
  assert.match(A.erroDaConta({ ...f, valor: '90.00', vencimento: '2027-03-11', motivo: 'abc' }, HOJE, gravada()), /vencimento/);
});
t('a edição não confere parcelas', () => assert.equal(A.erroDaConta({ ...A.formDaContaGravada(gravada()), parcelas: '99' }, HOJE, gravada()), ''));

// ── o que vai ao banco ──
t('lançar: competência no dia 1, CNPJ só dígitos, um centro vira 100%, parcelas em número', () => {
  const p = A.payloadDaConta(form({ credor_doc: '11.222.333/0001-81', parcelas: '3', partes: [{ centro_custo_id: 'c1', pct: '' }] }), null, null);
  assert.equal(p.acao, 'lancar'); assert.equal(p.competencia, '2027-03-01'); assert.equal(p.credor_doc, '11222333000181'); assert.equal(p.parcelas, 3);
  assert.deepEqual(p.rateio, rateio(['c1', 100])); assert.equal(p.id, undefined); assert.equal(p.anexo, '');
});
t('editar: leva id, carimbo e motivo, e não leva parcelas', () => {
  const p = A.payloadDaConta({ ...A.formDaContaGravada(gravada()), motivo: '  reajuste  ' }, gravada(), { caminho: 'privado:contas-a-pagar/avulsos/x/b.pdf', nome: 'b.pdf' });
  assert.equal(p.acao, 'editar'); assert.equal(p.id, 'T1'); assert.equal(p.atualizado_em, '2026-12-11T10:00:00Z'); assert.equal(p.motivo, 'reajuste');
  assert.equal(p.parcelas, undefined); assert.equal(p.anexo, 'privado:contas-a-pagar/avulsos/x/b.pdf');
});
t('o referente vai em par ou não vai', () => {
  const p = A.payloadDaConta(form({ referente: { tipo: 'os', id: 'OS-1', descricao: 'OS 1' } }), null, null);
  assert.equal(p.referente_tipo, 'os'); assert.equal(p.referente_id, 'OS-1');
  const q = A.payloadDaConta(form(), null, null); assert.equal(q.referente_tipo, ''); assert.equal(q.referente_id, '');
});
t('o anexo: PDF ou imagem até 20 MB', () => {
  assert.equal(A.erroDoAnexo({ name: 'b.pdf', size: 1000, type: 'application/pdf' }), ''); assert.equal(A.erroDoAnexo(null), '');
  assert.match(A.erroDoAnexo({ name: 'b.docx', size: 1000, type: 'application/msword' }), /PDF ou imagem/);
  assert.match(A.erroDoAnexo({ name: 'b.pdf', size: 21 * 1024 * 1024, type: 'application/pdf' }), /20 MB/);
});

// ── a conta fixa ──
const fixa = (o = {}) => ({ ...A.FORM_FIXA_VAZIO, empresa: 'ACN', credor_nome: 'ZZ PROVEDOR', descricao: 'ZZ internet', valor: '200.00', dia: '10', inicio: '2026-12',
  partes: [{ centro_custo_id: 'c1', pct: '100' }], ...o });
t('a conta fixa bem preenchida passa', () => assert.equal(A.erroDaContaFixa(fixa(), HOJE), ''));
t('dia do vencimento de 1 a 31', () => { assert.match(A.erroDaContaFixa(fixa({ dia: '32' }), HOJE), /1 a 31/); assert.match(A.erroDaContaFixa(fixa({ dia: '0' }), HOJE), /1 a 31/); assert.equal(A.erroDaContaFixa(fixa({ dia: '31' }), HOJE), ''); });
t('primeiro mês de 12/2026 em diante; último não antes do primeiro', () => {
  assert.match(A.erroDaContaFixa(fixa({ inicio: '2026-11' }), HOJE), /12\/2026/); assert.match(A.erroDaContaFixa(fixa({ fim: '2026-11' }), HOJE), /último mês/);
  assert.equal(A.erroDaContaFixa(fixa({ fim: '2027-06' }), HOJE), '');
});
t('sem empresa, sem valor e rateio errado são recusados', () => {
  assert.match(A.erroDaContaFixa(fixa({ empresa: null }), HOJE), /empresa/); assert.match(A.erroDaContaFixa(fixa({ valor: '' }), HOJE), /valor/);
  assert.match(A.erroDaContaFixa(fixa({ dividir: true, partes: [{ centro_custo_id: 'c1', pct: '50' }] }), HOJE), /somam 50%/);
});
t('o primeiro mês sugerido: o atual se o dia ainda vem; senão o próximo', () => {
  assert.equal(A.primeiroMesSugerido(20, '2026-12-11'), '2026-12'); assert.equal(A.primeiroMesSugerido(11, '2026-12-11'), '2026-12');
  assert.equal(A.primeiroMesSugerido(5, '2026-12-11'), '2027-01'); assert.equal(A.primeiroMesSugerido(31, '2027-02-28'), '2027-02');
  assert.equal(A.primeiroMesSugerido(5, '2026-11-20'), '2026-12'); assert.equal(A.primeiroMesSugerido(25, '2026-10-20'), '2026-12');
});
t('o que vai ao banco da conta fixa: dia em número, meses no dia 1', () => {
  const p = A.payloadDaContaFixa(fixa({ fim: '2027-06', valor_muda: true }), null);
  assert.equal(p.acao, 'criar'); assert.equal(p.dia_vencimento, 10); assert.equal(p.inicio, '2026-12-01'); assert.equal(p.fim, '2027-06-01'); assert.equal(p.valor_muda, true);
  const q = A.payloadDaContaFixa(fixa(), { id: 'F1', atualizado_em: 'x' }); assert.equal(q.acao, 'editar'); assert.equal(q.id, 'F1'); assert.equal(q.fim, '');
});
t('a lista das contas fixas: fora do formato é erro, nunca "nenhuma"', () => {
  assert.equal(A.lerContasFixas(null), null); assert.equal(A.lerContasFixas({}), null); assert.equal(A.lerContasFixas({ contas: [{ id: 'x' }] }), null);
  const l = A.lerContasFixas({ hoje: HOJE, contas: [{ id: 'F1', numero: 'CF-001', descricao: 'ZZ', empresa: 'ACN', credor_nome: 'Z', valor: '200', dia_vencimento: 10, inicio: '2026-12-01',
    rateio: [{ centro_custo_id: 'c1', percentual: 100, codigo: 'CC1', nome: 'Um' }], ultimo: { numero: 'TP-1', competencia: '2026-12-01', situacao: 'aberto', valor: 200, valor_a_confirmar: false }, titulos: 1 }] });
  assert.equal(l.contas[0].valor, 200); assert.equal(l.contas[0].ativo, true); assert.equal(l.contas[0].ultimo.numero, 'TP-1');
});
t('o texto do dia avisa o mês curto', () => { assert.equal(A.textoDoDia(10), 'todo dia 10'); assert.match(A.textoDoDia(31), /último dia/); });

// ── o comprometido do painel do centro ──
t('a resposta do comprometido: fora do formato é erro', () => { assert.equal(A.lerContasNoCentro({}), null); assert.equal(A.lerContasNoCentro([{ numero: 'x' }]), null); assert.deepEqual(A.lerContasNoCentro([]), []); });
t('a conta em aberto vira comprometido no mês da competência; sem valor (quem não vê valores) é zero', () => {
  const itens = A.itensDasContasAPagar(A.lerContasNoCentro([
    { titulo_id: 'T1', numero: 'TP-1', descricao: 'ZZ', credor: 'Z', centro_custo_id: 'c1', percentual: 60, competencia: '2027-03-01', vencimento: '2027-03-10', valor: 20.01, valor_a_confirmar: false, categoria_id: 'cat1' },
    { titulo_id: 'T1', numero: 'TP-1', descricao: 'ZZ', credor: 'Z', centro_custo_id: 'c2', percentual: 40, competencia: '2027-03-01', vencimento: '2027-03-10', valor: null, valor_a_confirmar: true },
  ]));
  assert.equal(itens.length, 2); assert.equal(itens[0].comprometido, 20.01); assert.equal(itens[0].realizado, 0); assert.equal(itens[0].ano, 2027); assert.equal(itens[0].mes, 3);
  assert.equal(itens[0].categoriaId, 'cat1'); assert.equal(itens[1].categoriaId, null); assert.equal(itens[1].comprometido, 0); assert.match(String(itens[1].status), /a confirmar/); assert.notEqual(itens[0].chave, itens[1].chave);
});

// ── erros do banco ──
t('as recusas de tela velha pedem reler', () => {
  for (const c of ['CP003', 'CP004', 'CP141', 'CP142', 'CP150']) assert.equal(A.traduzirErroDaConta(c, 'x').reler, true, c);
  assert.equal(A.traduzirErroDaConta('CP117', 'Informe o valor').reler, false); assert.equal(A.traduzirErroDaConta(null, '').texto, 'Não foi possível gravar. Tente de novo.');
});

console.log(`${ok} conferências OK${process.exitCode ? ' (com falhas acima)' : ''}`);
