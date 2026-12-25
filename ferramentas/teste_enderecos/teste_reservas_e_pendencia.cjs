// Reservas que fecham e "pendência sanada" (Almoxarifado 5.6, 14/12/2026), na tela, com tudo INVENTADO e toda gravação bloqueada.
// 1) o PCP só avisa; 2) o Almoxarifado vê o aviso na fila e fecha o kit da OP que já está na produção sem mudar a etapa; 3) a janela de Reservas.
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_reservas_e_pendencia.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

const ITEM = uuid(600);
const base = { cliente_nome: 'ZZTESTE Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Almox', status_almox: null, obs_almox: null,
  status_bom: 'BOM Liberado', itens_vendidos: [{ nome: 'ITEM DE TESTE', qtd: 1 }], bom_itens: [{ item_id: ITEM, nome: 'ZZ CABO', codigo: 'ZZ1', unidade: 'UN', quantidade: 2 }], kit_conferencia: null,
  criado_em: '2026-12-01T12:00:00Z', data_entrada: '2026-12-01T12:00:00Z', data_chegada_pcp: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30', saida_conjunta_id: null, saida_conjunta_pronta_em: null };
const op = (n, extra) => ({ ...base, id: uuid(n), opl: 'A97' + n + '.2612', opl_norm: 'a97' + n + '.2612', ...extra });
const AVISO = 'PCP: pendência sanada (ZZ, 14/12 09:00). Falta o Almoxarifado fechar o kit. Faltava: FALTA CABO';
const OP_FALTA = op(41, { status_almox: 'Falta de Material', obs_almox: 'FALTA CABO' });
const OP_FILA = op(42, { status_almox: 'Liberado com Pendencia', obs_almox: AVISO });
const OP_PRODUCAO = op(43, { status_geral: 'Em Producao', status_almox: 'Liberado com Pendencia', obs_almox: AVISO });
const TODAS = [OP_FALTA, OP_FILA, OP_PRODUCAO];

const reserva = (n, extra) => ({ id: uuid(500 + n), item_id: uuid(600 + n), opl_id: uuid(550 + n), numero_opl: 'A960' + n, quantidade: 4, quantidade_consumida: 0, criado_em: '2026-10-23T12:00:00Z', ...extra });
const RESERVAS = [reserva(1), reserva(2), reserva(3, { quantidade_consumida: 1 })];
const OPS_DAS_RESERVAS = [{ id: uuid(551), opl: 'A9601', status_geral: 'Aguardando Almox', status_almox: null }, { id: uuid(552), opl: 'A9602', status_geral: 'Faturado', status_almox: 'Kit OK' },
  { id: uuid(553), opl: 'A9603', status_geral: 'Aguardando CQ', status_almox: 'Kit OK' }];
const ITENS_DAS_RESERVAS = [1, 2, 3].map(n => ({ id: uuid(600 + n), codigo: 'ZZR' + n, nome: 'ZZ PECA ' + n, unidade: 'UN', controla_estoque: n !== 2 }));

const simular = (url, r) => {
  const obj = objeto(r.headers());
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/pausa_comercial_em=not\.is\.null|baixa_pendente=not\.is\.null/.test(url)) return { body: [] };
    if (/obs_almox=like\./.test(url)) return { body: [OP_PRODUCAO] };
    if (/select=id,opl,status_geral,status_almox&id=in\./.test(url)) return { body: OPS_DAS_RESERVAS };
    const alvo = TODAS.find(o => url.includes(`id=eq.${o.id}`));
    if (alvo) {
      if (/select=status_geral(&|$)/.test(url)) return { body: obj ? { status_geral: alvo.status_geral } : [{ status_geral: alvo.status_geral }] };
      return { body: obj ? alvo : [alvo] };
    }
    if (/status_almox=in\./.test(url)) return { body: [OP_FALTA, OP_PRODUCAO] };      // o quadro de alertas do PCP
    if (/status_geral=in\./.test(url)) return { body: /Kit OK - Aguardando PCP/.test(url) ? [] : [OP_FILA] };   // triagem do PCP vazia; fila do Almoxarifado
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/estoque_reservas\?/.test(url) && /select=id,item_id,opl_id/.test(url)) return { body: RESERVAS };
  if (/\/rest\/v1\/cadastro_itens\?/.test(url)) {
    if (/select=id,codigo,nome,unidade,controla_estoque&id=in\./.test(url) && url.includes(uuid(601))) return { body: ITENS_DAS_RESERVAS };
    if (/controla_estoque=eq\.true/.test(url)) return { body: [] };
  }
  return null;
};
const escritaSimulada = (url, metodo, corpo, headers) => {
  if (/\/rest\/v1\/(oples|estoque_reservas)\?/.test(url) && metodo === 'PATCH') return { body: objeto(headers) ? { id: 'x' } : [{ id: 'x' }] };
  if (/\/rest\/v1\/rpc\/estoque_baixar_kit/.test(url)) return { body: { ok: true, movimentados: [], negativos: [], nao_encontrados: [], ignorados: 1, sem_cadastro: 0, ja_estavam_certos: 0 } };
  if (/\/rest\/v1\/rpc\/almox_fila_marcas/.test(url)) return null;   // 15/12/2026 (Onda 1.4): sem marcas o PCP lê a fila inteira, como antes
  if (/\/rest\/v1\/rpc\//.test(url)) return { body: [] };
  if (/\/rest\/v1\//.test(url)) return { status: metodo === 'POST' ? 201 : 200, body: [] };
  return null;
};

const patches = (g, tabela) => g.filter(x => x.metodo === 'PATCH' && new RegExp('/rest/v1/' + tabela + '\\?').test(x.url)).map(x => ({ url: decodeURIComponent(x.url.replace(/\+/g, ' ')), corpo: JSON.parse(x.corpo) }));
const clicar = (page, dentro, texto) => page.evaluate((d, t) => {
  const b = [...document.querySelectorAll(d + ' button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase()) && x.getClientRects().length);
  if (!b || b.disabled) return false;
  b.click(); return true;
}, dentro, texto);
const textoDaLinha = (page, opl) => page.evaluate((o) => [...document.querySelectorAll('tr')].find(x => x.innerText.includes(o))?.innerText.replace(/\s+/g, ' ') || '', opl);
const clicarNaLinha = (page, marca, texto) => page.evaluate((m, t) => {
  const tr = [...document.querySelectorAll('tr')].find(x => x.innerText.includes(m));
  const b = tr && [...tr.querySelectorAll('button')].find(x => x.innerText.trim().toUpperCase().includes(t.toUpperCase()));
  if (!b || b.disabled) return false;
  b.click(); return true;
}, marca, texto);
const sim = async (page) => { await page.waitForSelector('.acn-dialogo', { timeout: 8000 }); await page.evaluate(() => document.querySelector('.acn-dialogo-btn.primario').click()); };

async function pcp() {
  console.log('1) PCP: só avisa');
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  const { page, gravacoes, browser } = t;
  try {
    await page.goto(BASE + '#/pcp', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('#pcp-bloco-falta', { timeout: 30000 }); await espera(1500);
    confere('a OP com falta tem o botão "Pendência sanada"', /Pendência sanada/i.test(await textoDaLinha(page, OP_FALTA.opl)), await textoDaLinha(page, OP_FALTA.opl));
    confere('a já avisada mostra "Almoxarifado avisado", sem o botão', /Almoxarifado avisado/i.test(await textoDaLinha(page, OP_PRODUCAO.opl)) && !/Pendência sanada(?! \()/.test(await textoDaLinha(page, OP_PRODUCAO.opl)), await textoDaLinha(page, OP_PRODUCAO.opl));
    gravacoes.length = 0;
    await clicarNaLinha(page, OP_FALTA.opl, 'Pendência sanada');
    await page.waitForSelector('.acn-dialogo', { timeout: 8000 });
    confere('pergunta antes e explica que quem fecha é o Almoxarifado', /Almoxarifado conferir/.test(await page.evaluate(() => document.querySelector('.acn-dialogo').innerText)));
    await clicar(page, '.acn-dialogo', 'Cancelar'); await espera(500);
    confere('cancelar não grava', patches(gravacoes, 'oples').length === 0);
    await clicarNaLinha(page, OP_FALTA.opl, 'Pendência sanada'); await sim(page); await espera(1500);
    const p = patches(gravacoes, 'oples');
    confere('grava só a observação (nem etapa, nem situação do kit)', p.length === 1 && Object.keys(p[0].corpo).join() === 'obs_almox', p);
    confere('o aviso guarda o que faltava', p[0]?.corpo.obs_almox.startsWith('PCP: pendência sanada (ZZTESTE') && /Faltava: FALTA CABO$/.test(p[0].corpo.obs_almox), p[0]?.corpo.obs_almox);
    confere('e só vale se a OP ainda está com a pendência', /status_almox=in\./.test(p[0]?.url || ''), p[0]?.url);
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

async function almoxarifado() {
  console.log('2) Almoxarifado');
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  const { page, gravacoes, browser } = t;
  try {
    await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4500);
    confere('na fila, a OP avisada diz "PCP: feche o kit"', /PCP: feche o kit/i.test(await textoDaLinha(page, OP_FILA.opl)), await textoDaLinha(page, OP_FILA.opl));
    await page.screenshot({ path: path.join(FOTOS, 'reservas-1-fila.png') });
    await page.goto(BASE + '#/almoxarifado/conferir', { waitUntil: 'domcontentloaded' }); await espera(2500);
    const cartao = () => page.evaluate((o) => [...document.querySelectorAll('.acn-alm-conferir .acn-pcp-bloco')].find(x => x.innerText.includes(o) && x.getClientRects().length)?.innerText.replace(/\s+/g, ' ') || '', OP_PRODUCAO.opl);
    confere('a OP que já está na produção aparece em "A conferir", com o aviso', /fechar o kit \(1\)/i.test(await cartao()) && /Faltava: FALTA CABO/.test(await cartao()), await cartao());
    await page.screenshot({ path: path.join(FOTOS, 'reservas-2-conferir.png') });

    gravacoes.length = 0;
    await clicar(page, '.acn-main', 'Conferir o kit'); await page.waitForSelector('.acn-opit-chk', { timeout: 20000 });
    await page.type('#alm-seriais-kit', 'ZZSERIAL1');
    confere('sem marcar o item o botão fala em kit com pendência', await page.evaluate(() => /COM PENDÊNCIA/.test(document.querySelector('.acn-alm-kiting').innerText.toUpperCase())));
    await page.click('.acn-opit-chk'); await espera(400);
    confere('confirma o kit', await clicar(page, '.acn-alm-kiting', 'CONFIRMAR')); await espera(3500);
    let p = patches(gravacoes, 'oples').filter(x => 'status_almox' in x.corpo);
    confere('o kit fecha SEM mudar a etapa da OP', p.length === 1 && p[0].corpo.status_almox === 'Kit OK' && p[0].corpo.status_geral === 'Em Producao', p.map(x => x.corpo));
    confere('só grava se a OP ainda está em produção', /status_geral=eq\.Em Producao/.test(p[0]?.url || ''), p[0]?.url);
    confere('o material vai para a baixa do estoque', gravacoes.some(g => /rpc\/estoque_baixar_kit/.test(g.url) && g.corpo.includes(ITEM)));
    confere('a observação deixa de ser o aviso do PCP', !!p[0] && !p[0].corpo.obs_almox.startsWith('PCP:'), p[0]?.corpo.obs_almox);

    gravacoes.length = 0;
    await page.goto(BASE + '#/almoxarifado/conferir', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(5000);
    await clicar(page, '.acn-main', 'Conferir o kit'); await page.waitForSelector('.acn-opit-chk', { timeout: 20000 });
    await page.type('#alm-seriais-kit', 'ZZSERIAL2');
    const obsItem = await page.$('.acn-alm-kiting input.acn-opit-obs');
    if (obsItem) await obsItem.type('faltou o cabo');
    await clicar(page, '.acn-alm-kiting', 'CONFIRMAR'); await espera(3500);
    p = patches(gravacoes, 'oples').filter(x => 'status_almox' in x.corpo);
    confere('com pendência também fica na etapa em que está', p.length === 1 && p[0].corpo.status_almox === 'Liberado com Pendencia' && p[0].corpo.status_geral === 'Em Producao', p.length ? p.map(x => x.corpo) : await page.evaluate(() => document.querySelector('.acn-alm-kiting')?.innerText.slice(0, 600)));
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

async function reservas() {
  console.log('3) Janela de reservas');
  const t = await abrir({ largura: 1366, altura: 900, simular, escritaSimulada });
  const { page, gravacoes, browser } = t;
  try {
    await page.goto(BASE + '#/almoxarifado/estoque', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(5000);
    confere('o painel tem o botão "Reservas"', await clicar(page, '.acn-main', 'Reservas'));
    await page.waitForSelector('.acn-carga-jan table', { timeout: 15000 }); await espera(500);
    const linhas = () => page.evaluate(() => [...document.querySelectorAll('.acn-carga-jan tbody tr')].map(tr => [...tr.cells].map(c => c.innerText.trim())));
    let l = await linhas();
    confere('3 abertas, 2 presas, as presas no alto', /3 reservas abertas 2 presas/.test(await page.evaluate(() => document.querySelector('.acn-carga-resumo').innerText.replace(/\s+/g, ' '))) && /Presa/i.test(l[0][4]) && /Presa/i.test(l[1][4]) && /esperando o kit/i.test(l[2][4]), l);
    confere('diz o motivo de cada uma e marca o item fora do controle', l.some(x => /já foi faturada/i.test(x[4]) && /fora do controle/.test(x[0])) && l.some(x => /kit já foi fechado/i.test(x[4]) && x[1] === '3 UN'), l);
    confere('"Soltar" só nas presas', l[0][5] === 'Soltar' && l[1][5] === 'Soltar' && l[2][5] === '', l);
    await page.screenshot({ path: path.join(FOTOS, 'reservas-3-janela.png') });

    gravacoes.length = 0;
    await clicarNaLinha(page, 'ZZ PECA 3', 'Soltar'); await page.waitForSelector('.acn-dialogo-campo', { timeout: 8000 }); await espera(200);   // a janela seleciona o campo 30 ms depois de abrir: digitar antes disso perdia o começo do texto
    await page.type('.acn-dialogo-campo', 'ab'); await page.evaluate(() => document.querySelector('.acn-dialogo-btn.primario').click()); await espera(700);
    confere('sem um motivo de verdade não grava', patches(gravacoes, 'estoque_reservas').length === 0, patches(gravacoes, 'estoque_reservas'));
    confere('e diz por quê, em vermelho', /pelo menos 5 letras/.test(await page.evaluate(() => document.querySelector('.acn-carga-jan').innerText)));
    if (await page.$('.acn-dialogo')) await clicar(page, '.acn-dialogo', 'Cancelar');
    await espera(300);
    await clicarNaLinha(page, 'ZZ PECA 3', 'Soltar'); await page.waitForSelector('.acn-dialogo-campo', { timeout: 8000 }); await espera(200);   // a janela seleciona o campo 30 ms depois de abrir: digitar antes disso perdia o começo do texto
    await page.type('.acn-dialogo-campo', 'kit entregue, sobra não usada'); await page.evaluate(() => document.querySelector('.acn-dialogo-btn.primario').click()); await espera(1500);
    let p = patches(gravacoes, 'estoque_reservas');
    confere('parte já baixada vira consumida no que saiu, com quem e o motivo', p.length === 1 && p[0].corpo.situacao === 'consumida' && p[0].corpo.quantidade === 1 && p[0].corpo.encerrada_por === 'ZZTESTE' && /sobra/.test(p[0].corpo.motivo_encerramento), p.map(x => x.corpo));
    confere('só grava se a reserva ainda está aberta', /situacao=eq\.reservada/.test(p[0]?.url || ''), p[0]?.url);
    confere('não mexe em saldo nem em OP', gravacoes.every(g => !/\/rest\/v1\/(oples|cadastro_itens|estoque_movimentos|rpc\/estoque)/.test(g.url)), gravacoes.map(g => g.url));
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
  console.log('4) Celular');
  const c = await abrir({ largura: 375, altura: 740, toque: true, simular, escritaSimulada });
  try {
    await c.page.goto(BASE + '#/almoxarifado/estoque', { waitUntil: 'domcontentloaded' }); await esperarSistema(c.page); await espera(5000);
    await clicar(c.page, '.acn-main', 'Reservas'); await c.page.waitForSelector('.acn-carga-jan table', { timeout: 15000 }); await espera(800);
    const m = await c.page.evaluate(() => {
      const j = document.querySelector('.acn-carga-jan'), r = j.getBoundingClientRect(), corpo = j.querySelector('.acn-modal-corpo');
      const fora = [...j.querySelectorAll('button, td, p')].filter(e => e.getClientRects().length).filter(e => { const b = e.getBoundingClientRect(); return b.right > r.right + 1 || b.left < r.left - 1; }).map(e => e.tagName + ' ' + e.innerText.slice(0, 30));
      return { l: Math.round(r.left), d: Math.round(r.right), corpo: corpo.scrollWidth - corpo.clientWidth, fora };
    });
    confere('a janela cabe no celular', m.l >= 0 && m.d <= 375 && m.corpo <= 1 && m.fora.length === 0, m);
    await c.page.screenshot({ path: path.join(FOTOS, 'reservas-4-celular.png') });
    confere('sem erro de página', c.falhasDePagina.length === 0, c.falhasDePagina);
  } finally { await c.browser.close(); }
}

(async () => {
  await pcp();
  await almoxarifado();
  await reservas();
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
