// Fretes da Logística (Onda 4 do Almoxarifado, item 4.5, 15/12/2026): o prazo da cotação vira a data prevista, o rastreio entra na saída, o aviso à Logística, o contador do mais antigo em cotação e o
// detalhe dos volumes no pedido de cotação. Sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_frete_prazo_e_aviso_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const P = await import(pathToFileURL(process.env.MODULO_PRAZO || (RAIZ + '/FretePrazoDaCotacao.ts')).href);   // MODULO_PRAZO / MODULO_AVISO / MODULO_QUADRO: as cópias com defeito que o plantador confere
const A = await import(pathToFileURL(process.env.MODULO_AVISO || (RAIZ + '/FreteNovoAviso.ts')).href);
const Q = await import(pathToFileURL(process.env.MODULO_QUADRO || (RAIZ + '/FretesQuadro.ts')).href);

let certas = 0;
const confere = (nome, fn) => { try { fn(); certas++; console.log('  ok', nome); } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

// ── ler o prazo que a transportadora escreveu ──
confere('prazo: os textos reais das cotações (dias úteis, faixa, número sozinho)', () => {
  const lido = (t) => P.lerPrazoDaCotacao(t);
  assert.deepEqual(lido('2 DIAS ÚTEIS'), { dias: 2, uteis: true });
  assert.deepEqual(lido('1 DIA ÚTIL'), { dias: 1, uteis: true });
  assert.deepEqual(lido('10 DIAS UTEIS'), { dias: 10, uteis: true });
  assert.deepEqual(lido('1'), { dias: 1, uteis: true });
  assert.deepEqual(lido('9'), { dias: 9, uteis: true });
  assert.deepEqual(lido('3 A 5 DIAS ÚTEIS'), { dias: 5, uteis: true });   // a faixa vale pelo MAIOR: a transportadora promete até lá
  assert.deepEqual(lido('10 a 15 dias úteis'), { dias: 15, uteis: true });
  assert.deepEqual(lido('1/2'), { dias: 2, uteis: true });
  assert.deepEqual(lido('3/5'), { dias: 5, uteis: true });
  assert.deepEqual(lido('D+3'), { dias: 3, uteis: true });
});

confere('prazo: corridos, horas e semanas', () => {
  assert.deepEqual(P.lerPrazoDaCotacao('15 dias corridos'), { dias: 15, uteis: false });
  assert.deepEqual(P.lerPrazoDaCotacao('5 DIAS CORRIDOS'), { dias: 5, uteis: false });
  assert.deepEqual(P.lerPrazoDaCotacao('48 horas'), { dias: 2, uteis: true });
  assert.deepEqual(P.lerPrazoDaCotacao('24h'), { dias: 1, uteis: true });
  assert.deepEqual(P.lerPrazoDaCotacao('36 hs'), { dias: 2, uteis: true });
  assert.deepEqual(P.lerPrazoDaCotacao('2 semanas'), { dias: 14, uteis: false });
  assert.deepEqual(P.lerPrazoDaCotacao('1 semana'), { dias: 7, uteis: false });
});

confere('prazo: o que NÃO dá para ler fica nulo (vazio, zero, texto, data, número grande demais)', () => {
  for (const t of ['', '   ', null, undefined, '0', '0 dias', 'a combinar', 'imediato', '15/12', '5/12', '12/3', '05/12/2026', '1/12/2026', '15/12/26', '1/6/27', '10/10/25', '91', '120 dias', '999', '10/5'])
    assert.equal(P.lerPrazoDaCotacao(t), null, `"${t}" não pode virar prazo`);
  assert.deepEqual(P.lerPrazoDaCotacao('90'), { dias: 90, uteis: true });   // o limite vale
});

// ── a data prevista ──
confere('dias úteis: pula o fim de semana e o feriado nacional', () => {
  assert.equal(P.somarDiasUteis('2026-12-11', 1), '2026-12-14');   // sexta -> segunda
  assert.equal(P.somarDiasUteis('2026-12-11', 3), '2026-12-16');
  assert.equal(P.somarDiasUteis('2026-12-15', 2), '2026-12-17');   // terça -> quinta
  assert.equal(P.somarDiasUteis('2026-12-24', 1), '2026-12-28');   // Natal (sexta) e o fim de semana ficam de fora
  assert.equal(P.somarDiasUteis('2026-12-31', 1), '2027-01-04');   // 01/01 é feriado (sexta)
  assert.equal(P.somarDiasUteis('2026-12-15', 0), '2026-12-15');
  assert.equal(P.somarDiasUteis('2026-02-30', 2), '');
  assert.equal(P.somarDiasUteis('2026-12-15', -1), '');
  assert.equal(P.somarDiasUteis('lixo', 1), '');
});

confere('previsão: dias úteis, corridos e a frase que a tela mostra', () => {
  let r = P.previsaoPelaCotacao('2 DIAS ÚTEIS', '2026-12-15');
  assert.equal(r.ok, true); assert.equal(r.previsao.data, '2026-12-17');
  assert.equal(r.previsao.frase, '17/12/2026 (2 dias úteis a partir de 15/12/2026)');
  r = P.previsaoPelaCotacao('1 DIA ÚTIL', '2026-12-15');
  assert.equal(r.previsao.data, '2026-12-16'); assert.match(r.previsao.frase, /\(1 dia útil a partir de/);
  r = P.previsaoPelaCotacao('5 dias corridos', '2026-12-15');
  assert.equal(r.previsao.data, '2026-12-20'); assert.match(r.previsao.frase, /\(5 dias corridos a partir de/);
  r = P.previsaoPelaCotacao('1 dia corrido', '2026-12-15');
  assert.match(r.previsao.frase, /\(1 dia corrido a partir de/);
  r = P.previsaoPelaCotacao('3 A 5 DIAS ÚTEIS', '2026-12-15');
  assert.equal(r.previsao.data, '2026-12-22');   // 5 dias úteis depois de uma terça
});

confere('previsão: o que não dá para ler diz por quê e NÃO inventa data', () => {
  let r = P.previsaoPelaCotacao('', '2026-12-15');
  assert.equal(r.ok, false); assert.match(r.motivo, /não tem prazo/);
  r = P.previsaoPelaCotacao(null, '2026-12-15');
  assert.equal(r.ok, false);
  r = P.previsaoPelaCotacao('a combinar', '2026-12-15');
  assert.equal(r.ok, false); assert.match(r.motivo, /"a combinar"/);
  r = P.previsaoPelaCotacao('0', '2026-12-15');
  assert.equal(r.ok, false);
  r = P.previsaoPelaCotacao('2 dias úteis', 'ontem');
  assert.equal(r.ok, false); assert.match(r.motivo, /dia da saída/);
  r = P.previsaoPelaCotacao('2 dias úteis', '');
  assert.equal(r.ok, false);
});

// ── o rastreio na hora da saída ──
confere('rastreio: grava só o que foi preenchido e nunca apaga o que o frete já tem', () => {
  assert.deepEqual(P.rastreioParaGravar('', ''), { erro: '', patch: {} });
  assert.deepEqual(P.rastreioParaGravar('  ', null), { erro: '', patch: {} });
  assert.deepEqual(P.rastreioParaGravar(' AB123BR ', ''), { erro: '', patch: { codigo_rastreio: 'AB123BR' } });
  assert.deepEqual(P.rastreioParaGravar('', ' https://rastro.exemplo/x?c=1 '), { erro: '', patch: { url_rastreio: 'https://rastro.exemplo/x?c=1' } });
  assert.deepEqual(P.rastreioParaGravar('AB1', 'http://r.exemplo/a'), { erro: '', patch: { codigo_rastreio: 'AB1', url_rastreio: 'http://r.exemplo/a' } });
});

confere('rastreio: link que não é endereço de internet é recusado', () => {
  for (const l of ['ftp://x.com/a', 'rastro.exemplo/x', 'https://x.com/a b', 'javascript:alert(1)', 'https://']) {
    const r = P.rastreioParaGravar('AB1', l);
    assert.match(r.erro, /http:\/\/ ou https:\/\//, `"${l}" tem de ser recusado`);
    assert.deepEqual(r.patch, {});
  }
});

// ── quem é avisado ──
const USUARIOS = [
  { id: '1', nome: 'Ana Souza' }, { id: '2', nome: 'Bia Lima', ativo: false }, { id: '3', nome: 'ZZTESTE (conta de teste)' },
  { id: '4', nome: 'Caio Reis' }, { id: '5', nome: 'João Pires' }, { id: '6', nome: 'Duda Maia', ativo: true },
];
const nomes = (l) => l.map(d => d.nome);

confere('aviso: os responsáveis cadastrados para a Logística recebem e mais ninguém', () => {
  const r = A.destinatariosDaLogistica({ usuarios: USUARIOS, responsaveis: [{ perfil: 'Logística', usuario_id: '4' }, { perfil: 'PCP', usuario_id: '1' }], cotadores: ['Ana Souza', 'João Pires'] });
  assert.deepEqual(nomes(r), ['Caio Reis']); assert.equal(r[0].origem, 'responsavel');
});

confere('aviso: responsável repetido, desativado, a conta de teste e quem abriu o frete ficam de fora', () => {
  const dois = A.destinatariosDaLogistica({ usuarios: USUARIOS, responsaveis: [{ perfil: 'Logística', usuario_id: '4' }, { perfil: 'Logística', usuario_id: '4' }, { perfil: 'Logística', usuario_id: '6' }], cotadores: [] });
  assert.deepEqual(nomes(dois).sort(), ['Caio Reis', 'Duda Maia']);
  const semAutor = A.destinatariosDaLogistica({ usuarios: USUARIOS, responsaveis: [{ perfil: 'Logística', usuario_id: '4' }, { perfil: 'Logística', usuario_id: '6' }], cotadores: [], autorId: '4' });
  assert.deepEqual(nomes(semAutor), ['Duda Maia']);
  const inativoETeste = A.destinatariosDaLogistica({ usuarios: USUARIOS, responsaveis: [{ perfil: 'Logística', usuario_id: '2' }, { perfil: 'Logística', usuario_id: '3' }], cotadores: [] });
  assert.deepEqual(inativoETeste, []);
});

confere('aviso: sem responsável, avisa quem cotou frete (sem acento nem maiúscula), nunca a fábrica inteira', () => {
  const r = A.destinatariosDaLogistica({ usuarios: USUARIOS, responsaveis: [{ perfil: 'PCP', usuario_id: '4' }], cotadores: ['ana souza', 'JOAO PIRES', 'Bia Lima', 'ZZTESTE (conta de teste)', 'Fulano Que Saiu', ''] });
  assert.deepEqual(nomes(r).sort(), ['Ana Souza', 'João Pires']); assert.ok(r.every(d => d.origem === 'cotou'));
  // o responsável cadastrado, mas desativado, deixa a regra cair para quem cotou
  const cai = A.destinatariosDaLogistica({ usuarios: USUARIOS, responsaveis: [{ perfil: 'Logística', usuario_id: '2' }], cotadores: ['Caio Reis'] });
  assert.deepEqual(nomes(cai), ['Caio Reis']);
  const autor = A.destinatariosDaLogistica({ usuarios: USUARIOS, responsaveis: [], cotadores: ['Ana Souza', 'Caio Reis'], autorId: '1' });
  assert.deepEqual(nomes(autor), ['Caio Reis']);
  assert.deepEqual(A.destinatariosDaLogistica({ usuarios: USUARIOS, responsaveis: [], cotadores: [] }), []);
  assert.deepEqual(A.destinatariosDaLogistica({ usuarios: [], responsaveis: [], cotadores: ['Ana Souza'] }), []);
});

confere('aviso: o perfil e o prazo da regra', () => { assert.equal(A.PERFIL_DA_LOGISTICA, 'Logística'); assert.equal(A.DIAS_DE_QUEM_COTOU, 90); });

confere('aviso: o texto leva só o que o pedido de frete tem', () => {
  assert.equal(A.textoDoAvisoDeFrete({ opl: 'A1.2612', volumes: 3, pesoKg: '25.5', destino: 'Joinville / SC', dataPrevista: '2026-12-20', remessa: 2 }),
    'OP A1.2612 — pedido de frete aberto para cotar (remessa 2): 3 volumes, 25,5 kg, destino Joinville / SC, entrega desejada até 20/12/2026.');
  assert.equal(A.textoDoAvisoDeFrete({ opl: 'A1.2612', volumes: 1, pesoKg: 8 }), 'OP A1.2612 — pedido de frete aberto para cotar: 1 volume, 8 kg.');
  assert.equal(A.textoDoAvisoDeFrete({ opl: 'A1.2612' }), 'OP A1.2612 — pedido de frete aberto para cotar.');
  assert.equal(A.textoDoAvisoDeFrete({ opl: 'A1.2612', volumes: 0, pesoKg: '', destino: '  ', dataPrevista: null, remessa: null }), 'OP A1.2612 — pedido de frete aberto para cotar.');
  assert.match(A.textoDoAvisoDeFrete({ opl: 'X', dataPrevista: '2026-12-20T03:00:00+00:00' }), /entrega desejada até 20\/12\/2026/);
});

// ── o contador do mais antigo em cotação ──
const CTX = (o = {}) => ({ hoje: '2026-12-15', cotacoes: new Map(), aprovacoes: new Map(), euAprovo: () => false, semEntrega: () => null, ...o });
const F = (id, status, extra = {}) => ({ id, status, direcao: 'outbound', criado_em: '2026-12-14T15:00:00Z', ...extra });

confere('contador: o mais antigo em cotação, em dias (o de trânsito e o entregue não entram)', () => {
  const r = Q.resumoDoQuadro([
    F('1', 'Cotação', { criado_em: '2026-10-22T15:00:00Z' }), F('2', 'Cotação', { criado_em: '2026-12-13T15:00:00Z' }),
    F('3', 'Em Trânsito', { criado_em: '2026-09-01T15:00:00Z', data_coleta: '2026-12-10T15:00:00Z' }), F('4', 'Entregue', { criado_em: '2026-08-01T15:00:00Z', data_entrega: '2026-12-01T15:00:00Z' }),
    F('5', 'Aguardando Aprovação', { criado_em: '2026-07-01T15:00:00Z' }),
  ], CTX());
  assert.equal(r.emCotacao, 2); assert.equal(r.maisAntigoEmCotacao, 54);
});

confere('contador: sem frete em cotação não há "mais antigo"; aberto hoje vale zero', () => {
  assert.equal(Q.resumoDoQuadro([F('1', 'Em Trânsito', { data_coleta: '2026-12-10T15:00:00Z' })], CTX()).maisAntigoEmCotacao, null);
  assert.equal(Q.resumoDoQuadro([], CTX()).maisAntigoEmCotacao, null);
  assert.equal(Q.resumoDoQuadro([F('1', 'Cotação', { criado_em: '2026-12-15T15:00:00Z' })], CTX()).maisAntigoEmCotacao, 0);
});

confere('contador: a frase e o limite do vermelho', () => {
  assert.equal(Q.fraseDoMaisAntigo(54), 'o mais antigo há 54 dias');
  assert.equal(Q.fraseDoMaisAntigo(1), 'o mais antigo há 1 dia');
  assert.equal(Q.fraseDoMaisAntigo(0), 'o mais antigo aberto hoje');
  assert.equal(Q.PRAZO_COTACAO_LONGA_DIAS, 3);
});

// ── o detalhe dos volumes no pedido de cotação ──
confere('volumes: só aparecem com dois ou mais, renumerados, sem o texto livre da observação', () => {
  assert.deepEqual(Q.volumesDoFrete(''), []); assert.deepEqual(Q.volumesDoFrete(null), []);
  assert.deepEqual(Q.volumesDoFrete('Frágil, entregar de manhã'), []);
  assert.deepEqual(Q.volumesDoFrete('Volume 1: 40 × 30 × 20 cm, 5 kg'), []);
  assert.deepEqual(Q.volumesDoFrete('Entregar de manhã · Volume 1: 40 × 30 × 20 cm, 5 kg · Volume 2: 50 × 40 × 30 cm, 8,5 kg'),
    ['Volume 1: 40 × 30 × 20 cm, 5 kg', 'Volume 2: 50 × 40 × 30 cm, 8,5 kg']);
  assert.deepEqual(Q.volumesDoFrete('Volume 1: 10 × 10 × 10 cm, 1 kg · Volume 2: 20 × 20 × 20 cm, 2 kg · Cancelado: não precisa mais'),
    ['Volume 1: 10 × 10 × 10 cm, 1 kg', 'Volume 2: 20 × 20 × 20 cm, 2 kg']);
});

confere('volumes: venda composta (cada setor traz os seus) e a observação que só parece volume', () => {
  assert.deepEqual(Q.volumesDoFrete('Caixas Almoxarifado (2 volumes): Volume 1: 40 × 30 × 20 cm, 5 kg · Volume 2: 50 × 40 × 30 cm, 8 kg · Caixa Telecom: 20 × 20 × 20 cm, 2 kg, 1 volume(s)'),
    ['Volume 1: 40 × 30 × 20 cm, 5 kg', 'Volume 2: 50 × 40 × 30 cm, 8 kg', 'Caixa Telecom: 20 × 20 × 20 cm, 2 kg, 1 volume(s)']);
  assert.deepEqual(Q.volumesDoFrete('Caixa Almoxarifado: 20 × 20 × 20 cm, 2 kg, 1 volume(s) · Caixa Telecom: 30 × 20 × 10 cm, 3 kg, 2 volume(s)'),
    ['Caixa Almoxarifado: 20 × 20 × 20 cm, 2 kg, 1 volume(s)', 'Caixa Telecom: 30 × 20 × 10 cm, 3 kg, 2 volume(s)']);
  assert.deepEqual(Q.volumesDoFrete('Caixa vermelha: frágil · Volume 1: 1 × 1 × 1 cm, 1 kg'), []);
});

confere('pedido de cotação: com mais de um volume leva o detalhe e diz que as medidas são as do maior', () => {
  const f = { descricao: 'OP A1.2612 — Cliente', origem: 'Palhoça / SC', destino: 'Joinville / SC', quantidade_volumes: 2, peso_total: 13.5, medida_altura: 50, medida_largura: 40, medida_comprimento: 30,
    observacoes: 'Volume 1: 40 × 30 × 20 cm, 5 kg · Volume 2: 50 × 40 × 30 cm, 8,5 kg' };
  const t = Q.textoParaPedirCotacao({ frete: f });
  assert.match(t, /Carga: 2 volumes · 13,5 kg/);
  assert.match(t, /Detalhe dos volumes:\n {2}Volume 1: 40 × 30 × 20 cm, 5 kg\n {2}Volume 2: 50 × 40 × 30 cm, 8,5 kg/);
  assert.match(t, /Medidas do maior volume \(A x L x C\): 50 x 40 x 30 cm/);
  assert.ok(t.indexOf('Detalhe dos volumes') > t.indexOf('Carga:') && t.indexOf('Detalhe dos volumes') < t.indexOf('Medidas do maior'));
});

confere('pedido de cotação: com um volume só o texto é o de sempre', () => {
  const f = { descricao: 'OP A1.2612', destino: 'Joinville / SC', quantidade_volumes: 1, peso_total: 5, medida_altura: 40, medida_largura: 30, medida_comprimento: 20, observacoes: 'Volume 1: 40 × 30 × 20 cm, 5 kg' };
  const t = Q.textoParaPedirCotacao({ frete: f });
  assert.ok(!t.includes('Detalhe dos volumes'));
  assert.match(t, /Medidas \(A x L x C\): 40 x 30 x 20 cm/); assert.ok(!t.includes('do maior volume'));
});

console.log(`\n${certas} conferências certas, ${process.exitCode ? 'COM FALHA' : '0 falha(s)'}`);
