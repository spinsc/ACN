// Teste das regras puras de src/ContasBancarias.ts (04/12/2026, "Uma operação, dois CNPJ": cada conta é de UM CNPJ). Rode da raiz: node ferramentas/teste_fiscal/teste_contas_bancarias.mjs
// Todos os dados são inventados. O banco repete o que importa (empresa válida, apelido único, a mesma conta uma vez só): supabase/sql/dois_cnpj_documentos_teste.sql.
import assert from 'node:assert/strict';
import * as C from '../../src/ContasBancarias.ts';
import { CODIGOS_DE_EMPRESA } from '../../src/Empresas.ts';

let n = 0;
const t = (nome, f) => { try { f(); n++; } catch (e) { console.log('FALHOU ' + nome + '\n  ' + (e && e.message)); process.exitCode = 1; } };
const conta = (o) => ({ id: 'c1', empresa: 'ACN', apelido: 'Banco Alfa ACN', banco_codigo: '001', banco_nome: 'Banco Alfa', agencia: '1234', conta: '56789-0', tipo: 'corrente', chave_pix: null, observacao: null, ativo: true, ...o });
const form = (o) => ({ ...C.formVazioDaConta(), empresa: 'DETECH', apelido: 'Banco Beta DETECH', banco_nome: 'Banco Beta', ...o });
const erro = (f, existentes = [], id = null) => C.erroDaConta(f, existentes, id, CODIGOS_DE_EMPRESA);

t('o formulário vazio não tem empresa (ninguém vira ACN por padrão) e nasce como conta corrente', () => {
  assert.equal(C.formVazioDaConta().empresa, '');
  assert.equal(C.formVazioDaConta().tipo, 'corrente');
});
t('conta completa passa', () => { assert.equal(erro(form()), null); });
t('sem empresa, ou com empresa que não é código, é recusada', () => {
  for (const e of ['', 'Detech', 'ACN e Detech', 'OUTRA']) assert.match(erro(form({ empresa: e })), /empresa dona da conta/);
});
t('o nome da conta é obrigatório (2 letras ou mais) e o banco também', () => {
  assert.match(erro(form({ apelido: ' a ' })), /nome para a conta/);
  assert.match(erro(form({ banco_nome: '  ' })), /Informe o banco/);
});
t('o código do banco é opcional, mas se vier tem 3 números', () => {
  assert.equal(erro(form({ banco_codigo: '' })), null);
  assert.equal(erro(form({ banco_codigo: '237' })), null);
  for (const ruim of ['23', '2370', 'abc']) assert.match(erro(form({ banco_codigo: ruim })), /3 números/);
});
t('tipo desconhecido é recusado', () => { assert.match(erro(form({ tipo: 'investimento' })), /tipo da conta/); });
t('nome repetido é recusado sem contar acento, caixa e espaço; a própria conta em edição não conta', () => {
  const existentes = [conta({ id: 'c1', apelido: 'Conta Única' })];
  assert.match(erro(form({ apelido: ' conta unica ' }), existentes), /Já existe uma conta com este nome/);
  assert.equal(erro(form({ apelido: 'Conta Única' }), existentes, 'c1'), null);
});
t('a mesma conta (empresa + banco + agência + número) é recusada, dizendo com que nome ela já está', () => {
  const existentes = [conta({ id: 'c1' })];
  const igual = form({ empresa: 'ACN', apelido: 'Outro nome', banco_codigo: '001', banco_nome: 'Qualquer', agencia: '1234', conta: '56789-0' });
  assert.match(erro(igual, existentes), /já está cadastrada como "Banco Alfa ACN"/);
  assert.equal(erro({ ...igual, empresa: 'DETECH' }, existentes), null);          // a mesma agência e número na outra empresa é outra conta
  assert.equal(erro({ ...igual, conta: '99999-9' }, existentes), null);
  assert.equal(erro({ ...igual, agencia: '4321' }, existentes), null);
});
t('a conta repetida que está desativada manda reativar', () => {
  const existentes = [conta({ id: 'c1', ativo: false })];
  assert.match(erro(form({ empresa: 'ACN', apelido: 'Outro', banco_codigo: '001', agencia: '1234', conta: '56789-0' }), existentes), /desativada: reative/);
});
t('sem código do banco, o banco da chave é o nome (sem contar caixa)', () => {
  assert.equal(C.chaveDaConta({ empresa: 'ACN', banco_codigo: '', banco_nome: 'Caixa', agencia: '', conta: '' }), C.chaveDaConta({ empresa: 'ACN', banco_codigo: null, banco_nome: ' CAIXA ', agencia: null, conta: null }));
  assert.notEqual(C.chaveDaConta({ empresa: 'ACN', banco_nome: 'Caixa' }), C.chaveDaConta({ empresa: 'DETECH', banco_nome: 'Caixa' }));
});
t('gravar: texto aparado e vazio vira nulo; a empresa vai como código', () => {
  const g = C.contaParaGravar(form({ apelido: '  Banco Beta DETECH ', banco_codigo: '', agencia: ' 12 ', conta: '', chave_pix: ' ', observacao: '' }));
  assert.deepEqual(g, { empresa: 'DETECH', apelido: 'Banco Beta DETECH', banco_codigo: null, banco_nome: 'Banco Beta', agencia: '12', conta: null, tipo: 'corrente', chave_pix: null, observacao: null });
});
t('ida e volta: a conta lida vira formulário e o formulário grava igual', () => {
  const c = conta({ chave_pix: 'pix@alfa.invalid', observacao: 'conta de movimento' });
  const { id, ativo, ...resto } = c;
  assert.deepEqual(C.contaParaGravar(C.formDaConta(c)), resto);
});
t('o rótulo diz o nome, a empresa, o banco, a agência e a conta; não repete o banco quando ele é o nome', () => {
  assert.equal(C.rotuloDaConta(conta({})), 'Banco Alfa ACN · ACN · Banco Alfa · ag. 1234 · conta 56789-0');
  assert.equal(C.rotuloDaConta(conta({ apelido: 'Caixa', banco_nome: 'CAIXA', agencia: null, conta: null })), 'Caixa · ACN');
});
t('ordem: ativas primeiro, depois por empresa e por nome', () => {
  const l = [conta({ id: '1', apelido: 'Zeta', empresa: 'ACN' }), conta({ id: '2', apelido: 'Alfa', empresa: 'DETECH' }), conta({ id: '3', apelido: 'Beta', empresa: 'ACN', ativo: false }), conta({ id: '4', apelido: 'Ômega', empresa: 'ACN' })];
  assert.deepEqual(C.ordenarContas(l).map(c => c.id), ['4', '1', '2', '3']);
  assert.deepEqual(C.contasParaImportar(l).map(c => c.id), ['4', '1', '2']);
});
t('a conta do arquivo: só quando UMA conta ativa bate com o número do extrato', () => {
  const l = [conta({ id: '1', conta: '56789-0' }), conta({ id: '2', conta: '11111-1', empresa: 'DETECH' }), conta({ id: '3', conta: '22222-2', ativo: false })];
  assert.equal(C.contaDoArquivo('000567890', l).id, '1');             // zeros à esquerda e pontuação não atrapalham
  assert.equal(C.contaDoArquivo('1234/56789-0', l).id, '1');          // o banco manda agência + conta
  assert.equal(C.contaDoArquivo('22222-2', l), null);                 // desativada não vale
  assert.equal(C.contaDoArquivo('99999', l), null);
  assert.equal(C.contaDoArquivo('', l), null);
  assert.equal(C.contaDoArquivo('123', l), null);                     // número curto demais não escolhe conta
  assert.equal(C.contaDoArquivo('123', [conta({ conta: '99123' })]), null);        // nem quando a conta cadastrada termina com ele
  assert.equal(C.contaDoArquivo('00000123', [conta({ conta: '0123' })]), null);    // zeros à esquerda não contam como dígito: "0123" é um número de 3 dígitos
});
t('a conta do arquivo: duas contas que batem não escolhem nenhuma (a conta diz a empresa: não se chuta)', () => {
  const l = [conta({ id: '1', conta: '56789-0', empresa: 'ACN' }), conta({ id: '2', conta: '56789-0', empresa: 'DETECH' })];
  assert.equal(C.contaDoArquivo('567890', l), null);
});
t('o rótulo do tipo', () => {
  assert.equal(C.rotuloDoTipoDeConta('poupanca'), 'Poupança');
  assert.equal(C.rotuloDoTipoDeConta('zzz'), 'zzz');
});

console.log(`${n} conferências passaram.`);
