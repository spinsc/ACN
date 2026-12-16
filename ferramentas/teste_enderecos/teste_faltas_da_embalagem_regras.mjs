// "O que falta para finalizar a embalagem" (Onda 4 do Almoxarifado, item 4.1, 15/12/2026): a conta única da linha "Falta: …" e do botão Finalizar, os passos e o destino recolhido. Sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_faltas_da_embalagem_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const F = await import(pathToFileURL(process.env.MODULO_FALTAS || (RAIZ + '/FaltasDaEmbalagem.ts')).href);   // MODULO_FALTAS: a cópia com defeito que o plantador confere
const V = await import(pathToFileURL(process.env.MODULO_VOLUMES || (RAIZ + '/VolumesDaEmbalagem.ts')).href);   // MODULO_VOLUMES: idem, para o volume incompleto

let certas = 0;
const confere = (nome, fn) => { try { fn(); certas++; console.log('  ok', nome); } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const CAIXA = { peso: '5,5', altura: '40', largura: '30', comprimento: '20' };
const SEM_PESO = { ...CAIXA, peso: '' };
const SEM_MEDIDA = { ...CAIXA, largura: '' };
// uma embalagem de OP que não é venda para envio, tudo preenchido
const OK = (o = {}) => ({
  vendaEnvio: false, composta: false, serialObrigatorio: true, erroRemessas: '', saldo: 0, unidades: 0, erroData: '', erroFaltando: '', auto: false, linhasSerial: [], comRemessa: false,
  seriaisTexto: 'SN-1', temConferencia: false, caixas: [CAIXA], erroConferencia: '', faltasCep: [], faltasEndereco: [], exigeEndereco: false, freteResponsavel: 'CIF', mensagemPendencia: '', erroSaidaConjunta: '', ...o,
});
// uma venda para envio de 3 unidades com a lista de seriais pronta e preenchida
const ENVIO = (o = {}) => OK({
  vendaEnvio: true, saldo: 3, unidades: 3, auto: true, seriaisTexto: '',
  linhasSerial: [{ produto: 'Sirene', serial: 'A1' }, { produto: 'Sirene', serial: 'A2' }, { produto: 'Sirene', serial: 'A3' }], ...o,
});
const so = (e) => F.faltasDaEmbalagem(e);
const chaves = (e) => so(e).map(f => f.chave);

confere('tudo preenchido: nada falta, todos os passos prontos e o destino recolhido', () => {
  assert.deepEqual(so(OK()), []); assert.deepEqual(so(ENVIO()), []);
  const p = F.passosDaEmbalagem(so(OK()), 0);
  assert.deepEqual(p.map(x => x.estado), ['pronto', 'pronto', 'opcional', 'pronto']);
  assert.deepEqual(p.map(x => x.numero), [1, 2, 3, 4]); assert.deepEqual(p.map(x => x.id), ['separar', 'embalar', 'fotos', 'destino']);
  assert.equal(F.destinoRecolhido(so(OK()), null), true);
});

confere('volume: sem peso e sem medida, com o campo certo e o nome do volume quando há mais de um', () => {
  let f = so(OK({ caixas: [SEM_PESO] }))[0];
  assert.deepEqual([f.chave, f.bloco, f.texto, f.alvo, f.via], ['volume', 'embalar', 'peso', 'alm-peso-0', 'atencao']);
  assert.equal(f.mensagem, 'A embalagem: informe o peso (kg).');
  f = so(OK({ caixas: [CAIXA, SEM_MEDIDA] }))[0];
  assert.deepEqual([f.texto, f.alvo], ['medidas do volume 2', 'alm-larg-1']);
  assert.match(f.mensagem, /^Volume 2: informe as três medidas/);
  f = so(OK({ caixas: [CAIXA, SEM_PESO] }))[0]; assert.deepEqual([f.texto, f.alvo, f.mensagem], ['peso do volume 2', 'alm-peso-1', 'Volume 2: informe o peso (kg).']);
  assert.equal(so(OK({ caixas: [{ ...CAIXA, altura: '0' }] }))[0].alvo, 'alm-alt-0');
  assert.equal(so(OK({ caixas: [{ ...CAIXA, comprimento: 'abc' }] }))[0].alvo, 'alm-comp-0');
  assert.equal(so(OK({ caixas: [] }))[0].mensagem, 'Informe pelo menos um volume.');
});

confere('o volume incompleto: qual volume, qual campo, o texto curto e a frase', () => {
  assert.deepEqual(V.faltaDeVolume([SEM_PESO]), { indice: 0, campo: 'peso', mensagem: 'A embalagem: informe o peso (kg).', texto: 'peso' });
  assert.deepEqual(V.faltaDeVolume([CAIXA, SEM_PESO]), { indice: 1, campo: 'peso', mensagem: 'Volume 2: informe o peso (kg).', texto: 'peso do volume 2' });
  assert.equal(V.faltaDeVolume([{ ...CAIXA, peso: '0' }]).campo, 'peso'); assert.equal(V.faltaDeVolume([{ ...CAIXA, peso: '-3' }]).campo, 'peso'); assert.equal(V.faltaDeVolume([{ ...CAIXA, peso: 'abc' }]).campo, 'peso');
  assert.equal(V.faltaDeVolume([{ peso: '1', altura: '', largura: '', comprimento: '' }]).campo, 'altura');
  assert.equal(V.faltaDeVolume([{ peso: '1', altura: '1', largura: '', comprimento: '' }]).campo, 'largura');
  assert.equal(V.faltaDeVolume([{ peso: '1', altura: '1', largura: '1', comprimento: '' }]).campo, 'comprimento');
  const m = V.faltaDeVolume([CAIXA, CAIXA, { ...CAIXA, altura: '0' }]);
  assert.deepEqual([m.indice, m.campo, m.texto], [2, 'altura', 'medidas do volume 3']); assert.match(m.mensagem, /^Volume 3: informe as três medidas \(altura, largura e comprimento, em cm\)/);
  assert.deepEqual([V.faltaDeVolume([SEM_MEDIDA]).texto, V.faltaDeVolume([SEM_MEDIDA]).mensagem.slice(0, 15)], ['medidas', 'A embalagem: in']);
  assert.deepEqual(V.faltaDeVolume([]), { indice: 0, campo: 'peso', mensagem: 'Informe pelo menos um volume.', texto: 'pelo menos um volume' });
});

confere('o volume: a mensagem e o campo vêm da mesma conta de sempre (validarCaixas)', () => {
  const casos = [[], [CAIXA], [SEM_PESO], [SEM_MEDIDA], [CAIXA, SEM_PESO], [SEM_MEDIDA, SEM_PESO], [{ peso: '0', altura: '1', largura: '1', comprimento: '1' }], [{ peso: '1,5', altura: '2', largura: '3', comprimento: '4' }]];
  for (const c of casos) {
    const falta = V.faltaDeVolume(c);
    assert.equal(V.validarCaixas(c), falta ? falta.mensagem : '', JSON.stringify(c));
  }
  assert.equal(V.faltaDeVolume([CAIXA]), null);
});

confere('número de série: a lista pronta pede o serial de cada linha, e o campo certo é o da primeira linha vazia', () => {
  const e = ENVIO({ linhasSerial: [{ produto: 'Sirene', serial: 'A1' }, { produto: 'Sirene', serial: '' }, { produto: 'Barra', serial: ' ' }] });
  const f = so(e)[0];
  assert.deepEqual([f.chave, f.bloco, f.via, f.alvo, f.texto], ['serial', 'separar', 'alert', 'alm-serial-1', 'serial de 2 itens']);
  assert.equal(f.mensagem, 'Falta o serial de 2 item(ns) da lista:\n• Sirene (1)\n• Barra (1)');
  assert.equal(so(ENVIO({ linhasSerial: [{ produto: 'Sirene', serial: 'A1' }, { produto: 'Sirene', serial: '' }, { produto: 'Sirene', serial: 'A3' }] }))[0].texto, 'serial de 1 item');
});

confere('número de série digitado à mão: pelo menos um por unidade da remessa', () => {
  const e = ENVIO({ auto: false, unidades: 3, linhasSerial: [{ produto: 'Sirene', serial: 'A1' }, { produto: 'Sirene', serial: '' }] });
  const f = so(e)[0];
  assert.deepEqual([f.chave, f.texto, f.alvo, f.via], ['serial', 'serial de cada produto (1 de 3)', 'alm-serial-1', 'alert']);
  assert.equal(f.mensagem, 'Informe o serial ACN de cada produto: são 3 unidade(s) vendida(s) e há 1 serial(is).');
  assert.match(so(ENVIO({ auto: false, unidades: 3, comRemessa: true, linhasSerial: [] }))[0].mensagem, /são 3 unidade\(s\) nesta remessa e há 0 serial\(is\)\.$/);
  assert.deepEqual(so(ENVIO({ auto: false, unidades: 2, saldo: 2, linhasSerial: [{ produto: 'A', serial: '1' }, { produto: 'A', serial: '2' }] })), []);
});

confere('serial com número mas sem produto pede o produto', () => {
  const f = so(ENVIO({ auto: false, linhasSerial: [{ produto: '', serial: 'A1' }, { produto: 'S', serial: 'A2' }, { produto: 'S', serial: 'A3' }] }))[0];
  assert.deepEqual([f.chave, f.mensagem, f.alvo, f.via], ['produto', 'Informe o produto de cada serial.', 'alm-produto-0', 'alert']);
});

confere('o serial não é exigido na parte do Almoxarifado de uma venda composta nem em OP de garantia', () => {
  assert.deepEqual(so(ENVIO({ composta: true, serialObrigatorio: false, unidades: 3, linhasSerial: [] })), []);
  assert.deepEqual(so(OK({ serialObrigatorio: false, seriaisTexto: '' })), []);
});

confere('quando não é venda para envio: o texto dos seriais, com a frase de quem tem ou não a lista de separação', () => {
  let f = so(OK({ seriaisTexto: '  ' }))[0];
  assert.deepEqual([f.chave, f.alvo, f.mensagem, f.via, f.texto], ['serial', 'alm-seriais', 'Informe os números de série dos equipamentos.', 'alert', 'número de série']);
  f = so(OK({ seriaisTexto: '', temConferencia: true }))[0];
  assert.equal(f.mensagem, 'Informe o número de série de pelo menos um item da lista de separação (coluna Serial) ou em "Outros números de série".');
});

confere('remessa: quantas unidades (de 1 ao saldo), a data e os itens faltando só valem na venda que vira remessa', () => {
  for (const u of [0, 4, NaN, -1]) {
    const f = so(ENVIO({ unidades: u }))[0];
    assert.deepEqual([f.chave, f.alvo, f.via, f.mensagem], ['unidades', 'alm-unidades', 'alert', 'Informe quantas unidades vão nesta remessa: de 1 a 3.'], 'unidades ' + u);
  }
  assert.deepEqual(so(ENVIO({ unidades: 1 })), []); assert.deepEqual(so(ENVIO({ unidades: 3 })), []);
  let f = so(ENVIO({ erroData: 'A data de envio não pode ser futura: use o dia em que a remessa saiu de fato.' }))[0];
  assert.deepEqual([f.chave, f.alvo, f.texto, f.via], ['data', 'alm-data-envio', 'dia de envio válido', 'atencao']);
  f = so(ENVIO({ erroFaltando: 'Escreva o nome do item que está faltando.' }))[0];
  assert.deepEqual([f.chave, f.alvo, f.via, f.mensagem], ['faltando', 'alm-quadro-faltando', 'atencao', 'Escreva o nome do item que está faltando.']);
  // na composta ou fora da venda para envio, a data e os itens faltando não existem
  assert.deepEqual(so(ENVIO({ composta: true, serialObrigatorio: false, erroData: 'x', erroFaltando: 'y' })), []);
  assert.deepEqual(so(OK({ erroData: 'x', erroFaltando: 'y' })), []);
  const l = so(ENVIO({ erroRemessas: 'sem permissão' }))[0];
  assert.deepEqual([l.chave, l.alvo, l.via, l.texto], ['remessas', 'alm-quadro-remessa', 'atencao', 'ler as remessas da OP']);
  assert.equal(l.mensagem, 'Não consegui ler as remessas desta OP (sem permissão). Sem isso não dá para saber o que já foi enviado — feche a janela e tente de novo.');
  assert.deepEqual(so(OK({ erroRemessas: 'sem permissão' })), []);   // fora da venda para envio não há remessa a ler
});

confere('separação: a explicação que falta, a pendência de fabricação e a saída conjunta ficam em "Separar"', () => {
  let f = so(OK({ erroConferencia: 'Explique a diferença em: Sirene.' }))[0];
  assert.deepEqual([f.chave, f.bloco, f.alvo, f.via, f.mensagem, f.texto], ['separacao', 'separar', 'alm-bloco-separacao', 'atencao', 'Explique a diferença em: Sirene.', 'explicar a diferença na separação']);
  f = so(OK({ mensagemPendencia: 'Não é possível embalar e enviar a OP X: 1 item(ns)…' }))[0];
  assert.deepEqual([f.chave, f.bloco, f.via, f.alvo], ['pendencia', 'separar', 'erro', 'alm-bloco-separar']);
  f = so(OK({ erroSaidaConjunta: 'Esta OP está numa saída conjunta…' }))[0];
  assert.deepEqual([f.chave, f.bloco, f.via, f.alvo, f.texto], ['saida', 'separar', 'atencao', 'alm-quadro-remessa', 'sair inteira (saída conjunta)']);
});

confere('destino: o CEP e a cidade, o frete e o endereço completo ficam em "Destino e frete"; o endereço aparece uma vez só', () => {
  const cep = ['CEP de entrega', 'cidade de entrega'];
  let l = so(OK({ faltasCep: cep, faltasEndereco: cep }));
  assert.deepEqual(l.map(f => f.chave), ['endereco']);
  assert.deepEqual([l[0].bloco, l[0].alvo, l[0].via, l[0].texto], ['destino', 'alm-bloco-destino', 'atencao', 'endereço de entrega: CEP de entrega, cidade de entrega']);
  assert.equal(l[0].mensagem, 'O endereço de entrega é preenchido pelo Comercial e esta OP está com pendência: CEP de entrega; cidade de entrega. Use "Avisar o Comercial" na janela e embale depois que corrigirem.');
  // com frete por conta da empresa, o endereço completo também é exigido: as duas conferências existem, a linha mostra uma
  const completo = ['rua de entrega', 'número de entrega', 'bairro de entrega', 'complemento de entrega', 'quem recebe'];
  l = so(OK({ exigeEndereco: true, faltasEndereco: completo }));
  assert.equal(l.length, 1);
  assert.equal(l[0].mensagem, 'Frete por conta da empresa: a Logística cota o frete pelo endereço de entrega, e quem o preenche é o Comercial. Falta: rua de entrega; número de entrega; bairro de entrega; complemento de entrega; quem recebe. Use "Avisar o Comercial" na janela.');
  assert.equal(l[0].texto, 'endereço de entrega: rua de entrega, número de entrega, bairro de entrega e mais 2');
  l = so(OK({ faltasCep: ['CEP de entrega'], exigeEndereco: true, faltasEndereco: ['CEP de entrega', 'rua de entrega'] }));
  assert.equal(l.length, 2); assert.equal(F.faltasSemRepeticao(l).length, 1);
  assert.equal(F.faltasSemRepeticao(l)[0].texto, 'endereço de entrega: CEP de entrega, rua de entrega');
  assert.deepEqual(so(OK({ exigeEndereco: false, faltasEndereco: ['rua de entrega'] })), []);   // só vale se o frete é por conta da empresa
  const fr = so(OK({ freteResponsavel: '' }))[0];
  assert.deepEqual([fr.chave, fr.bloco, fr.alvo, fr.via, fr.texto], ['frete', 'destino', 'alm-frete', 'alert', 'quem paga o frete (CIF ou FOB)']);
  assert.equal(fr.mensagem, 'Informe quem paga o frete desta OP: CIF (a empresa) ou FOB (o cliente).\n\nÉ isso que decide se a Logística vai cotar o frete ou se a OP segue direto para a liberação comercial.');
  assert.deepEqual(so(OK({ freteResponsavel: 'FOB' })), []); assert.deepEqual(so(OK({ freteResponsavel: null })).map(f => f.chave), ['frete']);
  assert.equal(so(OK({ faltasCep: ['CEP de entrega inválido (precisa de 8 dígitos e não vale só zeros)'] }))[0].texto, 'endereço de entrega: CEP de entrega inválido');   // sem o parêntese na linha curta
});

confere('a ordem é a da tela: Separar, Embalar, Destino; dentro do passo, a ordem em que o botão confere', () => {
  const e = OK({ seriaisTexto: '', erroConferencia: 'Explique a diferença em: Sirene.', caixas: [SEM_PESO], freteResponsavel: '', faltasCep: ['CEP de entrega'] });
  assert.deepEqual(chaves(e), ['serial', 'separacao', 'volume', 'endereco', 'frete']);
  assert.deepEqual(so(e).map(f => f.bloco), ['separar', 'separar', 'embalar', 'destino', 'destino']);
  // a recusa do botão mostra a primeira: o serial, depois a separação, depois o volume
  assert.equal(so(e)[0].chave, 'serial');
  // dentro de Separar: remessa, depois seriais, depois a separação
  const f = so(ENVIO({ erroRemessas: 'x', unidades: 0, erroData: 'd', erroFaltando: 'f', linhasSerial: [{ produto: 'S', serial: '' }], erroConferencia: 'c' }));
  assert.deepEqual(f.map(x => x.chave), ['remessas', 'unidades', 'data', 'faltando', 'serial', 'separacao']);
});

confere('os passos: quantas coisas faltam em cada um, e as fotos nunca travam', () => {
  const e = OK({ seriaisTexto: '', erroConferencia: 'x', caixas: [SEM_PESO], freteResponsavel: '', faltasCep: ['CEP de entrega'], exigeEndereco: true, faltasEndereco: ['CEP de entrega', 'rua'] });
  const p = F.passosDaEmbalagem(so(e), 0);
  assert.deepEqual(p.map(x => [x.id, x.faltam, x.estado]), [['separar', 2, 'pendente'], ['embalar', 1, 'pendente'], ['fotos', 0, 'opcional'], ['destino', 2, 'pendente']]);   // o endereço conta uma vez
  assert.equal(F.passosDaEmbalagem(so(e), 3)[2].estado, 'pronto'); assert.equal(F.passosDaEmbalagem(so(e), 1)[2].estado, 'pronto'); assert.equal(F.passosDaEmbalagem(so(e), 0)[2].estado, 'opcional');
  assert.equal(F.passosDaEmbalagem([], 2)[2].estado, 'pronto');
  assert.deepEqual(F.passosDaEmbalagem([], 0).map(x => x.faltam), [0, 0, 0, 0]);
});

confere('a linha "Falta: …": as três primeiras, quantas ficaram de fora, e nada quando está tudo certo', () => {
  const e = OK({ seriaisTexto: '', erroConferencia: 'x', caixas: [SEM_PESO], freteResponsavel: '', faltasCep: ['CEP de entrega'] });
  const l = F.linhaDeFaltas(so(e));
  assert.deepEqual(l.mostradas.map(f => f.chave), ['serial', 'separacao', 'volume']); assert.equal(l.restantes, 2); assert.equal(l.total, 5);
  assert.deepEqual(F.linhaDeFaltas(so(e), 10).restantes, 0);
  assert.deepEqual(F.linhaDeFaltas([]), { mostradas: [], restantes: 0, total: 0 });
  assert.equal(F.linhaDeFaltas(so(OK({ faltasCep: ['CEP de entrega'], exigeEndereco: true, faltasEndereco: ['CEP de entrega', 'rua'] }))).total, 1);
});

confere('o destino fica recolhido quando está completo, aberto quando falta algo ou quando a pessoa o abriu', () => {
  const comFalta = so(OK({ freteResponsavel: '' }));
  assert.equal(F.destinoRecolhido(comFalta, null), false);
  assert.equal(F.destinoRecolhido([], null), true);
  assert.equal(F.destinoRecolhido([], true), false);    // a pessoa abriu
  assert.equal(F.destinoRecolhido([], false), true);    // a pessoa recolheu
  assert.equal(F.destinoRecolhido(so(OK({ caixas: [SEM_PESO] })), null), true);   // falta algo, mas não é no destino
});

// ── A prova de que a linha e o botão não divergem: a conta antiga do botão, escrita à parte, contra a conta nova, em centenas de combinações ──────────────────────────
// `original` é a sequência de conferências de `confirmarEmbalagem` ANTES da 4.1 (as que não dependem de rede nem do estado da OP), na ordem em que ela as fazia.
function original(e) {
  const trim = (v) => String(v ?? '').trim();
  if (e.vendaEnvio && e.erroRemessas) return 'remessas';
  if (e.vendaEnvio && !(e.unidades >= 1 && e.unidades <= e.saldo)) return 'unidades';
  const remessaDaOp = e.vendaEnvio && !e.composta;
  if (remessaDaOp && e.erroData) return 'data';
  if (remessaDaOp && e.erroFaltando) return 'faltando';
  if (e.vendaEnvio) {
    const itensSeriais = e.linhasSerial.map(x => ({ produto: trim(x.produto), serial: trim(x.serial) })).filter(x => x.serial);
    if (itensSeriais.some(x => !x.produto)) return 'produto';
    const semSerial = e.auto ? e.linhasSerial.filter(x => !trim(x.serial)) : [];
    if (e.auto && semSerial.length) return 'serial';   // 16/12/2026: a lista pronta só tem item marcado pelo PCP, então cada linha pede o serial
    if (!e.auto && e.serialObrigatorio && itensSeriais.length < e.unidades) return 'serial';
  } else if (e.serialObrigatorio && !trim(e.seriaisTexto)) return 'serial';
  if (V.validarCaixas(e.caixas)) return 'volume';
  if (e.erroConferencia) return 'separacao';
  if (e.faltasCep.length) return 'endereco';
  if (!e.freteResponsavel) return 'frete';
  if (e.exigeEndereco && e.faltasEndereco.length) return 'endereco';
  if (e.mensagemPendencia) return 'pendencia';
  if (e.erroSaidaConjunta) return 'saida';
  return null;
}
confere('lista pronta (itens marcados pelo PCP): cada linha pede o serial, ou "sem número" com o motivo, mesmo na parte do Almoxarifado', () => {
  const linhas = (l) => so(ENVIO({ auto: true, composta: true, serialObrigatorio: false, unidades: 2, saldo: 2, linhasSerial: l }));
  assert.equal(linhas([{ produto: 'A', serial: '1' }, { produto: 'A', serial: '' }]).length, 1);
  assert.equal(linhas([{ produto: 'A', serial: '1' }, { produto: 'A', serial: '', sem_serial: 'abc' }]).length, 1);
  assert.deepEqual(linhas([{ produto: 'A', serial: '1' }, { produto: 'A', serial: '', sem_serial: 'etiqueta apagada' }]), []);
});

confere('item marcado pelo PCP sem o número (fora da venda para envio) aparece em "Separar", com a frase', () => {
  const f = so(OK({ serialObrigatorio: false, faltaSerialMarcado: 'Não foi possível fechar: falta o número' }));
  assert.deepEqual(f.map(x => [x.chave, x.bloco, x.alvo]), [['marcados', 'separar', 'alm-bloco-separacao']]);
  assert.match(f[0].mensagem, /falta o número/);
  assert.deepEqual(so(OK({ serialObrigatorio: false, faltaSerialMarcado: '' })), []);
});

confere('a conta nova e a do botão de antes recusam exatamente as mesmas combinações (e a primeira recusa do botão está sempre entre as faltas)', () => {
  let semente = 20261215;
  const sorte = () => { semente = (semente * 1664525 + 1013904223) % 4294967296; return semente / 4294967296; };
  const escolhe = (xs) => xs[Math.floor(sorte() * xs.length)];
  const caixasPossiveis = [[CAIXA], [SEM_PESO], [SEM_MEDIDA], [CAIXA, CAIXA], [CAIXA, SEM_PESO], [], [{ ...CAIXA, altura: '0' }]];
  const serialPossivel = [{ produto: 'S', serial: 'A1' }, { produto: 'S', serial: '' }, { produto: '', serial: 'A2' }, { produto: 'B', serial: ' ' }, { produto: '', serial: '' }];
  let vazias = 0, comFalta = 0;
  for (let i = 0; i < 4000; i++) {
    const vendaEnvio = sorte() < 0.6;
    const e = {
      vendaEnvio, composta: vendaEnvio && sorte() < 0.2, serialObrigatorio: sorte() < 0.8, erroRemessas: sorte() < 0.1 ? 'recusada' : '',
      saldo: 1 + Math.floor(sorte() * 4), unidades: escolhe([0, 1, 2, 3, 4, 5, NaN]), erroData: sorte() < 0.1 ? 'data ruim' : '', erroFaltando: sorte() < 0.1 ? 'falta ruim' : '',
      auto: sorte() < 0.5, linhasSerial: Array.from({ length: Math.floor(sorte() * 4) }, () => escolhe(serialPossivel)), comRemessa: sorte() < 0.3,
      seriaisTexto: escolhe(['', 'SN-1', '  ']), temConferencia: sorte() < 0.4, caixas: escolhe(caixasPossiveis), erroConferencia: sorte() < 0.15 ? 'explique' : '',
      faltasCep: sorte() < 0.15 ? ['CEP de entrega'] : [], faltasEndereco: sorte() < 0.15 ? ['rua de entrega'] : [], exigeEndereco: sorte() < 0.4,
      freteResponsavel: escolhe(['CIF', 'FOB', '', null]), mensagemPendencia: sorte() < 0.1 ? 'pendência' : '', erroSaidaConjunta: sorte() < 0.1 ? 'saída' : '',
    };
    const antes = original(e);
    const agora = so(e);
    assert.equal(agora.length === 0, antes === null, `combinação ${i}: ${JSON.stringify(e)}\n  antes=${antes} agora=${chaves(e)}`);
    if (antes !== null) { comFalta++; assert.ok(agora.some(f => f.chave === antes), `combinação ${i}: a recusa de antes (${antes}) não está entre as faltas (${chaves(e)})`); } else vazias++;
    // a primeira falta tem sempre mensagem, campo e passo
    for (const f of agora) { assert.ok(f.mensagem && f.alvo && f.texto && F.BLOCOS.some(b => b.id === f.bloco) && ['alert', 'atencao', 'erro'].includes(f.via)); }
  }
  assert.ok(vazias > 50 && comFalta > 1000, `a amostra precisa ter os dois lados (vazias ${vazias}, com falta ${comFalta})`);
});

console.log(`\n${certas} conferências certas` + (process.exitCode ? ' — HÁ FALHAS' : ''));
