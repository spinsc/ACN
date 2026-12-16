// Coleta combinada e carga retirada (Onda 4 do Almoxarifado, item 4.6, 15/12/2026): as regras puras de src/Retiradas.ts. Sem navegador e sem banco.
// node ferramentas/teste_enderecos/teste_retiradas_regras.mjs
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const R = await import(pathToFileURL(process.env.MODULO_RETIRADAS || (RAIZ + '/Retiradas.ts')).href);   // MODULO_RETIRADAS: a cópia com defeito que o plantador confere

let certas = 0;
const confere = (nome, fn) => { try { fn(); certas++; console.log('  ok', nome); } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

// 15/12/2026 às 14:00 em Brasília = 17:00 em UTC
const AGORA = Date.parse('2026-12-15T14:00:00-03:00');
const ret = (extra = {}) => ({
  id: 'r1', opl_id: 'op1', opl: 'A1900.2612', frete_id: null, remessa_id: null, combinada_para: null, quem_retira: null, volumes_embalados: null,
  retirada_em: null, retirou_nome: null, volumes_conferidos: null, observacao: null, criado_em: '2026-12-14T12:00:00Z', criado_por: 'Fulano', atualizado_em: '2026-12-14T12:00:00Z', atualizado_por: 'Fulano', ...extra,
});
const op = (extra = {}) => ({ id: 'op1', opl: 'A1900.2612', cliente_nome: 'Cliente Inventado', numero_nf: null, frete_responsavel: 'FOB', status_geral: 'Aguardando Liberacao Comercial', destino_cidade: 'Joinville', destino_uf: 'SC', ...extra });
const frete = (extra = {}) => ({ id: 'f1', descricao: 'OP A1901.2612 — Cliente (Venda)', status: 'Em Trânsito', direcao: 'outbound', vinculo_id: 'op2', vinculo_desc: 'OP A1901.2612', transportadora: 'Rodo X', quantidade_volumes: 3, data_coleta: '2026-12-10T12:00:00Z', ...extra });

// ── datas e horas ──
confere('horário de Brasília: instante, campo e volta', () => {
  assert.equal(R.dataHoraBR('2026-12-15T17:00:00Z'), '15/12 14:00');
  assert.equal(R.dataHoraBR('2026-12-15T02:30:00Z'), '14/12 23:30');   // virada do dia
  assert.equal(R.dataHoraBR('2026-12-15T03:00:00Z'), '15/12 00:00');   // meia-noite: não pode sair "24:00"
  assert.equal(R.diaBRDoInstante('2026-12-15T17:00:00Z'), '15/12/2026');
  assert.equal(R.instanteParaCampo('2026-12-15T17:00:00Z'), '2026-12-15T14:00');
  assert.equal(R.campoParaInstante('2026-12-15T14:00'), '2026-12-15T14:00:00-03:00');
  assert.equal(Date.parse(R.campoParaInstante('2026-12-15T14:00')), Date.parse('2026-12-15T17:00:00Z'));
  assert.equal(R.agoraComoCampo(AGORA), '2026-12-15T14:00');
  assert.equal(R.dataHoraBR(''), ''); assert.equal(R.dataHoraBR(null), ''); assert.equal(R.dataHoraBR('lixo'), '');
});
confere('campo que não é data e hora de verdade vira nulo', () => {
  for (const t of ['', null, undefined, '2026-02-30T10:00', '2026-12-15T25:00', '2026-13-01T10:00', '15/12/2026 14:00', '2026-12-15', '2026-12-15T14:00:30', 'amanhã']) assert.equal(R.campoParaInstante(t), null, String(t));
  assert.equal(R.campoParaInstante('2028-02-29T10:00'), '2028-02-29T10:00:00-03:00');   // bissexto vale
  assert.equal(R.campoParaInstante('2027-02-29T10:00'), null);
});

// ── situação ──
confere('situação: aguardando, atrasada e retirada', () => {
  assert.equal(R.situacaoDaRetirada(ret(), AGORA), 'aguardando');
  assert.equal(R.situacaoDaRetirada(ret({ combinada_para: '2026-12-16T12:00:00Z' }), AGORA), 'aguardando');
  assert.equal(R.situacaoDaRetirada(ret({ combinada_para: '2026-12-15T16:59:00Z' }), AGORA), 'atrasada');   // um minuto antes de agora
  assert.equal(R.situacaoDaRetirada(ret({ combinada_para: '2026-12-15T17:00:00Z' }), AGORA), 'aguardando');   // exatamente agora ainda não passou
  assert.equal(R.situacaoDaRetirada(ret({ combinada_para: '2026-12-01T12:00:00Z', retirada_em: '2026-12-02T12:00:00Z' }), AGORA), 'retirada');
  assert.equal(R.situacaoDaRetirada(ret({ combinada_para: 'lixo' }), AGORA), 'aguardando');   // data ilegível nunca vira "atrasada"
});
confere('nota: zeros, traços e vazio não valem', () => {
  for (const v of [null, undefined, '', '  ', '0', '000', '0000', '-', '0-0']) assert.equal(R.temNota(v), false, String(v));
  for (const v of ['1', '12345', '00123', 'A-77', '5001 / 5002']) assert.equal(R.temNota(v), true, String(v));
});

// ── selos ──
confere('selos: sem registro não tem selo', () => { assert.deepEqual(R.selosDaRetirada(null, op(), AGORA), []); });
confere('selos: coleta combinada (azul), vencida (vermelho) e sem dia (âmbar)', () => {
  let s = R.selosDaRetirada(ret({ combinada_para: '2026-12-17T17:00:00Z', quem_retira: 'Rodo X' }), op(), AGORA);
  assert.equal(s.length, 1); assert.equal(s[0].familia, 'info'); assert.equal(s[0].texto, 'Coleta combinada 17/12 14:00'); assert.match(s[0].dica, /Rodo X/);
  s = R.selosDaRetirada(ret({ combinada_para: '2026-12-14T17:00:00Z' }), op(), AGORA);
  assert.equal(s[0].familia, 'erro'); assert.match(s[0].texto, /14\/12 14:00 já passou/);
  s = R.selosDaRetirada(ret(), op(), AGORA);
  assert.equal(s[0].familia, 'atencao'); assert.equal(s[0].texto, 'Aguardando retirada');
});
confere('selos: carga retirada (verde) e retirada sem NF (vermelho) só enquanto a OP não tem nota', () => {
  const r = ret({ retirada_em: '2026-12-15T15:00:00Z', retirou_nome: 'Zé', volumes_conferidos: 3 });
  let s = R.selosDaRetirada(r, op({ numero_nf: null }), AGORA);
  assert.deepEqual(s.map(x => x.chave), ['retirada', 'retirada-sem-nf']);
  assert.equal(s[0].texto, 'Carga retirada 15/12'); assert.equal(s[0].familia, 'ok'); assert.match(s[0].dica, /Zé.*3 volume/);
  assert.equal(s[1].familia, 'erro');
  s = R.selosDaRetirada(r, op({ numero_nf: '12345' }), AGORA);
  assert.deepEqual(s.map(x => x.chave), ['retirada']);   // o Fiscal lançou a nota: o selo vermelho some sozinho
  s = R.selosDaRetirada(r, null, AGORA);
  assert.deepEqual(s.map(x => x.chave), ['retirada']);   // OP não lida: não se afirma "sem NF"
  s = R.selosDaRetirada(r, op({ numero_nf: '0000' }), AGORA);
  assert.deepEqual(s.map(x => x.chave), ['retirada', 'retirada-sem-nf']);
});

// ── as linhas da visão ──
confere('linhas: cada registro vira uma linha (FOB sem frete, CIF com frete) e o frete em trânsito sem registro vira linha própria', () => {
  const ops = new Map([['op1', op()], ['op2', op({ id: 'op2', opl: 'A1901.2612', cliente_nome: 'Outro Cliente', frete_responsavel: 'CIF' })]]);
  const l = R.montarLinhas({
    retiradas: [ret({ id: 'rA' }), ret({ id: 'rB', opl_id: 'op2', opl: 'A1901.2612', frete_id: 'f1', retirada_em: '2026-12-15T15:00:00Z', retirou_nome: 'Zé' })],
    ops, fretes: [frete(), frete({ id: 'f2', vinculo_id: 'op3', vinculo_desc: 'OP A1902.2612' }), frete({ id: 'f3', direcao: 'inbound' }), frete({ id: 'f4', status: 'Cotação' }), frete({ id: 'f5', status: 'Entregue' }), frete({ id: 'f6', status: 'Pronto para Sair' })], agoraMs: AGORA,
  });
  const por = (c) => l.find(x => x.chave === c);
  assert.equal(por('r:rA').tipo, 'FOB'); assert.equal(por('r:rA').situacao, 'aguardando'); assert.equal(por('r:rA').cliente, 'Cliente Inventado');
  assert.equal(por('r:rB').tipo, 'CIF'); assert.equal(por('r:rB').situacao, 'retirada'); assert.equal(por('r:rB').semNf, true);
  assert.equal(por('f:f1'), undefined);   // f1 já tem registro: não duplica
  assert.equal(por('f:f2').situacao, 'sem-registro'); assert.equal(por('f:f2').opl, 'A1902.2612'); assert.equal(por('f:f2').op, null);   // a OP dele não foi lida: aparece só pelo frete
  assert.equal(por('f:f3'), undefined); assert.equal(por('f:f4'), undefined); assert.equal(por('f:f5'), undefined);   // entrada, em cotação e entregue não entram
  assert.equal(por('f:f6').situacao, 'sem-registro');   // pronto para sair também
  assert.equal(l.length, 4);
});
confere('linhas: retirada sem NF só com a OP lida e sem nota', () => {
  const ops = new Map([['op1', op({ numero_nf: '777' })]]);
  const l = R.montarLinhas({ retiradas: [ret({ retirada_em: '2026-12-15T15:00:00Z', retirou_nome: 'Zé' })], ops, fretes: [], agoraMs: AGORA });
  assert.equal(l[0].semNf, false);
  const l2 = R.montarLinhas({ retiradas: [ret({ retirada_em: '2026-12-15T15:00:00Z', retirou_nome: 'Zé' })], ops: new Map(), fretes: [], agoraMs: AGORA });
  assert.equal(l2[0].semNf, false);   // OP não lida: nada é afirmado
  assert.equal(l2[0].op, null);
});

confere('filtros e contagens', () => {
  const ops = new Map([['op1', op()]]);
  const linhas = R.montarLinhas({
    retiradas: [ret({ id: 'a' }), ret({ id: 'b', combinada_para: '2026-12-14T12:00:00Z' }), ret({ id: 'c', retirada_em: '2026-12-15T15:00:00Z', retirou_nome: 'Zé' }), ret({ id: 'd', opl_id: 'opX', retirada_em: '2026-12-15T15:00:00Z', retirou_nome: 'Zé' })],
    ops, fretes: [frete()], agoraMs: AGORA,
  });
  const c = R.contarPorFiltro(linhas);
  assert.deepEqual(c, { aguardando: 2, 'sem-registro': 1, retiradas: 2, 'sem-nf': 1, todas: 5 });   // d é de uma OP não lida: não conta como sem NF
  assert.equal(linhas.filter(l => R.passaNoFiltro(l, 'aguardando')).length, 2);
  assert.equal(linhas.filter(l => R.passaNoFiltro(l, 'todas')).length, 5);
  assert.deepEqual(R.FILTROS_DAS_RETIRADAS_VALIDOS, ['aguardando', 'sem-registro', 'retiradas', 'sem-nf', 'todas']);
});
confere('ordem: vencida primeiro, depois pelo dia combinado, sem dia no fim, frete sem registro e o que já saiu (o mais novo em cima)', () => {
  const ops = new Map([['op1', op()]]);
  const linhas = R.montarLinhas({
    retiradas: [
      ret({ id: 'semdia', opl: 'A1.2612' }), ret({ id: 'amanha', opl: 'A2.2612', combinada_para: '2026-12-16T12:00:00Z' }), ret({ id: 'depois', opl: 'A3.2612', combinada_para: '2026-12-20T12:00:00Z' }),
      ret({ id: 'vencida', opl: 'A4.2612', combinada_para: '2026-12-10T12:00:00Z' }),
      ret({ id: 'velha', opl: 'A5.2612', retirada_em: '2026-12-01T12:00:00Z', retirou_nome: 'Zé' }), ret({ id: 'nova', opl: 'A6.2612', retirada_em: '2026-12-14T12:00:00Z', retirou_nome: 'Zé' }),
    ],
    ops, fretes: [frete()], agoraMs: AGORA,
  });
  assert.deepEqual(R.ordenarLinhas(linhas).map(l => l.chave), ['r:vencida', 'r:amanha', 'r:depois', 'r:semdia', 'f:f1', 'r:nova', 'r:velha']);
});
confere('busca: sem acento, por OP, cliente, quem retira, transportadora e cidade', () => {
  const ops = new Map([['op1', op({ cliente_nome: 'Cooperativa São João' })]]);
  const [l] = R.montarLinhas({ retiradas: [ret({ quem_retira: 'Transportes Ágil' })], ops, fretes: [], agoraMs: AGORA });
  for (const b of ['', 'a1900', 'sao joao', 'AGIL', 'joinville', 'cooperativa agil', 'fob']) assert.equal(R.combinaComABusca(l, b), true, b);
  for (const b of ['zzz', 'a1900 outro']) assert.equal(R.combinaComABusca(l, b), false, b);
});
confere('resumo', () => {
  const ops = new Map([['op1', op()]]);
  const linhas = R.montarLinhas({ retiradas: [ret({ id: 'a' }), ret({ id: 'b', combinada_para: '2026-12-14T12:00:00Z' }), ret({ id: 'c', retirada_em: '2026-12-15T15:00:00Z', retirou_nome: 'Zé' })], ops, fretes: [frete()], agoraMs: AGORA });
  assert.deepEqual(R.resumoDasRetiradas(linhas), { aguardando: 2, atrasadas: 1, semRegistro: 1, retiradas: 1, semNf: 1 });
});

// ── o que se digita ──
confere('combinação: tudo vazio vale (os campos do FOB são opcionais); limites do dia, do nome e dos volumes', () => {
  assert.equal(R.erroDaCombinacao({}, AGORA), '');
  assert.equal(R.erroDaCombinacao({ combinada_para: '', quem_retira: '', volumes_embalados: '' }, AGORA), '');
  assert.equal(R.erroDaCombinacao({ combinada_para: '2026-12-17T09:00' }, AGORA), '');
  assert.match(R.erroDaCombinacao({ combinada_para: '2026-12-01T09:00' }, AGORA), /últimos 7 dias/);
  assert.equal(R.erroDaCombinacao({ combinada_para: '2026-12-08T14:00' }, AGORA), '');   // exatamente 7 dias atrás ainda vale
  assert.match(R.erroDaCombinacao({ combinada_para: '2026-12-08T13:59' }, AGORA), /últimos 7 dias/);
  assert.match(R.erroDaCombinacao({ combinada_para: '2028-01-01T09:00' }, AGORA), /próximo ano/);
  assert.match(R.erroDaCombinacao({ combinada_para: '2026-02-30T09:00' }, AGORA), /não são válidos/);
  assert.equal(R.erroDaCombinacao({ quem_retira: 'x'.repeat(120) }, AGORA), '');
  assert.match(R.erroDaCombinacao({ quem_retira: 'x'.repeat(121) }, AGORA), /longo demais/);
  assert.equal(R.erroDaCombinacao({ volumes_embalados: '999' }, AGORA), '');
  for (const v of ['0', '1000', '-1', '1,5', '2.5', 'três']) assert.match(R.erroDaCombinacao({ volumes_embalados: v }, AGORA), /entre 1 e 999/, v);
});
confere('registro: dia, nome e volumes', () => {
  const ok = { retirada_em: '2026-12-15T13:30', retirou_nome: 'Motorista Zé', volumes_conferidos: '3', observacao: '' };
  assert.equal(R.erroDoRegistro(ok, AGORA), '');
  assert.match(R.erroDoRegistro({ ...ok, retirada_em: '' }, AGORA), /quando a carga saiu/);
  assert.match(R.erroDoRegistro({ ...ok, retirada_em: '2026-02-30T10:00' }, AGORA), /não são válidos/);
  assert.match(R.erroDoRegistro({ ...ok, retirada_em: '2026-12-15T14:11' }, AGORA), /no futuro/);   // 11 minutos adiante
  assert.equal(R.erroDoRegistro({ ...ok, retirada_em: '2026-12-15T14:10' }, AGORA), '');   // 10 minutos de folga do relógio
  assert.match(R.erroDoRegistro({ ...ok, retirada_em: '2026-10-15T14:00' }, AGORA), /60 dias/);
  assert.equal(R.erroDoRegistro({ ...ok, retirada_em: '2026-10-16T14:00' }, AGORA), '');
  assert.match(R.erroDoRegistro({ ...ok, retirou_nome: ' A ' }, AGORA), /pelo menos 2 letras/);
  assert.match(R.erroDoRegistro({ ...ok, retirou_nome: '' }, AGORA), /Diga quem retirou/);
  assert.match(R.erroDoRegistro({ ...ok, retirou_nome: 'x'.repeat(121) }, AGORA), /longo demais/);
  assert.equal(R.erroDoRegistro({ ...ok, volumes_conferidos: '' }, AGORA), '');   // volume conferido é opcional
  assert.match(R.erroDoRegistro({ ...ok, volumes_conferidos: '0' }, AGORA), /entre 1 e 999/);
  assert.match(R.erroDoRegistro({ ...ok, observacao: 'y'.repeat(501) }, AGORA), /observação/);
  assert.equal(R.erroDoRegistro({ ...ok, observacao: 'y'.repeat(500) }, AGORA), '');
});

// ── o que vai ao banco ──
confere('combinar: na embalagem do FOB só vai o que foi digitado (nada que já existia é apagado)', () => {
  const alvo = { opl_id: 'op1', remessa_id: 'rem1' };
  assert.deepEqual(R.payloadDeCombinar(alvo, {}, 'so-preenchidos'), { opl_id: 'op1', frete_id: null, remessa_id: 'rem1' });
  assert.deepEqual(R.payloadDeCombinar(alvo, { combinada_para: '', quem_retira: '  ', volumes_embalados: '' }, 'so-preenchidos'), { opl_id: 'op1', frete_id: null, remessa_id: 'rem1' });
  assert.deepEqual(R.payloadDeCombinar({ opl_id: 'op1' }, { combinada_para: '2026-12-17T09:00', quem_retira: ' Rodo X ', volumes_embalados: '2' }, 'so-preenchidos'),
    { opl_id: 'op1', frete_id: null, remessa_id: null, combinada_para: '2026-12-17T09:00:00-03:00', quem_retira: 'Rodo X', volumes_embalados: 2 });
});
confere('combinar: na janela de combinar as três chaves vão sempre, e vazio limpa o campo', () => {
  assert.deepEqual(R.payloadDeCombinar({ opl_id: 'op1', frete_id: 'f1' }, { combinada_para: '', quem_retira: '', volumes_embalados: '' }, 'tudo'),
    { opl_id: 'op1', frete_id: 'f1', remessa_id: null, combinada_para: null, quem_retira: null, volumes_embalados: null });
});
confere('registrar: com a linha pelo id; sem a linha pelo alvo; nome sem espaços; volume e observação vazios viram nulos', () => {
  const f = { retirada_em: '2026-12-15T13:30', retirou_nome: ' Motorista Zé ', volumes_conferidos: '', observacao: ' ' };
  assert.deepEqual(R.payloadDeRegistrar({ id: 'r9' }, f), { id: 'r9', retirada_em: '2026-12-15T13:30:00-03:00', retirou_nome: 'Motorista Zé', volumes_conferidos: null, observacao: null });
  assert.deepEqual(R.payloadDeRegistrar({ opl_id: 'op1', frete_id: 'f1' }, { ...f, volumes_conferidos: '4', observacao: 'saiu pela portaria' }),
    { opl_id: 'op1', frete_id: 'f1', remessa_id: null, retirada_em: '2026-12-15T13:30:00-03:00', retirou_nome: 'Motorista Zé', volumes_conferidos: 4, observacao: 'saiu pela portaria' });
});
confere('volumes sugeridos: o embalado, senão o do pedido de frete, senão vazio', () => {
  assert.equal(R.volumesSugeridos(ret({ volumes_embalados: 2 }), frete({ quantidade_volumes: 5 })), '2');
  assert.equal(R.volumesSugeridos(null, frete({ quantidade_volumes: 5 })), '5');
  assert.equal(R.volumesSugeridos(ret(), frete({ quantidade_volumes: null })), '');
  assert.equal(R.volumesSugeridos(null, null), '');
  assert.equal(R.volumesSugeridos(ret({ volumes_embalados: 0 }), null), '');
});

// ── frases ──
confere('frases: avisos do banco, a combinação no recado da embalagem e a leitura da resposta', () => {
  assert.deepEqual(R.frasesDosAvisos([]), []); assert.deepEqual(R.frasesDosAvisos(null), []);
  assert.equal(R.frasesDosAvisos(['sem_nf']).length, 1); assert.match(R.frasesDosAvisos(['sem_nf'])[0], /sem NF/);
  assert.match(R.frasesDosAvisos(['volumes_diferentes'])[0], /volumes/);
  assert.match(R.frasesDosAvisos(['coisa_nova'])[0], /coisa_nova/);   // aviso desconhecido nunca some
  assert.equal(R.fraseDaCombinacao({}), '');
  assert.equal(R.fraseDaCombinacao({ combinada_para: '', quem_retira: ' ' }), '');
  assert.equal(R.fraseDaCombinacao({ combinada_para: '2026-12-17T09:30', quem_retira: 'Rodo X' }), 'Retirada pelo cliente combinada para 17/12 09:30, por Rodo X.');
  assert.equal(R.fraseDaCombinacao({ quem_retira: 'Rodo X' }), 'Retirada pelo cliente, por Rodo X.');
  assert.equal(R.fraseDaCombinacao({ combinada_para: '2026-12-17T09:30' }), 'Retirada pelo cliente combinada para 17/12 09:30.');
  assert.deepEqual(R.CODIGOS_QUE_PEDEM_RELER, ['RT002', 'RT003', 'RT004', 'RT007', 'RT008']);
});
confere('leitura: resposta fora do formato é erro, nunca "nenhuma retirada"', () => {
  assert.match(R.lerRetiradas(null).erro, /não respondeu/); assert.match(R.lerRetiradas({}).erro, /não respondeu/); assert.match(R.lerRetiradas(undefined).erro, /não respondeu/);
  assert.match(R.lerRetiradas([{ opl_id: 'x' }]).erro, /sem identificação/);
  assert.deepEqual(R.lerRetiradas([]), { retiradas: [], erro: '' });
  const l = R.lerRetiradas([{ id: 'a', opl_id: 'o', opl: 'A1', volumes_embalados: '3', volumes_conferidos: '', retirada_em: '', combinada_para: null }]);
  assert.equal(l.erro, ''); assert.equal(l.retiradas[0].volumes_embalados, 3); assert.equal(l.retiradas[0].volumes_conferidos, null); assert.equal(l.retiradas[0].retirada_em, null); assert.equal(l.retiradas[0].frete_id, null);
});

console.log(`\n${certas} grupos de conferência`);
if (process.exitCode) console.error('HÁ FALHAS');
