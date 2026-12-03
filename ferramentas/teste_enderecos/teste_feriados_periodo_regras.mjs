// Prova as regras puras dos FERIADOS COM PERÍODO (02/12/2026): src/FeriadosPeriodo.ts (os dias que um período cobre, o conjunto que o
// relógio das tarefas usa, os anos que a lista toca, o que impede de gravar, o texto do período) e o SQL feriados_periodos.sql.
// Rodar: node teste_feriados_periodo_regras.mjs   (o Node lê o .ts direto; não precisa de build)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const SQL = fileURLToPath(new URL('../../supabase/sql/feriados_periodos.sql', import.meta.url));
const F = await import(pathToFileURL(process.env.MODULO_FERIADOS_PERIODO || `${RAIZ}/FeriadosPeriodo.ts`).href);
const H = await import(pathToFileURL(`${RAIZ}/HorarioContagem.ts`).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const forma = (extra = {}) => ({ data: '2026-12-21', data_fim: '', nome: 'Férias coletivas', abrangencia: 'ferias', ...extra });

t('feriado de um dia só cobre só o dia (data_fim nula, vazia ou igual à data)', () => {
  for (const f of [{ data: '2026-04-21' }, { data: '2026-04-21', data_fim: null }, { data: '2026-04-21', data_fim: '' }, { data: '2026-04-21', data_fim: '2026-04-21' }]) {
    assert.deepEqual(F.diasQueOFeriadoCobre(f), ['2026-04-21']);
    assert.equal(F.diasDoFeriado(f), 1);
    assert.equal(F.fimDoFeriado(f), '2026-04-21');
  }
});
t('período cobre todos os dias, as duas pontas inclusive, virando o ano', () => {
  const dias = F.diasQueOFeriadoCobre({ data: '2026-12-29', data_fim: '2027-01-03' });
  assert.deepEqual(dias, ['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
  assert.equal(F.diasDoFeriado({ data: '2026-12-21', data_fim: '2027-01-02' }), 13);
});
t('a data vinda do banco com hora também vale', () => {
  assert.deepEqual(F.diasQueOFeriadoCobre({ data: '2026-05-01T00:00:00+00:00', data_fim: '2026-05-03' }), ['2026-05-01', '2026-05-02', '2026-05-03']);
});
t('data final antes da inicial vira feriado de um dia (dado ruim não explode)', () => {
  assert.deepEqual(F.diasQueOFeriadoCobre({ data: '2026-05-10', data_fim: '2026-05-01' }), ['2026-05-10']);
});
t('dado absurdo nunca vira mais que o máximo de dias', () => {
  assert.equal(F.diasQueOFeriadoCobre({ data: '2026-01-01', data_fim: '2030-01-01' }).length, F.MAXIMO_DE_DIAS_DO_PERIODO);
});
t('conjunto de dias junta dias soltos e períodos, sem repetir', () => {
  const s = F.conjuntoDeDias([{ data: '2026-12-25' }, { data: '2026-12-21', data_fim: '2026-12-26' }, { data: '2026-01-01' }]);
  assert.equal(s.size, 7);
  assert.ok(s.has('2026-12-24') && s.has('2026-01-01') && !s.has('2026-12-27'));
});
t('o relógio das tarefas trata cada dia do período como feriado (sexta-feira de férias não conta)', () => {
  const s = F.conjuntoDeDias([{ data: '2026-12-21', data_fim: '2027-01-02' }]);   // 21/12 é segunda
  assert.equal(H.ehDiaNormal(new Date(2026, 11, 23, 12), s), false);
  assert.equal(H.ehDiaNormal(new Date(2027, 0, 1, 12), s), false);
  assert.equal(H.ehDiaNormal(new Date(2027, 0, 4, 12), s), true);   // segunda depois do período
  assert.equal(H.ehDiaNormal(new Date(2026, 11, 18, 12), s), true); // sexta antes
});
t('período de dezembro a janeiro aparece nos dois anos; os anos da lista o incluem', () => {
  const f = { data: '2026-12-21', data_fim: '2027-01-02' };
  assert.ok(F.tocaOAno(f, '2026') && F.tocaOAno(f, '2027') && !F.tocaOAno(f, '2025') && !F.tocaOAno(f, '2028'));
  assert.ok(F.tocaOAno({ data: '2026-04-21' }, '2026') && !F.tocaOAno({ data: '2026-04-21' }, '2027'));
  assert.deepEqual(F.anosDosFeriados([f]), ['2026', '2027']);
  assert.deepEqual(F.anosDosFeriados([], ['2027', '2026']), ['2026', '2027']);
});
t('texto do período', () => {
  assert.equal(F.textoDoPeriodo({ data: '2026-04-21' }), '21/04/2026');
  assert.equal(F.textoDoPeriodo({ data: '2026-12-21', data_fim: '2027-01-02' }), '21/12/2026 a 02/01/2027 (13 dias)');
});
t('o que impede de gravar', () => {
  assert.equal(F.erroDoFeriado(forma(), []), '');
  assert.equal(F.erroDoFeriado(forma({ data_fim: '2027-01-02' }), []), '');
  assert.match(F.erroDoFeriado(forma({ data: '' }), []), /data do feriado/);
  assert.match(F.erroDoFeriado(forma({ data: '2026-02-30' }), []), /inicial/);
  assert.match(F.erroDoFeriado(forma({ data_fim: '2026-12-10' }), []), /antes da data inicial/);
  assert.match(F.erroDoFeriado(forma({ data_fim: '2027-06-01' }), []), /no máximo 120/);
  assert.match(F.erroDoFeriado(forma({ nome: '  ' }), []), /nome/);
  assert.match(F.erroDoFeriado(forma({ abrangencia: 'xx' }), []), /tipo/);
});
t('só barra a mesma data inicial; período que atravessa outros feriados é permitido (férias pegam o Natal)', () => {
  const natal = { id: 'n', data: '2026-12-25', nome: 'Natal', abrangencia: 'nacional' };
  const inicio = { id: 'i', data: '2026-12-21', nome: 'início das férias coletivas', abrangencia: 'ponte' };
  assert.equal(F.erroDoFeriado(forma({ data_fim: '2027-01-02' }), [natal]), '');                      // 21/12 a 02/01 engole o Natal e pode
  assert.equal(F.erroDoFeriado(forma({ data: '2026-12-24', data_fim: '2026-12-25' }), [natal]), '');
  assert.match(F.erroDoFeriado(forma({ data: '2026-12-25', data_fim: '' }), [natal]), /começando nesse dia: Natal.*Editar/);
  assert.match(F.erroDoFeriado(forma({ data_fim: '2027-01-02' }), [inicio]), /começando nesse dia: início das férias/);   // a linha antiga vira período pelo Editar
  assert.equal(F.erroDoFeriado(forma({ data_fim: '2027-01-02' }), []), '');                            // editar o próprio: ele não está em `outros`
});
t('a tela avisa quais feriados caem dentro do período', () => {
  const natal = { data: '2026-12-25', nome: 'Natal' }, ano = { data: '2027-01-01', nome: 'Ano Novo' }, abril = { data: '2026-04-21', nome: 'Tiradentes' };
  assert.deepEqual(F.feriadosDentroDoPeriodo(forma({ data_fim: '2027-01-02' }), [natal, ano, abril]).map(x => x.nome), ['Natal', 'Ano Novo']);
  assert.deepEqual(F.feriadosDentroDoPeriodo(forma({ data_fim: '' }), [natal, abril]), []);
});
t('o que vai para o banco: data final só quando é período de verdade, nome sem espaço nas pontas', () => {
  assert.deepEqual(F.feriadoParaGravar(forma({ nome: ' Férias ' })), { data: '2026-12-21', data_fim: null, nome: 'Férias', abrangencia: 'ferias' });
  assert.equal(F.feriadoParaGravar(forma({ data_fim: '2026-12-21' })).data_fim, null);
  assert.equal(F.feriadoParaGravar(forma({ data_fim: '2027-01-02' })).data_fim, '2027-01-02');
});
t('tipos aceitos: os cinco, com férias coletivas', () => {
  assert.deepEqual(Object.keys(F.ABRANGENCIAS), ['nacional', 'estadual', 'municipal', 'ponte', 'ferias']);
});
t('o SQL concorda com a tela: mesmo limite de dias, mesmos tipos, nenhuma linha existente mexida', () => {
  const s = fs.readFileSync(SQL, 'utf8');
  assert.match(s, new RegExp(`data_fim - data < ${F.MAXIMO_DE_DIAS_DO_PERIODO}\\b`));
  for (const tipo of Object.keys(F.ABRANGENCIAS)) assert.ok(s.includes(`'${tipo}'`), tipo);
  assert.doesNotMatch(s, /\b(update|delete)\s+(from\s+)?public\.feriados/i);
});

console.log(`${ok} conferências ok`);
