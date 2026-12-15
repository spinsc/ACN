// "Falta material" e "Liberar com pendência" com os itens (Onda 2 do Almoxarifado, itens 2.1 e 2.2, 15/12/2026): o que se oferece, o que impede de confirmar, o texto e quem é avisado. Sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_falta_de_material_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const F = await import(pathToFileURL(process.env.MODULO_FALTA || (RAIZ + '/FaltaDeMaterial.ts')).href);   // MODULO_FALTA: a cópia com defeito que o plantador confere

let certas = 0;
const confere = (nome, fn) => { try { fn(); certas++; console.log('  ok', nome); } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const L = (chave, nome, planejado, separado, extra) => ({ chave, nome, codigo: '', unidade: 'un', planejado, separado, item_id: 'id-' + chave, ...extra });

confere('oferece só o que ainda falta separar, com a diferença como quantidade', () => {
  const r = F.itensParaEscolher([
    L('a', 'CABO 70mm', 5, 0, { unidade: 'm', codigo: '123' }),
    L('b', 'CONECTOR', 4, 4),            // completo: não entra
    L('c', 'PARAFUSO', '10', '3,5'),     // pela metade: falta 6,5
    L('d', 'ZERADO', 0, 0),              // planejado zero: não entra
    L('e', 'A MAIS', 2, 5),              // separou além: não entra
  ]);
  assert.deepEqual(r.map(i => [i.chave, i.falta]), [['a', 5], ['c', 6.5]]);
  assert.deepEqual([r[0].nome, r[0].codigo, r[0].unidade, r[0].planejado, r[0].separado, r[0].item_id], ['CABO 70mm', '123', 'm', 5, 0, 'id-a']);
  assert.deepEqual(F.itensParaEscolher(null), []); assert.deepEqual(F.itensParaEscolher([]), []);
});
confere('linha sem nome e sem chave ainda é oferecida', () => {
  const r = F.itensParaEscolher([{ planejado: 2, separado: 0 }]);
  assert.equal(r.length, 1); assert.equal(r[0].nome, 'Item sem nome'); assert.equal(r[0].chave, 'linha-0');
});
confere('separado negativo não aumenta o que falta', () => {
  assert.equal(F.itensParaEscolher([L('a', 'X', 3, -2)])[0].falta, 3);
});
confere('com lista na OP é preciso marcar ao menos um item', () => {
  assert.match(F.erroDaFalta({ tipo: 'falta', temLista: true, escolhidos: [], texto: 'atrasou' }), /Marque o que está faltando/);
  assert.match(F.erroDaFalta({ tipo: 'pendencia', temLista: true, escolhidos: [], texto: 'atrasou' }), /Marque os itens que ficam pendentes/);
});
confere('a quantidade de cada item marcado tem de ser maior que zero', () => {
  const e = (q) => F.erroDaFalta({ tipo: 'falta', temLista: true, escolhidos: [{ chave: 'a', nome: 'CABO', quantidade: q }], texto: 'ok' });
  assert.match(e(null), /quantidade que falta de CABO/); assert.match(e(0), /quantidade que falta de CABO/); assert.match(e(-1), /quantidade/); assert.match(e(NaN), /quantidade/);
  assert.equal(e(0.5), '');
});
confere('o motivo é sempre obrigatório', () => {
  const um = [{ chave: 'a', nome: 'CABO', quantidade: 1 }];
  assert.match(F.erroDaFalta({ tipo: 'falta', temLista: true, escolhidos: um, texto: '   ' }), /motivo da falta/);
  assert.match(F.erroDaFalta({ tipo: 'pendencia', temLista: true, escolhidos: um, texto: '' }), /motivo da pendência/);
  assert.match(F.erroDaFalta({ tipo: 'falta', temLista: false, escolhidos: [], texto: null }), /motivo da falta/);
});
confere('OP sem lista segue só com o texto', () => {
  assert.equal(F.erroDaFalta({ tipo: 'falta', temLista: false, escolhidos: [], texto: 'faltou o cabo' }), '');
  assert.equal(F.erroDaFalta({ tipo: 'falta', temLista: true, escolhidos: [{ chave: 'a', nome: 'CABO', quantidade: 2 }], texto: 'atrasou' }), '');
});
confere('o texto lista quantidade, unidade, item e código, e depois o motivo', () => {
  const t = F.textoDaFalta({ escolhidos: [
    { chave: 'a', nome: 'CABO 70mm2', codigo: '123', unidade: 'm', quantidade: 5 },
    { chave: 'b', nome: 'CONECTOR X', codigo: null, unidade: null, quantidade: 2.5 },
  ], texto: '  fornecedor atrasou  ' });
  assert.equal(t, '5 m CABO 70mm2 (cód 123); 2,5 CONECTOR X — fornecedor atrasou');
  assert.equal(F.textoDaFalta({ escolhidos: [], texto: 'só o texto' }), 'só o texto');
  assert.equal(F.textoDaFalta({ escolhidos: [{ chave: 'a', nome: 'CABO', quantidade: 1 }], texto: '' }), '1 CABO');
});
confere('milhar e decimal na quantidade, no jeito brasileiro', () => {
  assert.equal(F.fmtQuantidade(1250.5), '1.250,5'); assert.equal(F.fmtQuantidade(0.125), '0,125'); assert.equal(F.fmtQuantidade(3), '3');
});

const U = (id, nome, extra) => ({ id, nome, ativo: true, perfil: 'Almoxarifado', abas_permitidas: [], ...extra });
const USUARIOS = [
  U('u1', 'RESP PCP', { perfil: 'Admin' }),
  U('u2', 'COM ABA PCP', { perfil: 'Gerente', abas_permitidas: ['pcp', 'crm'] }),
  U('u3', 'COMPRAS UM', { perfil: 'Compras', abas_permitidas: ['compras'] }),
  U('u4', 'COMPRAS DOIS', { perfil: 'Compras', abas_permitidas: ['compras'] }),
  U('u5', 'SO ABA COMPRAS', { perfil: 'Gerente', abas_permitidas: ['compras'] }),
  U('u6', 'RESP COMPRAS', { perfil: 'Gerente', abas_permitidas: [] }),
  U('u7', 'QUEM APONTA', { perfil: 'Almoxarifado', abas_permitidas: ['pcp'] }),
  U('u8', 'INATIVO', { perfil: 'Compras', ativo: false }),
  U('u9', 'ZZTESTE (conta de teste)', { perfil: 'Compras' }),
  U('u10', 'ADMIN COM ABA', { perfil: 'Admin', abas_permitidas: ['pcp'] }),
];
const nomes = (r) => r.map(x => `${x.nome}:${x.papel}`).sort().join('|');
confere('sem responsável de Compras, o Compras é o perfil Compras (não quem só tem a aba)', () => {
  const r = F.destinatariosDaFalta({ usuarios: USUARIOS, responsaveis: [{ perfil: 'PCP', usuario_id: 'u1' }], autorId: 'u7' });
  assert.equal(nomes(r), 'COM ABA PCP:PCP|COMPRAS DOIS:Compras|COMPRAS UM:Compras|RESP PCP:PCP');
});
confere('com responsável de Compras cadastrado, só ele recebe pelo Compras', () => {
  const r = F.destinatariosDaFalta({ usuarios: USUARIOS, responsaveis: [{ perfil: 'PCP', usuario_id: 'u1' }, { perfil: 'Compras', usuario_id: 'u6' }], autorId: 'u7' });
  assert.equal(nomes(r), 'COM ABA PCP:PCP|RESP COMPRAS:Compras|RESP PCP:PCP');
});
confere('não avisa quem aponta a falta, o desativado nem a conta de teste', () => {
  const r = F.destinatariosDaFalta({ usuarios: USUARIOS, responsaveis: [], autorId: 'u3' });
  assert.ok(!r.some(x => x.id === 'u3'), 'quem aponta a falta não é avisado');
  assert.ok(!r.some(x => x.nome === 'INATIVO' || /^ZZTESTE/.test(x.nome)));
});
confere('o Admin só com a aba PCP não é PCP; o responsável Admin é', () => {
  const sem = F.destinatariosDaFalta({ usuarios: USUARIOS, responsaveis: [], autorId: null });
  assert.ok(!sem.some(x => x.nome === 'ADMIN COM ABA' || x.nome === 'RESP PCP'));
  const com = F.destinatariosDaFalta({ usuarios: USUARIOS, responsaveis: [{ perfil: 'PCP', usuario_id: 'u1' }], autorId: null });
  assert.ok(com.some(x => x.nome === 'RESP PCP' && x.aba === 'pcp'));
});
confere('quem cai no PCP e no Compras recebe uma vez só, como PCP; a aba do aviso acompanha o papel', () => {
  const us = [U('u1', 'AMBOS', { perfil: 'Compras', abas_permitidas: ['pcp'] }), U('u2', 'SO COMPRAS', { perfil: 'Compras' })];
  const r = F.destinatariosDaFalta({ usuarios: us, responsaveis: [], autorId: null });
  assert.equal(r.length, 2); assert.deepEqual(r.map(x => [x.nome, x.papel, x.aba]).sort(), [['AMBOS', 'PCP', 'pcp'], ['SO COMPRAS', 'Compras', 'compras']]);
});
confere('ninguém para avisar devolve lista vazia (quem chama avisa em vermelho)', () => {
  assert.deepEqual(F.destinatariosDaFalta({ usuarios: [], responsaveis: [] }), []);
  assert.deepEqual(F.destinatariosDaFalta({ usuarios: [U('u1', 'SO ALMOX')], responsaveis: [] }), []);
});
confere('o aviso diz a OP, o que foi e quem apontou', () => {
  assert.equal(F.textoDoAvisoDeFalta({ opl: 'A1.2612', tipo: 'falta', texto: '5 m CABO — atrasou', origem: 'Almoxarifado' }), 'OP A1.2612 — falta de material (Almoxarifado): 5 m CABO — atrasou');
  assert.match(F.textoDoAvisoDeFalta({ opl: 'A1.2612', tipo: 'pendencia', texto: 'x', origem: 'Telecom' }), /liberada com pendência \(Telecom\)/);
});

console.log(`\n${certas} conferências certas, 0 falha(s)`);
