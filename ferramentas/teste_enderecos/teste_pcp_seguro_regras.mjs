// As regras puras da Onda 0 do PCP (src/PcpSeguro.ts, plano de 15/12/2026): gravar só vale se a OP ainda está onde a tela a mostrava, o que o PCP pode liberar e quando, o kiting que não
// perde o que foi marcado, e a BOM da janela de Configurar OP (o que foi mexido, o que mudou no banco, a soma que não dobra sem avisar). Sem abrir o sistema nem o banco.
// Rodar: node ferramentas/teste_enderecos/teste_pcp_seguro_regras.mjs   (o Node lê o .ts direto; `resolver_ts.mjs` acha os vizinhos sem a extensão)
// MODULO_PCP: um .ts no lugar do de verdade (é assim que plantar_defeitos_pcp_seguro.mjs prova que este teste pega cada defeito).
// Fiação: o fim do arquivo confere, no TEXTO das telas, que as gravações do PCP passam pelas regras (as telas em si só se provam no navegador, fora do horário de uso).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const S = await import(pathToFileURL(process.env.MODULO_PCP || (RAIZ + '/PcpSeguro.ts')).href);

let ok = 0;
const ts = [];
const t = (nome, fn) => { ts.push([nome, fn]); };

// ── 0.1 gravar só vale se a linha foi gravada ──
t('o banco recusou: "erro" (mesmo que venha uma lista de linhas)', () => {
  assert.equal(S.resultadoDaGravacao({ message: 'x' }, null), 'erro');
  assert.equal(S.resultadoDaGravacao({ message: 'x' }, [{ id: '1' }]), 'erro');
});
t('o banco aceitou e não achou a linha (OP já movida, cancelada ou excluída): "mudou", nada foi gravado', () => {
  assert.equal(S.resultadoDaGravacao(null, []), 'mudou');
  assert.equal(S.resultadoDaGravacao(null, null), 'mudou');
  assert.equal(S.resultadoDaGravacao(undefined, undefined), 'mudou');
  assert.equal(S.resultadoDaGravacao(null, 'lixo'), 'mudou', 'resposta fora do formato não vale como gravada');
});
t('o banco devolveu a linha: "gravou"', () => {
  assert.equal(S.resultadoDaGravacao(null, [{ id: 'a' }]), 'gravou');
});
t('a frase de erro diz o que se queria e o motivo, e é vermelha ("Não foi possível")', () => {
  const f = S.fraseDaFalhaDeGravacao('erro', 'A1.2612', 'liberar a OP A1.2612 para a Produção', 'Sem conexão com o servidor.');
  assert.match(f, /^Não foi possível liberar a OP A1\.2612 para a Produção: Sem conexão/);
  assert.match(S.fraseDaFalhaDeGravacao('erro', 'A1', 'liberar', ''), /o banco recusou a gravação/);
});
t('a frase da OP que mudou diz o número, que nada foi gravado e que a lista foi atualizada', () => {
  const f = S.fraseDaFalhaDeGravacao('mudou', 'A7.2612', 'liberar a OP A7.2612', '');
  assert.match(f, /A7\.2612/); assert.match(f, /mudou de etapa/); assert.match(f, /Nada foi gravado/); assert.match(f, /Não foi possível/);
});
t('o recado do lote que parou diz onde, quantas saíram e que o resto ficou como estava', () => {
  const a = S.fraseDoLoteQueParou('A1.2612/03', 'erro', 'servidor fora', 2, 'foram liberadas para a embalagem');
  assert.match(a, /^Não foi possível concluir o lote/); assert.match(a, /A1\.2612\/03/); assert.match(a, /servidor fora/);
  assert.match(a, /2 unidade\(s\) foram liberadas para a embalagem/); assert.match(a, /continuam como estavam/);
  const b = S.fraseDoLoteQueParou('A1.2612/03', 'mudou', '', 0, 'foram liberadas');
  assert.match(b, /mudou de etapa/); assert.match(b, /0 unidade\(s\)/);
  assert.match(S.fraseDoLoteQueParou('A1', 'erro', '', 1, 'x'), /o banco recusou a gravação/);
});

// ── etapas lidas pela tela: os valores de status NÃO levam acento (são o que o banco guarda) ──
t('as etapas da triagem são as cinco de sempre, com a grafia do banco', () => {
  assert.deepEqual([...S.ETAPAS_DA_TRIAGEM], ['Em Espera PCP', 'Aguardando Almox', 'Kit OK - Aguardando PCP', 'Devolvida PCP', 'Retrabalho']);
  assert.equal(S.KIT_COM_PENDENCIA, 'Liberado com Pendencia');
});

// ── 0.5 o que o PCP pode liberar ──
const op = (status_geral, status_almox = null) => ({ status_geral, status_almox });
t('kit 100% fechado: libera a produção (qualquer marca do Almoxarifado)', () => {
  assert.equal(S.podeLiberarProducao(op('Kit OK - Aguardando PCP', 'Kit OK'), false), true);
  assert.equal(S.podeLiberarProducao(op('Kit OK - Aguardando PCP', null), false), true);
});
t('kit com pendência e a OP ainda na fila do Almoxarifado: libera a produção', () => {
  assert.equal(S.podeLiberarProducao(op('Aguardando Almox', 'Liberado com Pendencia'), false), true);
});
t('a marca "Liberado com Pendencia" que sobrou numa OP devolvida ao PCP, na triagem ou em retrabalho NÃO dá o botão de liberar', () => {
  for (const e of ['Em Espera PCP', 'Devolvida PCP', 'Retrabalho', 'Aguardando Inicio Producao', 'Em Producao']) assert.equal(S.podeLiberarProducao(op(e, 'Liberado com Pendencia'), false), false, e);
});
t('na fila do Almoxarifado sem a pendência (falta de material, sem marca, kit 100% fora do passo) não libera', () => {
  for (const m of [null, 'Falta de Material', 'Kit OK']) assert.equal(S.podeLiberarProducao(op('Aguardando Almox', m), false), false, String(m));
});
t('OP de envio nunca vai à produção, nem pela porta da pendência', () => {
  assert.equal(S.podeLiberarProducao(op('Kit OK - Aguardando PCP', 'Kit OK'), true), false);
  assert.equal(S.podeLiberarProducao(op('Aguardando Almox', 'Liberado com Pendencia'), true), false);
});
t('a OP de envio com o kit fechado segue para a embalagem; só ela', () => {
  assert.equal(S.prontoParaEmbalagem(op('Kit OK - Aguardando PCP', 'Kit OK'), true), true);
  assert.equal(S.prontoParaEmbalagem(op('Kit OK - Aguardando PCP', 'Kit OK'), false), false);
  assert.equal(S.prontoParaEmbalagem(op('Aguardando Almox', 'Liberado com Pendencia'), true), false);
});
t('"pede ação do PCP": triagem nova, liberar produção ou liberar embalagem; o resto só acompanha', () => {
  assert.equal(S.precisaDoPcp(op('Em Espera PCP'), false), true);
  assert.equal(S.precisaDoPcp(op('Em Espera PCP'), true), true, 'envio na triagem também pede configurar e liberar o kiting');
  assert.equal(S.precisaDoPcp(op('Kit OK - Aguardando PCP', 'Kit OK'), false), true);
  assert.equal(S.precisaDoPcp(op('Kit OK - Aguardando PCP', 'Kit OK'), true), true);
  assert.equal(S.precisaDoPcp(op('Aguardando Almox', 'Liberado com Pendencia'), false), true);
  for (const e of ['Devolvida PCP', 'Retrabalho', 'Aguardando Almox']) assert.equal(S.precisaDoPcp(op(e), false), false, e);
});

// ── 0.3 liberar o kiting: o que fica, o que vai ──
const ids = (l) => l.map(o => o.id);
const tres = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
t('todas saíram: a janela fecha, não sobra nada', () => {
  const d = S.desfechoDoKiting(tres, tres);
  assert.equal(d.fechar, true); assert.deepEqual(d.restantes, []); assert.deepEqual(ids(d.liberadas), ['a', 'b', 'c']);
});
t('nenhuma saiu (a liberação falhou): a janela NÃO fecha e as três continuam', () => {
  const d = S.desfechoDoKiting(tres, []);
  assert.equal(d.fechar, false); assert.deepEqual(ids(d.restantes), ['a', 'b', 'c']); assert.deepEqual(d.liberadas, []);
});
t('o lote parou no meio: a janela segue só com as que faltam (a demanda de fabricação é só das liberadas)', () => {
  const d = S.desfechoDoKiting(tres, [tres[0]]);
  assert.equal(d.fechar, false); assert.deepEqual(ids(d.restantes), ['b', 'c']); assert.deepEqual(ids(d.liberadas), ['a']);
});
t('unidade que outra pessoa já tinha movido (pulada) não segura a janela; se só sobram puladas, fecha', () => {
  assert.equal(S.desfechoDoKiting(tres, [tres[0], tres[2]], [tres[1]]).fechar, true);
  assert.deepEqual(S.desfechoDoKiting(tres, [tres[0]], [tres[1]]).restantes.map(o => o.id), ['c']);
  const d = S.desfechoDoKiting(tres, [], tres);
  assert.equal(d.fechar, true); assert.deepEqual(d.restantes, []); assert.deepEqual(d.liberadas, []);
});
t('o id é comparado como texto (1 e "1" são a mesma OP)', () => {
  assert.deepEqual(S.restantesDoLote([{ id: 1 }, { id: 2 }], [{ id: '1' }]).map(o => o.id), [2]);
});

// ── 0.2 a BOM da janela ──
const bom = () => [
  { item_id: 'i1', nome: 'Cabo', quantidade: 2, descricao: '' },
  { item_id: 'i2', nome: 'Terminal', quantidade: 4, pai_item_id: 'p1' },
];
t('somar junta o mesmo item (mesmo pai) e soma a quantidade; não mexe nas listas de entrada', () => {
  const atuais = bom(), novas = [{ item_id: 'i1', nome: 'Cabo', quantidade: 3 }];
  const r = S.somarLinhas(atuais, novas);
  assert.equal(r.length, 2); assert.equal(r.find(l => l.item_id === 'i1').quantidade, 5);
  assert.equal(atuais[0].quantidade, 2, 'a lista da janela não é mutada'); assert.equal(novas[0].quantidade, 3);
});
t('o mesmo item com PAIS diferentes são linhas diferentes; a linha sem item usa o nome', () => {
  const r = S.somarLinhas([{ item_id: 'i1', quantidade: 1 }], [{ item_id: 'i1', pai_item_id: 'p9', quantidade: 1 }, { nome: 'Fita', quantidade: 1 }, { nome: 'Fita', quantidade: 2 }]);
  assert.equal(r.length, 3); assert.equal(r.find(l => l.nome === 'Fita').quantidade, 3);
});
t('o Conjunto Elétrico da lista atual sai na soma (ele não é separado)', () => {
  const r = S.somarLinhas([{ item_id: 'conj', nome: 'CONJUNTO', quantidade: 1 }, { item_id: 'i1', quantidade: 1 }], [{ item_id: 'i2', quantidade: 1 }], ['conj']);
  assert.deepEqual(r.map(l => l.item_id).sort(), ['i1', 'i2']);
});
t('linhas repetidas na soma: conta as que já estão na lista (mesmo item e mesmo pai), uma vez cada', () => {
  assert.equal(S.repetidasNaSoma([{ item_id: '1' }, { item_id: '2' }], [{ item_id: '2' }, { item_id: '3' }, { item_id: '2' }]), 1);
  assert.equal(S.repetidasNaSoma([{ item_id: '1' }], [{ item_id: '1', pai_item_id: 'p' }]), 0, 'outro pai = outra linha');
  assert.equal(S.repetidasNaSoma([{ item_id: '1' }, { item_id: '2' }], [{ item_id: '1' }, { item_id: '2' }]), 2);
  assert.equal(S.repetidasNaSoma([], [{ item_id: '1' }]), 0);
  assert.equal(S.repetidasNaSoma([{ item_id: 'conj' }], [{ item_id: 'conj' }], ['conj']), 0, 'o conjunto não conta');
  assert.equal(S.repetidasNaSoma([{ item_id: null, nome: '' }], [{ item_id: null, nome: '' }]), 0, 'linha vazia não conta');
});
t('o retrato não muda com linha vazia nem com texto igual; muda com quantidade, descrição, item, ordem ou observação', () => {
  const base = S.retratoDaBom(bom(), '');
  assert.equal(S.retratoDaBom([...bom(), { item_id: null, nome: '  ', quantidade: '' }], '  '), base, 'linha vazia e observação em branco não são trabalho');
  assert.equal(S.retratoDaBom([{ ...bom()[0], quantidade: '2' }, bom()[1]], ''), base, '"2" e 2 são a mesma quantidade');
  assert.notEqual(S.retratoDaBom([{ ...bom()[0], quantidade: 3 }, bom()[1]], ''), base);
  assert.notEqual(S.retratoDaBom([{ ...bom()[0], descricao: 'do conjunto' }, bom()[1]], ''), base);
  assert.notEqual(S.retratoDaBom([bom()[1], bom()[0]], ''), base, 'a ordem da lista conta');
  assert.notEqual(S.retratoDaBom(bom().slice(0, 1), ''), base);
  assert.notEqual(S.retratoDaBom(bom(), 'cuidado com o chicote'), base);
  assert.notEqual(S.retratoDaBom([{ ...bom()[0], item_id: 'i9' }, bom()[1]], ''), base);
});
t('o retrato aceita o que o banco devolver (nulo, texto, objeto) sem quebrar', () => {
  assert.equal(S.retratoDasLinhas(null), '[]'); assert.equal(S.retratoDasLinhas(undefined), '[]'); assert.equal(S.retratoDasLinhas('lixo'), '[]'); assert.equal(S.retratoDasLinhas({ a: 1 }), '[]');
  assert.doesNotThrow(() => S.retratoDasLinhas([null, 3, 'x', { item_id: 'i1' }]));
});
t('"foi mexida": só depois de a BOM da janela estar pronta, e só se o retrato mudou', () => {
  const aoAbrir = S.retratoDaBom(bom(), '');
  assert.equal(S.bomFoiMexida(null, bom(), ''), false, 'a BOM ainda não ficou pronta (a sugestão chega depois): não há o que perder');
  assert.equal(S.bomFoiMexida(undefined, bom(), 'x'), false);
  assert.equal(S.bomFoiMexida(aoAbrir, bom(), ''), false);
  assert.equal(S.bomFoiMexida(aoAbrir, bom(), 'obs'), true);
  assert.equal(S.bomFoiMexida(aoAbrir, bom().slice(1), ''), true);
});
t('"mudou no banco": a BOM gravada agora é diferente da que a janela viu ao abrir', () => {
  const viu = S.retratoDasLinhas(bom());
  assert.equal(S.bomMudouNoBanco(viu, bom()), false);
  assert.equal(S.bomMudouNoBanco(viu, [{ ...bom()[0], quantidade: 9 }, bom()[1]]), true);
  assert.equal(S.bomMudouNoBanco(viu, null), true, 'a BOM foi apagada');
  assert.equal(S.bomMudouNoBanco(S.retratoDasLinhas(null), []), false, 'nula e vazia são a mesma coisa');
  assert.equal(S.bomMudouNoBanco(null, bom()), false, 'sem ponto de partida não se afirma que mudou');
});
t('as frases da BOM: mudou no banco (uma e várias OPs), BOM não salva e soma que dobra', () => {
  assert.match(S.fraseBomMudou(['A1.2612']), /^A BOM da OP A1\.2612 foi alterada por outra pessoa/);
  assert.match(S.fraseBomMudou(['A1', 'A2', 'A3']), /^A BOM de 3 OPs \(A1, A2, A3\) foi alterada/);
  assert.match(S.fraseBomMudou(['1', '2', '3', '4', '5', '6', '7']), /de 7 OPs \(1, 2, 3, 4, 5, …\)/);
  assert.match(S.fraseBomMudou(['A1']), /SUBSTITUI/); assert.match(S.fraseBomMudou(['A1']), /Gravar mesmo assim\?$/);
  assert.match(S.fraseBomNaoSalva, /ainda não foram salvas/); assert.match(S.fraseBomNaoSalva, /Fechar sem salvar\?$/);
  assert.match(S.fraseSomaDobra(3), /3 linha\(s\) iguais/); assert.match(S.fraseSomaDobra(3), /em dobro/); assert.match(S.fraseSomaDobra(3), /Somar mesmo assim\?$/);
});

// ── fiação: as telas passam pelas regras (texto dos arquivos) ──
// TELA_NOME + TELA_ALTERNATIVA: um arquivo de tela com defeito plantado no lugar do de verdade (plantar_defeitos_pcp_seguro.mjs)
const ler = (f) => fs.readFileSync(process.env.TELA_NOME === f ? process.env.TELA_ALTERNATIVA : RAIZ + '/' + f, 'utf8').replace(/\r\n/g, '\n');
const conta = (txt, trecho) => txt.split(trecho).length - 1;
t('PCPTab: nenhuma gravação da OP sem conferir a linha, nenhum alert(), e as ações do lote e da reposição com a trava', () => {
  const p = ler('PCPTab.tsx');
  assert.equal(conta(p, 'alert('), 0, 'os avisos usam mostrarAviso com o tom explícito');
  assert.equal(conta(p, 'gravarSeAindaEstiver('), 8, 'produção, embalagem, embalagem em lote, kiting, kiting em lote, produção em lote, Serralheria e o motivo da espera (Onda 1.7)');
  assert.equal(conta(p, ".from('oples').update("), 1, 'a única gravação direta que sobra é a do aviso ao Almoxarifado, que já confere a pendência e a linha');
  assert.match(p, /\.in\('status_almox', PENDENCIAS_DO_KIT\)\.select\('id'\)/);
  for (const chave of ["'lote-producao-'", "'lote-embalagem-'", "'solicitacao-'", "'serralheria-'", "umaVez('kiting'"]) assert.ok(p.includes(chave), 'falta a trava: ' + chave);
  assert.ok(p.includes('podeLiberarProducao(o, ehEnvio(o))') && p.includes('prontaParaEmbalagemDe(o, ehEnvio(o))') && p.includes('precisaDoPcp(o, ehEnvio(o))'));
  assert.ok(ler('FilaDoPcpDados.ts').includes('[...ETAPAS_DA_TRIAGEM]'));   // a leitura saiu da PCPTab em 23/12/2026 (7.3)
  assert.ok(p.includes('desfechoDoKiting(ops, liberadas, puladas)'));
  assert.ok(p.includes('ops: liberadas, origem:'), 'a demanda de fabricação só nasce para as unidades liberadas');
});
t('PCPTab: a reserva de estoque e o aviso ao Almoxarifado só vêm DEPOIS da gravação confirmada', () => {
  const p = ler('PCPTab.tsx');
  const i = p.indexOf('const liberarAlmox = async');
  const bloco = p.slice(i, p.indexOf('// Numero base de uma OP desmembrada', i));
  assert.ok(bloco.indexOf("r.resultado !== 'gravou'") > 0 && bloco.indexOf("r.resultado !== 'gravou'") < bloco.indexOf('reservarParaOp('), 'conferir a gravação antes de reservar');
  const j = p.indexOf('const liberarKitingLote = async');
  const lote = p.slice(j, p.indexOf('const liberarProducaoLote', j));
  assert.ok(lote.indexOf("r.resultado === 'mudou'") > 0 && lote.indexOf("r.resultado === 'mudou'") < lote.indexOf('reservarParaOp('), 'no lote também');
});
t('ConfigurarOp: o salvar confere a etapa e a linha, relê a BOM do banco e o Cancelar pergunta', () => {
  const c = ler('ConfigurarOp.tsx');
  assert.equal(conta(c, 'alert('), 0);
  assert.ok(c.includes('gravarSeAindaEstiver(o,') && c.includes('bomMudouNoBanco(') && c.includes('fraseBomMudou('));
  assert.ok(c.includes('onClick={cancelar}') && c.includes('bomFoiMexida(retratoDeQuandoAbriu.current'));
  assert.ok(c.includes('somarLinhas(atuais, faltam, idsConj)'));   // 2.1: o "Jogar na BOM" acrescenta só o que falta
});
t('os botões que mexem na BOM sem digitar contam como "mexeu" para o clicar fora', () => {
  assert.equal(conta(ler('OpItens.tsx'), 'data-acn-altera'), 4, 'copiar (somar e substituir), limpar e sugerir');
  assert.equal(conta(ler('AplicarEstrutura.tsx'), 'data-acn-altera'), 1, 'Jogar na BOM');
});
t('a devolução ao PCP limpa a marca do kit antigo e NÃO apaga a conferência salva', () => {
  const d = ler('DevolverOp.tsx');
  assert.match(d, /if \(destino === 'pcp' && !kitPronto\) Object\.assign\(upd, \{ status_bom: null, status_almox: null, obs_almox: null,/);
  assert.equal(conta(d, 'kit_conferencia: null'), 0);
});

for (const [nome, fn] of ts) { try { await fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } }
console.log(`${ok} de ${ts.length} conferências passaram`);
