// Teste das regras puras de src/Empresas.ts (04/12/2026, "Uma operação, dois CNPJ"). Rode da raiz: node ferramentas/teste_fiscal/teste_empresas.mjs
// As mesmas contas existem no banco (empresas_do_texto, empresa_codigo, empresa_do_cnpj; teste em supabase/sql/empresas_perfil_unico_teste.sql).
import assert from 'node:assert/strict';
import * as E from '../../src/Empresas.ts';

let n = 0;
const t = (nome, f) => { try { f(); n++; } catch (e) { console.log('FALHOU ' + nome + '\n  ' + (e && e.message)); process.exitCode = 1; } };

t('os códigos são ACN e DETECH, e as opções de escolha gravam o código', () => {
  assert.deepEqual([...E.CODIGOS_DE_EMPRESA], ['ACN', 'DETECH']);
  assert.deepEqual(E.OPCOES_DE_EMPRESA.map(o => o.valor), ['ACN', 'DETECH']);
});
t('normalizar: tira acento, caixa, pontuação e espaço repetido', () => {
  assert.equal(E.normalizarTextoDeEmpresa('  Détech  '), 'DETECH');
  assert.equal(E.normalizarTextoDeEmpresa('ACN/Detech'), 'ACN DETECH');
  assert.equal(E.normalizarTextoDeEmpresa(null), '');
});
t('toda grafia que existe no banco é entendida', () => {
  assert.equal(E.codigoDaEmpresa('ACN'), 'ACN');
  assert.equal(E.codigoDaEmpresa(' acn '), 'ACN');
  assert.equal(E.codigoDaEmpresa('Detech'), 'DETECH');
  assert.equal(E.codigoDaEmpresa('DETECH'), 'DETECH');
  assert.equal(E.codigoDaEmpresa('détech'), 'DETECH');
});
t('os apelidos do perfil valem', () => {
  assert.equal(E.codigoDaEmpresa('Ledflex'), 'DETECH');
  assert.equal(E.codigoDaEmpresa('ACN Sinal Verde'), 'ACN');
  assert.equal(E.codigoDaEmpresa('Sinal Verde'), 'ACN');
});
t('"ACN e Detech" não é UMA empresa: o código é nulo e a lista traz as duas, na ordem do cadastro', () => {
  assert.equal(E.codigoDaEmpresa('ACN e Detech'), null);
  assert.deepEqual(E.empresasDoTexto('ACN e Detech'), ['ACN', 'DETECH']);
  assert.deepEqual(E.empresasDoTexto('DETECH e ACN'), ['ACN', 'DETECH']);
});
t('vazio, nulo e nome desconhecido não são empresa nenhuma (nunca vira ACN por padrão)', () => {
  for (const v of ['', '   ', null, undefined, 'Outra Empresa Ltda']) { assert.equal(E.codigoDaEmpresa(v), null); assert.deepEqual(E.empresasDoTexto(v), []); }
});
t('só palavra inteira vale', () => {
  assert.equal(E.codigoDaEmpresa('ACNE'), null);
  assert.equal(E.codigoDaEmpresa('DETECHX'), null);
  assert.equal(E.codigoDaEmpresa('MACN'), null);
});
t('mesmaEmpresa: grafias diferentes da mesma são iguais; vazio com vazio NÃO é igual; uma contra as duas não é igual', () => {
  assert.equal(E.mesmaEmpresa('Detech', 'DETECH'), true);
  assert.equal(E.mesmaEmpresa('ACN', 'acn'), true);
  assert.equal(E.mesmaEmpresa('ACN', 'Detech'), false);
  assert.equal(E.mesmaEmpresa('', ''), false);
  assert.equal(E.mesmaEmpresa(null, undefined), false);
  assert.equal(E.mesmaEmpresa('ACN', 'ACN e Detech'), false);
});
t('rótulo: uma grafia só na tela, as duas por extenso, e o texto desconhecido aparece como está', () => {
  assert.equal(E.rotuloDaEmpresa('Detech'), 'DETECH');
  assert.equal(E.rotuloDaEmpresa('acn'), 'ACN');
  assert.equal(E.rotuloDaEmpresa('DETECH e ACN'), 'ACN e DETECH');
  assert.equal(E.rotuloDaEmpresa(' Outra '), 'Outra');
  assert.equal(E.rotuloDaEmpresa(null), '');
});
t('a letra da OP diz a empresa; OP antiga sem letra não diz', () => {
  assert.equal(E.empresaDaLetraDaOp('A1562.2610'), 'ACN');
  assert.equal(E.empresaDaLetraDaOp('D0793'), 'DETECH');
  assert.equal(E.empresaDaLetraDaOp('d0800.2611/02'), 'DETECH');
  assert.equal(E.empresaDaLetraDaOp('1583.2608'), null);
  assert.equal(E.empresaDaLetraDaOp('X1234'), null);
  assert.equal(E.empresaDaLetraDaOp('ACN'), null);
  assert.equal(E.empresaDaLetraDaOp(null), null);
});
t('o CNPJ diz a empresa pelos perfis lidos, com ou sem pontuação; incompleto ou de fora, não', () => {
  const perfis = [{ codigo: 'ACN', cnpj: '11.111.111/0001-11' }, { codigo: 'DETECH', cnpj: '22222222000122' }, { codigo: 'OUTRA', cnpj: '33333333000133' }];
  assert.equal(E.empresaDoCnpj('11111111000111', perfis), 'ACN');
  assert.equal(E.empresaDoCnpj('22.222.222/0001-22', perfis), 'DETECH');
  assert.equal(E.empresaDoCnpj('44444444000144', perfis), null);
  assert.equal(E.empresaDoCnpj('1111111100011', perfis), null);
  assert.equal(E.empresaDoCnpj('', [{ codigo: 'ACN', cnpj: '' }]), null);
  assert.equal(E.empresaDoCnpj('33333333000133', perfis), null); // perfil com código que o sistema não conhece não vira empresa
});
t('filtro: "Todas" passa tudo (até o sem empresa); uma empresa passa só o dela e o que é das duas', () => {
  assert.deepEqual(E.OPCOES_DO_FILTRO_DE_EMPRESA.map(o => o.id), ['todas', 'ACN', 'DETECH']);
  assert.equal(E.passaNoFiltroDeEmpresa('', 'todas'), true);
  assert.equal(E.passaNoFiltroDeEmpresa('Detech', 'todas'), true);
  assert.equal(E.passaNoFiltroDeEmpresa('Detech', 'DETECH'), true);
  assert.equal(E.passaNoFiltroDeEmpresa('Detech', 'ACN'), false);
  assert.equal(E.passaNoFiltroDeEmpresa('', 'ACN'), false);
  assert.equal(E.passaNoFiltroDeEmpresa('ACN e Detech', 'ACN'), true);
  assert.equal(E.passaNoFiltroDeEmpresa('ACN e Detech', 'DETECH'), true);
});
t('filtro vindo de fora: só os três valores valem', () => {
  assert.equal(E.filtroDeEmpresaValido('todas'), true);
  assert.equal(E.filtroDeEmpresaValido('DETECH'), true);
  assert.equal(E.filtroDeEmpresaValido('Detech'), false);
  assert.equal(E.filtroDeEmpresaValido(''), false);
});
t('separar por empresa: cada uma com o seu, e o que não diz UMA empresa fica à parte (nunca cai na ACN)', () => {
  const lista = [{ e: 'ACN', v: 1 }, { e: 'Detech', v: 2 }, { e: '', v: 3 }, { e: 'ACN e Detech', v: 4 }, { e: 'DETECH', v: 5 }, { e: null, v: 6 }];
  const r = E.separarPorEmpresa(lista, x => x.e);
  assert.deepEqual(r.porEmpresa.ACN.map(x => x.v), [1]);
  assert.deepEqual(r.porEmpresa.DETECH.map(x => x.v), [2, 5]);
  assert.deepEqual(r.semEmpresa.map(x => x.v), [3, 4, 6]);
});

console.log(`${n} conferências passaram.`);
