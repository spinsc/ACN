// Prova as regras puras do quadro do Desenvolvimento (src/DesenvolvimentoQuadro.ts, pedido do usuário em 03/12/2026) sem abrir o sistema nem o banco: a coluna de cada demanda, os selos do cartão,
// a ordem, as colunas que aparecem em cada filtro, a janela das concluídas e o que se diz quando um cartão é solto noutra coluna (nunca grava).
// Rodar: node teste_desenvolvimento_quadro_regras.mjs   (o Node lê o .ts direto; `resolver_ts.mjs` ensina a achar os vizinhos sem a extensão; não precisa de build)
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
// MODULO_DEV_QUADRO: um caminho de arquivo .ts no lugar do código de verdade (para provar que o teste pega defeito plantado)
const Q = await import(pathToFileURL(process.env.MODULO_DEV_QUADRO || (RAIZ + '/DesenvolvimentoQuadro.ts')).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const NOMES = ['Concepção', 'Criação', 'Desenvolvimento', 'Prototipagem', 'Validação', 'Produção', 'Acabamento', 'Entrega'];
const HOJE = '2026-12-03';
const AGORA = Date.parse('2026-12-03T15:00:00-03:00');
/** Uma demanda com as 8 etapas; `feitas` = quantas já foram concluídas (a seguinte fica em andamento se `andando`). */
const demanda = ({ feitas = 0, andando = true, tipo = 'produto', ...extra } = {}) => ({
  id: 'd1', titulo: 'Suporte da barra', origem: 'manual', situacao: 'ativa', tipo_desenvolvimento: tipo, atualizado_em: '2026-12-02T12:00:00-03:00', criado_em: '2026-11-20T12:00:00-03:00',
  etapas: NOMES.map((nome, i) => ({ nome, status: i < feitas ? 'concluida' : (i === feitas && andando ? 'em_andamento' : 'pendente'), responsavel: i === feitas && andando ? 'Ana' : '', data_prevista: i === feitas && andando ? '2026-12-20' : null })),
  historico: [], mudancas: [], ...extra,
});
const alertas = () => ({ atrasadaEtapa: 0, prazoVencido: 0, parada: 0, esperandoDecisao: false, esperandoMinha: false, custoAcima: false, ressalvas: 0, mudancaPendente: false, pausada: false, esperandoMaterial: false, materialChegouDias: null });
const chaves = (d, al = alertas()) => Q.selosDoCartao(d, { ...alertas(), ...al }).map(s => s.chave);

// ── a coluna ──
t('demanda nova (nenhuma etapa concluída, a Concepção pendente) fica na Concepção', () => assert.equal(Q.colunaDaDemanda(demanda({ feitas: 0, andando: false })), 'e1'));
t('a coluna é a primeira etapa não concluída, de 1 a 8', () => { for (let i = 0; i < 8; i++) assert.equal(Q.colunaDaDemanda(demanda({ feitas: i })), 'e' + (i + 1), 'feitas ' + i); });
t('todas as etapas concluídas = Concluídas', () => assert.equal(Q.colunaDaDemanda(demanda({ feitas: 8 })), 'concluida'));
t('tipo "a definir" = coluna A definir, mesmo com as etapas pendentes', () => assert.equal(Q.colunaDaDemanda(demanda({ tipo: 'a_definir', andando: false })), 'a_definir'));
t('cancelada = coluna Canceladas, mesmo no meio das etapas e mesmo a definir', () => {
  assert.equal(Q.colunaDaDemanda(demanda({ feitas: 3, situacao: 'cancelada' })), 'cancelada');
  assert.equal(Q.colunaDaDemanda(demanda({ tipo: 'a_definir', situacao: 'cancelada' })), 'cancelada');
});
t('pausada continua na coluna da etapa (a pausa é selo, não coluna)', () => assert.equal(Q.colunaDaDemanda(demanda({ feitas: 2, situacao: 'pausada' })), 'e3'));
t('pedido do PCP aberto = Pedidos do PCP; concluído = Concluídas; cancelado = Canceladas', () => {
  assert.equal(Q.colunaDaDemanda({ id: 'p', origem: 'pcp', concluida: false, etapas: [] }), 'pcp');
  assert.equal(Q.colunaDaDemanda({ id: 'p', origem: 'pcp', concluida: true, etapas: [] }), 'concluida');
  assert.equal(Q.colunaDaDemanda({ id: 'p', origem: 'pcp', concluida: false, situacao: 'cancelada', etapas: [] }), 'cancelada');
});
t('demanda sem etapas (não deveria existir) nunca some: cai em A definir', () => {
  assert.equal(Q.colunaDaDemanda({ id: 'x', origem: 'manual', tipo_desenvolvimento: 'produto', etapas: [] }), 'a_definir');
  assert.equal(Q.colunaDaDemanda({ id: 'x', origem: 'manual', tipo_desenvolvimento: 'produto' }), 'a_definir');
});
t('toda demanda cai numa coluna que existe no quadro', () => {
  const ids = new Set(Q.COLUNAS_DEV.map(c => c.id));
  for (const d of [demanda(), demanda({ feitas: 5 }), demanda({ feitas: 8 }), demanda({ tipo: 'a_definir' }), demanda({ situacao: 'cancelada' }), { id: 'p', origem: 'pcp', etapas: [] }]) assert.ok(ids.has(Q.colunaDaDemanda(d)));
});
t('o quadro tem 12 colunas, na ordem: A definir, as 8 etapas, PCP, Concluídas, Canceladas', () => {
  assert.deepEqual(Q.COLUNAS_DEV.map(c => c.id), ['a_definir', 'e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8', 'pcp', 'concluida', 'cancelada']);
  assert.equal(Q.COLUNA_POR_ID.e1.rotulo, '1. Concepção');
  assert.equal(Q.COLUNA_POR_ID.e8.rotulo, '8. Entrega');
});

// ── situação (a mesma conta da Lista) ──
t('estaFinalizada: etapas todas concluídas, ou o pedido do PCP marcado concluído', () => {
  assert.equal(Q.estaFinalizada(demanda({ feitas: 8 })), true);
  assert.equal(Q.estaFinalizada(demanda({ feitas: 7 })), false);
  assert.equal(Q.estaFinalizada({ origem: 'pcp', concluida: true, etapas: [] }), true);
  assert.equal(Q.estaFinalizada({ origem: 'pcp', concluida: false, etapas: NOMES.map(n => ({ nome: n, status: 'concluida' })) }), false);   // o PCP fecha pelos itens, nunca pelas etapas
  assert.equal(Q.estaFinalizada({ origem: 'manual', etapas: [] }), false);
});
t('estaCancelada e indiceDaEtapaAtiva', () => {
  assert.equal(Q.estaCancelada({ situacao: 'cancelada' }), true);
  assert.equal(Q.estaCancelada({ situacao: 'pausada' }), false);
  assert.equal(Q.indiceDaEtapaAtiva(demanda({ feitas: 3 })), 3);
  assert.equal(Q.indiceDaEtapaAtiva(demanda({ feitas: 8 })), -1);
});

// ── os selos ──
t('demanda sem alerta não leva selo', () => assert.deepEqual(chaves(demanda()), []));
t('cada alerta vira o seu selo, com a família certa (vermelho só para o que exige ação)', () => {
  const por = (al) => Object.fromEntries(Q.selosDoCartao(demanda(), { ...alertas(), ...al }).map(s => [s.chave, s.familia]));
  assert.deepEqual(por({ atrasadaEtapa: 3 }), { atrasada: 'erro' });
  assert.deepEqual(por({ prazoVencido: 1 }), { prazo: 'erro' });
  assert.deepEqual(por({ custoAcima: true }), { custo: 'erro' });
  assert.deepEqual(por({ materialChegouDias: 0 }), { material: 'erro' });
  assert.deepEqual(por({ esperandoMinha: true, esperandoDecisao: true }), { minha: 'atencao' });   // a decisão que é da pessoa substitui a genérica
  assert.deepEqual(por({ esperandoDecisao: true }), { decisao: 'info' });
  assert.deepEqual(por({ pausada: true }), { pausada: 'atencao' });
  assert.deepEqual(por({ esperandoMaterial: true }), { espera: 'atencao' });
  assert.deepEqual(por({ parada: 9 }), { parada: 'atencao' });
  assert.deepEqual(por({ ressalvas: 2 }), { ressalva: 'atencao' });
  assert.deepEqual(por({ mudancaPendente: true }), { mudanca: 'info' });
  assert.deepEqual(por({ mudancaPendente: true, esperandoDecisao: true }), { decisao: 'info' });   // com decisão esperando, a mudança aprovada não repete
});
t('as frases dizem os dias, no singular e no plural', () => {
  const texto = (al, chave) => Q.selosDoCartao(demanda(), { ...alertas(), ...al }).find(s => s.chave === chave).texto;
  assert.equal(texto({ atrasadaEtapa: 1 }, 'atrasada'), 'Etapa atrasada 1 dia');
  assert.equal(texto({ atrasadaEtapa: 5 }, 'atrasada'), 'Etapa atrasada 5 dias');
  assert.equal(texto({ materialChegouDias: 0 }, 'material'), 'Material chegou hoje');
  assert.equal(texto({ materialChegouDias: 1 }, 'material'), 'Material chegou há 1 dia');
  assert.equal(texto({ ressalvas: 1 }, 'ressalva'), '1 ressalva aberta');
  assert.equal(texto({ ressalvas: 3 }, 'ressalva'), '3 ressalvas abertas');
});
t('pedeAcao: só o selo vermelho conta', () => {
  assert.equal(Q.pedeAcao(Q.selosDoCartao(demanda(), { ...alertas(), parada: 8, esperandoDecisao: true, pausada: true })), false);
  assert.equal(Q.pedeAcao(Q.selosDoCartao(demanda(), { ...alertas(), parada: 8, atrasadaEtapa: 2 })), true);
});

// ── o progresso e o responsável ──
t('progresso: etapas concluídas sobre o total; pedido do PCP não tem', () => {
  assert.deepEqual(Q.progressoDaDemanda(demanda({ feitas: 3 })), { feitas: 3, total: 8, pct: 38 });
  assert.deepEqual(Q.progressoDaDemanda(demanda({ feitas: 8 })), { feitas: 8, total: 8, pct: 100 });
  assert.equal(Q.progressoDaDemanda({ origem: 'pcp', etapas: [] }), null);
  assert.equal(Q.progressoDaDemanda({ origem: 'manual', etapas: [] }), null);
});
t('responsável: o da etapa em andamento, com a previsão; etapa pendente sem responsável = ninguém', () => {
  assert.deepEqual(Q.responsavelDaEtapaAtiva(demanda({ feitas: 2 })), { nome: 'Ana', previsao: '2026-12-20', iniciada: true });
  assert.equal(Q.responsavelDaEtapaAtiva(demanda({ feitas: 2, andando: false })), null);
  assert.equal(Q.responsavelDaEtapaAtiva(demanda({ feitas: 8 })), null);
  assert.equal(Q.responsavelDaEtapaAtiva({ origem: 'pcp', etapas: [] }), null);
  const comResp = demanda({ feitas: 1, andando: false }); comResp.etapas[1].responsavel = 'Bia';
  assert.deepEqual(Q.responsavelDaEtapaAtiva(comResp), { nome: 'Bia', previsao: null, iniciada: false });
});

// ── a ordem ──
t('na coluna, quem pede ação vem antes; depois quem foi mexido por último; empate pelo id', () => {
  const a = { d: demanda({ id: 'a', atualizado_em: '2026-12-01T10:00:00Z' }), al: alertas() };
  const b = { d: demanda({ id: 'b', atualizado_em: '2026-12-02T10:00:00Z' }), al: alertas() };
  const c = { d: demanda({ id: 'c', atualizado_em: '2026-11-01T10:00:00Z' }), al: { ...alertas(), atrasadaEtapa: 4 } };
  const e = { d: demanda({ id: 'e', atualizado_em: '2026-12-02T10:00:00Z' }), al: alertas() };
  assert.deepEqual(Q.ordenarDaColuna([a, b, c, e]).map(x => x.d.id), ['c', 'b', 'e', 'a']);
  assert.deepEqual(Q.ordenarDaColuna([e, c, b, a]).map(x => x.d.id), ['c', 'b', 'e', 'a']);   // a ordem não depende da de entrada
});
t('ordenar não muda a lista de entrada', () => { const l = [{ d: demanda({ id: 'z' }), al: alertas() }, { d: demanda({ id: 'y' }), al: alertas() }]; Q.ordenarDaColuna(l); assert.deepEqual(l.map(x => x.d.id), ['z', 'y']); });

// ── as colunas de cada filtro ──
t('Todas: tudo menos Pedidos do PCP e Canceladas quando não há (senão seriam colunas vazias à direita)', () => {
  assert.deepEqual(Q.colunasVisiveis('todas', false, false).map(c => c.id), ['a_definir', 'e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8', 'concluida']);
  assert.deepEqual(Q.colunasVisiveis('todas', true, true).map(c => c.id), ['a_definir', 'e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8', 'pcp', 'concluida', 'cancelada']);
});
t('Em andamento esconde Concluídas e Canceladas; Concluídas e Canceladas mostram só a sua coluna (mesmo vazia)', () => {
  assert.deepEqual(Q.colunasVisiveis('andamento', true, true).map(c => c.id), ['a_definir', 'e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'e8', 'pcp']);
  assert.deepEqual(Q.colunasVisiveis('concluidas', true, true).map(c => c.id), ['concluida']);
  assert.deepEqual(Q.colunasVisiveis('canceladas', false, false).map(c => c.id), ['cancelada']);
});

// ── a janela das concluídas ──
t('concluída de até 30 dias entra no quadro; mais antiga só com o botão; sem data legível entra (nunca some por falta de data)', () => {
  const recente = demanda({ feitas: 8, atualizado_em: '2026-11-10T12:00:00-03:00' });   // 23 dias
  const velha = demanda({ feitas: 8, atualizado_em: '2026-10-01T12:00:00-03:00' });     // 63 dias
  const trinta = demanda({ feitas: 8, atualizado_em: '2026-11-03T12:00:00-03:00' });    // 30 dias e 3 horas
  assert.equal(Q.concluidaNaJanela(recente, AGORA, false), true);
  assert.equal(Q.concluidaNaJanela(velha, AGORA, false), false);
  assert.equal(Q.concluidaNaJanela(velha, AGORA, true), true);
  assert.equal(Q.concluidaNaJanela(trinta, AGORA, false), true);
  assert.equal(Q.concluidaNaJanela(demanda({ feitas: 8, atualizado_em: null, criado_em: null }), AGORA, false), true);
  assert.equal(Q.concluidaNaJanela(demanda({ feitas: 8, atualizado_em: 'lixo', criado_em: null }), AGORA, false), true);
});
t('diasDesde: dias inteiros, nunca negativo, vazio = null', () => {
  assert.equal(Q.diasDesde('2026-12-03T12:00:00-03:00', AGORA), 0);
  assert.equal(Q.diasDesde('2026-12-01T12:00:00-03:00', AGORA), 2);
  assert.equal(Q.diasDesde('2027-01-01T12:00:00-03:00', AGORA), 0);
  assert.equal(Q.diasDesde(null, AGORA), null);
  assert.equal(Q.diasDesde('', AGORA), null);
});
t('dataBR', () => { assert.equal(Q.dataBR('2026-12-20'), '20/12/2026'); assert.equal(Q.dataBR('2026-12-20T10:00:00Z'), '20/12/2026'); assert.equal(Q.dataBR(null), '—'); assert.equal(Q.dataBR('xx'), '—'); });

// ── soltar o cartão ──
t('só arrasta a demanda em andamento: concluída, cancelada e pedido do PCP não', () => {
  assert.equal(Q.podeArrastar(demanda({ feitas: 2 })), true);
  assert.equal(Q.podeArrastar(demanda({ tipo: 'a_definir' })), true);
  assert.equal(Q.podeArrastar(demanda({ feitas: 8 })), false);
  assert.equal(Q.podeArrastar(demanda({ situacao: 'cancelada' })), false);
  assert.equal(Q.podeArrastar({ origem: 'pcp', etapas: [] }), false);
});
t('soltar na própria coluna não diz nada', () => assert.equal(Q.avisoDeSolta(demanda({ feitas: 2 }), 'e3'), null));
t('soltar adiante: diz qual etapa falta concluir (uma ou várias)', () => {
  const um = Q.avisoDeSolta(demanda({ feitas: 2 }), 'e4');
  assert.match(um, /Para chegar em Prototipagem é preciso concluir antes a etapa Desenvolvimento/);
  assert.match(um, /entregáveis/);
  const varias = Q.avisoDeSolta(demanda({ feitas: 1 }), 'e6');
  assert.match(varias, /Para chegar em Produção é preciso concluir antes as etapas Criação e as seguintes/);
});
t('soltar para trás: manda para "Voltar etapa" do menu, com motivo', () => assert.match(Q.avisoDeSolta(demanda({ feitas: 4 }), 'e2'), /pelo menu ⋯ da demanda \(“Voltar etapa”\) e pede o motivo/));
t('soltar em Concluídas, Canceladas, PCP e A definir: cada um diz o caminho certo', () => {
  const d = demanda({ feitas: 2 });
  assert.match(Q.avisoDeSolta(d, 'concluida'), /não dá para pular as etapas arrastando/);
  assert.match(Q.avisoDeSolta(d, 'cancelada'), /Cancelar é pelo menu .* pede o motivo; nada é apagado/);
  assert.match(Q.avisoDeSolta(d, 'pcp'), /só dos pedidos que o PCP fez/);
  assert.match(Q.avisoDeSolta(d, 'a_definir'), /Alterar o tipo/);
});
t('de A definir para uma etapa: manda escolher o tipo e iniciar a Concepção', () => assert.match(Q.avisoDeSolta(demanda({ tipo: 'a_definir', andando: false }), 'e3'), /Primeiro escolha o tipo de desenvolvimento/));
t('todo aviso abre dizendo qual demanda foi aberta', () => {
  for (const col of ['a_definir', 'e1', 'e5', 'concluida', 'cancelada', 'pcp']) { const f = Q.avisoDeSolta(demanda({ feitas: 3, titulo: 'Rack lateral' }), col); assert.match(f, /^Abri “Rack lateral” para você\./, col); }
});
t('soltar NUNCA devolve um patch nem pede gravação (a regra só devolve texto)', () => { for (const col of Q.COLUNAS_DEV.map(c => c.id)) { const r = Q.avisoDeSolta(demanda({ feitas: 2 }), col); assert.ok(r === null || typeof r === 'string'); } });

console.log(`${ok} conferências passaram` + (process.exitCode ? ' (HOUVE FALHAS)' : ''));
