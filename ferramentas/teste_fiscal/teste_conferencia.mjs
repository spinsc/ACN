// Prova as regras puras da conferência "nota de entrada × pedido de compra" (src/ComprasConferencia.ts, E7), sem abrir o sistema e sem banco. Só pedidos e notas INVENTADOS.
// Rode da raiz: node ferramentas/teste_fiscal/teste_conferencia.mjs
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const C = await import(pathToFileURL(RAIZ + '/ComprasConferencia.ts').href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

let seq = 0;
const nota = (o = {}) => ({ chave: 'K' + (++seq), numero: 1000 + seq, serie: 1, emissao_dia: '2026-11-10', emitente_nome: 'FORNECEDOR TESTE', empresa: 'ACN', origem: 'automatica', ligada_em: '2026-12-01T10:00:00Z', ligada_por: null, cancelada: false, compartilhada: false, valor_nf: 100, ...o });
const bruta = (o = {}) => ({
  pedido_id: 'P' + (++seq), numero_pedido: 'PC-0000' + seq, numero_oc: 'OC-2026-000' + seq, status_compra: 'Recebido', empresa: 'ACN', descricao: 'CHAPA DE ACO', cotacao_id: 'C' + seq, fornecedor: 'FORNECEDOR TESTE',
  fornecedor_cadastro_id: 'F1', tem_cadastro: true, nf_digitada: '1234', nf_numero: 1234, data_recebimento: '2026-12-02', situacao_entrega: 'recebida', situacao: 'dentro', diferenca_pct: 0, tolerancia_pct: 2,
  valor_pedido: 100, valor_nota: 100, qtd_itens: 1, qtd_esperada: 10, qtd_nota: 10, qtd_situacao: 'igual', empresa_diferente: false, notas: [nota()], ...o,
});
const linha = (o = {}) => C.lerLinha(bruta(o));

// ── O número que a Logística digita (a mesma conta do banco) ──
t('"000.086.313" vira 86313', () => assert.equal(C.numeroDaNfDigitada('000.086.313'), 86313));
t('"219.745 serie 4" vira 219745: a série fica de fora', () => assert.equal(C.numeroDaNfDigitada('219.745 serie 4'), 219745));
t('"229 série 1" (com acento) vira 229', () => assert.equal(C.numeroDaNfDigitada('229 série 1'), 229));
t('"000.005.302 serie 01" vira 5302', () => assert.equal(C.numeroDaNfDigitada('000.005.302 serie 01'), 5302));
t('"NF 15311" vira 15311', () => assert.equal(C.numeroDaNfDigitada('NF 15311'), 15311));
t('com várias notas vale a primeira ("12 / 34")', () => assert.equal(C.numeroDaNfDigitada('12 / 34'), 12));
t('zeros não são número', () => { for (const z of ['0000', '000', '0000 / 00000']) assert.equal(C.numeroDaNfDigitada(z), null, z); });
t('vazio, espaços, nulo e texto sem número dão nulo', () => { for (const v of [null, undefined, '', '  ', 'sem nota']) assert.equal(C.numeroDaNfDigitada(v), null); });
t('mais de 9 dígitos não é número de nota', () => assert.equal(C.numeroDaNfDigitada('1234567890123'), null));
t('9 dígitos ainda é', () => assert.equal(C.numeroDaNfDigitada('123456789'), 123456789));
t('"1234 / 5678" só toma a primeira, mas "1234/5678" (sem espaços) junta os dígitos como o banco', () => { assert.equal(C.numeroDaNfDigitada('1234 / 5678'), 1234); assert.equal(C.numeroDaNfDigitada('1234/5678'), 12345678); });

// ── Ler a resposta do banco ──
t('uma linha boa é lida inteira', () => {
  const l = linha({ situacao: 'fora', diferenca_pct: '-9.41', notas: [nota({ valor_nf: '2503.97' })] });
  assert.equal(l.situacao, 'fora'); assert.equal(l.diferenca_pct, -9.41); assert.equal(l.notas[0].valor_nf, 2503.97); assert.equal(l.tolerancia_pct, 2);
});
t('situação que o sistema não conhece derruba a linha (nunca vira "dentro")', () => assert.equal(C.lerLinha(bruta({ situacao: 'otima' })), null));
t('linha sem o pedido é recusada', () => assert.equal(C.lerLinha(bruta({ pedido_id: undefined })), null));
t('valor ausente vira nulo, não zero (quem não vê valores não recebe o número)', () => { const l = linha({ valor_pedido: null, valor_nota: undefined }); assert.equal(l.valor_pedido, null); assert.equal(l.valor_nota, null); });
t('quantidade de situação desconhecida vira "não conferida"', () => assert.equal(linha({ qtd_situacao: 'talvez' }).qtd_situacao, 'nao_conferida'));
t('nota sem chave é descartada da lista', () => assert.equal(linha({ notas: [nota(), { numero: 5 }] }).notas.length, 1));
t('a conferência inteira é lida', () => {
  const r = C.lerConferencia({ tolerancia_pct: 2, ver_valores: false, linhas: [bruta(), bruta({ situacao: 'sem_nota', notas: [] })] });
  assert.equal(r.erro, ''); assert.equal(r.conferencia.linhas.length, 2); assert.equal(r.conferencia.ver_valores, false); assert.equal(r.conferencia.tolerancia_pct, 2);
});
t('resposta fora do formato é erro: nunca "nenhum pedido"', () => {
  for (const ruim of [null, undefined, [], 'x', {}, { linhas: [] }, { tolerancia_pct: 2 }, { tolerancia_pct: 2, linhas: 'x' }]) { const r = C.lerConferencia(ruim); assert.ok(r.erro, JSON.stringify(ruim)); assert.equal(r.conferencia, null); }
});
t('lista vazia é uma conferência vazia, não erro', () => { const r = C.lerConferencia({ tolerancia_pct: 2, ver_valores: true, linhas: [] }); assert.equal(r.erro, ''); assert.equal(r.conferencia.linhas.length, 0); });
t('uma linha ruim no meio derruba a leitura (não some calada)', () => assert.ok(C.lerConferencia({ tolerancia_pct: 2, linhas: [bruta(), { situacao: 'dentro' }] }).erro));
t('as candidatas são lidas', () => {
  const r = C.lerCandidatas({ entrega: { numero_pedido: 'PC-1', fornecedor: 'F', nf_digitada: null, nf_numero: null, valor_pedido: null }, tolerancia_pct: 2, candidatas: [{ chave: 'A', numero: 15311, pelo_numero: false, prova_do_fornecedor: true, diferenca_pct: -9.41, situacao_se_ligar: 'fora', ja_ligada_em: ['PC-9'] }, { numero: 5 }] });
  assert.equal(r.erro, ''); assert.equal(r.candidatas.candidatas.length, 1); assert.equal(r.candidatas.candidatas[0].situacao_se_ligar, 'fora'); assert.deepEqual(r.candidatas.candidatas[0].ja_ligada_em, ['PC-9']);
});
t('candidatas fora do formato são erro', () => { for (const ruim of [null, {}, { candidatas: [] }, { entrega: {}, candidatas: 'x' }]) assert.ok(C.lerCandidatas(ruim).erro); });

t('a ligação à mão, a nota cancelada, a dividida e a empresa diferente são lidas como vieram', () => {
  const l = linha({ empresa_diferente: true, notas: [nota({ origem: 'manual', cancelada: true, compartilhada: true, ligada_por: 'MATHEUS SPINELLI' })] });
  assert.equal(l.empresa_diferente, true); assert.equal(l.notas[0].origem, 'manual'); assert.equal(l.notas[0].cancelada, true); assert.equal(l.notas[0].compartilhada, true); assert.equal(l.notas[0].ligada_por, 'MATHEUS SPINELLI');
  const n = linha({ notas: [nota()] }); assert.equal(n.empresa_diferente, false); assert.equal(n.notas[0].origem, 'automatica'); assert.equal(n.notas[0].cancelada, false); assert.equal(n.notas[0].compartilhada, false);
});

// ── Textos ──
t('a diferença diz acima, abaixo ou igual', () => {
  assert.equal(C.fraseDaDiferenca({ diferenca_pct: -9.41 }), 'a nota está 9,41% abaixo do pedido');
  assert.equal(C.fraseDaDiferenca({ diferenca_pct: 2.5 }), 'a nota está 2,5% acima do pedido');
  assert.equal(C.fraseDaDiferenca({ diferenca_pct: 0 }), 'o valor da nota é igual ao do pedido');
  assert.equal(C.fraseDaDiferenca({ diferenca_pct: null }), '');
});
t('a porcentagem leva o sinal', () => { assert.equal(C.frasePct(2.5), '+2,5%'); assert.equal(C.frasePct(-9.41), '−9,41%'); assert.equal(C.frasePct(0), '0%'); assert.equal(C.frasePct(null), '—'); });
t('o veredito de cada situação', () => {
  assert.match(C.fraseDoVeredito(linha({ situacao: 'dentro', diferenca_pct: 0.5 })), /Dentro da tolerância de 2%/);
  assert.match(C.fraseDoVeredito(linha({ situacao: 'fora', diferenca_pct: -9.41 })), /Fora da tolerância de 2%: a nota está 9,41% abaixo do pedido/);
  assert.match(C.fraseDoVeredito(linha({ situacao: 'atencao', qtd_situacao: 'diferente', qtd_nota: 99, qtd_esperada: 1 })), /valor confere, mas a nota traz 99 e o pedido espera 1/);
  assert.match(C.fraseDoVeredito(linha({ situacao: 'nota_cancelada' })), /cancelada na Fazenda/);
  assert.match(C.fraseDoVeredito(linha({ situacao: 'nao_conferivel', notas: [nota({ compartilhada: true })] })), /ligada também a outro/);
  assert.match(C.fraseDoVeredito(linha({ situacao: 'nao_conferivel', notas: [nota()] })), /Falta o valor/);
  assert.match(C.fraseDoVeredito(linha({ situacao: 'sem_nota', notas: [], nf_digitada: '88005 serie 1' })), /digitado "88005 serie 1"/);
  assert.equal(C.fraseDoVeredito(linha({ situacao: 'sem_nota', notas: [], nf_digitada: null })), 'Nenhuma nota ligada.');
});
t('a quantidade em palavras', () => {
  assert.match(C.fraseDaQuantidade({ qtd_situacao: 'igual', qtd_nota: 15, qtd_esperada: 15 }), /igual \(15\)/);
  assert.match(C.fraseDaQuantidade({ qtd_situacao: 'nao_conferida', qtd_nota: null, qtd_esperada: null }), /não foi conferida/);
});
t('os avisos da ligação em português; aviso desconhecido some', () => {
  assert.equal(C.textoDosAvisos(['empresa_diferente', 'nota_em_outro_pedido', 'fornecedor_nao_confere']).length, 3);
  assert.deepEqual(C.textoDosAvisos(['invento']), []); assert.deepEqual(C.textoDosAvisos(null), []);
});

// ── O que merece olhar, a ordem e o filtro ──
const L = (situacao, o = {}) => linha({ situacao, ...o });
t('"para olhar" é fora, atenção e nota cancelada; sem nota e não conferível não', () => {
  for (const s of ['fora', 'atencao', 'nota_cancelada']) assert.equal(C.precisaDeOlhar({ situacao: s }), true, s);
  for (const s of ['sem_nota', 'dentro', 'nao_conferivel']) assert.equal(C.precisaDeOlhar({ situacao: s }), false, s);
});
t('a ordem: fora primeiro (o mais longe na frente), depois atenção, cancelada, não conferível, sem nota e dentro', () => {
  const lista = [L('dentro'), L('sem_nota'), L('fora', { diferenca_pct: 3 }), L('nao_conferivel'), L('atencao'), L('nota_cancelada'), L('fora', { diferenca_pct: -9.41 })];
  assert.deepEqual(C.ordenarParaOlhar(lista).map(l => l.situacao), ['fora', 'fora', 'atencao', 'nota_cancelada', 'nao_conferivel', 'sem_nota', 'dentro']);
  assert.equal(C.ordenarParaOlhar(lista)[0].diferenca_pct, -9.41);
});
t('na mesma situação vale o recebimento mais novo', () => {
  const a = L('sem_nota', { data_recebimento: '2026-11-01', numero_pedido: 'PC-00001' }), b = L('sem_nota', { data_recebimento: '2026-12-01', numero_pedido: 'PC-00002' });
  assert.equal(C.ordenarParaOlhar([a, b])[0], b);
});
t('ordenar não muda a lista de entrada', () => { const lista = [L('dentro'), L('fora')]; C.ordenarParaOlhar(lista); assert.equal(lista[0].situacao, 'dentro'); });
t('o filtro de partida mostra só o que pede olhar', () => {
  const lista = [L('dentro'), L('fora'), L('sem_nota'), L('atencao')];
  assert.deepEqual(C.filtrarLinhas(lista, C.FILTRO_DE_PARTIDA).map(l => l.situacao).sort(), ['atencao', 'fora']);
});
t('"todas" e uma situação só', () => {
  const lista = [L('dentro'), L('fora'), L('sem_nota')];
  assert.equal(C.filtrarLinhas(lista, { ...C.FILTRO_DE_PARTIDA, situacao: 'todas' }).length, 3);
  assert.deepEqual(C.filtrarLinhas(lista, { ...C.FILTRO_DE_PARTIDA, situacao: 'sem_nota' }).map(l => l.situacao), ['sem_nota']);
});
t('o filtro por comprado ou recebido', () => {
  const lista = [L('fora', { status_compra: 'Comprado' }), L('fora', { status_compra: 'Recebido' })];
  assert.equal(C.filtrarLinhas(lista, { situacao: 'todas', momento: 'Comprado', busca: '' }).length, 1);
  assert.equal(C.filtrarLinhas(lista, { situacao: 'todas', momento: 'todos', busca: '' }).length, 2);
});
t('a busca acha pelo pedido, pela OC, pelo fornecedor, pela NF digitada e pelo número da nota — sem acento nem maiúscula', () => {
  const l = L('fora', { numero_pedido: 'PC-00123', numero_oc: 'OC-2026-0099', fornecedor: 'METALÚRGICA SÃO JOÃO', nf_digitada: '88005', notas: [nota({ numero: 7320 })] });
  const f = (busca) => C.filtrarLinhas([l], { situacao: 'todas', momento: 'todos', busca }).length;
  assert.equal(f('00123'), 1); assert.equal(f('oc-2026-0099'), 1); assert.equal(f('metalurgica sao joao'), 1); assert.equal(f('88005'), 1); assert.equal(f('7320'), 1); assert.equal(f('inexistente'), 0);
  assert.equal(f('metalurgica 7320'), 1, 'várias palavras valem juntas');
  assert.equal(f('metalurgica zzzz'), 0);
});
t('o resumo conta por situação e soma o que pede olhar', () => {
  const r = C.resumoDaConferencia([L('fora'), L('fora'), L('atencao'), L('nota_cancelada'), L('dentro'), L('sem_nota'), L('nao_conferivel')]);
  assert.equal(r.total, 7); assert.equal(r.olhar, 4); assert.equal(r.porSituacao.fora, 2); assert.equal(r.porSituacao.dentro, 1);
});
t('a chave da linha separa os fornecedores do mesmo pedido', () => assert.notEqual(C.chaveDaLinha({ pedido_id: 'P', cotacao_id: 'A' }), C.chaveDaLinha({ pedido_id: 'P', cotacao_id: 'B' })));

// ── A tolerância ──
t('a tolerância digitada aceita vírgula e ponto', () => { assert.equal(C.lerTolerancia('2'), 2); assert.equal(C.lerTolerancia('2,5'), 2.5); assert.equal(C.lerTolerancia('2.5'), 2.5); assert.equal(C.lerTolerancia(' 3 '), 3); });
t('o que não é número não vale', () => { for (const v of ['', 'abc', '-1', '2,5,1', '2%', null]) assert.equal(C.lerTolerancia(v), null, String(v)); });
t('duas casas no máximo', () => assert.equal(C.lerTolerancia('2,555'), 2.56));
t('a mesma conta do banco: de 0 a 50, diferente da de agora e motivo de 5 letras', () => {
  assert.equal(C.erroDaTolerancia('3', 'o Financeiro aceita', 2), '');
  assert.match(C.erroDaTolerancia('51', 'motivo bom', 2), /entre 0 e 50/);
  assert.equal(C.erroDaTolerancia('0', 'motivo bom', 2), '', 'zero vale');
  assert.equal(C.erroDaTolerancia('50', 'motivo bom', 2), '', 'cinquenta vale');
  assert.match(C.erroDaTolerancia('2', 'motivo bom', 2), /já é a tolerância/);
  assert.match(C.erroDaTolerancia('2,00', 'motivo bom', 2), /já é a tolerância/);
  assert.match(C.erroDaTolerancia('3', 'ok', 2), /motivo/);
  assert.match(C.erroDaTolerancia('3', '     ', 2), /motivo/);
  assert.match(C.erroDaTolerancia('abc', 'motivo bom', 2), /em por cento/);
});

// ── Erros do banco e o aviso do recebimento ──
t('os códigos que pedem ler de novo', () => {
  for (const c of ['CN010', 'CN011', 'CN012', 'CN021', 'CN030']) assert.equal(C.traduzirErroDaConferencia(c, 'texto').reler, true, c);
  for (const c of ['CN020', 'CN031', 'CT001', '42501', null]) assert.equal(C.traduzirErroDaConferencia(c, 'texto').reler, false, String(c));
  assert.equal(C.traduzirErroDaConferencia('CN020', 'Esta nota não vale.').texto, 'Esta nota não vale.');
  assert.ok(C.traduzirErroDaConferencia(null, '').texto);
});
t('o aviso do recebimento só aparece quando algo pede atenção', () => {
  assert.match(C.avisoDoRecebimento({ situacao: 'fora', diferenca_pct: -9.41, tolerancia_pct: 2, numero: 15311 }), /A nota 15311 foi ligada ao pedido, mas o valor dela está fora da tolerância \(tolerância de 2%\): a nota está 9,41% abaixo do pedido\. O recebimento foi registrado normalmente/);
  assert.match(C.avisoDoRecebimento({ situacao: 'atencao', diferenca_pct: 0, tolerancia_pct: 2, numero: 5 }), /quantidade da nota não é a do pedido/);
  for (const s of ['dentro', 'sem_nota', 'nao_conferivel', 'nota_cancelada']) assert.equal(C.avisoDoRecebimento({ situacao: s, diferenca_pct: 0, tolerancia_pct: 2, numero: 1 }), '', s);
  assert.equal(C.avisoDoRecebimento(null), ''); assert.equal(C.avisoDoRecebimento({ situacao: null, diferenca_pct: null, tolerancia_pct: null, numero: null }), '');
});

console.log(ok + ' conferências das regras da conferência nota × pedido' + (process.exitCode ? ' — COM FALHAS' : ' — tudo certo'));
