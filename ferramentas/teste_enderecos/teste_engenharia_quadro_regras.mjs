// Prova as regras puras do quadro da Engenharia (src/EngenhariaQuadro.ts, pedido da Engenharia em 11/12/2026) sem abrir o sistema nem o banco: em que coluna cada item fica (tarefa, demanda,
// projeto, OP), os selos de prazo, a ordem, os filtros, a Agenda por pessoa e o que acontece ao soltar um cartão noutra coluna (grava ou abre o item).
// Rodar: node teste_engenharia_quadro_regras.mjs   (o Node lê o .ts direto; `resolver_ts.mjs` ensina a achar os vizinhos sem a extensão)
// MODULO_ENG_QUADRO: um caminho de .ts no lugar do código de verdade (para provar que o teste pega defeito plantado).
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const Q = await import(pathToFileURL(process.env.MODULO_ENG_QUADRO || (RAIZ + '/EngenhariaQuadro.ts')).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };
const HOJE = '2026-12-11';
const NOMES = ['Concepção', 'Criação', 'Desenvolvimento', 'Prototipagem', 'Validação', 'Produção', 'Acabamento', 'Entrega'];
const alertas = () => ({ atrasadaEtapa: 0, prazoVencido: 0, parada: 0, esperandoDecisao: false, esperandoMinha: false, custoAcima: false, ressalvas: 0, mudancaPendente: false, pausada: false, esperandoMaterial: false, materialChegouDias: null });
const tarefa = (x = {}) => Q.itemDaTarefa({ id: 't1', titulo: 'Desenho do suporte', status: 'nao_iniciada', responsavel_nome: 'Ana', prazo: null, pausas: [], ...x });
const demanda = (x = {}) => Q.itemDaDemanda({ id: 'd1', titulo: 'Revisar chicote', status: 'Pendente', responsavel_nome: 'Bruno', prazo: null, trechos: [], etapas: [], ...x }, new Date('2026-12-11T10:00:00-03:00'));
const projeto = ({ feitas = 0, andando = true, tipo = 'produto', ...extra } = {}) => Q.itemDoProjeto({
  id: 'p1', titulo: 'Suporte da barra', origem: 'manual', situacao: 'ativa', tipo_desenvolvimento: tipo, atualizado_em: '2026-12-10T12:00:00-03:00', criado_em: '2026-11-20T12:00:00-03:00',
  etapas: NOMES.map((nome, i) => ({ nome, status: i < feitas ? 'concluida' : (i === feitas && andando ? 'em_andamento' : 'pendente'), responsavel: i === feitas && andando ? 'Carla' : '', data_prevista: i === feitas && andando ? '2026-12-09' : null })),
  historico: [], mudancas: [], ...extra,
}, alertas());
const chaves = (it) => Q.selosDoItem(it, HOJE).map(s => s.chave);

// ── a coluna de cada tipo ──
t('tarefa: não iniciada, em andamento, pausada e concluída vão para as quatro colunas', () => {
  assert.equal(tarefa().situacao, 'a_fazer'); assert.equal(tarefa({ status: 'em_andamento' }).situacao, 'andamento');
  assert.equal(tarefa({ status: 'pausada' }).situacao, 'pausada'); assert.equal(tarefa({ status: 'concluida' }).situacao, 'concluida');
});
t('tarefa pausada mostra o motivo; a automática diz que foi o fim do horário', () => {
  assert.equal(tarefa({ status: 'pausada', pausas: [{ motivo: 'reunião', pausado_em: 'x' }] }).porQuePausada, 'reunião');
  assert.match(tarefa({ status: 'pausada', pausas: [{ automatica: true, pausado_em: 'x' }] }).porQuePausada, /automática/);
});
t('tarefa: o prazo vem da coluna nova', () => assert.equal(tarefa({ prazo: '2026-12-20' }).prazo, '2026-12-20'));
t('demanda pendente = A fazer; concluída = Concluída', () => { assert.equal(demanda().situacao, 'a_fazer'); assert.equal(demanda({ status: 'Concluída' }).situacao, 'concluida'); });
t('demanda em andamento com o relógio rodando = Em andamento; com o relógio parado = Pausada', () => {
  assert.equal(demanda({ status: 'Em Andamento', data_inicio: '2026-12-11T09:00:00-03:00', trechos: [{ de: '2026-12-11T09:00:00-03:00', ate: null }] }).situacao, 'andamento');
  assert.equal(demanda({ status: 'Em Andamento', data_inicio: '2026-12-10T09:00:00-03:00', trechos: [{ de: '2026-12-10T09:00:00-03:00', ate: '2026-12-10T10:00:00-03:00' }] }).situacao, 'pausada');
});
t('demanda: o prazo (instante) vira o dia de Brasília', () => assert.equal(demanda({ prazo: '2026-12-20T15:00:00+00:00' }).prazo, '2026-12-20'));
t('demanda com etapas: sem prazo geral, vale o mais próximo entre as etapas abertas', () => {
  const it = demanda({ etapas: [{ status: 'Concluída', prazo: '2026-12-01T12:00:00-03:00' }, { status: 'Pendente', prazo: '2026-12-18T12:00:00-03:00' }, { status: 'Pendente', prazo: '2026-12-15T12:00:00-03:00' }] });
  assert.equal(it.prazo, '2026-12-15'); assert.equal(it.temEtapas, true);
});
t('projeto com a etapa em andamento = Em andamento, com o responsável e a data prevista da etapa', () => {
  const it = projeto({ feitas: 2 });
  assert.equal(it.situacao, 'andamento'); assert.equal(it.responsavel, 'Carla'); assert.equal(it.prazo, '2026-12-09'); assert.match(it.detalhe, /3\. Desenvolvimento/);
});
t('projeto com a etapa pendente = A fazer', () => assert.equal(projeto({ feitas: 1, andando: false }).situacao, 'a_fazer'));
t('projeto pausado por gerente, esperando material ou com a porta pedida = Pausada', () => {
  assert.equal(projeto({ situacao: 'pausada' }).situacao, 'pausada');
  const esp = projeto({ espera_material: { itens: [{ pedido_id: 'x', posicao: 0 }] } }); assert.equal(esp.situacao, 'pausada'); assert.match(esp.porQuePausada, /material/);
  const pedido = projeto(); pedido.bruto.etapas[0].porta = { pedida_em: '2026-12-10' };
  assert.equal(Q.itemDoProjeto(pedido.bruto, alertas()).situacao, 'pausada');
});
t('projeto com todas as etapas concluídas = Concluída', () => assert.equal(projeto({ feitas: 8, andando: false }).situacao, 'concluida'));
t('pedido do PCP: A fazer até algum item começar', () => {
  const base = { id: 'p2', titulo: 'Pedido', origem: 'pcp', concluida: false, situacao: 'ativa', etapas: [] };
  assert.equal(Q.itemDoProjeto(base, alertas(), false).situacao, 'a_fazer'); assert.equal(Q.itemDoProjeto(base, alertas(), true).situacao, 'andamento');
});
t('OP: em espera = A fazer; em análise = Em andamento', () => {
  assert.equal(Q.itemDaOp({ id: 'o1', opl: 'A1.2612', status_geral: 'Em Espera Engenharia' }).situacao, 'a_fazer');
  assert.equal(Q.itemDaOp({ id: 'o1', opl: 'A1.2612', status_geral: 'Em Analise Engenharia' }).situacao, 'andamento');
});
t('projeto cancelado não entra no quadro', () => { assert.equal(Q.projetoEntraNoQuadro({ situacao: 'cancelada' }), false); assert.equal(Q.projetoEntraNoQuadro({ situacao: 'ativa' }), true); });

// ── selos de prazo ──
t('prazo que passou = Atrasada (vermelho), com os dias', () => { const s = Q.selosDoItem(tarefa({ prazo: '2026-12-08' }), HOJE); assert.equal(s[0].chave, 'atrasada'); assert.equal(s[0].familia, 'erro'); assert.match(s[0].texto, /3 dias/); });
t('prazo hoje = Vence hoje (vermelho)', () => { const s = Q.selosDoItem(tarefa({ prazo: HOJE }), HOJE); assert.equal(s[0].chave, 'hoje'); assert.equal(s[0].familia, 'erro'); });
t('prazo em até 3 dias = âmbar; em 4 dias, sem selo de prazo', () => {
  assert.equal(Q.selosDoItem(tarefa({ prazo: '2026-12-14' }), HOJE)[0].familia, 'atencao');
  assert.equal(chaves(tarefa({ prazo: '2026-12-15' })).some(c => ['vence', 'hoje', 'atrasada'].includes(c)), false);
});
t('sem prazo e sem responsável ganham selo; OP não', () => {
  assert.deepEqual(chaves(tarefa({ responsavel_nome: '' })), ['semprazo', 'semresp']);
  assert.deepEqual(chaves(Q.itemDaOp({ id: 'o', opl: 'X', status_geral: 'Em Espera Engenharia' })), []);
});
t('concluída não leva selo de prazo nem de responsável', () => assert.deepEqual(chaves(tarefa({ status: 'concluida', prazo: '2026-12-01', responsavel_nome: '' })), []));
t('itemPedeAcao só com vermelho', () => { assert.equal(Q.itemPedeAcao(tarefa({ prazo: '2026-12-01' }), HOJE), true); assert.equal(Q.itemPedeAcao(tarefa({ prazo: '2026-12-13' }), HOJE), false); });

// ── ordem, janela das concluídas, filtros ──
t('na coluna: quem pede ação primeiro, depois o prazo mais perto, sem prazo por último', () => {
  const a = tarefa({ id: 'a', titulo: 'A', prazo: '2026-12-20' }), b = tarefa({ id: 'b', titulo: 'B', prazo: '2026-12-01' }), c = tarefa({ id: 'c', titulo: 'C' }), d = tarefa({ id: 'd', titulo: 'D', prazo: '2026-12-13' });
  assert.deepEqual(Q.ordenarItens([a, c, d, b], HOJE).map(x => x.id), ['b', 'd', 'a', 'c']);
});
t('concluída há mais de 30 dias sai do quadro; a recente fica', () => {
  assert.equal(Q.concluidaRecente(tarefa({ status: 'concluida', data_conclusao: '2026-10-01T12:00:00-03:00' }), HOJE), false);
  assert.equal(Q.concluidaRecente(tarefa({ status: 'concluida', data_conclusao: '2026-12-01T12:00:00-03:00' }), HOJE), true);
});
const F = (x = {}) => ({ tipo: 'todos', pessoa: '', foco: 'todos', busca: '', ...x });
t('filtro por tipo e por pessoa (sem acento e maiúscula)', () => {
  assert.equal(Q.passaNosFiltros(tarefa(), F({ tipo: 'demanda' }), HOJE), false);
  assert.equal(Q.passaNosFiltros(tarefa({ responsavel_nome: 'Ana Lúcia' }), F({ pessoa: 'ana lucia' }), HOJE), true);
  assert.equal(Q.passaNosFiltros(tarefa({ responsavel_nome: '' }), F({ pessoa: '__sem__' }), HOJE), true);
  assert.equal(Q.passaNosFiltros(tarefa(), F({ pessoa: '__sem__' }), HOJE), false);
});
t('foco: atrasados (inclui hoje), 7 dias e sem prazo; concluída nunca entra no foco', () => {
  assert.equal(Q.passaNosFiltros(tarefa({ prazo: HOJE }), F({ foco: 'atrasados' }), HOJE), true);
  assert.equal(Q.passaNosFiltros(tarefa({ prazo: '2026-12-12' }), F({ foco: 'atrasados' }), HOJE), false);
  assert.equal(Q.passaNosFiltros(tarefa({ prazo: '2026-12-18' }), F({ foco: 'semana' }), HOJE), true);
  assert.equal(Q.passaNosFiltros(tarefa({ prazo: '2026-12-19' }), F({ foco: 'semana' }), HOJE), false);
  assert.equal(Q.passaNosFiltros(tarefa(), F({ foco: 'sem_prazo' }), HOJE), true);
  assert.equal(Q.passaNosFiltros(tarefa({ status: 'concluida' }), F({ foco: 'sem_prazo' }), HOJE), false);
});
t('busca por palavras, sem acento', () => { assert.equal(Q.passaNosFiltros(tarefa(), F({ busca: 'desenho SUPORTE' }), HOJE), true); assert.equal(Q.passaNosFiltros(tarefa(), F({ busca: 'chicote' }), HOJE), false); });
t('resumo: abertos, atrasados, hoje, semana e sem prazo', () => {
  const r = Q.resumoDoQuadro([tarefa({ id: 1, prazo: '2026-12-01' }), tarefa({ id: 2, prazo: HOJE }), tarefa({ id: 3, prazo: '2026-12-15' }), tarefa({ id: 4 }), tarefa({ id: 5, status: 'concluida' })], HOJE);
  assert.deepEqual([r.abertos, r.atrasados, r.hoje, r.semana, r.semPrazo], [4, 1, 1, 2, 1]);
});

// ── Agenda por pessoa ──
t('Agenda: uma linha por pessoa, "Sem responsável" por último, item no dia do prazo e sobrecarga com 3 no mesmo dia', () => {
  const dias = ['2026-12-14', '2026-12-15', '2026-12-16'];
  const itens = [tarefa({ id: 1, responsavel_nome: 'Zé', prazo: '2026-12-15' }), tarefa({ id: 2, responsavel_nome: 'Ana', prazo: '2026-12-15' }), tarefa({ id: 3, responsavel_nome: 'Ana', prazo: '2026-12-15' }),
    tarefa({ id: 4, responsavel_nome: 'ana', prazo: '2026-12-15' }), tarefa({ id: 5, responsavel_nome: '', prazo: '2026-12-14' }), tarefa({ id: 6, responsavel_nome: 'Ana' }), tarefa({ id: 7, responsavel_nome: 'Ana', status: 'concluida', prazo: '2026-12-15' })];
  const l = Q.linhasDaAgenda(itens, dias, HOJE);
  assert.deepEqual(l.map(x => x.pessoa), ['Ana', 'Zé', 'Sem responsável']);
  assert.equal(l[0].porDia.get('2026-12-15').length, 3); assert.equal(l[0].sobrecarga, true); assert.equal(l[0].semPrazo, 1); assert.equal(l[0].abertos, 4);
  assert.equal(l[1].sobrecarga, false);
});

// ── soltar o cartão ──
const P = (it, d, g = false) => Q.passoAte(it, d, g);
t('tarefa: iniciar, pausar, retomar e concluir gravam', () => {
  assert.deepEqual(P(tarefa(), 'andamento'), { tipo: 'grava', acao: 'iniciar' });
  assert.deepEqual(P(tarefa({ status: 'em_andamento' }), 'pausada'), { tipo: 'grava', acao: 'pausar' });
  assert.deepEqual(P(tarefa({ status: 'pausada' }), 'andamento'), { tipo: 'grava', acao: 'retomar' });
  assert.deepEqual(P(tarefa({ status: 'pausada' }), 'concluida'), { tipo: 'grava', acao: 'concluir' });
});
t('tarefa: não volta para A fazer, não pausa nem conclui sem começar, e concluída não anda', () => {
  assert.equal(P(tarefa({ status: 'em_andamento' }), 'a_fazer').tipo, 'abre');
  assert.equal(P(tarefa(), 'pausada').tipo, 'abre'); assert.equal(P(tarefa(), 'concluida').tipo, 'abre');
  assert.equal(P(tarefa({ status: 'concluida' }), 'andamento').tipo, 'abre');
  assert.equal(P(tarefa(), 'a_fazer'), null);
});
t('demanda simples grava; com etapas sempre abre', () => {
  assert.deepEqual(P(demanda(), 'andamento'), { tipo: 'grava', acao: 'iniciar' });
  assert.deepEqual(P(demanda(), 'concluida'), { tipo: 'grava', acao: 'concluir' });
  assert.equal(P(demanda(), 'pausada').tipo, 'abre');
  assert.equal(P(demanda({ etapas: [{ status: 'Pendente' }] }), 'andamento').tipo, 'abre');
});
t('projeto: iniciar a etapa grava (pede os dados); concluir e voltar abrem', () => {
  assert.deepEqual(P(projeto({ feitas: 1, andando: false }), 'andamento'), { tipo: 'grava', acao: 'iniciar_etapa' });
  assert.equal(P(projeto(), 'concluida').tipo, 'abre'); assert.equal(P(projeto(), 'a_fazer').tipo, 'abre');
});
t('projeto: pausar e retomar só para gerente', () => {
  assert.equal(P(projeto(), 'pausada', false).tipo, 'abre'); assert.deepEqual(P(projeto(), 'pausada', true), { tipo: 'grava', acao: 'pausar_projeto' });
  assert.deepEqual(P(projeto({ situacao: 'pausada' }), 'andamento', true), { tipo: 'grava', acao: 'retomar_projeto' });
  assert.equal(P(projeto({ situacao: 'pausada' }), 'andamento', false).tipo, 'abre');
});
t('projeto com tipo a definir e pedido do PCP só abrem', () => {
  assert.equal(P(projeto({ tipo: 'a_definir', feitas: 0, andando: false }), 'andamento').tipo, 'abre');
  assert.equal(P(Q.itemDoProjeto({ id: 'x', titulo: 'P', origem: 'pcp', concluida: false, situacao: 'ativa', etapas: [] }, alertas()), 'andamento').tipo, 'abre');
});
t('OP: arrastar para Em andamento abre a janela de iniciar a análise; para Concluída, a de liberar a BOM', () => {
  const op = Q.itemDaOp({ id: 'o', opl: 'A1.2612', status_geral: 'Em Espera Engenharia' });
  assert.equal(P(op, 'andamento').janela, 'analise_op'); assert.equal(P(op, 'concluida').janela, 'liberar_bom');
});

// ── prazo digitado ──
t('prazo da tarefa: vazio vale; dia que não existe, antes de 2020 e a mais de 5 anos são recusados', () => {
  assert.equal(Q.erroDoPrazoDaTarefa('', HOJE), ''); assert.equal(Q.erroDoPrazoDaTarefa('2026-12-20', HOJE), '');
  assert.notEqual(Q.erroDoPrazoDaTarefa('2026-02-30', HOJE), ''); assert.notEqual(Q.erroDoPrazoDaTarefa('2019-12-31', HOJE), '');
  assert.notEqual(Q.erroDoPrazoDaTarefa('2032-12-20', HOJE), ''); assert.notEqual(Q.erroDoPrazoDaTarefa('20/12/2026', HOJE), '');
});
t('diaDe: texto de dia volta igual; instante vira o dia de Brasília (23h de Brasília continua no mesmo dia)', () => {
  assert.equal(Q.diaDe('2026-12-20'), '2026-12-20'); assert.equal(Q.diaDe('2026-12-21T01:30:00+00:00'), '2026-12-20'); assert.equal(Q.diaDe(''), null);
});

console.log(`${ok} conferências ok${process.exitCode ? ' — HOUVE FALHA' : ''}`);
