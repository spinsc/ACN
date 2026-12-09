// Prova as regras puras de "aplicar ao cadastro a última nota" (src/FiscalCustoAplicar.ts, E6), sem abrir o sistema e sem banco. Só notas e itens INVENTADOS.
// Os números repetem os do teste do banco (supabase/sql/fiscal_custo_aplicar_teste.sql): R$ 95,00 + IPI 5,2632% (diferença 0%), +21% sem motivo, +50% com motivo.
// Rode da raiz: node ferramentas/teste_fiscal/teste_custo_aplicar.mjs
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const A = await import(pathToFileURL(RAIZ + '/FiscalCustoAplicar.ts').href);
const C = await import(pathToFileURL(RAIZ + '/FiscalCusto.ts').href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const linha = (o = {}) => ({
  item_id: 'i1', fator: 1, chave: 'K1', n: 1, numero: 88001, serie: 1, emissao_dia: '2026-11-01', empresa: 'ACN', fornecedor: 'F', cnpj: '1', tipo: 'industrializacao', codigo: 'Z', unidade: 'UN', descricao: 'D',
  quantidade: 2, ncm: '73181500', cest: '1000100', cfop: '5102', origem: '0', valor_total: 200, valor_desconto: 15, valor_frete: 5, valor_outras: 0, valor_ipi: 10, valor_st: 0, ...o,
});
const entrada = (o) => C.custoDaLinha(linha(o));
const cad = (o = {}) => ({ codigo: '1', nome: 'PARAFUSO', ativo: true, moeda: 'REAL', compra_multiplo: 1, custo_unit: 100, ipi_pct: 0, st_pct: 0, ncm: '11111111', cest: null, cest_nao_se_aplica: false, origem_fiscal: null, ...o });
const TUDO = { admin: true, fiscal: true };
const plano = (c, e, quem = TUDO) => A.planejarAplicacao(c, e, quem);
const de = (planos, campo) => planos.find(p => p.campo === campo);

// ── a origem
t('origem 1 entra como 2 e 6 como 7', () => { assert.equal(A.origemParaOCadastro('1'), 2); assert.equal(A.origemParaOCadastro('6'), 7); });
t('as outras origens entram como vieram', () => { for (const o of ['0', '2', '3', '4', '5', '7', '8']) assert.equal(A.origemParaOCadastro(o), Number(o)); });
t('origem que não é 0 a 8 não vale', () => { for (const o of ['9', '', null, undefined, 'a', '10', '-1']) assert.equal(A.origemParaOCadastro(o), null); });
t('a origem com espaço é lida', () => assert.equal(A.origemParaOCadastro(' 3 '), 3));

// ── o plano
t('o plano tem os quatro campos, na ordem de sempre', () => assert.deepEqual(plano(cad(), entrada()).map(p => p.campo), ['custo', 'ncm', 'cest', 'origem']));
t('nota de R$ 95,00 + IPI 5,2632% contra cadastro de 100: dá para aplicar, diferença 0%', () => {
  const c = de(plano(cad(), entrada()), 'custo');
  assert.equal(c.estado, 'aplicavel'); assert.ok(Math.abs(c.diferencaPct) < 1e-6); assert.equal(c.trava, false);
  assert.ok(c.depois.includes('R$ 95,0000') && c.depois.includes('5,2632%'), c.depois);
  assert.ok(c.antes.includes('R$ 100,0000'), c.antes);
});
t('cadastro que já tem o custo, o IPI e o ST da nota: "igual"', () => assert.equal(de(plano(cad({ custo_unit: 95, ipi_pct: 5.2632 }), entrada()), 'custo').estado, 'igual'));
t('uma diferença só no IPI já é aplicável', () => assert.equal(de(plano(cad({ custo_unit: 95, ipi_pct: 5 }), entrada()), 'custo').estado, 'aplicavel'));
t('+21% (R$ 121,00 contra 100) aplica sem trava', () => {
  const c = de(plano(cad(), entrada({ quantidade: 3, valor_total: 330, valor_desconto: 0, valor_frete: 0, valor_ipi: 33 })), 'custo');
  assert.equal(c.estado, 'aplicavel'); assert.equal(c.trava, false); assert.ok(Math.abs(c.diferencaPct - 21) < 1e-6, String(c.diferencaPct));
});
t('+50% passa do limite: pede motivo', () => {
  const c = de(plano(cad(), entrada({ quantidade: 1, valor_total: 150, valor_desconto: 0, valor_frete: 0, valor_ipi: 0 })), 'custo');
  assert.equal(c.trava, true); assert.ok(Math.abs(c.diferencaPct - 50) < 1e-6);
});
t('exatamente 30% não trava (o ponto flutuante dá 30,000000000000004: R$ 1,00 para R$ 1,30)', () => {
  const c = de(plano(cad({ custo_unit: 1 }), entrada({ quantidade: 10, valor_total: 13, valor_desconto: 0, valor_frete: 0, valor_ipi: 0 })), 'custo');
  assert.ok(c.diferencaPct > 30, 'a conta tem de dar um pouco acima de 30 para o teste valer: ' + c.diferencaPct);
  assert.equal(c.trava, false, String(c.diferencaPct));
});
t('o custo da nota é mostrado e comparado com 4 casas', () => {
  const e = entrada({ quantidade: 3, valor_total: 100, valor_desconto: 0, valor_frete: 0, valor_ipi: 0 });   // R$ 33,3333...
  const c = de(plano(cad({ custo_unit: 33.3333 }), e), 'custo');
  assert.equal(c.estado, 'igual'); assert.ok(c.depois.includes('R$ 33,3333'), c.depois);
  assert.ok(de(plano(cad({ custo_unit: 33.33 }), e), 'custo').depois.includes('R$ 33,3333'));
  assert.equal(de(plano(cad({ custo_unit: 33.33 }), e), 'custo').estado, 'aplicavel');
});
t('31% trava, e uma queda de 31% também (vale nos dois sentidos)', () => {
  assert.equal(de(plano(cad(), entrada({ quantidade: 2, valor_total: 262, valor_desconto: 0, valor_frete: 0, valor_ipi: 0 })), 'custo').trava, true);
  assert.equal(de(plano(cad(), entrada({ quantidade: 2, valor_total: 138, valor_desconto: 0, valor_frete: 0, valor_ipi: 0 })), 'custo').trava, true);
});
t('cadastro sem custo: não há diferença e não trava', () => {
  const c = de(plano(cad({ custo_unit: 0 }), entrada()), 'custo');
  assert.equal(c.diferencaPct, null); assert.equal(c.trava, false); assert.equal(c.estado, 'aplicavel');
});
t('o IPI e o ST do cadastro entram no custo total de antes', () => {
  // 100 × 1,10 × 1,05 = 115,5 ; a nota dá 100 → diferença de −13,4%
  const c = de(plano(cad({ ipi_pct: 10, st_pct: 5 }), entrada()), 'custo');
  assert.ok(Math.abs(c.diferencaPct - ((100 - 115.5) / 115.5) * 100) < 1e-6, String(c.diferencaPct));
});
t('a mesma trava e a mesma diferença do histórico de custo (E5)', () => {
  for (const [custo, ipi, st, total] of [[100, 0, 0, 130], [100, 0, 0, 131], [50, 10, 0, 100], [200, 0, 5, 100], [100, 0, 0, 100]]) {
    const e = entrada({ quantidade: 1, valor_total: total, valor_desconto: 0, valor_frete: 0, valor_ipi: 0 });
    const c = de(plano(cad({ custo_unit: custo, ipi_pct: ipi, st_pct: st }), e), 'custo');
    const k = C.compararComOCadastro({ custo_unit: custo, ipi_pct: ipi, st_pct: st, moeda: 'REAL' }, e);
    assert.equal(c.trava, k.situacao === 'trava', `${custo}/${ipi}/${st} → ${total}`);
    assert.ok(Math.abs((c.diferencaPct ?? 0) - (k.diferencaPct ?? 0)) < 1e-9);
  }
});
t('item em embalagem, em dólar ou com custo que arredonda a zero: bloqueado, com o porquê', () => {
  assert.equal(de(plano(cad({ compra_multiplo: 2 }), entrada()), 'custo').estado, 'bloqueado');
  assert.match(de(plano(cad({ compra_multiplo: 2 }), entrada()), 'custo').motivo, /embalagem/);
  assert.equal(de(plano(cad({ moeda: 'USD' }), entrada()), 'custo').estado, 'bloqueado');
  assert.equal(de(plano(cad({ moeda: 'BRL' }), entrada()), 'custo').estado, 'aplicavel');
  assert.equal(de(plano(cad({ moeda: '' }), entrada()), 'custo').estado, 'aplicavel');
  assert.equal(de(plano(cad(), entrada({ quantidade: 1, valor_total: 0.00001, valor_desconto: 0, valor_frete: 0, valor_ipi: 0 })), 'custo').estado, 'bloqueado');
});
t('o bloqueado nunca pede motivo (não se aplica)', () => assert.equal(de(plano(cad({ compra_multiplo: 2 }), entrada({ quantidade: 1, valor_total: 999, valor_desconto: 0, valor_frete: 0, valor_ipi: 0 })), 'custo').trava, false));

// ── NCM, CEST e origem
t('NCM: nota sem 8 dígitos = a nota não traz; igual (com ou sem pontuação); diferente = aplicável', () => {
  assert.equal(de(plano(cad(), entrada({ ncm: null })), 'ncm').estado, 'sem_dado');
  assert.equal(de(plano(cad(), entrada({ ncm: '7318' })), 'ncm').estado, 'sem_dado');
  assert.equal(de(plano(cad({ ncm: '7318.15.00' }), entrada()), 'ncm').estado, 'igual');
  assert.equal(de(plano(cad({ ncm: null }), entrada()), 'ncm').estado, 'aplicavel');
  assert.equal(de(plano(cad(), entrada()), 'ncm').depois, '7318.15.00');
  assert.equal(de(plano(cad({ ncm: null }), entrada()), 'ncm').antes, '(vazio)');
});
t('CEST: sem 7 dígitos = a nota não traz; igual; o cadastro fiscal diz "não se aplica" = bloqueado', () => {
  assert.equal(de(plano(cad(), entrada({ cest: null })), 'cest').estado, 'sem_dado');
  assert.equal(de(plano(cad({ cest: '10.001.00' }), entrada()), 'cest').estado, 'igual');
  assert.equal(de(plano(cad({ cest_nao_se_aplica: true }), entrada()), 'cest').estado, 'bloqueado');
  assert.equal(de(plano(cad({ cest_nao_se_aplica: true }), entrada({ cest: null })), 'cest').estado, 'sem_dado');
  assert.equal(de(plano(cad(), entrada()), 'cest').estado, 'aplicavel');
  assert.equal(de(plano(cad(), entrada()), 'cest').depois, '10.001.00');
});
t('NCM de 7 ou de 9 dígitos e CEST de 6 ou de 8 dígitos não valem (a nota está errada)', () => {
  assert.equal(de(plano(cad(), entrada({ ncm: '7318150' })), 'ncm').estado, 'sem_dado');
  assert.equal(de(plano(cad(), entrada({ ncm: '731815001' })), 'ncm').estado, 'sem_dado');
  assert.equal(de(plano(cad(), entrada({ cest: '100010' })), 'cest').estado, 'sem_dado');
  assert.equal(de(plano(cad(), entrada({ cest: '10001000' })), 'cest').estado, 'sem_dado');
});
t('NCM e CEST com pontuação na nota valem do mesmo jeito', () => {
  assert.equal(de(plano(cad({ ncm: '73181500' }), entrada({ ncm: '7318.15.00' })), 'ncm').estado, 'igual');
  assert.equal(de(plano(cad({ cest: '1000100' }), entrada({ cest: '10.001.00' })), 'cest').estado, 'igual');
});
t('origem: a da nota 1 entra como 2 e a janela avisa; igual depois da troca; sem origem = a nota não traz', () => {
  const o = de(plano(cad(), entrada({ origem: '1' })), 'origem');
  assert.equal(o.estado, 'aplicavel'); assert.ok(o.depois.startsWith('2 —') && o.depois.includes('a nota diz 1'), o.depois);
  assert.equal(de(plano(cad({ origem_fiscal: 2 }), entrada({ origem: '1' })), 'origem').estado, 'igual');
  assert.equal(de(plano(cad({ origem_fiscal: 0 }), entrada({ origem: '0' })), 'origem').estado, 'igual');
  assert.equal(de(plano(cad(), entrada({ origem: null })), 'origem').estado, 'sem_dado');
  assert.equal(de(plano(cad(), entrada({ origem: '9' })), 'origem').estado, 'sem_dado');
  assert.equal(de(plano(cad(), entrada({ origem: '0' })), 'origem').depois, '0 — Nacional');
});

// ── quem pode o quê (a regra do cadastro de itens: custo, IPI, ST e NCM só do Admin; CEST e origem do Fiscal)
t('o Fiscal (que não é Admin) não aplica custo nem NCM, mas aplica CEST e origem', () => {
  const p = plano(cad(), entrada(), { admin: false, fiscal: true });
  assert.equal(de(p, 'custo').estado, 'sem_permissao'); assert.equal(de(p, 'ncm').estado, 'sem_permissao');
  assert.equal(de(p, 'cest').estado, 'aplicavel'); assert.equal(de(p, 'origem').estado, 'aplicavel');
  assert.match(de(p, 'custo').motivo, /Admin/);
});
t('quem não é do Fiscal nem Admin não aplica nada', () => {
  const p = plano(cad(), entrada(), { admin: false, fiscal: false });
  assert.deepEqual(p.map(x => x.estado), ['sem_permissao', 'sem_permissao', 'sem_permissao', 'sem_permissao']);
  assert.deepEqual(A.camposMarcaveis(p), []);
});
t('a falta de permissão não esconde o "já está igual" nem o "a nota não traz"', () => {
  const p = plano(cad({ ncm: '73181500' }), entrada({ cest: null }), { admin: false, fiscal: false });
  assert.equal(de(p, 'ncm').estado, 'igual'); assert.equal(de(p, 'cest').estado, 'sem_dado');
});
t('só o que é aplicável pode ser marcado', () => {
  const p = plano(cad({ ncm: '73181500', cest_nao_se_aplica: true }), entrada());
  assert.deepEqual(A.camposMarcaveis(p), ['custo', 'origem']);
});

// ── motivo e validação
const trava50 = () => plano(cad(), entrada({ quantidade: 1, valor_total: 150, valor_desconto: 0, valor_frete: 0, valor_ipi: 0 }));
t('pede motivo só com o custo marcado e a diferença acima do limite', () => {
  assert.equal(A.pedeMotivo(trava50(), ['custo']), true);
  assert.equal(A.pedeMotivo(trava50(), ['ncm']), false);
  assert.equal(A.pedeMotivo(trava50(), ['custo', 'ncm']), true);
  assert.equal(A.pedeMotivo(plano(cad(), entrada()), ['custo']), false);
});
t('nada marcado recusa', () => assert.match(A.erroDaAplicacao(plano(cad(), entrada()), [], ''), /Marque/));
t('campo que não é aplicável não passa (igual, sem dado, bloqueado, sem permissão)', () => {
  assert.match(A.erroDaAplicacao(plano(cad({ ncm: '73181500' }), entrada()), ['ncm'], ''), /NCM não pode/);
  assert.match(A.erroDaAplicacao(plano(cad(), entrada({ cest: null })), ['cest'], ''), /CEST não pode/);
  assert.match(A.erroDaAplicacao(plano(cad({ compra_multiplo: 3 }), entrada()), ['custo'], ''), /embalagem/);
  assert.match(A.erroDaAplicacao(plano(cad(), entrada(), { admin: false, fiscal: true }), ['custo'], ''), /Admin/);
  assert.match(A.erroDaAplicacao(plano(cad(), entrada()), ['preco'], ''), /não pode/);
});
t('trava sem motivo, com motivo curto ou só com espaços: recusa e diz a diferença', () => {
  for (const m of ['', '  ', 'ok', '  ok  ', 'abcd', '    abcd    ']) assert.match(A.erroDaAplicacao(trava50(), ['custo'], m), /\+50,0%.*motivo/, JSON.stringify(m));
});
t('trava com motivo de 5 letras ou mais passa (o espaço em volta não conta)', () => {
  assert.equal(A.erroDaAplicacao(trava50(), ['custo'], 'abcde'), '');
  assert.equal(A.erroDaAplicacao(trava50(), ['custo'], '  fornecedor reajustou  '), '');
});
t('sem trava o motivo é dispensado, e com o custo desmarcado também', () => {
  assert.equal(A.erroDaAplicacao(plano(cad(), entrada()), ['custo'], ''), '');
  assert.equal(A.erroDaAplicacao(trava50(), ['ncm'], ''), '');
});

// ── o pedido que vai ao banco
t('o "antes" leva só os campos marcados', () => {
  const c = cad({ custo_unit: 100, ipi_pct: 2, st_pct: 3, ncm: '73181500', cest: '1000100', origem_fiscal: 2 });
  assert.deepEqual(A.antesParaOBanco(c, ['custo']), { custo_unit: 100, ipi_pct: 2, st_pct: 3 });
  assert.deepEqual(A.antesParaOBanco(c, ['ncm']), { ncm: '73181500' });
  assert.deepEqual(A.antesParaOBanco(c, ['cest', 'origem']), { cest: '1000100', origem_fiscal: 2 });
  assert.deepEqual(A.antesParaOBanco(c, []), {});
});
t('"antes" vazio vira o que o banco compara: NCM texto vazio, CEST e origem nulos', () => {
  const c = cad({ ncm: null, cest: null, origem_fiscal: null });
  assert.deepEqual(A.antesParaOBanco(c, ['ncm', 'cest', 'origem']), { ncm: '', cest: null, origem_fiscal: null });
});
t('o pedido guarda a nota, o item, os campos na ordem de sempre e o motivo sem espaço em volta', () => {
  const p = A.pedidoDeAplicacao('i1', { chave: 'K1', n: 3 }, cad(), ['origem', 'custo', 'ncm'], '  mudou o fornecedor  ');
  assert.deepEqual(p.campos, ['custo', 'ncm', 'origem']);
  assert.equal(p.item_id, 'i1'); assert.equal(p.chave, 'K1'); assert.equal(p.n, 3); assert.equal(p.motivo, 'mudou o fornecedor');
  assert.deepEqual(Object.keys(p.antes).sort(), ['custo_unit', 'ipi_pct', 'ncm', 'origem_fiscal', 'st_pct']);
});
t('sem motivo o pedido não leva a chave', () => assert.equal('motivo' in A.pedidoDeAplicacao('i1', { chave: 'K', n: 1 }, cad(), ['ncm'], '  '), false));
t('campo desmarcado não vai no pedido', () => assert.deepEqual(A.pedidoDeAplicacao('i1', { chave: 'K', n: 1 }, cad(), ['cest'], '').campos, ['cest']));

// ── os erros do banco
t('LC013, LC011 e LC020 pedem ler de novo; os outros não', () => {
  for (const c of ['LC013', 'LC011', 'LC020']) assert.equal(A.traduzirErroDaAplicacao(c, 'x').reler, true, c);
  for (const c of ['LC001', 'LC010', 'LC012', 'LC021', 'LC030', 'LC040', 'LC041', 'LC042', 'LC043', '42501', 'XX000', '']) assert.equal(A.traduzirErroDaAplicacao(c, 'x').reler, false, c);
});
t('a frase do banco chega à tela; sem permissão ganha frase própria quando não vem em português', () => {
  assert.equal(A.traduzirErroDaAplicacao('LC030', 'O custo da nota difere 50,0 % do cadastro.').texto, 'O custo da nota difere 50,0 % do cadastro.');
  assert.match(A.traduzirErroDaAplicacao('42501', 'permission denied for table x').texto, /permissão/);
  assert.match(A.traduzirErroDaAplicacao('42501', 'Sem permissão: o custo das notas é de quem é do Fiscal').texto, /custo das notas/);
  assert.match(A.traduzirErroDaAplicacao('', '').texto, /não confirmou/);
});

// ── o aviso das OPs já faturadas
t('só o dado fiscal avisa das OPs com nota; o custo não', () => {
  assert.equal(A.avisoDasOpsComNota(5, ['custo']), '');
  assert.equal(A.avisoDasOpsComNota(0, ['ncm']), '');
  assert.match(A.avisoDasOpsComNota(1, ['ncm']), /1 OP já tem/);
  assert.match(A.avisoDasOpsComNota(3, ['cest', 'custo']), /3 OPs já têm/);
  assert.match(A.avisoDasOpsComNota(2, ['origem']), /só para as próximas notas/);
});
t('leitura que falhou não vira "nenhuma OP": a janela diz que não conferiu', () => assert.match(A.avisoDasOpsComNota(null, ['ncm']), /Não foi possível conferir/));
t('sem dado fiscal marcado, leitura que falhou não incomoda', () => assert.equal(A.avisoDasOpsComNota(null, ['custo']), ''));

// ── o histórico
t('a linha do histórico diz de quê para quê, só dos campos aplicados', () => {
  const l = A.descreverAplicacao({ campos: ['custo', 'ncm', 'cest', 'origem'], antes: { custo_unit: 100, ipi_pct: 0, st_pct: 0, ncm: '11111111', cest: null, origem_fiscal: null },
    depois: { custo_unit: 95, ipi_pct: 5.2632, st_pct: 0, ncm: '73181500', cest: '1000100', origem_fiscal: 2 } });
  assert.equal(l.length, 4);
  assert.ok(l[0].includes('R$ 100,0000') && l[0].includes('R$ 95,0000') && l[0].includes('5,2632%'), l[0]);
  assert.ok(l[1].includes('1111.11.11') && l[1].includes('7318.15.00'), l[1]);
  assert.ok(l[2].includes('(vazio)') && l[2].includes('10.001.00'), l[2]);
  assert.ok(l[3].includes('(vazio)') && l[3].endsWith('2'), l[3]);
  assert.deepEqual(A.descreverAplicacao({ campos: ['ncm'], antes: { ncm: '1' }, depois: { ncm: '73181500' } }).length, 1);
  assert.deepEqual(A.descreverAplicacao({}), []);
});

t('o limite é o mesmo do histórico de custo e o motivo mínimo é de 5 letras', () => {
  assert.equal(A.LIMITE_QUE_PEDE_MOTIVO_PCT, C.LIMITE_DA_DIFERENCA_PCT); assert.equal(A.MOTIVO_MINIMO_DE_LETRAS, 5);
});

console.log(`${ok} conferências passaram.`);
