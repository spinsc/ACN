// Teste de navegador da L2 das Licitações (30/11/2026, PLANO_LICITACOES_CONTRATOS.md): a aba "Contratos e Atas", a página de cada ata ou contrato (com endereço),
// o cadastro pela fila "A cadastrar", a Vencida que CONTINUA na lista de Processos (a L2 a tinha tirado de lá; em 01/12/2026 o setor pediu de volta), o "sem Ver valores" e a janela da licitação com instrumento.
// Mesmo padrão do teste_enderecos.cjs: Chrome do Windows + puppeteer-core, conta ZZTESTE, TODA gravação externa abortada (as da função de gravação do instrumento são SIMULADAS e o que seria
// enviado é conferido) e leituras do instrumento SIMULADAS (a tabela é nova e está vazia no banco; as licitações vêm do banco de verdade, só leitura). Cenários em série.
// Como rodar (com o servidor de desenvolvimento DESTA pasta de pé; o 5199 costuma ser de outra pasta de trabalho, confira):
//   $env:BASE = "http://localhost:5173/ACN/"; $env:NODE_PATH = "<pasta>\node_modules"; node teste_contratos.cjs ["^S3"]
process.env.BASE = process.env.BASE || 'http://localhost:5173/ACN/';
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('./lib_enderecos.cjs');
const { crachaDeTeste, URL_BASE, ANON } = require('../auditoria_layout/cracha_teste.cjs');
const fs = require('fs');
const FOTOS = __dirname + '/saida/fotos';
fs.mkdirSync(FOTOS, { recursive: true });
const ONLY = process.argv[2] ? new RegExp(process.argv[2]) : null;

const resultados = [];
const confere = (nome, ok, detalhe = '') => { resultados.push({ nome, ok: !!ok, detalhe }); console.log(`${ok ? 'OK     ' : 'FALHOU '}${nome}${ok ? '' : '  →  ' + detalhe}`); };

// ── as datas do cenário, no fuso do navegador (o mesmo `hojeISO` da tela) ──
const dia = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const uuid = (n) => `00000000-0000-4000-8000-0000000c${String(n).padStart(4, '0')}`;

async function lerBanco(tabela, qs) {
  const s = await crachaDeTeste();
  const r = await fetch(`${URL_BASE}/rest/v1/${tabela}?${qs}`, { headers: { apikey: ANON, Authorization: 'Bearer ' + s.access_token } });
  const d = await r.json();
  if (!Array.isArray(d)) throw new Error(`a leitura de ${tabela} foi recusada: ` + JSON.stringify(d).slice(0, 200));
  return d;
}

let V = [];            // licitações Vencida reais (só leitura)
let TODAS = 0;         // quantas licitações existem (o que a lista de Processos mostra em "Todas": a Vencida está de volta nela)
let INSTR = [];        // os instrumentos do cenário
const VALORES = { };

function montarFixtures() {
  const base = { esfera: 'municipal', aceita_adesao: false, prorrogavel: false, prazo_entrega_dias: null, prazo_entrega_unidade: null, prazo_entrega_regra: null, fluxo_entrega: null, destino_cidade: null, destino_uf: null, destino_cep: null,
    limite_adesao_pct: null, limite_adesoes_total_x: null, responsavel_nome: null, observacao: null, criado_por_nome: 'Fulano', criado_em: '2026-10-01T12:00:00Z', atualizado_por_nome: 'Fulano', atualizado_em: '2026-10-01T12:00:00Z', data_assinatura: null, vigencia_inicio: null };
  INSTR = [
    { ...base, id: uuid(1), licitacao_id: V[0].id, tipo: 'ata_srp', numero: '001/2026', orgao_gerenciador: 'Órgão Alfa Teste', empresa: 'ACN', vigencia_fim: dia(20), situacao: 'em_vigor', aceita_adesao: true, limite_adesao_pct: 50, limite_adesoes_total_x: 2,
      historico: [{ em: '2026-10-01T12:00:00Z', por: 'Fulano', acao: 'criado' }] },
    { ...base, id: uuid(2), licitacao_id: V[1].id, tipo: 'contrato', numero: '45/2025', orgao_gerenciador: 'Órgão Beta Teste', empresa: 'Detech', vigencia_fim: dia(-3), situacao: 'em_vigor', historico: [] },
    { ...base, id: uuid(3), licitacao_id: V[0].id, tipo: 'contrato', numero: '002/2026', orgao_gerenciador: 'Órgão Alfa Teste', empresa: 'ACN', vigencia_fim: dia(-100), situacao: 'encerrado', historico: [] },
  ];
  VALORES[uuid(1)] = 1000000.5;
}

/** As leituras do instrumento (lista, um só, valores) e a das licitações com instrumento (a conferência da exclusão). */
function simularInstrumentos(extra = {}) {
  return (url, r) => {
    // L3a (30/11/2026): a página lê os itens e os empenhos por `licitacao_instrumento_detalhe` e a lista lê o resumo de saldo por `licitacao_instrumentos_saldos` (POST que só lê):
    // aqui os dois sem nenhum item e nenhum empenho, como o banco de hoje (o que a L3a faz com itens e empenhos está em teste_contratos_itens.cjs)
    // L4a (30/11/2026): a mesma função traz também os aditivos; resposta SEM a lista deles é leitura incompleta (a página não a trata como "nenhum aditivo"), então a simulação a leva, vazia
    if (/\/rest\/v1\/rpc\/licitacao_instrumento_detalhe/.test(url)) return { body: { ve_valores: extra.veValores !== false, itens: [], empenhos: [], aditivos: [], notas: [], documentos: [], documentos_ocultos: 0 } };
    if (/\/rest\/v1\/rpc\/licitacao_instrumentos_saldos/.test(url)) return { body: [] };
    const unico = /pgrst\.object/.test(r.headers().accept || '');
    if (/\/rest\/v1\/licitacao_instrumentos_valores\?/.test(url)) {
      const m = /[?&]instrumento_id=eq\.([0-9a-f-]{36})/i.exec(url);
      if (m) return VALORES[m[1]] !== undefined ? { body: { valor_global: VALORES[m[1]] } } : { status: 406, body: { code: 'PGRST116', details: 'The result contains 0 rows', hint: null, message: 'JSON object requested, multiple (or no) rows returned' } };
      return { body: Object.entries(VALORES).map(([instrumento_id, valor_global]) => ({ instrumento_id, valor_global })) };
    }
    if (/\/rest\/v1\/licitacao_instrumentos\?/.test(url)) {
      const m = /[?&]id=eq\.([0-9a-f-]{36})/i.exec(url);
      const todos = [...INSTR, ...(extra.novos ? extra.novos() : [])];
      // `maybeSingle` pede JSON comum (lista); o servidor de verdade devolve 200 com lista vazia quando não há a linha (o 406 só vem no pedido de OBJETO)
      if (m) { const x = todos.find(i => i.id === m[1]); return x ? { body: unico ? x : [x] } : unico ? { status: 406, body: { code: 'PGRST116', details: 'The result contains 0 rows', hint: null, message: 'JSON object requested, multiple (or no) rows returned' } } : { body: [] }; }
      const l = /[?&]licitacao_id=eq\.([0-9a-f-]{36})/i.exec(url);
      if (l) return { body: todos.filter(i => i.licitacao_id === l[1]) };
      return { body: todos };
    }
    return null;
  };
}

async function cenario(nome, opcoes, fn) {
  if (ONLY && !ONLY.test(nome)) return;
  console.log(`\n=== ${nome}`);
  let ctx;
  try { ctx = await abrir(opcoes); await fn(ctx); }
  catch (e) { confere(`${nome}: terminou sem erro inesperado`, false, (e && e.stack) || String(e)); }
  finally {
    if (ctx) {
      confere(`${nome}: sem exceção de JavaScript na página`, ctx.falhasDePagina.length === 0, ctx.falhasDePagina.join(' | '));
      await ctx.browser.close();
    }
  }
}

// o que o sistema grava sozinho ao abrir como Admin (encerrar o "Ver como") não conta: o que importa é o que o TESTE provocou
const gravadas = (gravacoes) => gravacoes.filter(g => !/\/rpc\/ver_como_/.test(g.url));
// os avisos (alert) do sistema, guardados pelo navegador do teste (valem também depois de um F5)
const lerAlertas = (page) => page.evaluate(() => { try { return JSON.parse(sessionStorage.getItem('__alertas') || '[]'); } catch (e) { return []; } });
const hash = (page) => page.evaluate(() => location.hash);
const historico = (page) => page.evaluate(() => history.length);
const abas = (page) => page.evaluate(() => {
  const l = document.querySelector('.acn-main [role="tablist"]');
  const bs = l ? [...l.querySelectorAll('[role="tab"]')] : [];
  return { rotulos: bs.map(b => ((b.querySelector('span') || b).innerText || '').replace(/\s*\d+\s*$/, '').trim()), ativas: bs.filter(b => b.getAttribute('aria-selected') === 'true').map(b => ((b.querySelector('span') || b).innerText || '').replace(/\s*\d+\s*$/, '').trim()), textos: bs.map(b => b.innerText.replace(/\s+/g, ' ').trim()) };
});
const clicarAba = (page, rotulo) => page.evaluate((r) => { const l = document.querySelector('.acn-main [role="tablist"]'); const b = [...l.querySelectorAll('[role="tab"]')].find(x => ((x.querySelector('span') || x).innerText || '').replace(/\s*\d+\s*$/, '').trim() === r); if (!b) throw new Error('aba não achada ' + r); b.click(); }, rotulo);
// as abas de DENTRO da página da ata ou do contrato (a contagem do fim do rótulo não conta)
const clicarAbaDeDentro = (page, rotulo) => page.evaluate((r) => { const l = document.querySelector('.acn-ct-pagina [role="tablist"]'); const b = [...l.querySelectorAll('[role="tab"]')].find(x => ((x.querySelector('span') || x).innerText || '').trim() === r); if (!b) throw new Error('aba de dentro não achada ' + r); b.click(); }, rotulo);
const clicarBotao = (page, texto, dentro = 'body') => page.evaluate((t, d) => { const raiz = document.querySelector(d) || document.body; const b = [...raiz.querySelectorAll('button')].find(x => x.innerText.replace(/\s+/g, ' ').trim() === t && !x.disabled); if (!b) throw new Error('botão não achado: ' + t); b.click(); }, texto, dentro);
const esperarTexto = (page, texto, ms = 40000) => page.waitForFunction((t) => document.body.innerText.includes(t), { timeout: ms }, texto);
const kpis = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-ct-aba .acn-kpi')].map(k => ({ rot: k.querySelector('.rot').innerText.trim(), val: k.querySelector('.val').innerText.trim() })));
const chips = (page, grupo) => page.evaluate((g) => { const el = [...document.querySelectorAll('.acn-main [role="group"]')].find(x => x.getAttribute('aria-label') === g); return el ? [...el.querySelectorAll('button')].map(b => ({ t: b.innerText.replace(/\s+/g, ' ').trim(), on: b.getAttribute('aria-pressed') === 'true' })) : null; }, grupo);
const linhas = (page) => page.evaluate(() => [...document.querySelectorAll('.acn-ct-cartao tbody tr')].map(tr => ({ t: tr.innerText.replace(/\s+/g, ' ').trim(), alerta: tr.classList.contains('acn-linha-alerta') })));
const foto = (page, nome) => page.screenshot({ path: `${FOTOS}/l2_${nome}.png` });
const semRolagemLateral = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const abrirLink = async (page, h) => { await page.goto(BASE + h, { waitUntil: 'domcontentloaded' }); await esperarSistema(page); };
const esperarAba = async (page) => { await page.waitForSelector('.acn-ct-aba', { timeout: 40000 }); await page.waitForFunction(() => !document.querySelector('.acn-ct-aba').innerText.includes('Carregando'), { timeout: 40000 }); await espera(600); };

(async () => {
  V = await lerBanco('licitacoes', 'select=id,numero,nome_projeto,faturamento_empresa,status&status=eq.Vencida&order=atualizado_em.desc&limit=200');
  if (V.length < 4) throw new Error('o teste precisa de pelo menos 4 licitações Vencida no banco');
  const todas = await lerBanco('licitacoes', 'select=id,status&limit=5000');
  TODAS = todas.length;
  console.log(`licitações: ${todas.length} (Vencida ${V.length}, outras ${todas.length - V.length})`);
  montarFixtures();
  const FILA = V.length - 2;   // as Vencidas sem instrumento: o cenário põe instrumento em V[0] (dois) e V[1]

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  await cenario('S1 A aba Contratos e Atas: números, faixas, filtros, tabela e fila "A cadastrar"', { simular: simularInstrumentos() }, async ({ page, gravacoes }) => {
    await abrirLink(page, '#/licitacoes/contratos-atas'); await esperarAba(page);
    const a = await abas(page);
    confere('as quatro abas, na ordem do desenho, com "Contratos e Atas" ativa', JSON.stringify(a.rotulos) === JSON.stringify(['Processos', 'Contratos e Atas', 'Relatório', 'Últimas visualizadas']) && a.ativas[0] === 'Contratos e Atas', JSON.stringify(a));
    confere('o selo da aba conta os 2 que pedem atenção (1 vencido + 1 até 30 dias)', /Contratos e Atas\s*2$/.test(a.textos[1]), a.textos[1]);
    confere('o endereço é o da aba', (await hash(page)) === '#/licitacoes/contratos-atas', await hash(page));
    const k = await kpis(page);
    // (a L3b pôs o cartão "Com entrega atrasada" no terceiro lugar: sem saldos simulados ele vale 0, e a fila e o valor global andaram uma casa)
    confere('KPIs: 2 em vigor, 2 vencendo, nenhuma entrega atrasada, fila certa e o valor global só com "Ver valores"', k[0].val === '2' && k[1].val === '2' && k[2].val === '0' && k[3].val === String(FILA) && /1\.000\.000,50/.test(k[4] && k[4].val), JSON.stringify(k));
    const vis = await chips(page, 'Visão');
    confere('visão "Cadastrados (3)" ativa e "A cadastrar" com a fila', vis[0].on && /3$/.test(vis[0].t) && new RegExp(String(FILA) + '$').test(vis[1].t), JSON.stringify(vis));
    let l = await linhas(page);
    confere('a tabela padrão tem os 2 "em vigor" (o encerrado fica de fora), o vencido primeiro e em alerta', l.length === 2 && /Contrato 45\/2025/.test(l[0].t) && l[0].alerta && /venceu há 3 dias/.test(l[0].t) && /Ata 001\/2026/.test(l[1].t) && /vence em 20 dias/.test(l[1].t) && /R\$\s?1\.000\.000,50/.test(l[1].t), JSON.stringify(l));
    const f = await chips(page, 'Vence em');
    confere('as cinco faixas com contagem (1 vencido, 1 até 30)', f && f.length === 6 && /Vencidos\s*1/.test(f[1].t) && /Até 30 dias\s*1/.test(f[2].t) && /Mais de 90 dias\s*0/.test(f[5].t), JSON.stringify(f));
    await clicarBotao(page, 'Vencidos 1'); await espera(400);
    l = await linhas(page);
    confere('clicar numa faixa filtra a tabela', l.length === 1 && /45\/2025/.test(l[0].t), JSON.stringify(l));
    await clicarBotao(page, 'Todos'); await espera(300);
    // filtro de situação: "Encerrado" mostra só o encerrado; busca por texto acha pelo órgão
    await page.evaluate(() => { const s = [...document.querySelectorAll('.acn-ct-filtros select')].find(x => [...x.options].some(o => o.text === 'Em vigor e suspensos')); s.setAttribute('data-t', 'sit'); });
    await page.select('select[data-t=sit]', 'todas'); await espera(300);
    confere('situação "Todas" mostra os 3', (await linhas(page)).length === 3);
    await page.type('.acn-ct-busca', 'ORGAO BETA'); await espera(300);   // (um termo de uma letra só casaria com quase tudo: a busca é por pedaço de palavra)
    l = await linhas(page);
    confere('a busca ignora acento e maiúscula e acha pelo órgão', l.length === 1 && /45\/2025/.test(l[0].t), JSON.stringify(l));
    await foto(page, 'aba_cadastrados');
    // a fila
    await clicarBotao(page, 'A cadastrar ' + FILA); await espera(500);
    l = await linhas(page);
    confere(`a fila "A cadastrar" lista as ${FILA} Vencidas sem instrumento (nenhuma das duas com ata ou contrato)`, l.length === FILA, `linhas=${l.length} fila=${FILA}`);
    confere('cada linha da fila tem "Cadastrar ata ou contrato" e "Abrir a licitação"', await page.evaluate(() => [...document.querySelectorAll('.acn-ct-cartao tbody tr')].every(tr => [...tr.querySelectorAll('button')].map(b => b.innerText.trim()).join('|') === 'Cadastrar ata ou contrato|Abrir a licitação')));
    await foto(page, 'aba_fila');
    confere('nada foi gravado', gravadas(gravacoes).length === 0, JSON.stringify(gravadas(gravacoes)));
  });

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  await cenario('S2 A página do instrumento: endereço, Voltar, Avançar, F5, link colado e código que não existe', { simular: simularInstrumentos() }, async ({ page, alertas }) => {
    await abrirLink(page, '#/licitacoes/contratos-atas'); await esperarAba(page);
    const h0 = await historico(page);
    await clicarBotao(page, 'Contrato 45/2025'); await page.waitForSelector('.acn-ct-pagina', { timeout: 20000 }); await espera(500);
    confere('o clique abre a página com o endereço do instrumento, um passo no histórico', (await hash(page)) === `#/licitacoes/contrato/${uuid(2)}` && (await historico(page)) === h0 + 1, `${await hash(page)} h0=${h0} h=${await historico(page)}`);
    // (a L3a pôs a contagem ao lado de "Empenhos e entregas" e de "Itens e saldo" e fez "Empenhos e entregas" a aba de abertura; desde 07/12/2026 a ordem é outra e a de abertura é "Itens e saldo"; o número do fim sai da conta)
    const p = await page.evaluate(() => { const sem = (t) => String(t || '').replace(/\s*\d+\s*$/, '').trim(); return { h2: document.querySelector('.acn-ct-pagina h2').innerText, faixa: (document.querySelector('.acn-faixa.tom-erro') || {}).innerText || '', abasDentro: [...document.querySelectorAll('.acn-ct-pagina [role=tab]')].map(b => sem(b.innerText)), ativa: sem((document.querySelector('.acn-ct-pagina [role=tab][aria-selected=true]') || {}).innerText), titulo: document.title }; });
    confere('a página mostra o nome, o aviso de vigência vencida e as cinco abas de dentro (Itens e saldo ativa)', p.h2 === 'Contrato 45/2025' && /vigência acabou/.test(p.faixa) && JSON.stringify(p.abasDentro) === JSON.stringify(['Itens e saldo', 'Documentos', 'Empenhos e entregas', 'Notas fiscais', 'Histórico']) && p.ativa === 'Itens e saldo', JSON.stringify(p));
    const abasTopo = await abas(page);
    confere('a aba "Contratos e Atas" fica marcada com a página aberta', abasTopo.ativas[0] === 'Contratos e Atas', JSON.stringify(abasTopo));
    // (a L4b deu conteúdo à aba "Notas fiscais" e a L4c, à aba "Documentos": sem nenhum documento ela convida a anexar, em vez de dizer que "chega depois")
    await clicarAbaDeDentro(page, 'Documentos'); await espera(300);
    confere('a aba Documentos, sem nenhum documento, convida a anexar (e não diz mais que "chega numa etapa seguinte")', await page.evaluate(() => { const t = document.querySelector('.acn-ct-painel').innerText; return /Nenhum documento anexado ainda\. Anexe aqui o PDF assinado do contrato/.test(t) && !/chegam numa etapa seguinte/.test(t); }));
    await clicarAbaDeDentro(page, 'Empenhos e entregas'); await espera(300);
    confere('"Empenhos e entregas", sem nenhum item, convida a cadastrar os itens (e o botão de registrar fica desligado)', await page.evaluate(() => { const t = document.querySelector('.acn-ct-painel').innerText; const b = [...document.querySelectorAll('.acn-ct-painel button')].find(x => x.innerText.trim() === 'Registrar empenho'); return /ainda não tem itens/.test(t) && !!b && b.disabled; }));
    await foto(page, 'pagina');
    await page.goBack(); await espera(900);
    confere('Voltar fecha a página e o endereço volta ao da aba', !(await page.$('.acn-ct-pagina')) && (await hash(page)) === '#/licitacoes/contratos-atas', await hash(page));
    await page.goForward(); await espera(1200);
    confere('Avançar reabre a página, na aba em que ela estava', !!(await page.$('.acn-ct-pagina')) && (await hash(page)) === `#/licitacoes/contrato/${uuid(2)}?aba=empenhos`, await hash(page));
    await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 }); await espera(500);
    confere('F5 reabre a mesma página', (await page.evaluate(() => document.querySelector('.acn-ct-pagina h2').innerText)) === 'Contrato 45/2025');
    // link colado: abrir direto e fechar não sai do sistema
    await abrirLink(page, `#/licitacoes/contrato/${uuid(1)}`); await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 }); await espera(500);
    const dentro = await page.evaluate(() => ({ h2: document.querySelector('.acn-ct-pagina h2').innerText, valor: [...document.querySelectorAll('.acn-ct-dado')].map(d => d.innerText.replace(/\s+/g, ' ')).find(t => t.startsWith('Valor global')), limites: [...document.querySelectorAll('.acn-ct-dado')].map(d => d.innerText.replace(/\s+/g, ' ')).find(t => t.startsWith('Limites')) }));
    confere('link colado: abre direto, com o valor global e os limites de adesão', dentro.h2 === 'Ata 001/2026' && /1\.000\.000,50/.test(dentro.valor) && /50% por órgão · 2× no total/.test(dentro.limites), JSON.stringify(dentro));
    const origem = await page.evaluate(() => location.origin + location.pathname);
    await clicarBotao(page, 'Voltar para Contratos e Atas'); await espera(900);
    confere('o "Voltar" de um link colado troca o endereço pelo da tela e NÃO sai do sistema', !(await page.$('.acn-ct-pagina')) && (await page.evaluate(() => location.origin + location.pathname)) === origem && /^#\/licitacoes/.test(await hash(page)), await hash(page));
    // código que não existe
    await page.evaluate(() => sessionStorage.removeItem('__alertas'));
    await abrirLink(page, '#/licitacoes/contrato/00000000-0000-4000-8000-00000000f003'); await espera(3500);
    const avisos = await lerAlertas(page);
    confere('código que não existe: UMA mensagem ("não a encontrei, ou você não tem acesso"), sem página e o endereço limpo', !(await page.$('.acn-ct-pagina')) && avisos.length === 1 && /Não foi possível abrir a ata ou o contrato: não a encontrei, ou você não tem acesso a ela\./.test(avisos[0]) && !/contrato\//.test(await hash(page)), JSON.stringify({ avisos, h: await hash(page) }));
    await page.evaluate(() => sessionStorage.removeItem('__alertas'));
    await abrirLink(page, '#/licitacoes/contrato/isto-nao-e-um-codigo'); await espera(2500);
    const avisos2 = await lerAlertas(page);
    confere('texto que nem é um código: a mesma mensagem, sem perguntar ao banco', avisos2.length === 1 && /não a encontrei/.test(avisos2[0]) && !(await page.$('.acn-ct-pagina')), JSON.stringify(avisos2));
  });

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  await cenario('S3 Cadastrar pela fila: o formulário confere, grava só pela função do banco e abre a página', (() => {
    const novo = { ...null };
    let criado = null;
    const sim = simularInstrumentos({ novos: () => (criado ? [criado] : []) });
    return {
      simular: sim,
      escritaSimulada: (url, metodo, corpo) => {
        if (!/\/rest\/v1\/rpc\/licitacao_instrumento_gravar/.test(url)) return null;
        const c = JSON.parse(corpo);
        criado = { ...INSTR[0], id: uuid(9), licitacao_id: c.p_dados.licitacao_id, tipo: c.p_dados.tipo, numero: c.p_dados.numero, empresa: c.p_dados.empresa, vigencia_fim: c.p_dados.vigencia_fim, orgao_gerenciador: c.p_dados.orgao_gerenciador, historico: [], situacao: 'em_vigor', aceita_adesao: false, limite_adesao_pct: null, limite_adesoes_total_x: null };
        return { body: { ok: true, id: uuid(9), atualizado_em: '2026-11-30T12:00:00Z' } };
      },
    };
  })(), async ({ page, gravacoes }) => {
    await abrirLink(page, '#/licitacoes/contratos-atas'); await esperarAba(page);
    await clicarBotao(page, 'A cadastrar ' + FILA); await espera(500);
    await clicarBotao(page, 'Cadastrar ata ou contrato');
    await page.waitForSelector('[role=dialog][aria-label="Cadastrar ata ou contrato"]', { timeout: 20000 }); await espera(400);
    const f0 = await page.evaluate(() => { const d = document.querySelector('[role=dialog][aria-label="Cadastrar ata ou contrato"]'); return { foco: document.activeElement === d, origem: d.querySelector('.acn-ct-origem').innerText.replace(/\s+/g, ' '), campos: [...d.querySelectorAll('label')].map(l => l.innerText.trim()), semLabel: [...d.querySelectorAll('input:not([type=checkbox]),select,textarea')].filter(c => !c.id || !d.querySelector('label[for="' + c.id + '"]')).length }; });
    confere('o formulário abre como diálogo, com o foco nele, o nome da licitação e todo campo com rótulo', f0.foco && /Da licitação/.test(f0.origem) && f0.semLabel === 0 && f0.campos.some(c => /fim da vigência/i.test(c)), JSON.stringify(f0));
    await foto(page, 'formulario');
    await clicarBotao(page, 'Cadastrar', '[role=dialog]'); await espera(500);
    const e0 = await page.evaluate(() => (document.querySelector('[role=dialog] .acn-faixa.tom-erro') || {}).innerText || '');
    confere('sem o número a janela avisa o que falta (o tipo e a empresa já vêm da licitação) e NÃO chama o banco', /O número da ata ou do contrato é obrigatório/.test(e0) && gravadas(gravacoes).length === 0, e0);
    // preenche: tipo, número, empresa e o fim da vigência
    await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); const sels = [...d.querySelectorAll('select')]; sels[0].setAttribute('data-t', 'tipo'); sels[1].setAttribute('data-t', 'empresa'); [...d.querySelectorAll('input')].find(i => i.placeholder === 'Ex.: 012/2026').setAttribute('data-t', 'numero'); const di = [...d.querySelectorAll('input[type=date]')]; di[2].setAttribute('data-t', 'fim'); });
    await page.select('[data-t=tipo]', 'contrato'); await page.select('[data-t=empresa]', 'ACN');
    await page.type('[data-t=numero]', 'ZZ-001/2026');
    await page.evaluate((d) => { const el = document.querySelector('[data-t=fim]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(el, d); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, dia(200));
    await espera(300);
    await clicarBotao(page, 'Cadastrar', '[role=dialog]');
    await page.waitForSelector('.acn-ct-pagina', { timeout: 20000 }); await espera(800);
    const gr = gravadas(gravacoes);
    confere('gravou UMA vez, pela função do banco, e nada mais', gr.length === 1 && /rpc\/licitacao_instrumento_gravar/.test(gr[0].url), JSON.stringify(gr.map(g => g.url)));
    const c = JSON.parse(gr[0].corpo);
    confere('o que seria enviado: licitação de origem, tipo, número, empresa, fim da vigência e o valor (a pessoa vê valores)', c.p_id === null && /^[0-9a-f-]{36}$/.test(c.p_dados.licitacao_id) && c.p_dados.tipo === 'contrato' && c.p_dados.numero === 'ZZ-001/2026' && c.p_dados.empresa === 'ACN' && c.p_dados.vigencia_fim === dia(200) && 'valor_global' in c.p_dados && c.p_atualizado_em === null, JSON.stringify(c));
    confere('o diálogo fecha e a página do instrumento novo abre, com o endereço dele', !(await page.$('[role=dialog][aria-label="Cadastrar ata ou contrato"]')) && (await hash(page)) === `#/licitacoes/contrato/${uuid(9)}` && (await page.evaluate(() => document.querySelector('.acn-ct-pagina h2').innerText)) === 'Contrato ZZ-001/2026', await hash(page));
    await foto(page, 'pagina_nova');
  });

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  await cenario('S4 Editar: conflito com outra pessoa (LI002) mostra o erro e o botão "Ler de novo"; gravação confere o carimbo', {
    simular: simularInstrumentos(),
    escritaSimulada: (url) => /rpc\/licitacao_instrumento_gravar/.test(url) ? { body: { ok: false, codigo: 'LI002', erro: 'Outra pessoa mexeu nesta ata ou contrato depois que você abriu. Releia e faça de novo.', reler: true } } : null,
  }, async ({ page, gravacoes }) => {
    await abrirLink(page, `#/licitacoes/contrato/${uuid(1)}`); await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 }); await espera(500);
    await clicarBotao(page, 'Editar');
    await page.waitForSelector('[role=dialog][aria-label="Editar Ata 001/2026"]', { timeout: 20000 }); await espera(400);
    const f = await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); return { numero: [...d.querySelectorAll('input')].find(i => i.placeholder === 'Ex.: 012/2026').value, limite: [...d.querySelectorAll('input')].find(i => i.placeholder === 'Ex.: 50').value, adesao: !!d.querySelector('fieldset legend') && [...d.querySelectorAll('legend')].some(l => l.innerText.startsWith('Adesão')) }; });
    confere('o formulário de edição vem com o que está gravado (e o quadro de adesão, por ser ata)', f.numero === '001/2026' && f.limite === '50' && f.adesao, JSON.stringify(f));
    await page.evaluate(() => { const d = document.querySelector('[role=dialog]'); const i = [...d.querySelectorAll('input')].find(x => x.placeholder === 'Ex.: 012/2026'); i.setAttribute('data-t', 'numero'); });
    await page.focus('[data-t=numero]'); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.type('001-A/2026');
    await clicarBotao(page, 'Salvar alterações', '[role=dialog]'); await espera(900);
    const c = JSON.parse(gravadas(gravacoes)[0].corpo);
    confere('a edição envia o código do instrumento e o carimbo que a tela leu (a trava de quem mexeu antes), sem a licitação de origem', c.p_id === uuid(1) && c.p_atualizado_em === '2026-10-01T12:00:00Z' && !('licitacao_id' in c.p_dados) && c.p_dados.numero === '001-A/2026', JSON.stringify(c));
    const e = await page.evaluate(() => ({ erro: (document.querySelector('[role=dialog] .acn-faixa.tom-erro') || {}).innerText || '', botao: [...document.querySelectorAll('[role=dialog] .acn-faixa button')].map(b => b.innerText.trim()) }));
    confere('o banco recusou: o erro aparece em vermelho com o botão "Ler de novo" e o diálogo continua aberto', /Outra pessoa mexeu/.test(e.erro) && e.botao.includes('Ler de novo') && !!(await page.$('[role=dialog]')), JSON.stringify(e));
    await foto(page, 'conflito');
  });

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  // 01/12/2026: a L2 tinha tirado a Vencida da lista de Processos (e mandava `?status=Vencida` para a outra aba); o setor pediu de volta, para seguir vendo e trabalhando a licitação por lá,
  // com a aba Contratos e Atas controlando a etapa do contrato. Este cenário passou a conferir o contrário do que conferia.
  await cenario('S5 A Vencida continua em Processos (chip, contagem, lista e link) e o cartão "Ganhas" leva à aba Contratos e Atas', { simular: simularInstrumentos() }, async ({ page }) => {
    await abrirLink(page, '#/licitacoes?status=todas&tipo=todos'); await page.waitForSelector('.acn-licv-linha', { timeout: 60000 }); await espera(1500);
    const s = await chips(page, 'Status');
    confere('o chip "Vencida" existe, com a contagem das vencidas, e "Todas" conta todas as licitações', !!s && s.some(x => new RegExp(`^Vencida\\s*${V.length}$`).test(x.t)) && new RegExp(`^Todas\\s*${TODAS}$`).test(s[0].t), JSON.stringify(s));
    const n = await page.evaluate(() => document.querySelectorAll('.acn-licv-linha').length);
    confere('a lista de "Todas" tem todas as licitações, as Vencidas também', n === TODAS, `${n} x ${TODAS}`);
    confere('o pipeline mostra "Ganhas" (as Vencidas) e o botão que leva à aba Contratos e Atas', await page.evaluate(() => [...document.querySelectorAll('.acn-pipe button')].some(b => b.innerText.trim() === 'Ver em Contratos e Atas')));
    await abrirLink(page, '#/licitacoes?status=Vencida&tipo=todos'); await page.waitForSelector('.acn-licv-linha', { timeout: 60000 }); await espera(1000);
    const a = await abas(page);
    const sv = await chips(page, 'Status');
    const nv = await page.evaluate(() => document.querySelectorAll('.acn-licv-linha').length);
    confere('o link ?status=Vencida fica em Processos, com o chip "Vencida" marcado e só as vencidas na lista', a.ativas[0] === 'Processos' && /status=Vencida/.test(await hash(page)) && !!sv && sv.some(x => /^Vencida/.test(x.t) && x.on) && nv === V.length, `${a.ativas} ${await hash(page)} ${nv}x${V.length} ${JSON.stringify(sv)}`);
    await clicarBotao(page, 'Ver em Contratos e Atas'); await esperarAba(page);
    confere('o botão leva à aba Contratos e Atas', (await abas(page)).ativas[0] === 'Contratos e Atas' && (await hash(page)).startsWith('#/licitacoes/contratos-atas'), await hash(page));
  });

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  await cenario('S6 Sem "Ver valores": só quantidades (aba, página, formulário, pipeline e relatório)', { usuario: { ...USUARIO_ADMIN, ver_valores: false }, simular: simularInstrumentos({ veValores: false }) }, async ({ page }) => {
    await abrirLink(page, '#/licitacoes/contratos-atas'); await esperarAba(page);
    const k = await kpis(page);
    const cab = await page.evaluate(() => [...document.querySelectorAll('.acn-ct-cartao thead th')].map(t => t.innerText.trim()));
    confere('a aba não tem o KPI nem a coluna de valor', k.length === 4 && !k.some(x => /Valor global/.test(x.rot)) && !cab.includes('Valor global') && !/R\$/.test(await page.evaluate(() => document.querySelector('.acn-ct-aba').innerText)), JSON.stringify({ k, cab }));
    await clicarBotao(page, 'Cadastrar ata ou contrato').catch(() => {});
    await clicarBotao(page, 'A cadastrar ' + FILA); await espera(400); await clicarBotao(page, 'Cadastrar ata ou contrato'); await page.waitForSelector('[role=dialog]', { timeout: 20000 });
    confere('o formulário não tem o campo do valor global', !(await page.evaluate(() => document.querySelector('[role=dialog]').innerText.includes('Valor global'))));
    await page.keyboard.press('Escape'); await espera(600);
    await abrirLink(page, '#/licitacoes?status=todas&tipo=todos'); await page.waitForSelector('.acn-licv-linha', { timeout: 60000 }); await espera(1200);
    const pipe = await page.evaluate(() => document.querySelector('.acn-pipe').innerText);
    confere('o pipeline mostra quantidades, nunca R$', !/R\$/.test(pipe), pipe);
    await clicarAba(page, 'Relatório'); await page.waitForSelector('.acn-lic-rel', { timeout: 40000 }); await espera(800);
    const rel = await page.evaluate(() => ({ colunaValor: [...document.querySelectorAll('.acn-lic-rel thead th')].some(t => t.innerText.trim() === 'Valor'), r$: /R\$/.test(document.querySelector('.acn-lic-rel-kpis').innerText) }));
    confere('o relatório não tem a coluna Valor nem R$ nos cartões', !rel.colunaValor && !rel.r$, JSON.stringify(rel));
  });

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  await cenario('S7 Janela da licitação: o quadro das atas, os campos herdados só para consulta, sem "Voltar fase" e sem excluir', { simular: simularInstrumentos() }, async ({ page, gravacoes }) => {
    await abrirLink(page, `#/licitacoes/licitacao/${V[0].id}`); await page.waitForSelector('.acn-lic-cont', { timeout: 60000 }); await espera(2500);
    const j = await page.evaluate(() => {
      const q = document.querySelector('.acn-ct-na-licitacao');
      // (o texto do rótulo sai em maiúscula na tela: compara pelo `textContent`, sem o efeito do CSS)
      const sel = (rot) => { const l = [...document.querySelectorAll('.acn-lic-cont label')].find(x => x.textContent.trim().toLowerCase() === rot.toLowerCase()); const el = l && l.htmlFor && document.getElementById(l.htmlFor); return el ? el.disabled : null; };
      return { quadro: q ? q.innerText.replace(/\s+/g, ' ') : null, empresaTravada: sel('ACN / Detech'), fluxoTravado: sel('Fluxo de Entrega'), prazoTravado: sel('Prazo de Entrega'),
        voltar: [...document.querySelectorAll('.acn-lic-cont button')].some(b => /^Voltar Fase/.test(b.innerText.trim())), motivo: /nasceu do resultado dela/.test(document.querySelector('.acn-lic-cont').innerText),
        cadastrar: [...document.querySelectorAll('.acn-lic-cont button')].some(b => b.innerText.trim() === 'Cadastrar ata ou contrato') };
    });
    confere('o quadro ATAS E CONTRATOS lista os dois instrumentos desta licitação', j.quadro && /Ata 001\/2026/.test(j.quadro) && /Contrato 002\/2026/.test(j.quadro) && /vence em 20 dias/.test(j.quadro) && /Encerrado/.test(j.quadro), j.quadro);
    confere('empresa, fluxo e prazo ficam só para consulta (travados)', j.empresaTravada === true && j.prazoTravado === true && j.fluxoTravado === true, JSON.stringify(j));
    confere('sem "Voltar fase" e com a explicação; o botão de cadastrar outro continua', !j.voltar && j.motivo && j.cadastrar, JSON.stringify(j));
    await foto(page, 'janela_licitacao');
    const excl = await page.evaluate(() => { const b = [...document.querySelectorAll('.acn-lic-cont button')].find(x => x.innerText.trim() === 'Excluir'); if (!b) return false; b.click(); return true; });
    await espera(2500);
    const corpo = await page.evaluate(() => document.body.innerText);
    confere('"Excluir" é barrado pelo instrumento cadastrado e nada é apagado', (!excl || /ata ou contrato cadastrado/.test(corpo)) && !gravacoes.some(g => g.metodo === 'DELETE'), JSON.stringify({ excl, gravacoes: gravacoes.length }));
    // abrir o instrumento pela janela: a janela fecha e a página abre, um endereço só
    await clicarBotao(page, 'Ata 001/2026', '.acn-ct-na-licitacao'); await page.waitForSelector('.acn-ct-pagina', { timeout: 20000 }); await espera(800);
    confere('o clique no instrumento fecha a janela e abre a página dele', !(await page.$('.acn-lic-cont')) && (await hash(page)) === `#/licitacoes/contrato/${uuid(1)}`, await hash(page));
    // uma Vencida SEM instrumento: campos livres e "Voltar fase" disponível
    await abrirLink(page, `#/licitacoes/licitacao/${V[3].id}`); await page.waitForSelector('.acn-lic-cont', { timeout: 60000 }); await espera(2500);
    const livre = await page.evaluate(() => { const sel = (rot) => { const l = [...document.querySelectorAll('.acn-lic-cont label')].find(x => x.textContent.trim().toLowerCase() === rot.toLowerCase()); const el = l && l.htmlFor && document.getElementById(l.htmlFor); return el ? el.disabled : null; }; const bs = [...document.querySelectorAll('.acn-lic-cont button')].map(b => b.innerText.trim()); return { empresa: sel('ACN / Detech'), prazo: sel('Prazo de Entrega'), voltar: bs.some(b => /^Voltar Fase/.test(b)), cadastrar: bs.includes('Cadastrar ata ou contrato'), texto: document.querySelector('.acn-ct-na-licitacao') && document.querySelector('.acn-ct-na-licitacao').innerText.replace(/\s+/g, ' ') }; });
    confere('licitação Vencida sem instrumento: campos livres, "Voltar fase" disponível e o convite a cadastrar', livre.empresa === false && livre.prazo === false && livre.voltar && livre.cadastrar && /Nenhuma ata ou contrato cadastrado/.test(livre.texto || ''), JSON.stringify(livre));
    // o cadastro pela janela abre POR CIMA da janela da licitação
    await clicarBotao(page, 'Cadastrar ata ou contrato', '.acn-lic-cont'); await page.waitForSelector('[role=dialog][aria-label="Cadastrar ata ou contrato"]', { timeout: 20000 }); await espera(500);
    const topo = await page.evaluate(() => { const d = document.querySelector('[role=dialog][aria-label="Cadastrar ata ou contrato"]'); const r = d.getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + 60); return d.contains(el); });
    confere('o formulário abre por cima da janela da licitação (alcançável)', topo);
    await foto(page, 'cadastro_por_cima');
  });

  // ───────────────────────────────────────────────────────────────────────────────────────────────
  // ───────────────────────────────────────────────────────────────────────────────────────────────
  // o fim da vigência no Calendário e o recado interno (Menção ou aviso): abrem a PÁGINA do instrumento pelo endereço, em UM passo do histórico
  const EVENTOS = { lista: [] };
  await cenario('S9 Calendário e recado: a data de vigência abre a página do instrumento (botão "Abrir" e recado interno), em um passo só', {
    simular: (url, r) => (r.method() === 'POST' && /\/rpc\/calendario_eventos/.test(url) ? { status: 200, body: EVENTOS.lista } : null) || simularInstrumentos()(url, r),
  }, async ({ page }) => {
    EVENTOS.lista = [{ fonte: 'contrato_vigencia', ref_id: uuid(1), dia: dia(0), hora: null, titulo: 'ZZ vigência da Ata 001/2026', alerta: false, concluido: false, detalhe: '', responsavel: '', extra: null }];
    await page.goto(BASE + '#/calendario', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(1800);
    await page.evaluate(() => { const d = document.querySelector('.acn-cal-dia.hoje'); if (!d) throw new Error('não achei o dia de hoje no calendário'); d.click(); });
    await page.waitForFunction(() => [...document.querySelectorAll('.acn-cal-item')].some(i => i.innerText.includes('ZZ vigência')), { timeout: 20000 });
    const item = await page.evaluate(() => { const i = [...document.querySelectorAll('.acn-cal-item')].find(x => x.innerText.includes('ZZ vigência')); return { texto: i.innerText.replace(/\s+/g, ' '), botoes: [...i.querySelectorAll('button')].map(b => b.innerText.trim()) }; });
    confere('a data de vigência aparece no Calendário, com o botão Abrir', item.botoes.includes('Abrir'), JSON.stringify(item));
    await foto(page, 'calendario');
    await page.evaluate(() => { const i = [...document.querySelectorAll('.acn-cal-item')].find(x => x.innerText.includes('ZZ vigência')); [...i.querySelectorAll('button')].find(b => b.innerText.trim() === 'Abrir').click(); });
    await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 }); await espera(800);
    confere('o botão "Abrir" do Calendário abre a PÁGINA da ata pelo endereço', (await hash(page)) === `#/licitacoes/contrato/${uuid(1)}` && (await page.evaluate(() => document.querySelector('.acn-ct-pagina h2').innerText)) === 'Ata 001/2026', await hash(page));
    await page.goBack(); await espera(1200);
    confere('o Voltar fecha a página e volta ao Calendário (um passo só)', !(await page.$('.acn-ct-pagina')) && (await hash(page)) === '#/calendario', await hash(page));
    // o recado interno, como o aviso do painel Avisos e a Menção gravam
    await page.goto(BASE + '#/inicio', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(1500);
    const h0 = await historico(page);
    await page.evaluate((id) => { window.__acnDeepLink = { contexto: 'contrato_vigencia', contextoId: id }; window.dispatchEvent(new CustomEvent('acn:ir-para-aba', { detail: { aba: 'licitacoes' } })); }, uuid(2));
    await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 }); await espera(800);
    const recado = await page.evaluate(() => window.__acnDeepLink);
    confere('o recado "contrato_vigencia" abre a página do instrumento certo, em UM passo, e é consumido', (await hash(page)) === `#/licitacoes/contrato/${uuid(2)}` && (await historico(page)) === h0 + 1 && !recado && (await page.evaluate(() => document.querySelector('.acn-ct-pagina h2').innerText)) === 'Contrato 45/2025', JSON.stringify({ h: await hash(page), h0, h1: await historico(page), recado }));
  });

  // L3b (30/11/2026): a data limite de entrega de um empenho (fonte `contrato_entrega`, ref `<instrumento>#<empenho>`) abre a PÁGINA do instrumento, igual à vigência: o que vem antes do "#" é o código dele
  await cenario('S9b Calendário e recado da ENTREGA do empenho: o botão "Abrir" e o recado abrem a página da ata ou do contrato, em um passo só', {
    simular: (url, r) => (r.method() === 'POST' && /\/rpc\/calendario_eventos/.test(url) ? { status: 200, body: EVENTOS.lista } : null) || simularInstrumentos()(url, r),
  }, async ({ page }) => {
    EVENTOS.lista = [{ fonte: 'contrato_entrega', ref_id: `${uuid(1)}#${uuid(55)}`, dia: dia(0), hora: null, titulo: 'ZZ entrega do empenho 2026NE000901 (Ata 001/2026)', alerta: false, concluido: false, detalhe: 'Falta entregar o item 1', responsavel: '', extra: null }];
    await page.goto(BASE + '#/calendario', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(1800);
    await page.evaluate(() => { const d = document.querySelector('.acn-cal-dia.hoje'); if (!d) throw new Error('não achei o dia de hoje no calendário'); d.click(); });
    await page.waitForFunction(() => [...document.querySelectorAll('.acn-cal-item')].some(i => i.innerText.includes('ZZ entrega do empenho')), { timeout: 20000 });
    const item = await page.evaluate(() => { const i = [...document.querySelectorAll('.acn-cal-item')].find(x => x.innerText.includes('ZZ entrega do empenho')); return { texto: i.innerText.replace(/\s+/g, ' '), botoes: [...i.querySelectorAll('button')].map(b => b.innerText.trim()) }; });
    confere('a data limite de entrega aparece no Calendário (com o nome da fonte e o botão Abrir)', item.botoes.includes('Abrir') && /Entrega de empenho \(ata ou contrato\)/.test(item.texto), JSON.stringify(item));
    await foto(page, 'calendario_entrega');
    await page.evaluate(() => { const i = [...document.querySelectorAll('.acn-cal-item')].find(x => x.innerText.includes('ZZ entrega do empenho')); [...i.querySelectorAll('button')].find(b => b.innerText.trim() === 'Abrir').click(); });
    await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 }); await espera(800);
    confere('o botão "Abrir" abre a PÁGINA da ata (a chave composta dá o código do instrumento) pelo endereço, já na aba "Empenhos e entregas"', (await hash(page)) === `#/licitacoes/contrato/${uuid(1)}?aba=empenhos` && (await page.evaluate(() => document.querySelector('.acn-ct-pagina h2').innerText)) === 'Ata 001/2026', await hash(page));
    await page.goBack(); await espera(1200);
    confere('o Voltar fecha a página e volta ao Calendário (um passo só)', !(await page.$('.acn-ct-pagina')) && (await hash(page)) === '#/calendario', await hash(page));
    await page.goto(BASE + '#/inicio', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(1500);
    const h0 = await historico(page);
    await page.evaluate((id) => { window.__acnDeepLink = { contexto: 'contrato_entrega', contextoId: id }; window.dispatchEvent(new CustomEvent('acn:ir-para-aba', { detail: { aba: 'licitacoes' } })); }, uuid(2));
    await page.waitForSelector('.acn-ct-pagina', { timeout: 40000 }); await espera(800);
    const recado = await page.evaluate(() => window.__acnDeepLink);
    confere('o recado "contrato_entrega" abre a página do instrumento certo, em UM passo, já em "Empenhos e entregas", e é consumido', (await hash(page)) === `#/licitacoes/contrato/${uuid(2)}?aba=empenhos` && (await historico(page)) === h0 + 1 && !recado && (await page.evaluate(() => document.querySelector('.acn-ct-pagina h2').innerText)) === 'Contrato 45/2025', JSON.stringify({ h: await hash(page), h0, h1: await historico(page), recado }));
  });

  for (const [nome, largura, altura, toque] of [['celular 390', 390, 844, true], ['tablet 820', 820, 1180, true]]) {
    await cenario(`S8 Layout em ${nome}: sem rolagem para o lado na aba, na página e no formulário`, { largura, altura, toque, simular: simularInstrumentos() }, async ({ page }) => {
      await abrirLink(page, '#/licitacoes/contratos-atas'); await esperarAba(page);
      confere(`${nome}: aba sem rolagem lateral da página`, await semRolagemLateral(page), await page.evaluate(() => document.documentElement.scrollWidth + ' x ' + innerWidth));
      await foto(page, `aba_${largura}`);
      await clicarBotao(page, 'Ata 001/2026'); await page.waitForSelector('.acn-ct-pagina', { timeout: 20000 }); await espera(500);
      confere(`${nome}: página sem rolagem lateral`, await semRolagemLateral(page), await page.evaluate(() => document.documentElement.scrollWidth + ' x ' + innerWidth));
      await foto(page, `pagina_${largura}`);
      await clicarBotao(page, 'Editar'); await page.waitForSelector('[role=dialog]', { timeout: 20000 }); await espera(500);
      const caixa = await page.evaluate(() => { const r = document.querySelector('[role=dialog]').getBoundingClientRect(); const fora = [...document.querySelectorAll('[role=dialog] input,[role=dialog] select,[role=dialog] textarea')].filter(c => { const b = c.getBoundingClientRect(); return b.width > 0 && (b.right > r.right + 1 || b.left < r.left - 1); }).length; return { ok: r.right <= innerWidth + 1, camposFora: fora }; });
      confere(`${nome}: o formulário cabe na tela e nenhum campo passa da moldura`, caixa.ok && caixa.camposFora === 0, JSON.stringify(caixa));
      await foto(page, `formulario_${largura}`);
    });
  }

  const falhas = resultados.filter(r => !r.ok);
  console.log(`\n${resultados.length - falhas.length}/${resultados.length} conferências OK` + (falhas.length ? `; FALHARAM ${falhas.length}` : ''));
  fs.writeFileSync(__dirname + '/saida/resultado_contratos.json', JSON.stringify(resultados, null, 1));
  process.exit(falhas.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
