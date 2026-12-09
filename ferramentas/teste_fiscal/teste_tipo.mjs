// Prova as regras do tipo da nota de entrada (src/FiscalTipo.ts), sem abrir o sistema e sem banco. Só dado INVENTADO.
// Rode da raiz: node ferramentas/teste_fiscal/teste_tipo.mjs
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const T = await import(pathToFileURL(RAIZ + '/FiscalTipo.ts').href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const chave = (n) => String(n).padStart(44, '4');
const nota = (n, cnpj = '00000000000191', extra = {}) => ({ chave: chave(n), emitente_cnpj: cnpj, fin_nfe: '1', ...extra });
const cl = (n, tipo, detalhe = null, itens = {}) => ({ chave: chave(n), tipo, detalhe, itens, cfop_planilha: null, origem: 'pessoa', confirmado_em: 'x', confirmado_por_id: null });
const passado = (n, tipo, cfops = ['5102'], detalhe = null, cnpj = '00000000000191') => ({ chave: chave(n), cnpj, cfops, tipo, detalhe });
const sug = (cfops, hist = [], extra = {}) => T.sugerirTipo(nota(1, '00.000.000/0001-91', extra), cfops, hist);

t('o CFOP de entrada: 1 dentro do estado, 2 de fora, 3 do exterior', () => {
  assert.equal(T.cfopDeEntrada('industrializacao', 'SC', 'SC'), '1101');
  assert.equal(T.cfopDeEntrada('revenda', 'SP', 'SC'), '2102');
  assert.equal(T.cfopDeEntrada('uso_consumo', 'sc', 'SC'), '1556');
  assert.equal(T.cfopDeEntrada('ativo', 'RS', 'SC'), '2551');
  assert.equal(T.cfopDeEntrada('remessa_cliente', 'SC', 'SC'), '1901');
  assert.equal(T.cfopDeEntrada('revenda', 'EX', 'SC'), '3102');
  assert.equal(T.cfopDeEntrada('remessa_cliente', 'EX', 'SC'), '');
});
t('sem saber o estado dos dois lados, ou no tipo "outra", não se inventa CFOP', () => {
  assert.equal(T.cfopDeEntrada('revenda', '', 'SC'), '');
  assert.equal(T.cfopDeEntrada('revenda', 'SP', ''), '');
  assert.equal(T.cfopDeEntrada('outra', 'SC', 'SC'), '');
});
t('o rótulo: o detalhe só no uso e consumo', () => {
  assert.equal(T.rotuloDoTipo('uso_consumo', 'combustivel'), 'Uso e consumo · Combustível');
  assert.equal(T.rotuloDoTipo('revenda', 'combustivel'), 'Revenda');
  assert.equal(T.rotuloDoTipo('outra'), 'Outra');
});
t('nota com item diferente mostra os dois tipos e os dois CFOPs', () => {
  const c = cl(1, 'uso_consumo', null, { 2: { tipo: 'industrializacao' } });
  assert.equal(T.rotuloDaClassificacao(c, 3), 'Uso e consumo + Industrialização');
  assert.deepEqual(T.cfopsDaClassificacao(c, 3, 'SC', 'SC'), ['1556', '1101']);
});
t('quando TODOS os itens são de outro tipo, o da nota sai', () => {
  assert.equal(T.rotuloDaClassificacao(cl(1, 'revenda', null, { 1: { tipo: 'ativo' } }), 1), 'Ativo imobilizado');
});

t('devolução, remessa e combustível saem do próprio documento', () => {
  assert.equal(sug(['5202'], [], { fin_nfe: '4' }).tipo, 'outra');
  const r = sug(['5901']); assert.equal(r.tipo, 'remessa_cliente'); assert.equal(r.forca, 'regra');
  assert.equal(sug(['6901', '5901']).tipo, 'remessa_cliente');
  const c = sug(['5656']); assert.deepEqual([c.tipo, c.detalhe, c.forca], ['uso_consumo', 'combustivel', 'regra']);
});
t('a regra só vale quando TODOS os itens são dela', () => {
  assert.equal(sug(['5901', '5102']), null);
  assert.equal(sug(['5656', '5102']), null);
});
t('sem pista não se sugere nada', () => {
  assert.equal(sug(['5102']), null);
  assert.equal(sug([]), null);
  assert.equal(sug(['5102'], [passado(2, 'revenda', ['5102'], null, '11111111000111')]), null, 'histórico de outro fornecedor');
  assert.equal(sug(['5102'], [passado(1, 'revenda')]), null, 'a própria nota não ensina a si mesma');
});
t('histórico sem divergência', () => {
  const s = sug(['5102'], [passado(2, 'uso_consumo', ['5102'], 'limpeza'), passado(3, 'uso_consumo', ['5102'], 'limpeza')]);
  assert.deepEqual([s.tipo, s.detalhe, s.forca], ['uso_consumo', 'limpeza', 'historico']);
  assert.match(s.motivo, /As 2 notas .* mesmos CFOPs/);
});
t('uma nota só é pouca prova: sugere, mas não é para confirmar em lote', () => {
  const s = sug(['5102'], [passado(2, 'ativo')]);
  assert.deepEqual([s.tipo, s.forca], ['ativo', 'provavel']);
  assert.match(s.motivo, /A outra nota deste fornecedor/);
});
t('detalhes diferentes não se escolhem no chute', () => {
  const s = sug(['5102'], [passado(2, 'uso_consumo', ['5102'], 'limpeza'), passado(3, 'uso_consumo', ['5102'], 'epi')]);
  assert.deepEqual([s.tipo, s.detalhe], ['uso_consumo', null]);
});
t('as notas com os mesmos CFOPs mandam mais que as outras do fornecedor', () => {
  const s = sug(['5102'], [passado(2, 'revenda', ['5102']), passado(3, 'industrializacao', ['5101']), passado(4, 'industrializacao', ['5101'])]);
  assert.deepEqual([s.tipo, s.forca], ['revenda', 'provavel']);
  assert.match(s.motivo, /mesmos CFOPs/);
});
t('maioria de 2 em 3 é só "provável"; empate não sugere', () => {
  const s = sug(['5102'], [passado(2, 'revenda'), passado(3, 'revenda'), passado(4, 'ativo')]);
  assert.deepEqual([s.tipo, s.forca], ['revenda', 'provavel']);
  assert.match(s.motivo, /2 de 3/);
  assert.equal(sug(['5102'], [passado(2, 'revenda'), passado(3, 'ativo')]), null);
  assert.equal(sug(['5102'], [passado(2, 'revenda'), passado(3, 'revenda'), passado(4, 'ativo'), passado(5, 'uso_consumo')]), null, 'metade não é maioria');
  assert.equal(sug(['5102'], [passado(2, 'revenda'), passado(3, 'revenda'), passado(4, 'ativo'), passado(5, 'ativo'), passado(6, 'uso_consumo')]), null);
});
t('a remessa passada não faz uma venda comum virar remessa', () => {
  assert.equal(sug(['5102'], [passado(2, 'remessa_cliente', ['5901'])]), null);
  assert.equal(sug(['5901', '5102'], [passado(2, 'remessa_cliente', ['5901'])]).tipo, 'remessa_cliente');
});
t('o histórico sai das classificações, com o CNPJ só em dígitos', () => {
  const h = T.montarHistorico([nota(1, '00.000.000/0001-91'), nota(2)], new Map([[chave(1), cl(1, 'ativo')]]), { [chave(1)]: ['5102'] });
  assert.deepEqual(h, [{ chave: chave(1), cnpj: '00000000000191', cfops: ['5102'], tipo: 'ativo', detalhe: null }]);
});

t('o filtro: a classificar não conta a cancelada; o tipo vale também pelo item', () => {
  const m = new Map([[chave(1), cl(1, 'revenda', null, { 2: { tipo: 'ativo' } })]]);
  assert.equal(T.passaNoTipo(chave(2), 'a_classificar', m, false), true);
  assert.equal(T.passaNoTipo(chave(2), 'a_classificar', m, true), false);
  assert.equal(T.passaNoTipo(chave(1), 'a_classificar', m, false), false);
  assert.equal(T.passaNoTipo(chave(1), 'revenda', m, false), true);
  assert.equal(T.passaNoTipo(chave(1), 'ativo', m, false), true);
  assert.equal(T.passaNoTipo(chave(1), 'uso_consumo', m, false), false);
  assert.equal(T.passaNoTipo(chave(2), 'todos', m, true), true);
});
t('o chassi acha a OP sem ligar para maiúscula; a cancelada só quando não há outra', () => {
  const ops = [{ id: '1', opl: 'A1', chassi: '9bwzzz377vt004251', status_geral: 'Em Producao' }, { id: '2', opl: 'A2', chassi: '9BWZZZ377VT004251', status_geral: 'Cancelado' }, { id: '3', opl: 'A3', chassi: '9BD11122233344455', status_geral: 'Cancelado' }, { id: '4', opl: 'A4', chassi: null }];
  const r = T.opsDosChassis(['9BWZZZ377VT004251', '9BD11122233344455', '00000000000000000'], ops);
  assert.deepEqual(r.map(x => x.ops.map(o => o.opl)), [['A1'], ['A3'], []]);
});

const linha = (desc, cfop) => T.tipoDaLinha(desc, cfop);
t('as descrições da planilha viram tipo e detalhe', () => {
  assert.equal(linha('INDUSTRIALIZAÇÃO', 1101).tipo, 'industrializacao');
  assert.equal(linha('REVENDA', 2102).tipo, 'revenda');
  assert.equal(linha('IMOBILIZADO', 2551).tipo, 'ativo');
  assert.equal(linha('IMOBILIZADO', '').tipo, 'ativo');
  assert.deepEqual([linha('IMOBILIZADO', 2101).tipo, !!linha('IMOBILIZADO', 2101).duvida], ['ativo', true]);
  assert.equal(linha('TOS COMPRA ATIVO IMOBILIZADO O/ICMS O/IPI', 1551).tipo, 'ativo');
  assert.equal(linha('USO E CONSUMO ', 1556).detalhe, null);
  for (const [d, det] of [['COMBUSTIVEL', 'combustivel'], ['ALIMENTAÇÃO', 'alimentacao'], ['MAQUINARIO', 'maquinario'], ['PEÇA MAQUINARIO', 'maquinario'], ['BENFEITORI', 'benfeitoria'], ['MATERIAL PARA LIMPEZA', 'limpeza'], ['MATERIAL COPA E COZINHA', 'copa'], ['MATERIAL ESCRITORIO', 'escritorio'], ['FERRAMENTA', 'ferramenta'], ['PEÇAS MANUTENÇÃO FERRAMENTA', 'ferramenta'], ['PEÇAS MANUTENÇÃO FROTA', 'frota'], ['EPI', 'epi'], ['ADMINISTRATIVO', 'administrativo']]) {
    assert.deepEqual([linha(`USO E CONSUMO - ${d}`, '').tipo, linha(`USO E CONSUMO - ${d}`, '').detalhe], ['uso_consumo', det], d);
  }
});
t('o CFOP de remessa manda, mesmo com outra descrição', () => {
  for (const d of ['RECEBIMENTO DE VEÍCULO REMESSA DE INDUSTRIALIZAÇÃO', 'ENTRADA INDUSTRIALIZAÇÃO COM ESTOQUE', 'INDUSTRIALIZAÇÃO']) assert.deepEqual(linha(d, 1901), { tipo: 'remessa_cliente', detalhe: null, duvida: '' }, d);
});
t('descrição e CFOP que discordam, ou dois CFOPs, ficam para a pessoa', () => {
  const a = linha('REVENDA', 1556); assert.equal(a.tipo, 'revenda'); assert.match(a.duvida, /mas o CFOP é 1556/);
  const b = linha('INDUSTRIALIZAÇÃO', '1556 / 1101'); assert.equal(b.tipo, 'industrializacao'); assert.match(b.duvida, /dois CFOPs/);
  assert.equal(linha('USO E CONSUMO - BENFEITORIA', '1556 / 1556').duvida, '', 'o mesmo CFOP duas vezes não é dúvida');
});
t('não lançada, cancelada ou em branco não têm tipo', () => {
  for (const d of ['NÃO LANÇADA NO FOCCO', 'NOTA CANCELADA', '']) assert.equal(linha(d, '').tipo, null, d);
  for (const d of ['NÃO LANÇADA NO FOCCO', 'NOTA CANCELADA']) assert.equal(linha(d, 1556).tipo, null, `${d} com CFOP`);
});
t('só o CFOP também basta', () => {
  assert.equal(linha('', 2101).tipo, 'industrializacao');
  assert.deepEqual([linha('', 1653).tipo, linha('', 1653).detalhe], ['uso_consumo', 'combustivel']);
});

const L = (n, desc = 'REVENDA', cfop = 2102) => ({ 'TIPO NF': 1, CFOP: cfop, 'DESCRIÇÃO TIPO NF': desc, ChaveAcesso: chave(n), NumeroDocumento: n, NomeEmitente: ' FORNECEDOR ' });
t('a planilha: lê pelas colunas, ignora repetida e linha sem chave', () => {
  const r = T.lerPlanilhaDeTipos([L(1), L(1, 'IMOBILIZADO'), { ...L(2), ChaveAcesso: '' }, L(3, 'INDUSTRIALIZAÇÃO', 2101)]);
  assert.equal(r.erro, '');
  assert.deepEqual(r.linhas.map(x => [x.chave, x.tipo, x.cfop, x.numero, x.emitente]), [[chave(1), 'revenda', '2102', '1', 'FORNECEDOR'], [chave(3), 'industrializacao', '2101', '3', 'FORNECEDOR']]);
});
t('planilha de outra coisa, vazia ou sem chave é recusada', () => {
  assert.match(T.lerPlanilhaDeTipos([{ Nome: 'x' }]).erro, /não é a planilha/);
  assert.match(T.lerPlanilhaDeTipos([{ ChaveAcesso: chave(1), CFOP: 1101 }]).erro, /não é a planilha/, 'a planilha do SAT sem a classificação');
  assert.match(T.lerPlanilhaDeTipos([]).erro, /vazia/);
  assert.match(T.lerPlanilhaDeTipos([{ ...L(1), ChaveAcesso: '12' }]).erro, /44 dígitos/);
});
t('o plano da importação nunca mexe no que já está classificado', () => {
  const linhas = T.lerPlanilhaDeTipos([L(1), L(2), L(3), L(4, 'NÃO LANÇADA', ''), L(5, 'REVENDA', 1556), L(6)]).linhas;
  const plano = T.planoDaImportacao(linhas, new Set([1, 2, 3, 4, 5].map(chave)), new Set([chave(2)]), new Map([[chave(3), cl(3, 'ativo')]]));
  assert.deepEqual(plano.map(p => p.situacao), ['pronta', 'cancelada', 'ja_classificada', 'sem_tipo', 'conferir', 'fora']);
});

console.log(`${ok} conferências passaram.`);
