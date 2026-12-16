// Devolução da OP com categoria (Onda 2 do Almoxarifado, item 2.5, 15/12/2026): categoria, texto, "Devolvida N×", OP mista, quem é avisado e o relatório por veículo. Sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_devolucao_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const D = await import(pathToFileURL(process.env.MODULO_DEVOLUCAO || (RAIZ + '/Devolucao.ts')).href);   // MODULO_DEVOLUCAO: a cópia com defeito que o plantador confere
const R = await import(pathToFileURL(RAIZ + '/RadioSemVeiculo.ts').href);

let certas = 0;
const confere = (nome, fn) => { try { fn(); certas++; console.log('  ok', nome); } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

confere('as oito categorias do plano, sem repetir', () => {
  assert.deepEqual(D.CATEGORIAS_DE_DEVOLUCAO.map((c) => c.id), ['quantidade', 'item_faltando', 'item_a_mais', 'chicote', 'regra_veiculo', 'venda', 'radio_telecom', 'outro']);
  assert.ok(D.categoriaValida('chicote') && !D.categoriaValida('inventada') && !D.categoriaValida(null));
  assert.equal(D.rotuloDaCategoria('regra_veiculo'), 'Regra do veículo (estrutura)'); assert.equal(D.rotuloDaCategoria(null), 'Sem categoria');
});
confere('a categoria é exigida na devolução ao PCP e ao Comercial, não na volta ao Almoxarifado', () => {
  assert.ok(D.pedeCategoria('Almoxarifado', 'pcp') && D.pedeCategoria('Telecom', 'pcp') && D.pedeCategoria('Telecom', 'comercial') && D.pedeCategoria('PCP', 'comercial'));
  assert.ok(!D.pedeCategoria('PCP', 'almox') && !D.pedeCategoria('Almoxarifado', 'almox'));
});
confere('o PCP devolve ao Comercial com a lista própria dele (4.3, D8)', () => {
  const ids = D.categoriasDaDevolucao('Em Espera PCP', false, 'PCP', 'comercial').map((c) => c.id);
  assert.deepEqual(ids, ['venda_errada', 'falta_veiculo', 'falta_prazo', 'outro']);
  assert.equal(D.categoriasDaDevolucao('Em Espera PCP', false, 'Telecom', 'comercial'), D.CATEGORIAS_DE_DEVOLUCAO);   // o Telecom segue com a lista de antes
  assert.equal(D.categoriasDaDevolucao('Em Espera PCP', false, 'PCP', 'almox'), D.CATEGORIAS_DE_DEVOLUCAO);
  assert.equal(D.erroDaDevolucao({ setorOrigem: 'PCP', destino: 'comercial', categoria: 'falta_veiculo', motivo: 'sem carro' }), '');
  assert.match(D.erroDaDevolucao({ setorOrigem: 'PCP', destino: 'comercial', categoria: 'chicote', motivo: 'x y z' }), /categoria/);   // categoria da lista do PCP não vale aqui
  assert.match(D.erroDaDevolucao({ setorOrigem: 'PCP', destino: 'comercial', categoria: null, motivo: 'x' }), /categoria/);
  assert.match(D.erroDaDevolucao({ setorOrigem: 'PCP', destino: 'comercial', categoria: 'outro', motivo: 'ab' }), /Outro/);
  assert.equal(D.textoDaDevolucao('falta_prazo', 'sem data do carro'), '[Falta prazo ou previsão do carro] sem data do carro');
  assert.equal(D.rotuloDaCategoria('venda_errada'), 'Dado errado na venda');
  assert.equal(D.TODAS_AS_CATEGORIAS.filter((c) => c.id === 'outro').length, 1);
});
confere('erro da devolução: categoria, motivo e o "Outro" explicado', () => {
  assert.match(D.erroDaDevolucao({ setorOrigem: 'Almoxarifado', destino: 'pcp', categoria: null, motivo: 'x' }), /categoria/);
  assert.match(D.erroDaDevolucao({ setorOrigem: 'Almoxarifado', destino: 'pcp', categoria: 'chicote', motivo: '   ' }), /motivo/);
  assert.match(D.erroDaDevolucao({ setorOrigem: 'Almoxarifado', destino: 'pcp', categoria: 'outro', motivo: 'ab' }), /Outro/);
  assert.equal(D.erroDaDevolucao({ setorOrigem: 'Almoxarifado', destino: 'pcp', categoria: 'outro', motivo: 'sobrou peça' }), '');
  assert.equal(D.erroDaDevolucao({ setorOrigem: 'PCP', destino: 'almox', categoria: null, motivo: 'serial trocado' }), '');
  assert.match(D.erroDaDevolucao({ setorOrigem: 'PCP', destino: 'almox', categoria: null, motivo: '' }), /motivo/);
});
confere('o texto leva a categoria na frente', () => {
  assert.equal(D.textoDaDevolucao('item_faltando', '  falta o parafuso 305 '), '[Item faltando na lista] falta o parafuso 305');
  assert.equal(D.textoDaDevolucao(null, 'serial trocado'), 'serial trocado');
  assert.equal(D.textoDaDevolucao('inventada', 'x'), 'x');
});
confere('"Devolvida N×": conta só as do PCP e guarda a mais recente', () => {
  const m = D.resumoPorOp([
    { opl_id: 'a', destino: 'pcp', categoria: 'chicote', motivo: 'velho', criado_em: '2026-12-01T10:00:00Z' },
    { opl_id: 'a', destino: 'pcp', categoria: 'quantidade', motivo: 'novo', criado_em: '2026-12-10T10:00:00Z', origem: 'Almoxarifado' },
    { opl_id: 'a', destino: 'comercial', categoria: 'venda', motivo: 'não conta', criado_em: '2026-12-12T10:00:00Z' },
    { opl_id: 'b', destino: 'pcp', categoria: null, motivo: 'sem destino marcado conta', criado_em: '2026-12-05T10:00:00Z' },
  ]);
  assert.equal(m.get('a').n, 2); assert.equal(m.get('a').ultima.motivo, 'novo'); assert.equal(m.get('b').n, 1); assert.equal(m.size, 2);
  assert.equal(D.seloDaDevolucao(m.get('a')), 'Devolvida 2×'); assert.equal(D.seloDaDevolucao(undefined), '');
  assert.equal(D.frasePcpVe(m.get('a')), 'Quantidade errada: novo (Almoxarifado)');
});
confere('OP mista: lista o que será descartado (só parte concluída)', () => {
  assert.deepEqual(D.partesQueSeraoDescartadas({ kit: { Telecom: { concluida_em: '2026-12-10' }, Almoxarifado: {} }, instalacao: { Telecom: { concluida_em: '2026-12-11' } } }),
    ['a separação do kit do Telecom', 'a instalação do Telecom']);
  assert.deepEqual(D.partesQueSeraoDescartadas(null), []); assert.deepEqual(D.partesQueSeraoDescartadas({ kit: {} }), []);
});
confere('quem o PCP avisa: responsáveis do perfil e quem tem a aba (fora Admin, conta de teste e quem devolve)', () => {
  const usuarios = [
    { id: 'u1', nome: 'RESP PCP', perfil: 'Admin', ativo: true },
    { id: 'u2', nome: 'COM ABA', perfil: 'Gerente', ativo: true, abas_permitidas: ['pcp', 'crm'] },
    { id: 'u3', nome: 'ADMIN COM ABA', perfil: 'Admin', ativo: true, abas_permitidas: ['pcp'] },
    { id: 'u4', nome: 'INATIVO', perfil: 'Gerente', ativo: false, abas_permitidas: ['pcp'] },
    { id: 'u5', nome: 'ZZTESTE (conta de teste)', perfil: 'Gerente', ativo: true, abas_permitidas: ['pcp'] },
    { id: 'u6', nome: 'QUEM DEVOLVE', perfil: 'Almoxarifado', ativo: true, abas_permitidas: ['pcp'] },
    { id: 'u7', nome: 'SEM NADA', perfil: 'Compras', ativo: true, abas_permitidas: ['compras'] },
  ];
  const r = D.quemRecebeNoPcp({ usuarios, responsaveis: [{ perfil: 'PCP', usuario_id: 'u1' }, { perfil: 'CQ', usuario_id: 'u7' }], autorId: 'u6' });
  assert.deepEqual(r.map((x) => x.nome), ['RESP PCP', 'COM ABA']);
  assert.deepEqual(D.quemRecebeNoPcp({ usuarios, responsaveis: [{ perfil: 'PCP', usuario_id: 'u1' }], autorId: 'u1' }).map((x) => x.nome), ['COM ABA', 'QUEM DEVOLVE']);
});
confere('o aviso diz a OP, quem devolveu e o motivo com categoria', () => {
  assert.equal(D.textoDoAvisoDeDevolucao({ opl: 'A1.2612', origem: 'Almoxarifado', destino: 'pcp', categoria: 'chicote', motivo: 'chicote 64 errado' }), 'OP A1.2612 devolvida ao PCP pelo Almoxarifado: [Chicote] chicote 64 errado');
  assert.match(D.textoDoAvisoDeDevolucao({ opl: 'A1.2612', origem: 'Telecom', destino: 'comercial', categoria: 'venda', motivo: 'x' }), /ao Comercial pelo Telecom/);
});
confere('relatório por veículo: agrupa, conta por categoria e ordena pelo que mais volta', () => {
  const L = (opl_id, veiculo_id, veiculo, categoria, dia) => ({ opl_id, veiculo_id, veiculo, categoria, motivo: 'm', criado_em: `2026-12-${dia}T10:00:00Z` });
  const g = D.agruparPorVeiculo([
    L('a', 'v1', 'RANGER', 'chicote', '01'), L('a', 'v1', 'RANGER', 'chicote', '02'), L('b', 'v1', 'RANGER', 'quantidade', '03'), L('c', 'v1', null, null, '04'),
    L('d', null, 'Strada', 'venda', '05'), L('e', null, 'STRADA', 'venda', '06'), L('f', null, null, 'outro', '07'),
  ]);
  assert.deepEqual(g.map((x) => [x.veiculo, x.total, x.ops]), [['RANGER', 4, 3], ['Strada', 2, 2], ['Sem veículo do catálogo', 1, 1]]);
  assert.deepEqual(g[0].porCategoria, { chicote: 2, quantidade: 1 }); assert.equal(g[0].semCategoria, 1);
  assert.equal(g[0].ultimas[0].criado_em, '2026-12-04T10:00:00Z'); assert.equal(g[0].ultimas.length, 4);
  assert.deepEqual(D.agruparPorVeiculo([]), []);
});
confere('devolução de antes da categoria, lida do histórico da OP', () => {
  const l = D.devolucaoDoHistorico({ opl_id: 'a', numero_opl: 'A1.2612', evento: 'Devolvida ao PCP para rever a BOM. Motivo: faltou o item 12', data_hora: '2026-11-20T10:00:00Z', usuario_nome: 'Fulano', setor: 'Almoxarifado' });
  assert.deepEqual([l.opl, l.destino, l.categoria, l.motivo, l.origem], ['A1.2612', 'pcp', null, 'faltou o item 12', 'Almoxarifado']);
  assert.equal(D.devolucaoDoHistorico({ opl_id: 'a', evento: 'Devolvida ao Almoxarifado para refazer o kiting. Motivo: x', data_hora: 'x' }), null);
  assert.equal(D.devolucaoDoHistorico({ opl_id: 'a', evento: 'Devolvida ao PCP para rever a BOM. Motivo:   ', data_hora: 'x' }), null);
});

confere('une as registradas às do histórico sem contar a mesma devolução duas vezes', () => {
  const reg = [{ opl_id: 'a', destino: 'pcp', categoria: 'chicote', motivo: 'novo', criado_em: '2026-12-15T12:00:05Z' }];
  const hist = [
    { opl_id: 'a', destino: 'pcp', categoria: null, motivo: '[Chicote] novo', criado_em: '2026-12-15T12:00:01Z' },   // a mesma, 4 s antes
    { opl_id: 'a', destino: 'pcp', categoria: null, motivo: 'de outro dia', criado_em: '2026-12-01T09:00:00Z' },
    { opl_id: 'b', destino: 'pcp', categoria: null, motivo: 'outra OP no mesmo instante', criado_em: '2026-12-15T12:00:05Z' },
    { opl_id: 'a', destino: 'pcp', categoria: null, motivo: 'uma hora depois', criado_em: '2026-12-15T13:00:05Z' },   // a mesma OP devolvida outra vez: é outra devolução
  ];
  const r = D.juntarDevolucoes(reg, hist);
  assert.deepEqual(r.map((x) => x.motivo), ['uma hora depois', 'novo', 'outra OP no mesmo instante', 'de outro dia']);
  assert.deepEqual(D.juntarDevolucoes([], hist).length, 4); assert.deepEqual(D.juntarDevolucoes([], []), []);
  assert.equal(D.juntarDevolucoes(reg, [{ opl_id: 'a', destino: 'pcp', categoria: null, motivo: 'sem data', criado_em: 'x' }]).length, 2);
});

confere('o reenvio do Comercial: Fiscal volta ao Fiscal, Telecom (OP direta) volta ao Telecom, o resto ao PCP', () => {
  assert.deepEqual(D.destinoDoReenvio('Fiscal', false), { setor: 'Fiscal', para: 'o Fiscal', status: 'Aguarda Emissao NF' });
  assert.deepEqual(D.destinoDoReenvio('Fiscal', true), { setor: 'Fiscal', para: 'o Fiscal', status: 'Aguarda Emissao NF' });
  assert.deepEqual(D.destinoDoReenvio('Telecom', true), { setor: 'Telecom', para: 'o Telecom', status: 'Aguardando Almox' });
  assert.deepEqual(D.destinoDoReenvio('Telecom', false), { setor: 'PCP', para: 'o PCP', status: 'Em Espera PCP' });   // o Comercial escolheu um veículo: já não é direta
  assert.deepEqual(D.destinoDoReenvio('PCP', false), { setor: 'PCP', para: 'o PCP', status: 'Em Espera PCP' });
  assert.deepEqual(D.destinoDoReenvio(undefined, true), { setor: 'PCP', para: 'o PCP', status: 'Em Espera PCP' });     // sem registro de quem devolveu: PCP, como sempre
});

confere('a OP que nasceu direto no Telecom: Rádio, sem veículo e sem data de chegada ao PCP', () => {
  const direta = { tipo_projeto: 'Radio', veiculo_id: null, fluxo_entrega: 'envio_material', data_chegada_pcp: null };
  assert.equal(R.nasceuDiretoNoTelecom(direta), true);
  assert.equal(R.nasceuDiretoNoTelecom({ ...direta, fluxo_entrega: 'adaptacao_matriz' }), true);
  assert.equal(R.nasceuDiretoNoTelecom({ ...direta, data_chegada_pcp: '2026-12-01T10:00:00Z' }), false);   // já passou pelo PCP
  assert.equal(R.nasceuDiretoNoTelecom({ ...direta, veiculo_id: 'v1' }), false);                           // o Comercial escolheu um veículo
  assert.equal(R.nasceuDiretoNoTelecom({ ...direta, tipo_projeto: 'Adaptação' }), false);
  assert.equal(R.nasceuDiretoNoTelecom(null), false);
});

console.log(`\n${certas} conferências certas, 0 falha(s)`);
