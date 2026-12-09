// Prova as regras puras do SIMULADOR DE VIAGENS (09/12/2026): src/ViagemSimulador.ts (valores lembrados, simulação em branco, o que falta para simular, rota aplicada,
// dados para criar a viagem, texto da simulação) e quem abre só o Simulador (utils/permissoes.ts: soSimuladorDeViagens).
// Rodar: node teste_viagem_simulador_regras.mjs   (o Node lê o .ts direto; não precisa de build)
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./resolver_ts.mjs', import.meta.url);
const RAIZ = fileURLToPath(new URL('../../src', import.meta.url));
const S = await import(pathToFileURL(process.env.MODULO_VIAGEM_SIMULADOR || `${RAIZ}/ViagemSimulador.ts`).href);
const C = await import(pathToFileURL(`${RAIZ}/ViagemCalculo.ts`).href);
const R = await import(pathToFileURL(`${RAIZ}/ViagemRota.ts`).href);
const P = await import(pathToFileURL(process.env.MODULO_PERMISSOES || `${RAIZ}/utils/permissoes.ts`).href);

let ok = 0;
const t = (nome, fn) => { try { fn(); ok++; } catch (e) { console.error(`FALHOU: ${nome}\n  ${e.message}`); process.exitCode = 1; } };

const origem = { id: 'o', texto: 'Itatiba, SP', lat: -23, lng: -46 };
const pa = { id: 'a', texto: 'Campinas, SP', lat: -22.9, lng: -47, dias: 0 };
const pb = { id: 'b', texto: 'Sorocaba, SP', lat: -23.5, lng: -47.4, dias: 2 };
const rotaDe = (v, extra = {}) => ({
  km: 300, horas: 5, pernas: [{ de: 'Itatiba, SP', para: 'Campinas, SP', km: 150, horas: 2.5 }, { de: 'Campinas, SP', para: 'Itatiba, SP', km: 150, horas: 2.5 }],
  ordem: ['a'], calculada_em: '2026-12-09T10:00:00.000Z', provedor: 'OSRM', otimizada: false, ...extra,
});

// ── valores lembrados ────────────────────────────────────────────────────────
t('texto vazio, nulo ou estragado não derruba: volta sem nada', () => {
  for (const x of [null, undefined, '', 'isso não é json', '[1,2]', '"x"', 'null']) assert.deepEqual(S.lerValoresLembrados(x), {});
});
t('só entram número finito e não negativo; texto, negativo e NaN ficam fora', () => {
  const l = S.lerValoresLembrados(JSON.stringify({ consumo_km_l: 9.5, preco_combustivel: '6,10', custo_km_desgaste: -1, diaria_quarto: 250, quartos: null, alimentacao_pessoa_dia: 80, margem_pct: 15, horas_por_dia: 8 }));
  assert.deepEqual(l, { consumo_km_l: 9.5, diaria_quarto: 250, alimentacao_pessoa_dia: 80, margem_pct: 15, horas_por_dia: 8 });
});
t('número que estoura (1e999 vira infinito no JSON) fica de fora', () => {
  assert.deepEqual(S.lerValoresLembrados('{"consumo_km_l":1e999,"margem_pct":5}'), { margem_pct: 5 });
});
t('o valor do km rodado nulo (= custo real) é lembrado como nulo; 0 também vale', () => {
  assert.deepEqual(S.lerValoresLembrados('{"valor_km_rodado":null}'), { valor_km_rodado: null });
  assert.deepEqual(S.lerValoresLembrados('{"valor_km_rodado":0}'), { valor_km_rodado: 0 });
});
t('o horário de saída só vale no formato HH:MM de verdade', () => {
  assert.equal(S.lerValoresLembrados('{"hora_saida":"07:30"}').hora_saida, '07:30');
  for (const x of ['25:00', '7:30', '07:75', 'oito', 800]) assert.equal(S.lerValoresLembrados(JSON.stringify({ hora_saida: x })).hora_saida, undefined);
});
t('o que se guarda leva só os campos lembrados: pedágios, outros e noites ficam de fora', () => {
  const c = { ...C.CUSTOS_PADRAO, consumo_km_l: 11, preco_combustivel: 6.2, noites: 3, pedagios: [{ id: 'x', descricao: 'p', valor: 50 }], outros: [{ id: 'y', descricao: 'o', valor: 9 }], hora_saida: '07:00' };
  const g = JSON.parse(S.valoresParaLembrar(c));
  assert.equal(g.consumo_km_l, 11); assert.equal(g.preco_combustivel, 6.2); assert.equal(g.hora_saida, '07:00');
  for (const k of ['noites', 'pedagios', 'outros']) assert.ok(!(k in g), k);
});
t('guardar e ler dá a volta inteira', () => {
  const c = { ...C.CUSTOS_PADRAO, consumo_km_l: 11, preco_combustivel: 6.2, diaria_quarto: 300, valor_km_rodado: null, margem_pct: 10 };
  const l = S.lerValoresLembrados(S.valoresParaLembrar(c));
  assert.equal(l.consumo_km_l, 11); assert.equal(l.preco_combustivel, 6.2); assert.equal(l.diaria_quarto, 300); assert.equal(l.valor_km_rodado, null); assert.equal(l.margem_pct, 10);
});

// ── simulação em branco ──────────────────────────────────────────────────────
t('a simulação em branco parte dos padrões do sistema, sem rota, ida e volta e melhor ordem', () => {
  const v = S.simulacaoVazia();
  assert.equal(v.origem, null); assert.deepEqual(v.paradas, []); assert.equal(v.rota, null);
  assert.equal(v.ida_e_volta, true); assert.equal(v.otimizar_ordem, true); assert.equal(v.pessoas, 1);
  assert.equal(v.custos.consumo_km_l, C.CUSTOS_PADRAO.consumo_km_l);
  assert.equal(C.calcularViagem(v).custoTotal, 0);
});
t('os valores lembrados vão por cima dos padrões, mas as listas e as noites começam vazias', () => {
  const v = S.simulacaoVazia({ preco_combustivel: 6.2, consumo_km_l: 12 });
  assert.equal(v.custos.preco_combustivel, 6.2); assert.equal(v.custos.consumo_km_l, 12);
  assert.deepEqual(v.custos.pedagios, []); assert.deepEqual(v.custos.outros, []); assert.equal(v.custos.noites, null);
});
t('mesmo que cheguem pedágios, outros custos ou noites nos valores, a simulação nova começa sem eles', () => {
  const v = S.simulacaoVazia({ pedagios: [{ id: 'x', descricao: 'p', valor: 50 }], outros: [{ id: 'y', descricao: 'o', valor: 9 }], noites: 3, consumo_km_l: 12 });
  assert.deepEqual(v.custos.pedagios, []); assert.deepEqual(v.custos.outros, []); assert.equal(v.custos.noites, null); assert.equal(v.custos.consumo_km_l, 12);
});
t('duas simulações em branco não dividem as mesmas listas (uma não suja a outra)', () => {
  const a = S.simulacaoVazia(); const b = S.simulacaoVazia();
  a.paradas.push(pa); a.custos.pedagios.push({ id: 'p', descricao: 'x', valor: 1 });
  assert.equal(b.paradas.length, 0); assert.equal(b.custos.pedagios.length, 0);
});

// ── o que falta para simular ─────────────────────────────────────────────────
t('em branco falta a saída e a parada; com os dois, falta calcular a rota', () => {
  const v = S.simulacaoVazia();
  assert.deepEqual(S.faltaParaSimular(v), ['o ponto de saída', 'ao menos uma parada']);
  assert.deepEqual(S.faltaParaSimular({ ...v, origem }), ['ao menos uma parada']);
  assert.deepEqual(S.faltaParaSimular({ ...v, origem, paradas: [pa] }), ['calcular a rota']);
});
t('com a rota calculada não falta nada; mudou o roteiro depois, falta recalcular', () => {
  let v = { ...S.simulacaoVazia(), origem, paradas: [pa] };
  v = S.comRotaCalculada(v, rotaDe(v));
  assert.deepEqual(S.faltaParaSimular(v), []);
  assert.equal(S.rotaDesatualizada(v), false);
  const mudou = { ...v, paradas: [pa, pb] };
  assert.equal(S.rotaDesatualizada(mudou), true);
  assert.match(S.faltaParaSimular(mudou)[0], /recalcular a rota/);
  assert.equal(S.rotaDesatualizada({ ...v, ida_e_volta: false }), true);
  assert.equal(S.rotaDesatualizada({ ...v, otimizar_ordem: false }), true);
});
t('sem rota nenhuma a simulação não está desatualizada (só incompleta)', () => {
  assert.equal(S.rotaDesatualizada({ ...S.simulacaoVazia(), origem, paradas: [pa] }), false);
});

// ── rota aplicada ────────────────────────────────────────────────────────────
t('rota sem melhor ordem mantém as paradas; a assinatura bate com o roteiro (não fica "velha")', () => {
  const v = { ...S.simulacaoVazia(), origem, paradas: [pa, pb] };
  const x = S.comRotaCalculada(v, rotaDe(v));
  assert.deepEqual(x.paradas.map(p => p.id), ['a', 'b']);
  assert.equal(x.rota.assinatura, R.assinaturaDoRoteiro(origem, [pa, pb], true, true));
  assert.equal(x.rota.km, 300);
});
t('rota com melhor ordem reordena as paradas pelo que o serviço achou e a assinatura é a da nova ordem', () => {
  const v = { ...S.simulacaoVazia(), origem, paradas: [pa, pb] };
  const x = S.comRotaCalculada(v, rotaDe(v, { otimizada: true, ordem: ['b', 'a'] }));
  assert.deepEqual(x.paradas.map(p => p.id), ['b', 'a']);
  assert.equal(S.rotaDesatualizada(x), false);
  assert.equal(x.paradas[0].dias, 2);   // os dias no local acompanham a parada
});
t('ordem com um id que não existe é ignorada sem perder as outras paradas', () => {
  const v = { ...S.simulacaoVazia(), origem, paradas: [pa, pb] };
  const x = S.comRotaCalculada(v, rotaDe(v, { otimizada: true, ordem: ['b', 'zz', 'a'] }));
  assert.deepEqual(x.paradas.map(p => p.id), ['b', 'a']);
});
t('aplicar a rota não muda a simulação de antes (devolve cópia)', () => {
  const v = { ...S.simulacaoVazia(), origem, paradas: [pa] };
  S.comRotaCalculada(v, rotaDe(v));
  assert.equal(v.rota, null);
});

// ── a conta é a do orçamento da viagem ───────────────────────────────────────
t('com rota e custos a simulação dá o mesmo orçamento que a viagem real daria', () => {
  let v = { ...S.simulacaoVazia({ preco_combustivel: 6, consumo_km_l: 10, custo_km_desgaste: 0.5, diaria_quarto: 200, alimentacao_pessoa_dia: 80, margem_pct: 10 }), origem, paradas: [{ ...pa, dias: 2 }], pessoas: 2 };
  v = S.comRotaCalculada(v, rotaDe(v));
  const r = C.calcularViagem(v);
  assert.equal(r.km, 300);
  assert.equal(r.combustivel, 180);   // 300 km ÷ 10 km/l × R$ 6
  assert.equal(r.desgaste, 150);
  assert.ok(r.dias >= 2 && r.noites === r.dias - 1);
  assert.equal(r.hospedagem, r.noites * 200);
  assert.equal(r.alimentacao, 2 * r.dias * 80);
  assert.equal(r.orcamento, Math.round((r.custoTotal * 1.1) * 100) / 100);
});

// ── criar a viagem a partir da simulação ─────────────────────────────────────
t('os dados da Nova viagem levam título, data, pessoas, roteiro, rota e custos; o carro não vai', () => {
  let v = { ...S.simulacaoVazia({ preco_combustivel: 6 }), titulo: '  Treinamento Sorocaba ', data_saida: '2026-12-15', pessoas: 3, origem, paradas: [pa] };
  v = S.comRotaCalculada(v, rotaDe(v));
  const d = S.dadosParaCriarViagem({ ...v, veiculo_id: 'carro' });
  assert.equal(d.titulo, 'Treinamento Sorocaba'); assert.equal(d.data_saida, '2026-12-15'); assert.equal(d.pessoas, 3);
  assert.equal(d.origem.texto, 'Itatiba, SP'); assert.equal(d.paradas.length, 1); assert.equal(d.rota.km, 300); assert.equal(d.custos.preco_combustivel, 6);
  assert.ok(!('veiculo_id' in d)); assert.ok(!('status' in d));
});
t('os dados criados são cópia: mexer na Nova viagem não mexe na simulação', () => {
  const v = S.comRotaCalculada({ ...S.simulacaoVazia(), origem, paradas: [pa] }, rotaDe({}));
  const d = S.dadosParaCriarViagem(v);
  d.paradas[0].dias = 99; d.custos.pedagios.push({ id: 'p', descricao: 'x', valor: 1 }); d.origem.texto = 'outro';
  assert.equal(v.paradas[0].dias, 0); assert.equal(v.custos.pedagios.length, 0); assert.equal(v.origem.texto, 'Itatiba, SP');
});
t('simulação em branco vira Nova viagem em branco, sem quebrar (pessoas mínimo 1, listas vazias)', () => {
  const d = S.dadosParaCriarViagem({ ...S.simulacaoVazia(), pessoas: 0 });
  assert.equal(d.titulo, ''); assert.equal(d.pessoas, 1); assert.equal(d.origem, null); assert.deepEqual(d.paradas, []); assert.equal(d.rota, null);
});

// ── texto da simulação ───────────────────────────────────────────────────────
t('o texto diz que é simulação, leva o veículo e o aviso de valores estimados', () => {
  let v = { ...S.simulacaoVazia({ preco_combustivel: 6, margem_pct: 10 }), titulo: 'Sorocaba', origem, paradas: [pa], pessoas: 2 };
  v = S.comRotaCalculada(v, rotaDe(v));
  const x = S.textoDaSimulacao(v, C.calcularViagem(v), 'Strada · ABC-1D23');
  const linhas = x.split('\n');
  assert.match(linhas[0], /^SIMULAÇÃO DE ORÇAMENTO DE VIAGEM — Sorocaba$/);
  assert.ok(linhas.includes('Veículo: Strada · ABC-1D23'));
  assert.equal(linhas.indexOf('Veículo: Strada · ABC-1D23'), linhas.findIndex(l => l.startsWith('Pessoas:')) + 1);
  assert.match(x, /CUSTO TOTAL: /); assert.match(x, /VALOR DO ORÇAMENTO: /);
  assert.match(linhas.at(-1), /Valores estimados/);
});
t('sem título nem veículo o texto não quebra nem inventa linha de veículo', () => {
  const v = S.simulacaoVazia();
  const x = S.textoDaSimulacao(v, C.calcularViagem(v));
  assert.match(x.split('\n')[0], /simulação sem título/);
  assert.ok(!/Veículo:/.test(x));
});

// ── quem abre só o Simulador ─────────────────────────────────────────────────
t('Comercial, CRM e Licitações sem a aba Viagens abrem só o Simulador', () => {
  for (const a of ['crm', 'licitacoes', 'comercial']) assert.equal(P.soSimuladorDeViagens({ perfil: 'Comercial', abas_permitidas: ['inicio', a] }), true, a);
});
t('quem tem a aba Viagens, o Admin e quem tem todas as abas (lista vazia) veem a tela inteira', () => {
  assert.equal(P.soSimuladorDeViagens({ perfil: 'Comercial', abas_permitidas: ['crm', 'viagens'] }), false);
  assert.equal(P.soSimuladorDeViagens({ perfil: 'Admin', abas_permitidas: ['crm'] }), false);
  assert.equal(P.soSimuladorDeViagens({ perfil: 'Comercial', abas_permitidas: [] }), false);
  assert.equal(P.soSimuladorDeViagens({ perfil: 'Comercial', abas_permitidas: null }), false);
  assert.equal(P.soSimuladorDeViagens({ perfil: 'Comercial' }), false);
});
t('quem não é do comercial e não tem a aba Viagens não ganha nada (Compras, Almoxarifado, sem usuário)', () => {
  assert.equal(P.soSimuladorDeViagens({ perfil: 'Compras', abas_permitidas: ['compras', 'logistica'] }), false);
  assert.equal(P.soSimuladorDeViagens({ perfil: 'Almoxarifado', abas_permitidas: ['almoxarifado'] }), false);
  assert.equal(P.soSimuladorDeViagens(null), false);
  assert.equal(P.soSimuladorDeViagens(undefined), false);
});

console.log(`${ok} conferências OK`);
