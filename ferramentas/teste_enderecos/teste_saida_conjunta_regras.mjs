// As regras puras da saída conjunta de OPs de envio (src/SaidaConjunta.ts, pedido do Matheus em 11/12/2026), sem abrir o sistema nem o banco.
// Rodar: node ferramentas/teste_enderecos/teste_saida_conjunta_regras.mjs   (o Node lê o .ts direto; `resolver_ts.mjs` acha os vizinhos sem a extensão)
// MODULO_SAIDA: um .ts no lugar do de verdade (é assim que plantar_defeitos_saida_conjunta.mjs prova que este teste pega cada defeito).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const S = await import(pathToFileURL(process.env.MODULO_SAIDA || (RAIZ + '/SaidaConjunta.ts')).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const membro = (extra = {}) => ({ id: 'm1', opl: 'A1.2612', cliente_nome: 'Cliente X', status_geral: 'Aguardando Almox', frete_responsavel: 'CIF', destino_cidade: 'Palhoça', destino_uf: 'SC',
  pronta_em: null, no_grupo: true, pausa_motivo: null, excluida: false, estado: 'falta_embalar', fretes: [], ...extra });
const grupo = (membros, extra = {}) => ({ id: 'g1', numero: 'SC-00001', situacao: 'aberta', observacao: null, criado_em: '2026-12-11T10:00:00Z', criado_por: 'Matheus Spinelli',
  saiu_em: null, saiu_por: null, desfeita_em: null, desfeita_por: null, desfeita_motivo: null, historico: [], atualizado_em: '2026-12-11T10:00:00Z', membros, ...extra });

// ── ler a resposta do banco sem confiar nela ──
t('resposta fora do formato é ERRO, nunca "nenhum grupo"', () => {
  assert.equal(S.lerSaidas(null).erro !== '', true);
  assert.equal(S.lerSaidas({}).erro !== '', true);
  assert.equal(S.lerSaidas([{ id: 'g1', numero: 'SC-00001', situacao: 'aberta' }]).erro !== '', true, 'sem a lista de OPs');
  assert.equal(S.lerSaidas([grupo([{ ...membro(), estado: 'qualquer' }])]).erro !== '', true, 'estado desconhecido');
  assert.equal(S.lerSaidas([grupo([{ ...membro(), fretes: null }])]).erro !== '', true, 'sem a lista de fretes');
  assert.deepEqual(S.lerSaidas([]), { saidas: [], erro: '' }, 'lista vazia é "nenhum grupo" de verdade');
  const r = S.lerSaidas([grupo([membro()])]);
  assert.equal(r.erro, '');
  assert.equal(r.saidas[0].membros[0].opl, 'A1.2612');
});
t('candidatas: fora do formato é erro', () => {
  assert.ok(S.lerCandidatas('x').erro);
  assert.ok(S.lerCandidatas([{ id: '1' }]).erro, 'sem o número');
  assert.equal(S.lerCandidatas([{ id: '1', opl: 'A1' }]).candidatas.length, 1);
});

// ── o que cada OP espera ──
t('o texto de cada estado e a cor', () => {
  assert.equal(S.textoDoEstado(membro({ estado: 'pronta', frete_responsavel: 'FOB' })).texto, 'Embalada, esperando o grupo');
  assert.equal(S.textoDoEstado(membro({ estado: 'pronta' })).texto, 'Frete pronto para sair');
  assert.equal(S.textoDoEstado(membro({ estado: 'falta_frete', fretes: [] })).familia, 'erro', 'sem pedido de frete é vermelho');
  assert.equal(S.textoDoEstado(membro({ estado: 'falta_frete', fretes: [{ id: 'f', status: 'Aguardando Aprovação', transportadora: 'T' }] })).texto, 'Frete esperando aprovação');
  assert.equal(S.textoDoEstado(membro({ estado: 'falta_frete', fretes: [{ id: 'f', status: 'Cotação', transportadora: null }] })).texto, 'Frete em cotação');
  assert.equal(S.textoDoEstado(membro({ estado: 'pausada', pausa_motivo: 'cliente' })).familia, 'erro');
  assert.equal(S.textoDoEstado(membro({ estado: 'fora', excluida: true })).texto, 'Excluída');
  assert.equal(S.textoDoEstado(membro({ estado: 'falta_embalar' })).familia, 'atencao');
});
t('prontidão: o grupo sai quando todas as vivas estão prontas', () => {
  const g = grupo([membro({ id: 'a', opl: 'A1', estado: 'pronta' }), membro({ id: 'b', opl: 'A2', estado: 'falta_embalar' })]);
  const p = S.prontidaoDaSaida(g);
  assert.equal(p.podeSair, false);
  assert.equal(p.prontas, 1); assert.equal(p.total, 2);
  assert.ok(p.frase.includes('1 de 2 prontas') && p.frase.includes('A2'), p.frase);
  const g2 = grupo([membro({ id: 'a', estado: 'pronta' }), membro({ id: 'b', estado: 'pronta', frete_responsavel: 'FOB' })]);
  assert.equal(S.prontidaoDaSaida(g2).podeSair, true);
});
t('cancelada e excluída não seguram o grupo; a que já seguiu conta como pronta', () => {
  const g = grupo([membro({ id: 'a', estado: 'pronta' }), membro({ id: 'b', estado: 'fora' }), membro({ id: 'c', estado: 'seguiu' })]);
  const p = S.prontidaoDaSaida(g);
  assert.equal(p.total, 2); assert.equal(p.prontas, 2); assert.equal(p.podeSair, true);
});
t('só "seguiu" não basta para sair (nada a registrar)', () => {
  assert.equal(S.prontidaoDaSaida(grupo([membro({ id: 'a', estado: 'seguiu' }), membro({ id: 'b', estado: 'fora' })])).podeSair, false);
});
t('pausada segura o grupo', () => {
  assert.equal(S.prontidaoDaSaida(grupo([membro({ id: 'a', estado: 'pronta' }), membro({ id: 'b', estado: 'pausada' })])).podeSair, false);
});
t('no grupo aberto só contam as OPs ligadas; tirada não conta', () => {
  const g = grupo([membro({ id: 'a', estado: 'pronta' }), membro({ id: 'b', estado: 'pronta' }), membro({ id: 'c', estado: 'falta_embalar', no_grupo: false })]);
  assert.equal(S.membrosDoGrupo(g).length, 2);
  assert.equal(S.prontidaoDaSaida(g).podeSair, true);
  assert.equal(S.membrosDoGrupo({ ...g, situacao: 'saiu' }).length, 3, 'no grupo que já saiu, todas as que passaram');
});
t('grupo que saiu ou foi desfeito não sai de novo', () => {
  const ms = [membro({ id: 'a', estado: 'pronta' }), membro({ id: 'b', estado: 'pronta' })];
  assert.equal(S.prontidaoDaSaida(grupo(ms, { situacao: 'saiu' })).podeSair, false);
  assert.equal(S.prontidaoDaSaida(grupo(ms, { situacao: 'desfeita' })).podeSair, false);
});
t('o selo do frete: vermelho com o grupo pronto, azul esperando', () => {
  assert.equal(S.seloDoFreteNaSaida(grupo([membro({ id: 'a', estado: 'pronta' }), membro({ id: 'b', estado: 'pronta' })])).familia, 'erro');
  const espera = S.seloDoFreteNaSaida(grupo([membro({ id: 'a', estado: 'pronta' }), membro({ id: 'b', estado: 'falta_frete' })]));
  assert.equal(espera.familia, 'info'); assert.ok(espera.texto.includes('1 de 2'));
});
t('liberar o frete: no grupo fica pronto, fora dele sai', () => {
  assert.equal(S.statusAoLiberarOFrete(true), 'Pronto para Sair');
  assert.equal(S.statusAoLiberarOFrete(false), 'Em Trânsito');
});

// ── a janela do Comercial ──
t('quem abre a janela: OP de envio numa etapa que entra, ou já no grupo', () => {
  assert.equal(S.podeAbrirSaidaConjunta({ fluxo_entrega: 'envio_material', status_geral: 'Aguardando Almox' }), true);
  assert.equal(S.podeAbrirSaidaConjunta({ fluxo_entrega: 'envio_adaptacao_terceiro', status_geral: 'Em Espera PCP' }), true);
  assert.equal(S.podeAbrirSaidaConjunta({ tipo_projeto: 'Venda para Envio', status_geral: 'Aguardando Embalagem' }), true, 'Venda para Envio vale como envio de material');
  assert.equal(S.podeAbrirSaidaConjunta({ fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Almox' }), false, 'adaptação não');
  assert.equal(S.podeAbrirSaidaConjunta({ fluxo_entrega: 'envio_material', status_geral: 'Aguardando Liberacao Comercial' }), false, 'já saiu');
  assert.equal(S.podeAbrirSaidaConjunta({ fluxo_entrega: 'envio_material', status_geral: 'Aguardando Almox', excluida_em: 'x' }), false, 'excluída');
  assert.equal(S.podeAbrirSaidaConjunta({ saida_conjunta_id: 'g1', status_geral: 'Faturado' }), true, 'quem está no grupo sempre vê o grupo');
});
t('de 2 a 30 OPs', () => {
  assert.ok(S.erroDoPedido(1)); assert.equal(S.erroDoPedido(2), ''); assert.equal(S.erroDoPedido(30), ''); assert.ok(S.erroDoPedido(31));
});
t('motivo de 5 letras', () => { assert.ok(S.erroDoMotivo('abc')); assert.ok(S.erroDoMotivo('   ')); assert.equal(S.erroDoMotivo('mudou o combinado'), ''); });
t('a lista põe primeiro o mesmo cliente, depois o mesmo destino', () => {
  const lista = [
    { id: '1', opl: 'A9', cliente_nome: 'Outro', destino_cidade: 'Lages', destino_uf: 'SC' },
    { id: '2', opl: 'A8', cliente_nome: 'Outro', destino_cidade: 'Palhoça', destino_uf: 'SC' },
    { id: '3', opl: 'A7', cliente_nome: 'CLIENTE X', destino_cidade: 'Curitiba', destino_uf: 'PR' },
  ];
  assert.deepEqual(S.ordenarCandidatas(lista, { cliente_nome: 'Cliente X', destino_cidade: 'Palhoça', destino_uf: 'SC' }).map(c => c.opl), ['A7', 'A8', 'A9']);
});
t('a busca acha pelo número, cliente e destino', () => {
  const c = { id: '1', opl: 'A1800.2612', cliente_nome: 'Prefeitura de Palhoça', destino_cidade: 'Palhoça', destino_uf: 'SC', status_geral: 'Aguardando Almox' };
  assert.equal(S.candidataCombina(c, '1800'), true);
  assert.equal(S.candidataCombina(c, 'prefeitura palhoca'), true);
  assert.equal(S.candidataCombina(c, 'lages'), false);
});
t('o aviso de mistura só avisa quando há clientes ou destinos diferentes', () => {
  assert.equal(S.avisoDeMistura([{ cliente_nome: 'X', destino_cidade: 'A', destino_uf: 'SC' }, { cliente_nome: 'x', destino_cidade: 'a', destino_uf: 'sc' }]), '');
  assert.ok(S.avisoDeMistura([{ cliente_nome: 'X' }, { cliente_nome: 'Y' }]).includes('2 clientes diferentes'));
});

// ── a embalagem ──
t('a OP do grupo sai inteira: remessa parcial, item faltando, data passada e rastreio são recusados', () => {
  assert.equal(S.erroDaEmbalagemNaSaida({ parcial: false, comFaltando: false, jaSaiu: false, comRastreio: false }), '');
  for (const k of ['parcial', 'comFaltando', 'jaSaiu', 'comRastreio']) {
    const x = { parcial: false, comFaltando: false, jaSaiu: false, comRastreio: false, [k]: true };
    assert.ok(S.erroDaEmbalagemNaSaida(x).includes('saída conjunta'), k);
  }
});

// ── a mesma lista do banco ──
t('as etapas e os fluxos são os mesmos do banco (op_saida_conjunta.sql)', () => {
  const sql = fs.readFileSync(fileURLToPath(new URL('../../supabase/sql/op_saida_conjunta.sql', import.meta.url)), 'utf8');
  const lista = "(" + S.ETAPAS_QUE_ENTRAM.map(e => `'${e}'`).join(', ') + ")";
  assert.equal(sql.split(lista).length - 1, 3, 'a lista de etapas aparece igual nas três funções do banco');
  assert.ok(sql.includes("in ('envio_material', 'envio_adaptacao_terceiro')"));
  assert.deepEqual(S.FLUXOS_DA_SAIDA_CONJUNTA, ['envio_material', 'envio_adaptacao_terceiro']);
});
t('o módulo é puro (não importa tela nem banco)', () => {
  const fonte = fs.readFileSync(`${RAIZ}/SaidaConjunta.ts`, 'utf8');
  const imports = [...fonte.matchAll(/^import (?!type)[^\n]*from '([^']+)'/gm)].map(m => m[1]);
  assert.deepEqual(imports.sort(), ['./FluxoEntrega', './SearchUtils']);
});
t('o "ainda não saiu" das remessas conhece o frete pronto para sair', () => {
  const fonte = fs.readFileSync(`${RAIZ}/Remessas.ts`, 'utf8');
  assert.ok(/FRETE_AINDA_NAO_SAIU = \[[^\]]*'Pronto para Sair'/.test(fonte));
});

console.log(ok + ' conferências passaram' + (process.exitCode ? ' (com falhas acima)' : ''));
