// Onda 7 do PLANO_COMERCIAL.md, na tela: o filtro "Acompanhar" do quadro (7.1) e a janela "Passar cards e OPs" (7.3). Tudo INVENTADO e toda gravação bloqueada.
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_comercial_onda7.cjs [pasta das fotos] [cenas]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('./lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const SO = (process.argv[3] || 'A,B,C,D,E,F,G,H,I,J,K,L').split(',');
let ok = 0, falhas = 0;
const confere = (cond, nome, extra) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, extra !== undefined ? JSON.stringify(extra).slice(0, 700) : ''); } };

const id = (n) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
const etapa = (n, nome, tipo, ordem) => ({ id: id(n), funil: 'venda_direta', nome, tipo, ordem, cor: '#888', is_final: ['ganho', 'faturado', 'perdido'].includes(tipo) });
const LEAD = etapa(2, 'Lead', 'lead', 2), ENVIADO = etapa(3, 'Proposta enviada', 'enviado', 3), GANHO = etapa(4, 'Empenhado', 'ganho', 4);
const PERDIDO = etapa(5, 'Perdido', 'perdido', 5), DESISTIU = etapa(6, 'Desistência', 'desistencia', 6);
const decodificar = (u) => { try { return decodeURIComponent(u.replace(/\+/g, ' ')); } catch { return u; } };
const dia = (soma) => { const d = new Date(); d.setDate(d.getDate() + soma); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const card = (n, titulo, estagio, extra = {}) => ({ id: id(n), titulo, estagio_id: estagio.id, funil: 'venda_direta', tipo_licitacao: 'ordinaria', orgao: 'ZZTESTE Órgão', valor_registrado: 1000, nome_contato: 'ZZTESTE Contato', contato: '(48) 99999-0000',
  participantes: [], responsavel_nome: 'Vendedor Inventado', numero_pv: null, posicao: 0, criado_em: `${dia(-90)}T12:00:00Z`, atualizado_em: `${dia(-2)}T12:00:00Z`, prox_contato: null, sub_status: 'andamento', areas_livres: [], ...extra });
const CARDS = [
  card(111, 'ZZTESTE Atrasado', LEAD, { prox_contato: dia(-1) }),
  card(112, 'ZZTESTE Sem contato', LEAD),
  card(113, 'ZZTESTE Parado', ENVIADO, { atualizado_em: `${dia(-40)}T12:00:00Z` }),
  card(114, 'ZZTESTE Em dia', LEAD, { prox_contato: dia(7) }),
  card(115, 'ZZTESTE Ganho', GANHO, { atualizado_em: `${dia(-60)}T12:00:00Z` }),
  card(116, 'ZZTESTE Perdido no preço', PERDIDO, { motivo_perda: 'Preço — caro' }),
  card(117, 'ZZTESTE Era engano', DESISTIU, { motivo_desistencia: 'Lançado por engano, não é venda. Pode excluir.' }),
];
const op = (n, opl, extra = {}) => ({ id: id(n), opl, status_geral: 'Em Producao', cliente_nome: 'ZZTESTE Cliente', responsavel_comercial: 'Vendedor Inventado', vendedor: null, tipo_projeto: 'Sinalização', fluxo_entrega: 'adaptacao_matriz', quantidade: 1, itens_vendidos: [], data_entrada: '2026-12-01', pausa_comercial_em: null, cancel_pedido_em: null, envio_partes: null, excluida_em: null, numero_nf: null, ...extra });
const OPS = [op(401, 'A7001.2612'), op(402, 'A7002.2612', { responsavel_comercial: 'Outra Pessoa', vendedor: 'Vendedor Inventado' }), op(403, 'A7003.2612', { responsavel_comercial: 'Outra Pessoa' })];
const USUARIOS = [
  { id: id(202), nome: 'Vendedor Inventado', email: 'vendedor@zzteste.invalid', perfil: 'Comercial', ativo: true, abas_permitidas: ['crm'] },
  { id: id(203), nome: 'Outro Vendedor', email: 'outro@zzteste.invalid', perfil: 'Comercial', ativo: true, abas_permitidas: ['crm'] },
  { id: id(204), nome: 'PCP Inventado', email: 'pcp@zzteste.invalid', perfil: 'PCP', ativo: true, abas_permitidas: ['pcp'] },
];
// indicadores (7.4): o card ganho passou pela proposta há 20 dias e saiu dela há 12; o perdido, há 10; uma OP liberada em 2 dias e outra esperando há 6
const troca = (card, de, para, d) => ({ oportunidade_id: card, estagio_anterior: de, estagio_novo: para, criado_em: `${dia(d)}T12:00:00Z` });
const HISTORICO = [troca(id(115), 'Lead', 'Proposta enviada', -20), troca(id(115), 'Proposta enviada', 'Empenhado', -12), troca(id(116), 'Lead', 'Proposta enviada', -10)];
const ESPERA = 'Aguardando Liberacao Comercial';
const movimento = (op, de, para, d) => ({ opl_id: op, status_anterior: de, status_novo: para, data_hora: `${dia(d)}T12:00:00Z` });
const ENTRADAS = [movimento(id(401), 'Em Producao', ESPERA, -3), movimento(id(402), 'Em Producao', ESPERA, -6)];
const SAIDAS = [movimento(id(401), ESPERA, 'Aguarda Emissao NF', -1)];
const OPS_DA_ESPERA = [{ id: id(401), status_geral: 'Faturado', responsavel_comercial: 'Vendedor Inventado' }, { id: id(402), status_geral: ESPERA, responsavel_comercial: 'Vendedor Inventado' }];
const VENDEDOR = { ...USUARIO_ADMIN, id: id(202), nome: 'Vendedor Inventado', perfil: 'Comercial', abas_permitidas: ['crm'] };
const GERENTE = { ...USUARIO_ADMIN, id: id(205), nome: 'Gerente Inventado', perfil: 'Gerente Comercial', abas_permitidas: ['crm'] };

function simular(url, req) {
  const obj = /pgrst\.object/.test(String(req.headers().accept || ''));
  const resp = (lista) => ({ body: obj ? lista[0] || null : lista });
  const u = decodificar(url);
  if (url.includes('/rest/v1/crm_estagios_funil')) return { body: [LEAD, ENVIADO, GANHO, PERDIDO, DESISTIU] };
  if (url.includes('/rest/v1/crm_oportunidades?')) return url.includes('numero_pv=eq') ? { body: [] } : resp(CARDS);
  if (url.includes('/rest/v1/auth_usuarios') && /(id|auth_id|email)=eq\./.test(url)) return { body: obj ? null : [] };
  if (url.includes('/rest/v1/auth_usuarios')) return resp(USUARIOS);
  if (url.includes('/rest/v1/notificacoes_responsaveis')) return { body: [] };
  if (url.includes('/rest/v1/crm_historico?') && url.includes('tipo=eq.status_change')) return { body: HISTORICO };
  if (url.includes('/rest/v1/logs_movimentacao_opl?') && u.includes('status_novo=in.')) return { body: ENTRADAS };
  if (url.includes('/rest/v1/logs_movimentacao_opl?') && u.includes('status_anterior=in.')) return { body: SAIDAS };
  if (url.includes('/rest/v1/oples?') && u.includes('select=id,status_geral,responsavel_comercial,vendedor&')) return { body: OPS_DA_ESPERA };
  if (url.includes('/rest/v1/oples?')) {
    if (url.includes('cancel_pedido_em=not.is.null') || url.includes('pausa_comercial_em=not.is.null')) return { body: [] };
    if (u.includes('select=id,opl,cliente_nome,status_geral,responsavel_comercial,vendedor')) return { body: OPS };
    return resp(OPS);
  }
  return null;
}
// o PATCH devolve as linhas pedidas em id=in.(…); `recusar` = ids que o banco "não muda"
const escrita = (recusar = []) => (url, metodo, corpo) => {
  if (url.includes('/rest/v1/rpc/')) return { body: [] };
  if (metodo === 'PATCH') {
    const m = /[?&]id=in\.\(([^)]*)\)/.exec(decodificar(url));
    const ids = m ? m[1].replace(/"/g, '').split(',') : [/[?&]id=eq\.([0-9a-f-]+)/.exec(url)?.[1]];
    return { body: ids.filter((x) => !recusar.includes(x)).map((x) => ({ id: x })) };
  }
  return { status: 201, body: [] };
};

const texto = (page, sel = 'body') => page.evaluate((s) => [...document.querySelectorAll(s)].map((e) => e.innerText).join(' | ').replace(/\s+/g, ' '), sel);
const gravadas = (g, tabela, metodo) => g.filter((x) => x.url.includes('/rest/v1/' + tabela) && (!metodo || x.metodo === metodo)).map((x) => ({ url: decodificar(x.url), corpo: x.corpo ? JSON.parse(x.corpo) : null }));
const botao = (page, inicio, dentro = 'body') => page.evaluate((t, d) => {
  const raiz = [...document.querySelectorAll(d)].pop() || document.body;
  const b = [...raiz.querySelectorAll('button')].find((x) => x.offsetParent !== null && x.innerText.trim().toLowerCase().replace(/^[^a-zà-ú0-9]+/, '').startsWith(t.toLowerCase()));
  if (!b) return false; b.click(); return true;
}, inicio, dentro);
const titulos = (page) => page.evaluate(() => { const t = document.querySelector('.acn-crm-rolax')?.innerText || ''; return ['Atrasado', 'Sem contato', 'Parado', 'Em dia', 'Ganho'].filter((n) => t.includes('ZZTESTE ' + n)); });

async function cena(nome, usuario, opcoes, fn) {
  const t = await abrir({ largura: opcoes.largura || 1500, altura: opcoes.altura || 950, toque: !!opcoes.largura, usuario, simular, escritaSimulada: escrita(opcoes.recusar) });
  try {
    await t.page.goto(BASE + '#/crm', { waitUntil: 'domcontentloaded' }); await esperarSistema(t.page);
    await t.page.waitForFunction(() => (document.querySelector('.acn-crm-rolax')?.innerText || '').includes('ZZTESTE'), { timeout: 40000 }); await espera(1200);
    await fn(t);
  }
  catch (e) { falhas++; console.log('FALHA na cena', nome, String(e && e.stack || e).slice(0, 600)); try { await t.page.screenshot({ path: path.join(FOTOS, `onda7-${nome}-erro.png`) }); } catch { /* sem foto */ } }
  finally { await t.browser.close(); }
}

const abrirJanela = async (page) => {
  await botao(page, 'Passar cards e OPs');
  await page.waitForSelector('#carteira-de', { timeout: 30000 }); await espera(500);
  await page.select('#carteira-de', 'VENDEDOR INVENTADO'); await espera(300);
  await page.select('#carteira-para', id(203)); await espera(500);
};

(async () => {
  // A — os três focos: contagens, o que sobra no quadro e desligar
  if (SO.includes('A')) await cena('A', USUARIO_ADMIN, {}, async ({ page }) => {
    const chips = await texto(page, '.acn-crm-filtros');
    confere(/Retorno atrasado\s*1/.test(chips) && /Sem próximo contato\s*2/.test(chips) && /Parados há 30\+ dias\s*1/.test(chips), 'A: as três contagens', chips);
    await botao(page, 'Parados há'); await espera(600);
    confere(JSON.stringify(await titulos(page)) === JSON.stringify(['Parado']), 'A: parados', await titulos(page));
    confere(/Ganhas\s*R\$\s*1\.000/.test(await texto(page)), 'A: os números do funil não zeram com o filtro', (await texto(page)).match(/Ganhas.{0,40}/)?.[0]);
    await page.screenshot({ path: path.join(FOTOS, 'onda7-A.png') });
    await botao(page, 'Retorno atrasado'); await espera(600);
    confere(JSON.stringify(await titulos(page)) === JSON.stringify(['Atrasado']), 'A: atrasados', await titulos(page));
    await botao(page, 'Retorno atrasado'); await espera(600);
    confere((await titulos(page)).length === 5, 'A: clicar no ligado desliga', await titulos(page));
  });

  // B — passar: desmarca um card, confirma; grava só o marcado, o histórico dos dois lados e um aviso
  if (SO.includes('B')) await cena('B', GERENTE, {}, async ({ page, gravacoes }) => {
    await abrirJanela(page);
    const antes = await texto(page, '[data-teste="janela-carteira"]');
    confere(antes.includes('Cards em aberto (4 de 4)') && antes.includes('OPs não entregues (2 de 2)'), 'B: o que é da pessoa (sem o ganho)', antes.slice(0, 500));
    await page.evaluate(() => { [...document.querySelectorAll('[data-teste="janela-carteira"] label')].find((l) => l.innerText.includes('ZZTESTE Em dia')).querySelector('input').click(); });
    await espera(400);
    await page.screenshot({ path: path.join(FOTOS, 'onda7-B.png') });
    confere(await botao(page, 'Passar 3 cards e 2 OPs', '[data-teste="janela-carteira"]'), 'B: o botão diz o que vai');
    await espera(800);
    confere((await texto(page, '.acn-dialogo')).includes('de Vendedor Inventado para Outro Vendedor'), 'B: pergunta antes', await texto(page, '.acn-dialogo'));
    await botao(page, 'Sim', '.acn-dialogo'); await espera(3000);
    const cards = gravadas(gravacoes, 'crm_oportunidades', 'PATCH');
    confere(cards.length === 1 && cards[0].corpo.responsavel_nome === 'Outro Vendedor' && cards[0].corpo.responsavel_nome_pessoa_id === id(203) && !('atualizado_em' in cards[0].corpo), 'B: os cards mudam de dono, sem contar como mexida', cards);
    confere(cards[0] && !cards[0].url.includes(id(114)) && !cards[0].url.includes(id(115)) && [111, 112, 113].every((n) => cards[0].url.includes(id(n))), 'B: o desmarcado e o ganho ficam', cards[0] && cards[0].url);
    confere(cards[0] && cards[0].url.includes('responsavel_nome=eq.Vendedor Inventado'), 'B: só muda se ainda é da pessoa', cards[0] && cards[0].url);
    const opsG = gravadas(gravacoes, 'oples', 'PATCH');
    confere(opsG.length === 2, 'B: responsável e vendedor das OPs', opsG);
    confere(opsG.some((o) => o.corpo.responsavel_comercial === 'Outro Vendedor' && o.url.includes(id(401)) && !o.url.includes(id(402))), 'B: a OP em que era responsável', opsG);
    confere(opsG.some((o) => o.corpo.vendedor === 'Outro Vendedor' && o.url.includes(id(402)) && !o.url.includes(id(401))), 'B: a OP em que era vendedor (o responsável dela não muda)', opsG);
    const hc = gravadas(gravacoes, 'crm_historico', 'POST').flatMap((x) => [].concat(x.corpo));
    confere(hc.length === 3 && hc.every((h) => h.tipo === 'observacao' && /de Vendedor Inventado para Outro Vendedor/.test(h.texto)), 'B: histórico dos 3 cards', hc);
    const ho = gravadas(gravacoes, 'logs_movimentacao_opl', 'POST').flatMap((x) => [].concat(x.corpo));
    confere(ho.length === 2 && ho.every((h) => h.status_anterior === 'Em Producao' && h.status_novo === 'Em Producao'), 'B: histórico das 2 OPs, sem mudar a etapa', ho);
    confere(/^Responsável comercial passou/.test(ho.find((h) => h.opl_id === id(401))?.evento || '') && /^Vendedor passou/.test(ho.find((h) => h.opl_id === id(402))?.evento || ''), 'B: o histórico diz o campo que mudou', ho.map((h) => h.evento));
    confere(cards[0] && cards[0].url.includes('estagio_id=in.') && opsG.every((o) => o.url.includes('status_geral=not.in.')), 'B: só muda o que continua aberto', { c: cards[0] && cards[0].url, o: opsG.map((o) => o.url) });
    const au = gravadas(gravacoes, 'audit_log', 'POST').flatMap((x) => [].concat(x.corpo));
    confere(au.length === 5 && au.every((a) => a.old_value === 'Vendedor Inventado' && a.new_value === 'Outro Vendedor'), 'B: a troca fica na auditoria (3 cards e 2 campos de OP)', au.length);
    const m = gravadas(gravacoes, 'mencoes', 'POST').flatMap((x) => [].concat(x.corpo));
    confere(m.length === 1 && m[0].mencionado_id === id(203) && m[0].contexto === 'carteira' && m[0].aba_destino === 'crm' && /3 cards e 2 OPs/.test(m[0].texto_trecho), 'B: um aviso só para quem recebeu', m);
    confere((await page.$('[data-teste="janela-carteira"]')) === null, 'B: a janela fecha');
  });

  // C — o vendedor não tem o botão
  if (SO.includes('C')) await cena('C', VENDEDOR, {}, async ({ page }) => {
    confere(!(await botao(page, 'Passar cards e OPs')), 'C: vendedor não passa');
  });

  // D — o banco não muda um card (mudou de dono enquanto a janela estava aberta): a tela diz qual ficou e não o põe no histórico
  if (SO.includes('D')) await cena('D', USUARIO_ADMIN, { recusar: [id(112)] }, async ({ page, gravacoes }) => {
    await abrirJanela(page);
    await botao(page, 'Passar 4 cards e 2 OPs', '[data-teste="janela-carteira"]'); await espera(800);
    await botao(page, 'Sim', '.acn-dialogo'); await espera(3000);
    const t = await texto(page, 'body');
    confere(/Ficaram como estavam[^|]*ZZTESTE Sem contato/.test(t), 'D: diz o que não passou', t.slice(-600));
    const hc = gravadas(gravacoes, 'crm_historico', 'POST').flatMap((x) => [].concat(x.corpo));
    confere(hc.length === 3 && !hc.some((h) => h.oportunidade_id === id(112)), 'D: sem histórico do que não passou', hc);
    confere((await page.$('[data-teste="janela-carteira"]')) !== null, 'D: a janela fica aberta');
  });

  // E — celular: os três botões ficam atrás de "Filtros" e a janela cabe na tela
  if (SO.includes('E')) await cena('E', USUARIO_ADMIN, { largura: 390, altura: 800 }, async ({ page }) => {
    await botao(page, 'Filtros'); await espera(600);
    confere((await texto(page, '.acn-crm-filtros')).includes('Parados há 30+ dias'), 'E: os botões aparecem em Filtros', await texto(page, '.acn-crm-filtros'));
    await page.screenshot({ path: path.join(FOTOS, 'onda7-E1.png') });
    await abrirJanela(page);
    const medidas = await page.evaluate(() => { const j = document.querySelector('[data-teste="janela-carteira"]'); const fora = [...j.querySelectorAll('select, button, label')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > window.innerWidth + 1 || r.left < -1); }).map((e) => e.tagName + ' ' + e.innerText.slice(0, 30)); return { fora, pagina: document.documentElement.scrollWidth - window.innerWidth }; });
    await page.screenshot({ path: path.join(FOTOS, 'onda7-E2.png') });
    confere(!medidas.fora.length, 'E: nada passa da borda', medidas);
  });

  // F — anotar pelo menu do card conta como mexida: o card sai de "Parados"
  if (SO.includes('F')) await cena('F', USUARIO_ADMIN, {}, async ({ page, gravacoes }) => {
    await page.evaluate(() => { const c = [...document.querySelectorAll('.acn-crm-rolax .acn-kcard')].find((x) => x.innerText.includes('ZZTESTE Parado')); c.querySelector('button[aria-haspopup]').click(); });
    await espera(500);
    await page.evaluate(() => { [...document.querySelectorAll('[role="menuitem"]')].find((b) => /andamento/i.test(b.innerText)).click(); });
    const campo = '[placeholder^="Descreva o andamento"], [data-placeholder^="Descreva o andamento"]';
    await page.waitForSelector(campo, { timeout: 30000 }); await espera(600);
    await page.click(campo); await page.keyboard.type('ZZTESTE liguei hoje'); await espera(400);
    await botao(page, 'Registrar'); await espera(2500);
    const p = gravadas(gravacoes, 'crm_oportunidades', 'PATCH');
    confere(p.length === 1 && Object.keys(p[0].corpo).join() === 'atualizado_em' && p[0].url.includes('estagio_id=in.'), 'F: marca o card como mexido, só se em aberto', p);
    confere(/Parados há 30\+ dias\s*0/.test(await texto(page, '.acn-crm-filtros')), 'F: sai dos parados', await texto(page, '.acn-crm-filtros'));
  });

  // G — perder pede o motivo da lista; "Outro" pede o que aconteceu
  if (SO.includes('G')) await cena('G', USUARIO_ADMIN, {}, async ({ page, gravacoes }) => {
    await page.evaluate(() => { const c = [...document.querySelectorAll('.acn-crm-card')].find((x) => x.innerText.includes('ZZTESTE Sem contato')); c.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: new DataTransfer() })); });
    await espera(300);
    await page.evaluate(() => { const col = [...document.querySelectorAll('.acn-crm-col')].find((c) => c.querySelector('.acn-crm-cab-l1')?.innerText.toLowerCase().includes('perdido')); const alvo = col.querySelector('.acn-crm-zona') || col; for (const t of ['dragover', 'drop']) alvo.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: new DataTransfer() })); });
    await page.waitForSelector('#crm-motivo-perda', { timeout: 30000 }); await espera(1500);
    const opcoes = await page.$$eval('#crm-motivo-perda option', (o) => o.map((x) => x.textContent));
    confere(opcoes.length === 9 && opcoes[1] === 'Preço' && opcoes[8] === 'Outro', 'G: a lista de motivos', opcoes);
    gravacoes.length = 0;
    await botao(page, 'Confirmar Perda'); await espera(800);
    confere(!gravadas(gravacoes, 'crm_oportunidades', 'PATCH').length, 'G: sem motivo não grava');
    confere(await page.$eval('#crm-motivo-perda-detalhe', (e) => e.disabled), 'G: o detalhe espera a escolha');
    await page.select('#crm-motivo-perda', 'Outro'); await botao(page, 'Confirmar Perda'); await espera(800);
    confere(!gravadas(gravacoes, 'crm_oportunidades', 'PATCH').length, 'G: "Outro" sem texto não grava');
    await page.type('#crm-motivo-perda-detalhe', 'mudou o projeto \n'); await espera(300);
    await page.screenshot({ path: path.join(FOTOS, 'onda7-G.png') });
    await botao(page, 'Confirmar Perda'); await espera(3000);
    const p = gravadas(gravacoes, 'crm_oportunidades', 'PATCH');
    confere(p.length === 1 && p[0].corpo.motivo_perda === 'Outro — mudou o projeto' && p[0].corpo.estagio_id === PERDIDO.id, 'G: grava o motivo e o detalhe', p);
  });

  // H — o Relatório agrupa por motivo e deixa o lançado por engano fora
  if (SO.includes('H')) await cena('H', USUARIO_ADMIN, {}, async ({ page }) => {
    await botao(page, 'Relatório'); await page.waitForSelector('[data-teste="crm-perdas"]', { timeout: 30000 }); await espera(800);
    const t = await texto(page, '[data-teste="crm-perdas"]');
    confere(/Por que perdemos\s*1\b/.test(t) && /Preço\s+1\s+0\s+R\$\s*1\.000/.test(t), 'H: o motivo, a contagem e o valor', t);
    confere(/1 card\(s\) "Lançado por engano ou repetido" fora desta conta/.test(t), 'H: o engano fica fora', t);
    const topo = await texto(page, '.acn-crm-resumo');
    confere(/1 perdidas · 0 desistências · 1 por engano fora/.test(topo), 'H: os números do funil também deixam o engano fora', topo);
    await page.screenshot({ path: path.join(FOTOS, 'onda7-H.png') });
  });

  // I — celular: os campos do motivo não esticam a janela
  if (SO.includes('I')) await cena('I', USUARIO_ADMIN, { largura: 390, altura: 800 }, async ({ page }) => {
    await page.waitForSelector('select.acn-crm-mover', { timeout: 30000 });
    await page.evaluate((destino) => { const c = [...document.querySelectorAll('select.acn-crm-mover')].find((s) => s.parentElement.innerText.includes('ZZTESTE Sem contato')); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(c, destino); c.dispatchEvent(new Event('change', { bubbles: true })); }, PERDIDO.id);
    await page.waitForSelector('#crm-motivo-perda', { timeout: 30000 }); await espera(1000);
    const alturas = await page.$$eval('.acn-crm-motivo .form-group', (g) => g.map((e) => Math.round(e.getBoundingClientRect().height)));
    await page.screenshot({ path: path.join(FOTOS, 'onda7-I.png') });
    confere(alturas.length === 2 && alturas.every((h) => h < 120), 'I: campos sem vão', alturas);
  });

  // J — o filtro do quadro mora no endereço (link colado e troca)
  if (SO.includes('J')) await cena('J', USUARIO_ADMIN, {}, async ({ page }) => {
    await page.goto(BASE + '#/crm?foco=parados', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(2500);
    confere(JSON.stringify(await titulos(page)) === JSON.stringify(['Parado']), 'J: o link abre filtrado', await titulos(page));
    await botao(page, 'Retorno atrasado'); await espera(800);
    confere((await page.evaluate(() => location.hash)).includes('foco=atrasados'), 'J: a troca vai para o endereço', await page.evaluate(() => location.hash));
  });

  // K — os três indicadores no Relatório
  if (SO.includes('K')) await cena('K', USUARIO_ADMIN, {}, async ({ page }) => {
    await botao(page, 'Relatório'); await page.waitForSelector('[data-teste="ind-conversao"]', { timeout: 30000 }); await espera(800);
    const conv = await texto(page, '[data-teste="ind-conversao"]');
    confere(/50%/.test(conv) && /2 propostas enviadas: 1 virou venda, 1 se perdeu, 0 seguem abertas/.test(conv), 'K: conversão', conv);
    const etapas = await texto(page, '[data-teste="ind-etapas"]');
    confere(/Proposta enviada\s+1\s+8 dias/.test(etapas) && /Lead\s+0\s+—/.test(etapas), 'K: tempo por etapa', etapas);
    const esp = await texto(page, '[data-teste="ind-espera"]');
    confere(/1 OP esperando agora/.test(esp) && /A mais antiga há 6 dias/.test(esp) && /metade levou até 2 dias/.test(esp) && /1 liberação/.test(esp), 'K: espera', esp);
    await page.screenshot({ path: path.join(FOTOS, 'onda7-K.png') });
    // um período só para tudo
    await botao(page, 'Tudo'); await espera(800);
    confere((await page.evaluate(() => location.hash)).includes('periodo=0'), 'K: o período vai para o endereço', await page.evaluate(() => location.hash));
    confere(/3 propostas enviadas/.test(await texto(page, '[data-teste="ind-conversao"]')), 'K: "Tudo" traz a proposta antiga', await texto(page, '[data-teste="ind-conversao"]'));
  });

  // L — no celular os quadros ficam um embaixo do outro, sem passar da borda
  if (SO.includes('L')) await cena('L', USUARIO_ADMIN, { largura: 390, altura: 800 }, async ({ page }) => {
    await page.goto(BASE + '#/crm/relatorio', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('[data-teste="ind-espera"]', { timeout: 30000 }); await espera(1500);
    const fora = await page.evaluate(() => [...document.querySelectorAll('.acn-crm-ind .sec-card, .acn-crm-ind table')].filter((e) => { const r = e.getBoundingClientRect(); return r.right > window.innerWidth + 1; }).length);
    await page.evaluate(() => document.querySelector('[data-teste="ind-conversao"]').scrollIntoView()); await espera(500);
    await page.screenshot({ path: path.join(FOTOS, 'onda7-L.png') });
    confere(fora === 0, 'L: nada passa da borda', fora);
  });

  console.log(`Onda 7 (tela): ${ok} certas, ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
})();
