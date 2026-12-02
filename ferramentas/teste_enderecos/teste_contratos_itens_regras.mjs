// Prova as regras puras dos itens, do saldo e dos empenhos das atas e contratos das licitações (src/ContratosItens.ts, L3a, 30/11/2026) sem abrir o sistema nem o banco.
// Rodar: node teste_contratos_itens_regras.mjs   (o Node lê o .ts direto; `resolver_ts.mjs` só ensina a achar os vizinhos sem a extensão; não precisa de build)
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
// MODULO_CONTRATOS_ITENS: um caminho de arquivo .ts no lugar do código de verdade; é como `plantar_defeitos_contratos_itens.mjs` prova que este teste pega cada defeito (a cópia com defeito fica fora de src/)
const I = await import(pathToFileURL(process.env.MODULO_CONTRATOS_ITENS || (RAIZ + '/ContratosItens.ts')).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const HOJE = '2026-11-30';   // uma segunda-feira
let contador = 0;
const item = (extra = {}) => ({ id: 'it' + (++contador), instrumento_id: 'I1', ordem: 1, numero: '1', descricao: 'Carreta', unidade: 'un', quantidade_registrada: 10, situacao: 'ativo', observacao: null,
  criado_por_nome: 'X', criado_em: '2026-11-01T10:00:00Z', atualizado_por_nome: 'X', atualizado_em: '2026-11-01T10:00:00Z', ...extra });
const linha = (item_id, quantidade, valor_unitario) => ({ id: 'ln' + (++contador), empenho_id: 'E', item_id, quantidade, ...(valor_unitario !== undefined ? { valor_unitario } : {}) });
const emp = (extra = {}) => ({ id: 'em' + (++contador), instrumento_id: 'I1', numero_ne: '2026NE1', forma: 'gerenciador', orgao: null, data_emissao: null, recebida_em: null, prazo_dias: null, prazo_unidade: null, data_limite: null,
  local_entrega: null, observacao: null, situacao: 'ativo', motivo_cancelamento: null, cancelado_em: null, cancelado_por_nome: null, historico: [],
  criado_por_nome: 'X', criado_em: '2026-11-01T10:00:00Z', atualizado_por_nome: 'X', atualizado_em: '2026-11-01T10:00:00Z', linhas: [], ...extra });

// ── quantidades ──
t('emMilesimos: soma em inteiros (0,1 + 0,2 = 0,3) e arredonda (1,005 → 1005)', () => {
  assert.equal(I.emMilesimos(0.1) + I.emMilesimos(0.2), 300); assert.equal(I.emMilesimos(1.005), 1005); assert.equal(I.emMilesimos(null), 0); assert.equal(I.emMilesimos(undefined), 0); assert.equal(I.deMilesimos(1250), 1.25);
});
t('qtdBR: até 3 casas, vírgula nas casas, ponto no milhar e traço quando não é número', () => {
  assert.equal(I.qtdBR(8), '8'); assert.equal(I.qtdBR(2.5), '2,5'); assert.equal(I.qtdBR(1234.5), '1.234,5'); assert.equal(I.qtdBR(1000), '1.000'); assert.equal(I.qtdBR(0.125), '0,125'); assert.equal(I.qtdBR('7'), '7'); assert.equal(I.qtdBR(0), '0');
  for (const x of [null, undefined, '', NaN, 'abc']) assert.equal(I.qtdBR(x), '—', String(x));
});
t('lerQuantidade: vazio', () => { for (const x of ['', '   ', null, undefined]) assert.deepEqual(I.lerQuantidade(x), { vazio: true }, String(x)); });
t('lerQuantidade: inteiros, vírgula nas casas e ponto de milhar', () => {
  const v = (x) => I.lerQuantidade(x).valor;
  assert.equal(v('8'), 8); assert.equal(v('2,5'), 2.5); assert.equal(v('0,125'), 0.125); assert.equal(v(' 12 '), 12);
  assert.equal(v('1.250'), 1250); assert.equal(v('1.250,5'), 1250.5); assert.equal(v('12.345,678'), 12345.678); assert.equal(v('10.000'), 10000); assert.equal(v('1.000.000'), 1000000);
});
t('lerQuantidade: ponto seguido de 1 a 3 dígitos que não forma milhar é decimal ("2.5", "1.25", "0.125", "0.500")', () => {
  const v = (x) => I.lerQuantidade(x).valor;
  assert.equal(v('2.5'), 2.5); assert.equal(v('1.25'), 1.25); assert.equal(v('0.125'), 0.125); assert.equal(v('0.500'), 0.5); assert.equal(v('0'), 0);
});
t('lerQuantidade: o que não é número (ou não cabe no banco) vira invalido, nunca zero calado', () => {
  for (const x of ['abc', '-3', '1,2345', '1.2345', '1,5,5', '1..5', ',5', '5,', '1.25.5', 'R$ 5', '1e3', '99999999999999', '100000000000']) assert.equal(I.lerQuantidade(x).invalido, true, x);
  assert.equal(I.lerQuantidade('99999999999').valor, 99999999999);
});
t('quantidadeParaGravar: texto canônico com ponto, e nulo se não é um número maior que zero', () => {
  assert.equal(I.quantidadeParaGravar('2,5'), '2.5'); assert.equal(I.quantidadeParaGravar('1.250'), '1250'); assert.equal(I.quantidadeParaGravar('0,001'), '0.001');
  for (const x of ['0', '', 'x', '-1', '0,0']) assert.equal(I.quantidadeParaGravar(x), null, x);
});

// ── o item ──
t('rotuloDoItem: o número do edital; sem ele, a ordem', () => { assert.equal(I.rotuloDoItem({ numero: '3-A', ordem: 9 }), '3-A'); assert.equal(I.rotuloDoItem({ numero: null, ordem: 9 }), '9'); assert.equal(I.rotuloDoItem({ numero: '  ', ordem: 4 }), '4'); });
t('nomeDoItem: corta a descrição de mais de 50 letras e põe reticências', () => {
  assert.equal(I.nomeDoItem({ numero: '1', ordem: 1, descricao: 'Carreta' }), 'Item 1 (Carreta)');
  assert.equal(I.nomeDoItem({ numero: '1', ordem: 1, descricao: 'x'.repeat(60) }), `Item 1 (${'x'.repeat(50)}…)`);
  assert.equal(I.nomeDoItem({ numero: '1', ordem: 1, descricao: 'y'.repeat(50) }), `Item 1 (${'y'.repeat(50)})`);
});
const fItem = (extra = {}) => ({ ...I.FORM_ITEM_VAZIO, descricao: 'Carreta', quantidade: '10', ...extra });
t('erroDoItem: item válido não tem erro', () => assert.equal(I.erroDoItem(fItem()), ''));
t('erroDoItem: sem descrição, sem quantidade, quantidade ilegível, zero e negativa', () => {
  assert.match(I.erroDoItem(fItem({ descricao: '  ' })), /descrição/); assert.match(I.erroDoItem(fItem({ quantidade: '' })), /quantidade registrada/);
  assert.match(I.erroDoItem(fItem({ quantidade: '1,2345' })), /não é um número válido/); assert.match(I.erroDoItem(fItem({ quantidade: '0' })), /maior que zero/); assert.match(I.erroDoItem(fItem({ quantidade: '-2' })), /não é um número válido/);
});
t('erroDoItem: valor unitário negativo ou texto é recusado; zero e vazio, não', () => {
  assert.match(I.erroDoItem(fItem({ valor_unitario: '-1' })), /valor unitário/); assert.match(I.erroDoItem(fItem({ valor_unitario: 'abc' })), /valor unitário/);
  assert.equal(I.erroDoItem(fItem({ valor_unitario: '0' })), ''); assert.equal(I.erroDoItem(fItem({ valor_unitario: '' })), '');
});
t('erroDoItem: a quantidade registrada não desce abaixo do que já foi empenhado (igual vale)', () => {
  assert.match(I.erroDoItem(fItem({ quantidade: '7' }), 8), /já tem 8 un empenhadas/); assert.equal(I.erroDoItem(fItem({ quantidade: '8' }), 8), ''); assert.notEqual(I.erroDoItem(fItem({ quantidade: '7,999' }), 8), '');
  assert.equal(I.erroDoItem(fItem({ quantidade: '1' }), 0), '');
});
t('payloadDoItem: aparado, unidade padrão e quantidade canônica; o preço só vai a quem vê valores', () => {
  const f = fItem({ numero: ' 3 ', descricao: '  Carreta  ', unidade: '', quantidade: '1.250', valor_unitario: '19990.5', observacao: ' x ' });
  const p = I.payloadDoItem(f, true);
  assert.equal(p.numero, '3'); assert.equal(p.descricao, 'Carreta'); assert.equal(p.unidade, 'un'); assert.equal(p.quantidade_registrada, '1250'); assert.equal(p.valor_unitario, '19990.5'); assert.equal(p.observacao, 'x'); assert.equal(p.situacao, 'ativo');
  assert.equal('id' in p, false); assert.equal('valor_unitario' in I.payloadDoItem(f, false), false);
  const q = I.payloadDoItem(f, true, { id: 'ID1', atualizado_em: '2026-11-30T10:00:00.123456+00:00' });
  assert.equal(q.id, 'ID1'); assert.equal(q.atualizado_em, '2026-11-30T10:00:00.123456+00:00');
});
t('formDoItem: ida e volta (a quantidade vira o texto da tela e volta ao mesmo número)', () => {
  const i = item({ quantidade_registrada: 1250.5, valor_unitario: 12.3456, unidade: 'kg', numero: '2-A' });
  const f = I.formDoItem(i);
  assert.equal(f.quantidade, '1.250,5'); assert.equal(I.lerQuantidade(f.quantidade).valor, 1250.5); assert.equal(f.valor_unitario, '12.3456'); assert.equal(f.numero, '2-A'); assert.equal(I.erroDoItem(f), '');
  assert.equal(I.formDoItem(item({ valor_unitario: null })).valor_unitario, ''); assert.equal(I.formDoItem(item()).valor_unitario, '');
  assert.equal(I.formDoItemMudou(f, I.formDoItem(i)), false); assert.equal(I.formDoItemMudou(f, { ...f, descricao: 'x' }), true);
});
t('ordenarItens: pela ordem e, no empate, pelo número entendendo 2 antes de 10; não muda a lista de origem', () => {
  const l = [item({ id: 'c', ordem: 2, numero: '10' }), item({ id: 'a', ordem: 1, numero: '2' }), item({ id: 'b', ordem: 2, numero: '2' })];
  assert.equal(I.ordenarItens(l).map(x => x.id).join(''), 'abc'); assert.equal(l.map(x => x.id).join(''), 'cab');
});
t('itemCombinaComABusca: sem acento nem maiúscula, todas as palavras, no número, na descrição e na unidade', () => {
  const i = item({ numero: '3-A', descricao: 'Câmera de Vídeo', unidade: 'cx' });
  for (const q of ['camera video', 'CÂMERA', '3-a', 'cx', '', '   ']) assert.equal(I.itemCombinaComABusca(i, q), true, q);
  assert.equal(I.itemCombinaComABusca(i, 'camera radio'), false);
});

// ── colar a lista do edital ──
const colar = (txt, existentes = []) => I.lerLinhasColadas(txt, existentes);
t('colagem: TAB, ponto e vírgula e aspas; a primeira linha de títulos é pulada e a numeração das linhas é a da colagem', () => {
  const r = colar('Item\tDescrição\tUnidade\tQuantidade\tValor\n1\tCarreta reboque\tun\t10\t1.500,00\n2\t"Cabo; 5 m"\tm\t1.250\t');
  assert.equal(r.cabecalho, true); assert.equal(r.linhas.length, 2); assert.deepEqual(r.linhas.map(l => l.erro), ['', '']);
  assert.equal(r.linhas[0].descricao, 'Carreta reboque'); assert.equal(r.linhas[0].valor_unitario, '1.500,00'); assert.equal(r.linhas[1].descricao, 'Cabo; 5 m'); assert.equal(r.linhas[1].quantidade, '1.250'); assert.equal(r.linhas[0].linha, 2);
  const pv = colar('1;Carreta;un;10;99,9\n2;Cabo;m;5;');
  assert.equal(pv.cabecalho, false); assert.equal(pv.linhas.length, 2); assert.equal(pv.linhas[0].descricao, 'Carreta'); assert.equal(pv.linhas[0].valor_unitario, '99,9');
  const com_branco = colar('1\tA\tun\t1\n\n\n2\tB\tun\t2'); assert.deepEqual(com_branco.linhas.map(l => l.linha), [1, 4]);
});
t('colagem: sem linha de títulos, a primeira linha já é um item (e a unidade em branco vira "un")', () => { const r = colar('1\tCarreta\t\t10'); assert.equal(r.cabecalho, false); assert.equal(r.linhas[0].unidade, 'un'); assert.equal(r.linhas[0].erro, ''); });
t('colagem: cada linha diz o que há de errado com ela', () => {
  const e = colar('1\t\tun\t10\n2\tCabo\tm\t\n3\tFio\tm\tabc\n4\tPlaca\tun\t0\n5\tTubo\tm\t5\tzzz\n6\tOk\tun\t3').linhas.map(l => l.erro);
  assert.match(e[0], /Falta a descrição/); assert.match(e[1], /Falta a quantidade/); assert.match(e[2], /não é um número válido/); assert.match(e[3], /maior que zero/); assert.match(e[4], /valor unitário/); assert.equal(e[5], '');
});
t('colagem: o item que já existe (mesmo número e mesma descrição) e a linha repetida são recusados; o mesmo número com outra descrição vale', () => {
  const e = colar('1\tcarreta  reboque\tun\t5\n1\tCarreta guincho\tun\t5\n2\tFio\tm\t3\n2\tFio\tm\t3', [{ numero: '1', descricao: 'Carreta Reboque' }]).linhas.map(l => l.erro);
  assert.match(e[0], /Já existe/); assert.equal(e[1], ''); assert.equal(e[2], ''); assert.match(e[3], /Já existe/);
  assert.notEqual(colar('1\tA\tun\t5\n1\tA\tun\t5').linhas[1].erro, '');
});
t('payloadDaColagem: só as linhas boas, quantidade canônica; o preço só com "Ver valores"', () => {
  const r = colar('1\tCarreta\tun\t1.250\t1.500,50\n2\t\tm\t3\n3\tFio\tm\t2,5\t');
  const p = I.payloadDaColagem(r.linhas, true);
  assert.equal(p.length, 2); assert.equal(p[0].quantidade_registrada, '1250'); assert.equal(p[0].valor_unitario, '1500.5'); assert.equal(p[1].quantidade_registrada, '2.5'); assert.equal('valor_unitario' in p[1], false); assert.equal(p[0].situacao, 'ativo');
  assert.equal('valor_unitario' in I.payloadDaColagem(r.linhas, false)[0], false);
});
t('LIMITE_DE_ITENS_POR_ENVIO é o mesmo teto da função do banco (500)', () => assert.equal(I.LIMITE_DE_ITENS_POR_ENVIO, 500));

// ── puxar os itens da formação de preço (01/12/2026) ──
const ed = (extra = {}) => ({ lote: 'Lote 1', grupo: 'Item 1', qtd: 10, produtos: ['Barra sinalizadora', 'Sirene'], ...extra });
t('numeroDoItemDaFormacao: "Item 3" vale 3 (com zeros, maiúscula, sem espaço e com texto depois); com outro nome vale a posição dentro do lote', () => {
  const n = I.numeroDoItemDaFormacao;
  assert.equal(n('Item 3', 9), '3'); assert.equal(n('item 07', 9), '7'); assert.equal(n('ITEM 10', 9), '10'); assert.equal(n('Item3', 9), '3'); assert.equal(n('  Item 12 - Viatura', 9), '12'); assert.equal(n('Item 0', 9), '0');
  assert.equal(n('Viatura tipo A', 2), '2'); assert.equal(n('Item A', 4), '4'); assert.equal(n('Itemização', 5), '5'); assert.equal(n('', 6), '6');
});
t('descricaoDoItemDaFormacao: o nome do item e, depois do travessão, até 3 produtos; o produto repetido conta uma vez e o branco não conta', () => {
  const d = (extra, varios = false) => I.descricaoDoItemDaFormacao(ed(extra), varios);
  assert.equal(d({}), 'Item 1 — Barra sinalizadora, Sirene');
  assert.equal(d({ produtos: ['Barra', 'Barra', ' Sirene ', ''] }), 'Item 1 — Barra, Sirene');
  assert.equal(d({ produtos: ['A', 'B', 'C'] }), 'Item 1 — A, B, C');
  assert.equal(d({ produtos: ['A', 'B', 'C', 'D', 'E'] }), 'Item 1 — A, B, C…');
  assert.equal(d({ produtos: ['A', 'A', 'B', 'C', 'C'] }), 'Item 1 — A, B, C');
  assert.equal(d({ produtos: [] }), 'Item 1'); assert.equal(d({ produtos: ['', '  '] }), 'Item 1');
});
t('descricaoDoItemDaFormacao: o lote vai na frente só quando a formação tem mais de um; tabulação e quebra de linha viram espaço (a colagem separa colunas por TAB)', () => {
  assert.equal(I.descricaoDoItemDaFormacao(ed({ lote: 'Lote 2', grupo: 'Item 1' }), true), 'Lote 2 › Item 1 — Barra sinalizadora, Sirene');
  assert.equal(I.descricaoDoItemDaFormacao(ed({ lote: 'Lote 2' }), false), 'Item 1 — Barra sinalizadora, Sirene');
  const sujo = I.descricaoDoItemDaFormacao(ed({ grupo: 'Item\t1', produtos: ['Barra\nde LED', 'Sirene\r\n  dupla'] }), false);
  assert.equal(sujo, 'Item 1 — Barra de LED, Sirene dupla'); assert.equal(/[\t\n\r]/.test(sujo), false);
});
t('textoDaColagemDaFormacao: uma linha por item, "Nº · Descrição · Unidade · Quantidade" separados por TAB, na ordem da formação', () => {
  const r = I.textoDaColagemDaFormacao([ed(), ed({ grupo: 'Item 2', qtd: 5, produtos: ['Rádio'] }), ed({ grupo: 'Item 3', qtd: 1250, produtos: [] })]);
  assert.equal(r.total, 3); assert.equal(r.variosLotes, false);
  assert.deepEqual(r.texto.split('\n'), ['1\tItem 1 — Barra sinalizadora, Sirene\tun\t10', '2\tItem 2 — Rádio\tun\t5', '3\tItem 3\tun\t1.250']);
});
t('textoDaColagemDaFormacao: a quantidade sai como a equipe escreve (vírgula nas casas, ponto no milhar) e zero ou negativa vira 1', () => {
  const q = (qtd) => I.textoDaColagemDaFormacao([ed({ qtd })]).texto.split('\t')[3];
  assert.equal(q(2.5), '2,5'); assert.equal(q(1250), '1.250'); assert.equal(q(0.125), '0,125'); assert.equal(q(1), '1'); assert.equal(q(0), '1'); assert.equal(q(-3), '1'); assert.equal(q(NaN), '1');
});
t('textoDaColagemDaFormacao: com itens de nome livre o número é a posição DENTRO do lote (recomeça a cada lote) e o "Item N" manda o próprio número', () => {
  const r = I.textoDaColagemDaFormacao([
    ed({ lote: 'Lote 1', grupo: 'Viatura A' }), ed({ lote: 'Lote 1', grupo: 'Viatura B' }), ed({ lote: 'Lote 2', grupo: 'Viatura C' }), ed({ lote: 'Lote 2', grupo: 'Item 7' }), ed({ lote: 'Lote 2', grupo: 'Viatura D' }),
  ]);
  assert.equal(r.variosLotes, true);
  assert.deepEqual(r.texto.split('\n').map(l => l.split('\t')[0]), ['1', '2', '1', '7', '3']);
  assert.match(r.texto.split('\n')[2], /^1\tLote 2 › Viatura C — /);
});
t('textoDaColagemDaFormacao: uma formação sem itens não dá linha nenhuma', () => { const r = I.textoDaColagemDaFormacao([]); assert.equal(r.texto, ''); assert.equal(r.total, 0); assert.equal(r.variosLotes, false); });
t('as linhas da formação passam limpas pela colagem (sem erro, mesmo número, descrição e quantidade) e puxar de novo as marca como repetidas', () => {
  const r = I.textoDaColagemDaFormacao([ed(), ed({ grupo: 'Item 2', qtd: 1250, produtos: ['Rádio'] }), ed({ lote: 'Lote 2', grupo: 'Item 1', qtd: 2.5 })]);
  const lida = I.lerLinhasColadas(r.texto, []);
  assert.equal(lida.cabecalho, false); assert.deepEqual(lida.linhas.map(l => l.erro), ['', '', '']);
  assert.deepEqual(lida.linhas.map(l => [l.numero, l.unidade, l.quantidade]), [['1', 'un', '10'], ['2', 'un', '1.250'], ['1', 'un', '2,5']]);
  assert.deepEqual(I.payloadDaColagem(lida.linhas, false).map(p => p.quantidade_registrada), ['10', '1250', '2.5']);
  const existentes = lida.linhas.map(l => ({ numero: l.numero, descricao: l.descricao }));
  assert.deepEqual(I.lerLinhasColadas(r.texto, existentes).linhas.map(l => /Já existe/.test(l.erro)), [true, true, true]);
});
t('origemDaFormacao: diz qual formação foi lida (a oficial, a finalizada mais recente ou a mais recente) com o nome e a versão', () => {
  const o = I.origemDaFormacao;
  assert.equal(o({ nome: 'PE 12/2026', versao: 2, vencedora: true, status: 'finalizada' }), 'formação "PE 12/2026" v2 (a oficial desta licitação)');
  assert.equal(o({ nome: 'PE 12/2026', versao: 3, vencedora: false, status: 'finalizada' }), 'formação "PE 12/2026" v3 (nenhuma está marcada como oficial: a finalizada mais recente)');
  assert.equal(o({ nome: ' PE 12/2026 ', versao: 1, vencedora: null, status: 'rascunho' }), 'formação "PE 12/2026" v1 (nenhuma está marcada como oficial nem finalizada: a mais recente)');
  assert.equal(o({ nome: null, versao: null, vencedora: null, status: null }), 'formação "sem nome" v1 (nenhuma está marcada como oficial nem finalizada: a mais recente)');
});

// ── o saldo ──
const IT1 = item({ id: 'i1', ordem: 1, numero: '1', descricao: 'Carreta', quantidade_registrada: 10 });
const IT2 = item({ id: 'i2', ordem: 2, numero: '2', descricao: 'Cabo', unidade: 'm', quantidade_registrada: 1000 });
const IT3 = item({ id: 'i3', ordem: 3, numero: '3', descricao: 'Antigo', quantidade_registrada: 5, situacao: 'retirado' });
const E1 = emp({ id: 'e1', numero_ne: 'NE1', forma: 'gerenciador', linhas: [linha('i1', 4), linha('i2', 250.5)] });
const E2 = emp({ id: 'e2', numero_ne: 'NE2', forma: 'participante', orgao: 'Prefeitura X', linhas: [linha('i1', 2)] });
const E3 = emp({ id: 'e3', numero_ne: 'NE3', forma: 'adesao', orgao: 'Prefeitura de São Paulo', linhas: [linha('i1', 3)] });
const E4 = emp({ id: 'e4', numero_ne: 'NE4', forma: 'adesao', orgao: '  prefeitura de sao paulo ', linhas: [linha('i1', 1)] });
const E5 = emp({ id: 'e5', numero_ne: 'NE5', forma: 'gerenciador', situacao: 'cancelado', linhas: [linha('i1', 9)] });
t('contasDosItens: só empenho ativo gasta o saldo; o cancelado devolve; a adesão tem conta própria e junta o mesmo órgão escrito de jeitos diferentes', () => {
  const c = I.contasDosItens([IT1, IT2, IT3], [E1, E2, E3, E4, E5]);
  assert.equal(c[0].registrada, 10); assert.equal(c[0].empenhada, 6); assert.equal(c[0].saldo, 4); assert.equal(c[0].adesao, 4);
  assert.deepEqual(c[0].adesaoPorOrgao, [{ chave: 'prefeitura de sao paulo', orgao: 'Prefeitura de São Paulo', quantidade: 4 }]);
  assert.equal(c[1].empenhada, 250.5); assert.equal(c[1].saldo, 749.5); assert.equal(c[1].adesao, 0); assert.deepEqual(c[1].adesaoPorOrgao, []);
  assert.equal(c[2].empenhada, 0); assert.equal(c[2].saldo, 5);
});
t('contasDosItens: a quantidade quebrada soma sem erro de ponto flutuante (0,1 + 0,2 = 0,3)', () => {
  const c = I.contasDosItens([item({ id: 'k', quantidade_registrada: 0.3 })], [emp({ linhas: [linha('k', 0.1), linha('k', 0.2)] })]);
  assert.equal(c[0].empenhada, 0.3); assert.equal(c[0].saldo, 0);
});
t('contasDosItens: ignorar um empenho (o que se edita) devolve o saldo dele', () => {
  const c = I.contasDosItens([IT1], [E1, E2], 'e1');
  assert.equal(c[0].empenhada, 2); assert.equal(c[0].saldo, 8); assert.equal(I.contasDosItens([IT1], [E1, E2], null)[0].empenhada, 6);
});
t('contasDosItens: no contrato (empenho sem forma) tudo gasta o saldo', () => { const c = I.contasDosItens([IT1], [emp({ forma: null, linhas: [linha('i1', 7)] })]); assert.equal(c[0].empenhada, 7); assert.equal(c[0].adesao, 0); });
t('contasDosItens: linha de item que não está na lista é ignorada sem derrubar', () => assert.doesNotThrow(() => I.contasDosItens([IT1], [emp({ linhas: [linha('zz', 3)] })])));
t('resumoDoSaldo: só itens da lista; esgotado quando o empenhado alcança o registrado; unidades distintas; só empenhos ativos', () => {
  const es = [emp({ id: 'a', linhas: [linha('i1', 10)] }), emp({ id: 'b', linhas: [linha('i2', 100)] }), emp({ id: 'c', situacao: 'cancelado', linhas: [linha('i2', 900)] })];
  assert.deepEqual(I.resumoDoSaldo(I.contasDosItens([IT1, IT2, IT3], es), es), { itens: 2, esgotados: 1, unidades: 2, registrada: 1010, empenhada: 110, adesao: 0, empenhos: 2 });
  const a = item({ id: 'a1', unidade: 'UN' }), b = item({ id: 'b1', unidade: ' un ' });
  assert.equal(I.resumoDoSaldo(I.contasDosItens([a, b], []), []).unidades, 1);
});
t('textoDoResumoDeSaldo: sem itens, uma unidade (porcentagem) e várias unidades (só a contagem)', () => {
  assert.equal(I.textoDoResumoDeSaldo(null).vazio, true); assert.equal(I.textoDoResumoDeSaldo(undefined).principal, 'Sem itens cadastrados');
  assert.equal(I.textoDoResumoDeSaldo({ itens: 0, esgotados: 0, unidades: 0, registrada: 0, empenhada: 0, adesao: 0, empenhos: 0 }).vazio, true);
  const um = I.textoDoResumoDeSaldo({ itens: 3, esgotados: 1, unidades: 1, registrada: 30, empenhada: 12, adesao: 5, empenhos: 2 });
  assert.equal(um.principal, '40% empenhado'); assert.equal(um.percentual, 40); assert.equal(um.detalhe, '12 de 30 · 2 empenhos · adesões: 5'); assert.equal(um.esgotada, false); assert.equal(um.vazio, false);
  const varias = I.textoDoResumoDeSaldo({ itens: 3, esgotados: 3, unidades: 2, registrada: 1030, empenhada: 1030, adesao: 0, empenhos: 1 });
  assert.equal(varias.principal, '3 itens'); assert.equal(varias.percentual, null); assert.equal(varias.detalhe, '3 esgotados · 1 empenho'); assert.equal(varias.esgotada, true);
  assert.equal(I.textoDoResumoDeSaldo({ itens: 1, esgotados: 0, unidades: 1, registrada: 10, empenhada: 15, adesao: 0, empenhos: 1 }).percentual, 100);
  assert.equal(I.textoDoResumoDeSaldo({ itens: 1, esgotados: 0, unidades: 1, registrada: 0, empenhada: 0, adesao: 0, empenhos: 0 }).percentual, 0);
  assert.equal(I.textoDoResumoDeSaldo({ itens: 1, esgotados: 1, unidades: 2, registrada: 10, empenhada: 10, adesao: 0, empenhos: 1 }).principal, '1 item');
  assert.equal(I.textoDoResumoDeSaldo({ itens: 2, esgotados: 1, unidades: 1, registrada: 10, empenhada: 5, adesao: 0, empenhos: 0 }).detalhe, '5 de 10 · 0 empenhos');
});

// ── o empenho: o formulário ──
const INST_ATA = { tipo: 'ata_srp', prazo_entrega_dias: 30, prazo_entrega_unidade: 'uteis', destino_cidade: 'Palhoça', destino_uf: 'SC', limite_adesao_pct: 50, limite_adesoes_total_x: 2, aceita_adesao: true };
const INST_CONTRATO = { tipo: 'contrato', prazo_entrega_dias: null, prazo_entrega_unidade: null, destino_cidade: null, destino_uf: null, limite_adesao_pct: null, limite_adesoes_total_x: null, aceita_adesao: false };
t('formDoNovoEmpenho: recebemos hoje, prazo e local vêm da ata, e a data limite NUNCA é preenchida sozinha', () => {
  const f = I.formDoNovoEmpenho(INST_ATA, HOJE);
  assert.equal(f.recebida_em, HOJE); assert.equal(f.prazo_dias, '30'); assert.equal(f.prazo_unidade, 'uteis'); assert.equal(f.local_entrega, 'Palhoça/SC'); assert.equal(f.data_limite, ''); assert.equal(f.numero_ne, ''); assert.equal(f.forma, '');
  const c = I.formDoNovoEmpenho(INST_CONTRATO, HOJE);
  assert.equal(c.prazo_dias, ''); assert.equal(c.prazo_unidade, 'corridos'); assert.equal(c.local_entrega, ''); assert.equal(c.data_limite, '');
  assert.equal(I.formDoNovoEmpenho({ ...INST_ATA, destino_cidade: null }, HOJE).local_entrega, 'SC');
  f.quantidades.x = '1'; assert.deepEqual(I.formDoNovoEmpenho(INST_ATA, HOJE).quantidades, {});   // cada formulário tem as suas quantidades
});
t('formDoEmpenho: ida e volta, com as quantidades no texto da tela', () => {
  const e = emp({ id: 'e9', numero_ne: 'NE9', forma: 'participante', orgao: 'Pref X', data_emissao: '2026-11-01', recebida_em: '2026-11-03', prazo_dias: 10, prazo_unidade: 'uteis', data_limite: '2026-11-17', local_entrega: 'Palhoça/SC', observacao: 'obs', linhas: [linha('i1', 1250), linha('i2', 2.5)] });
  const f = I.formDoEmpenho(e);
  assert.deepEqual(f.quantidades, { i1: '1.250', i2: '2,5' }); assert.equal(f.prazo_dias, '10'); assert.equal(f.prazo_unidade, 'uteis'); assert.equal(f.forma, 'participante'); assert.equal(f.data_limite, '2026-11-17');
  assert.equal(I.formDoEmpenhoMudou(f, I.formDoEmpenho(e)), false); assert.equal(I.formDoEmpenhoMudou(f, { ...f, quantidades: { ...f.quantidades, i1: '1' } }), true);
  const sem = I.formDoEmpenho(emp({ forma: null, prazo_dias: null, prazo_unidade: null })); assert.equal(sem.forma, ''); assert.equal(sem.prazo_dias, ''); assert.equal(sem.prazo_unidade, 'corridos');
});
t('somarDiasUteis: pula sábado, domingo e feriado nacional; o próprio dia não conta; zero devolve o dia', () => {
  assert.equal(I.somarDiasUteis('2026-11-30', 0), '2026-11-30');
  assert.equal(I.somarDiasUteis('2026-11-27', 1), '2026-11-30');   // sexta → segunda
  assert.equal(I.somarDiasUteis('2026-11-30', 5), '2026-12-07');   // segunda + 5 úteis = segunda seguinte
  assert.equal(I.somarDiasUteis('2026-12-24', 1), '2026-12-28');   // o Natal (sexta) não conta
  assert.equal(I.somarDiasUteis('2026-11-19', 1), '2026-11-23');   // 20/11 (Consciência Negra) é feriado nacional: quinta → segunda
  assert.equal(I.somarDiasUteis('2027-03-25', 1), '2027-03-29');   // Sexta-feira Santa
  assert.equal(I.somarDiasUteis('2027-02-05', 1), '2027-02-08');   // o Carnaval é ponto facultativo: conta como dia útil
  assert.equal(I.somarDiasUteis('2026-11-28', 1), '2026-11-30');   // de sábado: o domingo não conta
  for (const [d, n] of [['2026-02-30', 1], ['', 1], ['2026-11-30', -1], ['2026-11-30', 1.5], ['2026-11-30', 4000]]) assert.equal(I.somarDiasUteis(d, n), '', `${d} ${n}`);
});
t('dataLimiteSugerida: corridos ou úteis a partir do dia em que recebemos; sem dado, nada', () => {
  assert.equal(I.dataLimiteSugerida('2026-11-30', '30', 'corridos'), '2026-12-30'); assert.equal(I.dataLimiteSugerida('2026-11-30', '5', 'uteis'), '2026-12-07'); assert.equal(I.dataLimiteSugerida('2026-11-30', '0', 'corridos'), '2026-11-30');
  for (const [r, p] of [['', '30'], ['2026-11-30', ''], ['2026-11-30', '1,5'], ['2026-02-30', '5'], ['2026-11-30', 'abc']]) assert.equal(I.dataLimiteSugerida(r, p, 'corridos'), '', `${r} ${p}`);
});

// ── o empenho: as recusas ──
const ctx = (itens, empenhos = [], ignorar = null, tipo = 'ata_srp', jaNoEmpenho = []) => ({ tipo, itens, contasSemEste: I.contasDosItens(itens, empenhos, ignorar), jaNoEmpenho });
const fEmp = (extra = {}) => ({ ...I.FORM_EMPENHO_VAZIO, quantidades: {}, numero_ne: '2026NE100', forma: 'gerenciador', recebida_em: '2026-11-30', ...extra });
const erro = (f, c) => I.erroDoEmpenho(f, c);
t('erroDoEmpenho: empenho válido (ata e contrato) não tem erro', () => {
  assert.equal(erro(fEmp({ quantidades: { i1: '4' } }), ctx([IT1, IT2])), '');
  assert.equal(erro(fEmp({ forma: '', quantidades: { i1: '4' } }), ctx([IT1], [], null, 'contrato')), '');
});
t('erroDoEmpenho: sem número da nota (NE)', () => assert.match(erro(fEmp({ numero_ne: '  ', quantidades: { i1: '1' } }), ctx([IT1])), /número do empenho/));
t('erroDoEmpenho: a ata exige a forma; participante e adesão exigem o órgão', () => {
  assert.match(erro(fEmp({ forma: '', quantidades: { i1: '1' } }), ctx([IT1])), /forma do empenho/);
  assert.match(erro(fEmp({ forma: 'participante', quantidades: { i1: '1' } }), ctx([IT1])), /Diga o órgão participante/);
  assert.match(erro(fEmp({ forma: 'adesao', orgao: '  ', quantidades: { i1: '1' } }), ctx([IT1])), /Diga o órgão que aderiu/);
  assert.equal(erro(fEmp({ forma: 'adesao', orgao: 'Pref X', quantidades: { i1: '1' } }), ctx([IT1])), '');
});
t('erroDoEmpenho: datas que não existem, prazo que não é inteiro e data limite antes do recebimento (o mesmo dia vale)', () => {
  const q = { i1: '1' };
  assert.match(erro(fEmp({ data_emissao: '2026-02-30', quantidades: q }), ctx([IT1])), /A data de emissão não é uma data válida/);
  assert.match(erro(fEmp({ recebida_em: '2026-13-01', quantidades: q }), ctx([IT1])), /O dia em que recebemos o empenho não é uma data válida/);
  assert.match(erro(fEmp({ data_limite: '30/12/2026', quantidades: q }), ctx([IT1])), /A data limite de entrega não é uma data válida/);
  assert.match(erro(fEmp({ prazo_dias: '1,5', quantidades: q }), ctx([IT1])), /número inteiro de dias/);
  assert.match(erro(fEmp({ recebida_em: '2026-11-30', data_limite: '2026-11-29', quantidades: q }), ctx([IT1])), /antes do dia em que recebemos/);
  assert.equal(erro(fEmp({ recebida_em: '2026-11-30', data_limite: '2026-11-30', quantidades: q }), ctx([IT1])), '');
});
t('erroDoEmpenho: quantidade ilegível, zero, e nenhuma linha preenchida (campo só com espaços não conta)', () => {
  assert.match(erro(fEmp({ quantidades: { i1: 'abc' } }), ctx([IT1])), /Item 1 \(Carreta\) não é um número válido/);
  assert.match(erro(fEmp({ quantidades: { i1: '0' } }), ctx([IT1])), /maior que zero/);
  assert.match(erro(fEmp({ quantidades: {} }), ctx([IT1])), /Escolha ao menos um item/);
  assert.match(erro(fEmp({ quantidades: { i1: '   ' } }), ctx([IT1])), /Escolha ao menos um item/);
});
t('erroDoEmpenho: item que o empenho já tinha não sai (cancela-se o empenho)', () => {
  assert.match(erro(fEmp({ quantidades: { i2: '1' } }), ctx([IT1, IT2], [], null, 'ata_srp', ['i1'])), /cancele o empenho/);
  assert.equal(erro(fEmp({ quantidades: { i1: '1', i2: '1' } }), ctx([IT1, IT2], [], null, 'ata_srp', ['i1'])), '');
});
t('erroDoEmpenho: passar do saldo é recusado e a frase diz quanto sobra; pedir exatamente o saldo vale', () => {
  const c = ctx([IT1], [E1, E2]);   // i1: 10 registradas, 6 empenhadas → saldo 4
  assert.equal(erro(fEmp({ quantidades: { i1: '5' } }), c), 'Passou do saldo da ata. Item 1 (Carreta): você pede 5 un e o saldo é 4 un.');
  assert.equal(erro(fEmp({ quantidades: { i1: '4' } }), c), '');
  assert.notEqual(erro(fEmp({ quantidades: { i1: '4,001' } }), c), '');
  assert.match(erro(fEmp({ forma: '', quantidades: { i1: '5' } }), ctx([IT1], [E1, E2], null, 'contrato')), /^Passou do saldo do contrato\./);
});
t('erroDoEmpenho: a adesão não gasta o saldo, então nunca é recusada por ele', () => assert.equal(erro(fEmp({ forma: 'adesao', orgao: 'Pref X', quantidades: { i1: '50' } }), ctx([IT1], [E1, E2])), ''));
t('erroDoEmpenho: ao corrigir, o saldo que o empenho pode pedir é o que sobra SEM ele', () => {
  const es = [E1, E2];   // E1 tem 4 do i1, E2 tem 2 → sem E1 o saldo é 8
  assert.equal(erro(fEmp({ quantidades: { i1: '8' } }), ctx([IT1], es, 'e1', 'ata_srp', ['i1'])), '');
  assert.match(erro(fEmp({ quantidades: { i1: '9' } }), ctx([IT1], es, 'e1', 'ata_srp', ['i1'])), /o saldo é 8 un/);
});
t('estourosDoEmpenho: um por item, e a adesão não estoura', () => {
  const c = ctx([IT1, IT2], [E1]);
  assert.equal(I.estourosDoEmpenho(fEmp({ quantidades: { i1: '7', i2: '800' } }), c).length, 2);
  assert.deepEqual(I.estourosDoEmpenho(fEmp({ forma: 'adesao', orgao: 'x', quantidades: { i1: '700' } }), c), []);
  assert.deepEqual(I.estourosDoEmpenho(fEmp({ quantidades: { i1: 'abc', i2: '0' } }), c), []);
});
t('payloadDoEmpenho: a forma só vale na ata e o órgão só na forma que o pede; quantidades canônicas; o código da ata só no cadastro novo', () => {
  const its = [IT1, IT2];
  const base = fEmp({ forma: 'participante', orgao: '  Pref X ', data_emissao: '2026-11-01', prazo_dias: '10', prazo_unidade: 'uteis', data_limite: '2026-12-15', local_entrega: ' Palhoça/SC ', observacao: ' obs ', quantidades: { i1: '1.250', i2: ' 2,5 ', zz: '9' } });
  const p = I.payloadDoEmpenho(base, { tipo: 'ata_srp', itens: its }, 'INST1');
  assert.equal(p.numero_ne, '2026NE100'); assert.equal(p.forma, 'participante'); assert.equal(p.orgao, 'Pref X'); assert.equal(p.prazo_dias, '10'); assert.equal(p.prazo_unidade, 'uteis'); assert.equal(p.local_entrega, 'Palhoça/SC'); assert.equal(p.observacao, 'obs'); assert.equal(p.instrumento_id, 'INST1');
  assert.deepEqual(p.itens, [{ item_id: 'i1', quantidade: '1250' }, { item_id: 'i2', quantidade: '2.5' }]);
  assert.equal('instrumento_id' in I.payloadDoEmpenho(base, { tipo: 'ata_srp', itens: its }), false);
  assert.equal(I.payloadDoEmpenho({ ...base, forma: 'gerenciador' }, { tipo: 'ata_srp', itens: its }).orgao, '');
  const c = I.payloadDoEmpenho(base, { tipo: 'contrato', itens: its }); assert.equal(c.forma, ''); assert.equal(c.orgao, '');
  assert.equal(I.payloadDoEmpenho({ ...base, prazo_dias: '' }, { tipo: 'ata_srp', itens: its }).prazo_unidade, '');
  assert.equal(I.payloadDoEmpenho({ ...base, forma: 'adesao' }, { tipo: 'ata_srp', itens: its }).orgao, 'Pref X');
});
t('previaDoEmpenho: o saldo de antes, o que se pede e o que sobra; passar do saldo marca "estoura" (menos na adesão)', () => {
  const its = [IT1, IT2];
  const contas = I.contasDosItens(its, [E1]);   // i1: 4 empenhados → saldo 6; i2: 250,5 → saldo 749,5
  const p = I.previaDoEmpenho(fEmp({ quantidades: { i1: '7', i2: '1' } }), its, contas);
  assert.equal(p[0].saldoAntes, 6); assert.equal(p[0].pede, 7); assert.equal(p[0].saldoDepois, -1); assert.equal(p[0].estoura, true); assert.equal(p[1].saldoDepois, 748.5); assert.equal(p[1].estoura, false);
  assert.equal(I.previaDoEmpenho(fEmp({ forma: 'adesao', quantidades: { i1: '7' } }), its, contas)[0].estoura, false);
  const vazio = I.previaDoEmpenho(fEmp({ quantidades: { i1: '' } }), its, contas)[0]; assert.equal(vazio.pede, null); assert.equal(vazio.estoura, false); assert.equal(vazio.invalido, false);
  const inval = I.previaDoEmpenho(fEmp({ quantidades: { i1: 'x' } }), its, contas)[0]; assert.equal(inval.invalido, true); assert.equal(inval.saldoDepois, null); assert.equal(inval.estoura, false);
  const exato = I.previaDoEmpenho(fEmp({ quantidades: { i1: '6' } }), its, contas)[0]; assert.equal(exato.saldoDepois, 0); assert.equal(exato.estoura, false);
});

// ── a adesão (carona) ──
const LIM = { limite_adesao_pct: 50, limite_adesoes_total_x: 2 };
t('contaDaAdesao: só itens com adesão; o limite por órgão é registrada × % e o total é registrada × vezes; passar só avisa', () => {
  const its = [IT1, IT2];
  const es = [emp({ id: 'a1', forma: 'adesao', orgao: 'Órgão A', linhas: [linha('i1', 6)] }), emp({ id: 'a2', forma: 'adesao', orgao: 'Órgão B', linhas: [linha('i1', 5), linha('i2', 100)] }), emp({ id: 'a3', forma: 'adesao', orgao: 'Órgão A', situacao: 'cancelado', linhas: [linha('i2', 999)] })];
  const l = I.contaDaAdesao(LIM, I.contasDosItens(its, es));
  assert.equal(l.length, 2);
  const a = l.find(x => x.item.id === 'i1');
  assert.equal(a.total, 11); assert.equal(a.limiteTotal, 20); assert.equal(a.acimaDoTotal, false);
  assert.deepEqual(a.orgaos.map(o => [o.orgao, o.quantidade, o.limite, o.acima]), [['Órgão A', 6, 5, true], ['Órgão B', 5, 5, false]]);
  const b = l.find(x => x.item.id === 'i2'); assert.equal(b.total, 100); assert.equal(b.limiteTotal, 2000); assert.equal(b.orgaos[0].limite, 500);
  const sem = I.contaDaAdesao({ limite_adesao_pct: null, limite_adesoes_total_x: null }, I.contasDosItens(its, es));
  assert.equal(sem[0].limiteTotal, null); assert.equal(sem[0].acimaDoTotal, false); assert.equal(sem[0].orgaos[0].limite, null); assert.equal(sem[0].orgaos[0].acima, false);
  assert.equal(I.contaDaAdesao({ limite_adesao_pct: 100, limite_adesoes_total_x: 1 }, I.contasDosItens(its, es)).find(x => x.item.id === 'i1').acimaDoTotal, true);
  assert.deepEqual(I.contaDaAdesao(LIM, I.contasDosItens(its, [])), []);
});
t('avisosDeAdesaoDoForm: só na adesão; avisa por órgão e no total, somando o que o órgão já tinha; sem limite não avisa', () => {
  const its = [IT1];
  const es = [emp({ id: 'a1', forma: 'adesao', orgao: 'Órgão A', linhas: [linha('i1', 4)] }), emp({ id: 'a2', forma: 'adesao', orgao: 'Órgão B', linhas: [linha('i1', 14)] })];
  const contas = I.contasDosItens(its, es);
  const f = (extra) => fEmp({ forma: 'adesao', orgao: 'órgão a', quantidades: { i1: '3' }, ...extra });
  const r = I.avisosDeAdesaoDoForm(LIM, f(), its, contas);   // órgão A já tinha 4: 4 + 3 = 7 > 5 (50% de 10); total 4 + 14 + 3 = 21 > 20
  assert.equal(r.length, 2);
  assert.match(r[0], /limite por órgão.*Item 1 \(Carreta\).*soma 7 un para "órgão a".*50% de 10 = 5 un/);
  assert.match(r[1], /limite total.*soma 21 un.*2 vezes 10 = 20 un/);
  assert.equal(I.avisosDeAdesaoDoForm(LIM, f({ quantidades: { i1: '1' } }), its, contas).length, 0);   // 4 + 1 = 5 não passa de 5, e o total é 19
  assert.equal(I.avisosDeAdesaoDoForm(LIM, f({ quantidades: { i1: '2' } }), its, contas).length, 1);   // 4 + 2 = 6 passa do órgão; o total 20 só iguala
  assert.deepEqual(I.avisosDeAdesaoDoForm(LIM, f({ forma: 'participante' }), its, contas), []);
  assert.deepEqual(I.avisosDeAdesaoDoForm({ limite_adesao_pct: null, limite_adesoes_total_x: null }, f({ quantidades: { i1: '99' } }), its, contas), []);
  assert.equal(I.avisosDeAdesaoDoForm(LIM, f({ orgao: 'Órgão Novo', quantidades: { i1: '6' } }), its, contas).length, 2);   // órgão novo: 6 > 5, e o total 24 > 20
});

// ── o dinheiro (só para quem vê valores) ──
t('valorDoEmpenho: quantidade × o preço guardado na linha, em centavos; a linha sem preço conta à parte', () => {
  assert.deepEqual(I.valorDoEmpenho({ linhas: [linha('i1', 3, 10.333), linha('i2', 2, 5), linha('i3', 1, null), linha('i4', 1)] }), { total: 41, semPreco: 2 });
  assert.deepEqual(I.valorDoEmpenho({ linhas: [] }), { total: 0, semPreco: 0 });
});
t('valorRegistrado: só os itens da lista; o item sem preço conta à parte', () => {
  const r = I.valorRegistrado([item({ quantidade_registrada: 10, valor_unitario: 2.5 }), item({ quantidade_registrada: 4, valor_unitario: null }), item({ quantidade_registrada: 8 }), item({ quantidade_registrada: 100, valor_unitario: 9, situacao: 'retirado' })]);
  assert.deepEqual(r, { total: 25, semPreco: 2 });
});

// ── a lista de empenhos ──
t('textoDaEntradaDoEmpenho: registrou, alterou e cancelou, cada um com o que importa', () => {
  const h = (extra) => I.textoDaEntradaDoEmpenho({ em: 'x', por: 'a', ...extra });
  assert.equal(h({ acao: 'criado', itens: ['Item 1: 4'] }), 'registrou o empenho: Item 1: 4'); assert.equal(h({ acao: 'criado' }), 'registrou o empenho');
  assert.equal(h({ acao: 'editado', campos: ['prazo'], itens: ['Item 2'] }), 'alterou: prazo; Item 2'); assert.equal(h({ acao: 'editado' }), 'alterou: dados');
  assert.equal(h({ acao: 'cancelado', motivo: 'NE errada' }), 'cancelou o empenho (NE errada)'); assert.equal(h({ acao: 'cancelado' }), 'cancelou o empenho (sem motivo informado)');
});
t('distanciaDoDia: hoje, amanhã, ontem, em N dias, há N dias; data ruim = vazio', () => {
  assert.equal(I.distanciaDoDia('2026-11-30', HOJE), 'hoje'); assert.equal(I.distanciaDoDia('2026-12-01', HOJE), 'amanhã'); assert.equal(I.distanciaDoDia('2026-11-29', HOJE), 'ontem');
  assert.equal(I.distanciaDoDia('2026-12-12', HOJE), 'em 12 dias'); assert.equal(I.distanciaDoDia('2026-11-20', HOJE), 'há 10 dias'); assert.equal(I.distanciaDoDia(null, HOJE), ''); assert.equal(I.distanciaDoDia('x', HOJE), '');
});
t('empenhoCombinaComABusca: número, órgão, local, observação, origem e itens; sem acento nem maiúscula; todas as palavras', () => {
  const e = emp({ numero_ne: '2026NE000123', forma: 'participante', orgao: 'Prefeitura de São José', local_entrega: 'Palhoça/SC', observacao: 'Entregar na garagem', linhas: [linha('i1', 2)] });
  const its = [IT1, IT2];
  for (const q of ['ne000123', 'sao jose', 'PALHOCA', 'garagem', 'participante', 'carreta', '1 carreta', '', '   ']) assert.equal(I.empenhoCombinaComABusca(e, q, its), true, q);
  for (const q of ['cabo', 'santos', 'ne999', 'carreta cabo']) assert.equal(I.empenhoCombinaComABusca(e, q, its), false, q);
});
t('resumoDasLinhasDoEmpenho: "nº: quantidade unidade", e o que passa do limite vira +N', () => {
  const its = [IT1, IT2, item({ id: 'i4', numero: '4', unidade: 'kg' }), item({ id: 'i5', numero: '5' })];
  const e = emp({ linhas: [linha('i1', 4), linha('i2', 250.5), linha('i4', 1), linha('i5', 2), linha('zz', 9)] });
  assert.equal(I.resumoDasLinhasDoEmpenho(e, its), '1: 4 un · 2: 250,5 m · 4: 1 kg · +2');
  assert.equal(I.resumoDasLinhasDoEmpenho(emp({ linhas: [linha('i1', 4), linha('zz', 1)] }), its), '1: 4 un · ?: 1');
  assert.equal(I.resumoDasLinhasDoEmpenho(e, its, 10), '1: 4 un · 2: 250,5 m · 4: 1 kg · 5: 2 un · ?: 9');
  assert.equal(I.resumoDasLinhasDoEmpenho(emp({ linhas: [] }), its), '');
});
t('proximoPrazoDosEmpenhos: o ativo de data limite mais próxima, de hoje em diante; cancelado e passado ficam de fora', () => {
  const a = emp({ id: 'a', data_limite: '2026-12-20' }), b = emp({ id: 'b', data_limite: '2026-12-05' }), c = emp({ id: 'c', data_limite: '2026-12-01', situacao: 'cancelado' }), d = emp({ id: 'd', data_limite: '2026-11-20' }), e = emp({ id: 'e', data_limite: null }), g = emp({ id: 'g', data_limite: HOJE });
  assert.equal(I.proximoPrazoDosEmpenhos([a, b, c, d, e], HOJE).empenho.id, 'b'); assert.equal(I.proximoPrazoDosEmpenhos([a, b], HOJE).dia, '2026-12-05');
  assert.equal(I.proximoPrazoDosEmpenhos([a, b, c, d, e, g], HOJE).empenho.id, 'g');   // o prazo de hoje ainda conta
  assert.equal(I.proximoPrazoDosEmpenhos([c, d, e], HOJE), null); assert.equal(I.proximoPrazoDosEmpenhos([], HOJE), null);
});
t('origemDoEmpenho, rotuloDaForma e chaveDoOrgao', () => {
  assert.equal(I.origemDoEmpenho({ forma: 'gerenciador', orgao: null }), 'Gerenciador'); assert.equal(I.origemDoEmpenho({ forma: 'participante', orgao: ' Pref X ' }), 'Participante · Pref X');
  assert.equal(I.origemDoEmpenho({ forma: 'adesao', orgao: null }), 'Adesão'); assert.equal(I.origemDoEmpenho({ forma: null, orgao: 'x' }), 'Contrato');
  assert.equal(I.rotuloDaForma('adesao'), 'De adesão (carona)'); assert.equal(I.rotuloDaForma(null), '—');
  assert.equal(I.chaveDoOrgao('  Prefeitura   de São  José '), 'prefeitura de sao jose'); assert.equal(I.chaveDoOrgao(null), '');
});

console.log(`${ok} conferências passaram` + (process.exitCode ? ', COM FALHAS' : ''));
