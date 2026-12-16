// Regras da OP que espera cotação sem pedido de frete (FreteSemPedido.ts, sobra do item 0.4, 16/12/2026). Sem banco e sem navegador: node ferramentas/teste_enderecos/teste_frete_sem_pedido_regras.mjs
import { register } from 'node:module';
import assert from 'node:assert/strict';
register('./resolver_ts.mjs', import.meta.url);
import { fileURLToPath, pathToFileURL } from 'node:url';
const alvo = process.env.MODULO_SEMPEDIDO || fileURLToPath(new URL('../../src/FreteSemPedido.ts', import.meta.url));
const { opsSemPedido, motivoDoCancelamento, textoDoSemPedido, motivoQueNaoAbre, payloadDoPedido, perguntaDoPedido, AVISO_SEM_PESO } = await import(pathToFileURL(alvo).href);

let n = 0;
const t = (nome, fn) => { try { fn(); n++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const op = (id, extra = {}) => ({ id, opl: `A99${id}.2612`, cliente_nome: 'ZZ CLIENTE', status_geral: 'Aguardando Cotacao Frete', tipo_projeto: 'Veicular', fluxo_entrega: 'envio_material', itens_vendidos: [],
  frete_responsavel: 'CIF', data_prevista_entrega: '2026-12-22', destino_cep: '88131000', destino_cidade: 'Palhoça', destino_uf: 'SC', destino_logradouro: 'Rua ZZ', destino_numero: '10', destino_bairro: 'Centro',
  destino_complemento: 'galpão', destino_destinatario: 'ZZ Recebe', destino_telefone: '(48) 99999-0000', ...extra });
const frete = (vinculo_id, status, extra = {}) => ({ id: `f-${vinculo_id}-${status}`, vinculo_id, status, criado_em: '2026-12-10T10:00:00Z', ...extra });
const ids = (lista) => lista.map(s => s.op.id);

t('OP esperando cotação sem pedido nenhum aparece', () => {
  const r = opsSemPedido([op('01')], [], 'Almoxarifado');
  assert.deepEqual(ids(r), ['01']);
  assert.equal(r[0].cancelado, null);
});
t('qualquer pedido que não esteja cancelado basta', () => {
  for (const s of ['Cotação', 'Aguardando Aprovação', 'Pronto para Sair', 'Em Trânsito', 'Entregue']) assert.equal(opsSemPedido([op('01')], [frete('01', s)], 'Almoxarifado').length, 0, s);
});
t('só cancelado aparece, com o mais novo dos cancelados', () => {
  const r = opsSemPedido([op('01')], [frete('01', 'Cancelado', { id: 'velho', criado_em: '2026-12-01T10:00:00Z' }), frete('01', 'Cancelado', { id: 'novo', criado_em: '2026-12-09T10:00:00Z' })], 'Almoxarifado');
  assert.equal(r[0].cancelado.id, 'novo');
});
t('cancelado junto de um vivo não conta', () => assert.equal(opsSemPedido([op('01')], [frete('01', 'Cancelado'), frete('01', 'Cotação')], 'Almoxarifado').length, 0));
t('o pedido de outra OP não vale', () => assert.equal(opsSemPedido([op('01')], [frete('02', 'Cotação')], 'Almoxarifado').length, 1));
t('OP em outra etapa não entra', () => {
  for (const s of ['Aguardando Almox', 'Aguardando Embalagem', 'Aguardando Liberacao Comercial', 'Faturado', 'Cancelado']) assert.equal(opsSemPedido([op('01', { status_geral: s })], [], 'Almoxarifado').length, 0, s);
});
t('cada setor vê só o seu; a venda composta fica com o Almoxarifado', () => {
  const radio = op('01', { tipo_projeto: 'Radio' });
  const composta = op('02', { tipo_projeto: 'Radio', itens_vendidos: [{ nome: 'RADIO', setor: 'Telecom' }, { nome: 'SIRENE', setor: 'Almoxarifado' }] });
  assert.deepEqual(ids(opsSemPedido([radio, composta, op('03')], [], 'Almoxarifado')), ['02', '03']);
  assert.deepEqual(ids(opsSemPedido([radio, composta, op('03')], [], 'Telecom')), ['01']);
});
t('a que já está na faixa "Tentar de novo" não repete', () => assert.deepEqual(ids(opsSemPedido([op('01'), op('02')], [], 'Almoxarifado', new Set(['01']))), ['02']));
t('na ordem do número da OP', () => assert.deepEqual(ids(opsSemPedido([op('10'), op('09')], [], 'Almoxarifado')), ['09', '10']));

t('o motivo do cancelamento é o último escrito', () => {
  assert.equal(motivoDoCancelamento(frete('01', 'Cancelado', { observacoes: 'Volume frágil · Cancelado: valor errado · Cancelado: cliente vai retirar ' })), 'cliente vai retirar');
  assert.equal(motivoDoCancelamento(frete('01', 'Cancelado', { observacoes: 'Volume frágil' })), '');
  assert.equal(motivoDoCancelamento(null), '');
});
t('a frase diz por que está parada', () => {
  assert.match(textoDoSemPedido({ op: op('01'), cancelado: null }), /A OP A9901\.2612 \(ZZ CLIENTE\) está esperando cotação de frete, mas não há nenhum pedido de frete/);
  assert.match(textoDoSemPedido({ op: op('01'), cancelado: frete('01', 'Cancelado', { observacoes: 'Cancelado: duplicado' }) }), /o pedido de frete foi cancelado \(duplicado\) e não há outro/);
  assert.match(textoDoSemPedido({ op: op('01', { cliente_nome: '' }), cancelado: frete('01', 'Cancelado') }), /A OP A9901\.2612 está esperando.*foi cancelado e não há outro/);
});

t('quando não há botão', () => {
  assert.equal(motivoQueNaoAbre({ op: op('01'), cancelado: null }, false), '');
  assert.match(motivoQueNaoAbre({ op: op('01', { frete_responsavel: 'FOB' }), cancelado: null }, false), /por conta do cliente/);
  assert.match(motivoQueNaoAbre({ op: op('01'), cancelado: null }, true), /remessas/);
});

t('o pedido leva o endereço e o prazo da OP, ligado a ela', () => {
  const p = payloadDoPedido({ op: op('01'), cancelado: null }, { email: 'zz@zz', nome: 'ZZ Pessoa' });
  assert.equal(p.direcao, 'outbound');
  assert.match(p.descricao, /^OP A9901\.2612 — ZZ CLIENTE \(/);
  assert.equal(p.destino, 'Palhoça / SC');
  assert.equal(p.cep_destino, '88131-000');
  assert.equal(p.destino_endereco, 'Rua ZZ, 10 — Centro — galpão');
  assert.equal(p.destino_destinatario, 'ZZ Recebe');
  assert.equal(p.destino_telefone, '(48) 99999-0000');
  assert.equal(p.data_prevista, '2026-12-22');
  assert.deepEqual([p.vinculo_tipo, p.vinculo_id, p.vinculo_desc], ['op_os', '01', 'OP A9901.2612']);
  assert.deepEqual([p.quantidade_volumes, p.peso_total, p.medida_altura, p.medida_largura, p.medida_comprimento], [null, null, null, null, null]);
  assert.equal(p.observacoes, AVISO_SEM_PESO);
  assert.deepEqual([p.criado_por, p.criado_por_nome], ['zz@zz', 'ZZ Pessoa']);
});
t('com pedido cancelado, copia o peso e as medidas e tira os recados de cancelamento', () => {
  const c = frete('01', 'Cancelado', { quantidade_volumes: 2, peso_total: 30.5, medida_altura: 40, medida_largura: 30, medida_comprimento: 50, observacoes: 'Volume 1: 40 × 30 × 50 cm · Cancelado: duplicado' });
  const p = payloadDoPedido({ op: op('01'), cancelado: c }, null);
  assert.deepEqual([p.quantidade_volumes, p.peso_total, p.medida_altura, p.medida_largura, p.medida_comprimento], [2, 30.5, 40, 30, 50]);
  assert.equal(p.observacoes, 'Volume 1: 40 × 30 × 50 cm');
  assert.deepEqual([p.criado_por, p.criado_por_nome], [null, null]);
  assert.equal(payloadDoPedido({ op: op('01'), cancelado: frete('01', 'Cancelado', { observacoes: 'Cancelado: x' }) }, null).observacoes, null);
});
t('a OP de garantia diz que é garantia', () => assert.match(payloadDoPedido({ op: op('01', { tipo_projeto: 'Garantia' }), cancelado: null }, null).descricao, /^GARANTIA — OP A9901/));
t('sem cidade nem UF o destino fica vazio', () => {
  const p = payloadDoPedido({ op: op('01', { destino_cidade: null, destino_uf: null, destino_cep: null, destino_logradouro: null, destino_numero: null, destino_bairro: null, destino_complemento: null }), cancelado: null }, null);
  assert.deepEqual([p.destino, p.cep_destino, p.destino_endereco], [null, null, null]);
});

t('a pergunta diz o que vai e o que falta', () => {
  const sem = perguntaDoPedido({ op: op('01'), cancelado: null });
  assert.match(sem, /Abrir o pedido de frete da OP A9901\.2612\?.*destino Palhoça\/SC, SEM peso nem medidas/);
  assert.match(perguntaDoPedido({ op: op('01'), cancelado: frete('01', 'Cancelado', { peso_total: 10 }) }), /com o peso e as medidas do pedido cancelado/);
  assert.match(perguntaDoPedido({ op: op('01'), cancelado: frete('01', 'Cancelado') }), /SEM peso nem medidas/);
  assert.doesNotMatch(perguntaDoPedido({ op: op('01', { destino_cidade: '', destino_uf: '' }), cancelado: null }), /destino/);
});

console.log(`${n} grupos de regras ok`);
