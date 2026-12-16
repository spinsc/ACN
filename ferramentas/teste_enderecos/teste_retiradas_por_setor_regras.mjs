// Regras das "Retiradas por setor" (RetiradasPorSetor.ts, 16/12/2026). Sem banco e sem navegador: node ferramentas/teste_enderecos/teste_retiradas_por_setor_regras.mjs
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('./resolver_ts.mjs', import.meta.url);
import { fileURLToPath, pathToFileURL } from 'node:url';
const alvo = process.env.MODULO_RETIRADAS_SETOR || fileURLToPath(new URL('../../src/RetiradasPorSetor.ts', import.meta.url));
const { periodoDe, limitesDoPeriodo, agruparPorDestino, folhasDasRetiradas, SEM_DESTINO, DIRETO_EM_OPS } = await import(pathToFileURL(alvo).href);

let n = 0;
const t = (nome, fn) => { try { fn(); n++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

t('este mês vai do dia 1 até hoje', () => {
  assert.deepEqual(periodoDe('este_mes', '2026-12-16', '', ''), { de: '2026-12-01', ate: '2026-12-16', erro: '' });
});
t('mês passado é o mês inteiro, também na virada do ano e com fevereiro', () => {
  assert.deepEqual(periodoDe('mes_passado', '2026-12-16', '', ''), { de: '2026-11-01', ate: '2026-11-30', erro: '' });
  assert.deepEqual(periodoDe('mes_passado', '2027-01-05', '', ''), { de: '2026-12-01', ate: '2026-12-31', erro: '' });
  assert.deepEqual(periodoDe('mes_passado', '2028-03-01', '', ''), { de: '2028-02-01', ate: '2028-02-29', erro: '' });
});
t('últimos 90 dias contam o dia de hoje', () => {
  assert.deepEqual(periodoDe('90_dias', '2026-12-16', '', ''), { de: '2026-09-18', ate: '2026-12-16', erro: '' });
});
t('tudo não tem limite', () => {
  assert.deepEqual(periodoDe('tudo', '2026-12-16', '', ''), { de: null, ate: null, erro: '' });
});
t('datas escolhidas: as duas, que existam e na ordem', () => {
  assert.deepEqual(periodoDe('datas', '2026-12-16', '2026-12-01', '2026-12-10'), { de: '2026-12-01', ate: '2026-12-10', erro: '' });
  assert.deepEqual(periodoDe('datas', '2026-12-16', '2026-12-10', '2026-12-10'), { de: '2026-12-10', ate: '2026-12-10', erro: '' });
  assert.match(periodoDe('datas', '2026-12-16', '', '2026-12-10').erro, /primeiro e o último/);
  assert.match(periodoDe('datas', '2026-12-16', '2026-12-10', '').erro, /primeiro e o último/);
  assert.match(periodoDe('datas', '2026-12-16', '2026-02-30', '2026-03-10').erro, /não existe/);
  assert.match(periodoDe('datas', '2026-12-16', '2026-12-11', '2026-12-10').erro, /depois do último/);
});
t('os limites são do dia de Brasília e o último dia entra inteiro', () => {
  assert.deepEqual(limitesDoPeriodo({ de: '2026-12-01', ate: '2026-12-31', erro: '' }), { desde: '2026-12-01T00:00:00-03:00', antes: '2027-01-01T00:00:00-03:00' });
  assert.deepEqual(limitesDoPeriodo({ de: null, ate: null, erro: '' }), { desde: null, antes: null });
});

const mov = (id, item, qtd, extra = {}) => ({ id, item_id: item, item_codigo: 'C' + item, item_nome: 'ITEM ' + item, quantidade: qtd, criado_em: '2026-12-10T12:00:00.000Z', retirado_por_nome: 'ANA', vinculo_tipo: null, vinculo_id: null, vinculo_descricao: null, ...extra });
const SERR = { vinculo_tipo: 'centro_custo', vinculo_id: 'c1', vinculo_descricao: 'PROD-008.01 · Serralheria' };
const PROD = { vinculo_tipo: 'centro_custo', vinculo_id: 'c2', vinculo_descricao: 'PROD-008.02 · Produção' };
const OP = (n2) => ({ vinculo_tipo: 'op', vinculo_id: 'o' + n2, vinculo_descricao: 'OP A100' + n2 + '.2612' });
const movs = [
  mov('1', 'x', 0.1, SERR),
  mov('2', 'x', 0.2, { ...SERR, retirado_por_nome: 'BIA', criado_em: '2026-12-12T12:00:00.000Z', vinculo_descricao: 'PROD-008.01 · Serralheria e Pintura' }),
  mov('3', 'y', 3, SERR),
  mov('4', 'x', 5, PROD),
  mov('5', 'x', 1, OP(2)),
  mov('6', 'x', 2, OP(1)),
  mov('7', 'y', 4, {}),
  mov('8', 'x', 7, { vinculo_tipo: 'demanda', vinculo_id: 'd1', vinculo_descricao: 'Demanda 7' }),
];
const unidades = new Map([['x', 'm']]);
const grupos = agruparPorDestino(movs, unidades);
const de = (chave) => grupos.find((g) => g.chave === chave);

t('a ordem é: centros por código, outros, direto em OPs e, por último, o sem destino', () => {
  assert.deepEqual(grupos.map((g) => g.chave), ['centro:c1', 'centro:c2', 'outro:Demanda 7', 'op', 'sem']);
});
t('o nome do centro é o do lançamento mais novo e a data é a dele', () => {
  assert.equal(de('centro:c1').rotulo, 'PROD-008.01 · Serralheria e Pintura');
  assert.equal(de('centro:c1').ultima, '2026-12-12T12:00:00.000Z');
});
t('soma por item dentro do destino, sem resto de ponto flutuante, com a unidade do cadastro', () => {
  const x = de('centro:c1').itens.find((i) => i.itemId === 'x');
  assert.equal(x.quantidade, 0.3);
  assert.equal(x.unidade, 'm');
  assert.equal(x.lancamentos, 2);
  assert.equal(de('centro:c1').itens.find((i) => i.itemId === 'y').unidade, 'UN');
  assert.equal(de('centro:c1').lancamentos, 3);
  assert.deepEqual(de('centro:c1').itens.map((i) => i.nome), ['ITEM x', 'ITEM y']);
});
t('cada centro soma só o seu', () => {
  assert.equal(de('centro:c2').itens[0].quantidade, 5);
});
t('os nomes de quem retirou não se repetem e saem em ordem', () => {
  assert.deepEqual(de('centro:c1').pessoas, ['ANA', 'BIA']);
});
t('direto em OPs junta as OPs num grupo só e diz para quais foi cada item', () => {
  const g = de('op');
  assert.equal(g.rotulo, DIRETO_EM_OPS);
  assert.equal(g.lancamentos, 2);
  assert.equal(g.itens[0].quantidade, 3);
  assert.deepEqual(g.itens[0].para, ['OP A1001.2612', 'OP A1002.2612']);
});
t('o que não diz destino fica em "sem destino", não some', () => {
  assert.equal(de('sem').rotulo, SEM_DESTINO);
  assert.equal(de('sem').itens[0].quantidade, 4);
});
t('nada some nem se repete: a soma dos grupos é a soma dos lançamentos', () => {
  assert.equal(grupos.reduce((s, g) => s + g.lancamentos, 0), movs.length);
  assert.equal(grupos.flatMap((g) => g.itens).reduce((s, i) => s + i.quantidade, 0), 22.3);
});
t('a soma é em milésimos: 1,005 + 0,001 dá 1,006 certinho', () => {
  const g = agruparPorDestino([mov('1', 'x', 1.005, SERR), mov('2', 'x', 0.001, SERR)], unidades);
  assert.equal(g[0].itens[0].quantidade, 1.006);
});
t('centro de custo sem o identificador não vira um grupo "sem número"', () => {
  const g = agruparPorDestino([mov('1', 'x', 1, { vinculo_tipo: 'centro_custo', vinculo_id: null, vinculo_descricao: 'Centro antigo' }), mov('2', 'x', 1, { vinculo_tipo: 'centro_custo', vinculo_id: null, vinculo_descricao: 'Outro antigo' })], unidades);
  assert.deepEqual(g.map((d) => d.rotulo), ['Centro antigo', 'Outro antigo']);
  assert.ok(g.every((d) => d.tipo === 'outro'));
});
t('sem retirada, sem grupo', () => {
  assert.deepEqual(agruparPorDestino([], new Map()), []);
});

t('planilha: o somado e cada lançamento, com as quantidades como número', () => {
  const [soma, todos] = folhasDasRetiradas(grupos, movs, unidades);
  assert.equal(soma.nome, 'Por destino');
  assert.equal(todos.nome, 'Retiradas');
  assert.equal(soma.linhas.length, grupos.reduce((s, g) => s + g.itens.length, 0));
  assert.equal(todos.linhas.length, movs.length);
  assert.equal(soma.colunas.length, soma.linhas[0].length);
  assert.equal(todos.colunas.length, todos.linhas[0].length);
  assert.deepEqual(soma.linhas[0], ['PROD-008.01 · Serralheria e Pintura', 'Cx', 'ITEM x', 0.3, 'm', 2]);
  const sem = todos.linhas.find((l) => l[2] === SEM_DESTINO);
  assert.ok(sem);
  assert.equal(typeof sem[6], 'number');
});
t('planilha: os lançamentos saem do mais antigo para o mais novo, com o dia e a hora de Brasília', () => {
  const l = folhasDasRetiradas([], [mov('b', 'x', 1, { criado_em: '2026-12-02T02:30:00.000Z' }), mov('a', 'x', 2, { criado_em: '2026-12-01T12:00:00.000Z' })], unidades)[1].linhas;
  assert.equal(l[0][0], '01/12/2026');
  assert.equal(l[1][0], '01/12/2026');
  assert.equal(l[1][1], '23:30');
});

console.log(`${n} grupos certos` + (process.exitCode ? ' (houve falhas)' : ''));
