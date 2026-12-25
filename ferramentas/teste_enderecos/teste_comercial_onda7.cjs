// Onda 7 do PLANO_COMERCIAL.md, na tela: o filtro "Acompanhar" do quadro (7.1) e a janela "Passar cards e OPs" (7.3). Tudo INVENTADO e toda gravação bloqueada.
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_comercial_onda7.cjs [pasta das fotos] [cenas]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('./lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const SO = (process.argv[3] || 'A,B,C,D,E,F').split(',');
let ok = 0, falhas = 0;
const confere = (cond, nome, extra) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, extra !== undefined ? JSON.stringify(extra).slice(0, 700) : ''); } };

const id = (n) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
const etapa = (n, nome, tipo, ordem) => ({ id: id(n), funil: 'venda_direta', nome, tipo, ordem, cor: '#888', is_final: ['ganho', 'faturado', 'perdido'].includes(tipo) });
const LEAD = etapa(2, 'Lead', 'lead', 2), ENVIADO = etapa(3, 'Proposta enviada', 'enviado', 3), GANHO = etapa(4, 'Empenhado', 'ganho', 4);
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
];
const op = (n, opl, extra = {}) => ({ id: id(n), opl, status_geral: 'Em Producao', cliente_nome: 'ZZTESTE Cliente', responsavel_comercial: 'Vendedor Inventado', vendedor: null, tipo_projeto: 'Sinalização', fluxo_entrega: 'adaptacao_matriz', quantidade: 1, itens_vendidos: [], data_entrada: '2026-12-01', pausa_comercial_em: null, cancel_pedido_em: null, envio_partes: null, excluida_em: null, numero_nf: null, ...extra });
const OPS = [op(401, 'A7001.2612'), op(402, 'A7002.2612', { responsavel_comercial: 'Outra Pessoa', vendedor: 'Vendedor Inventado' }), op(403, 'A7003.2612', { responsavel_comercial: 'Outra Pessoa' })];
const USUARIOS = [
  { id: id(202), nome: 'Vendedor Inventado', email: 'vendedor@zzteste.invalid', perfil: 'Comercial', ativo: true, abas_permitidas: ['crm'] },
  { id: id(203), nome: 'Outro Vendedor', email: 'outro@zzteste.invalid', perfil: 'Comercial', ativo: true, abas_permitidas: ['crm'] },
  { id: id(204), nome: 'PCP Inventado', email: 'pcp@zzteste.invalid', perfil: 'PCP', ativo: true, abas_permitidas: ['pcp'] },
];
const VENDEDOR = { ...USUARIO_ADMIN, id: id(202), nome: 'Vendedor Inventado', perfil: 'Comercial', abas_permitidas: ['crm'] };
const GERENTE = { ...USUARIO_ADMIN, id: id(205), nome: 'Gerente Inventado', perfil: 'Gerente Comercial', abas_permitidas: ['crm'] };

function simular(url, req) {
  const obj = /pgrst\.object/.test(String(req.headers().accept || ''));
  const resp = (lista) => ({ body: obj ? lista[0] || null : lista });
  const u = decodificar(url);
  if (url.includes('/rest/v1/crm_estagios_funil')) return { body: [LEAD, ENVIADO, GANHO] };
  if (url.includes('/rest/v1/crm_oportunidades?')) return url.includes('numero_pv=eq') ? { body: [] } : resp(CARDS);
  if (url.includes('/rest/v1/auth_usuarios') && /(id|auth_id|email)=eq\./.test(url)) return { body: obj ? null : [] };
  if (url.includes('/rest/v1/auth_usuarios')) return resp(USUARIOS);
  if (url.includes('/rest/v1/notificacoes_responsaveis')) return { body: [] };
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

  console.log(`Onda 7 (tela): ${ok} certas, ${falhas} falhas`);
  process.exit(falhas ? 1 : 0);
})();
