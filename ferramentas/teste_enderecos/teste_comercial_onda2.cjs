// Onda 2 do PLANO_COMERCIAL.md, na tela: a contagem das vendas que esperam a liberação (no Comercial e no Início), o cliente do cadastro na janela do Liberar Fiscal (trocar de cliente, desmarcar) e
// "usar em todas as OPs desta venda". Tudo INVENTADO, gravação bloqueada.
// SEM_BANCO=1 BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_comercial_onda2.cjs [pasta das fotos] [cenas]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE, USUARIO_ADMIN } = require('./lib_enderecos.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
const SO = (process.argv[3] || 'N,O,P,Q,R,S,T').split(',');
let ok = 0, falhas = 0;
const confere = (cond, nome, extra) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, extra !== undefined ? JSON.stringify(extra).slice(0, 700) : ''); } };

const id = (n) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
const LIB = 'Aguardando Liberacao Comercial';
const VENDEDOR = { ...USUARIO_ADMIN, perfil: 'Comercial', abas_permitidas: ['crm', 'inicio'] };
const base = { quantidade: 1, data_entrada: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30', itens_vendidos: [], numero_nf: null, numero_nf_servico: null, data_emissao_nf: null, excluida_em: null,
  faturamento_empresa: 'ACN', tipo_projeto: 'Sinalização', fluxo_entrega: 'adaptacao_matriz', somar_frete: null, cliente_id: null, cliente_documento: null, crm_oportunidade_id: null };
const CARD = id(100), CLIENTE = id(130), SEM_DOC = id(131);
const MINHA1 = { ...base, id: id(401), opl: 'A9931.2612/01', status_geral: LIB, cliente_nome: 'ZZTESTE Nome Solto', responsavel_comercial: USUARIO_ADMIN.nome, crm_oportunidade_id: CARD };
const MINHA2 = { ...MINHA1, id: id(402), opl: 'A9931.2612/02', status_geral: 'Em Producao' };
const COM_NF = { ...MINHA1, id: id(403), opl: 'A9931.2612/03', status_geral: 'Aguarda Emissao NF', numero_nf: '10' };
const MINHA3 = { ...MINHA1, id: id(404), opl: 'A9932.2612', crm_oportunidade_id: null };
const DE_OUTRO = { ...MINHA1, id: id(405), opl: 'A9933.2612', responsavel_comercial: 'Outro Vendedor', crm_oportunidade_id: null };
const EM_PRODUCAO = { ...MINHA1, id: id(406), opl: 'A9934.2612', status_geral: 'Em Producao', crm_oportunidade_id: null };
const LIGADA = { ...base, id: id(407), opl: 'A9935.2612', status_geral: LIB, cliente_nome: 'ZZTESTE Cliente Ligado', cliente_id: CLIENTE, responsavel_comercial: USUARIO_ADMIN.nome };

function simulador(ops) {
  return (url, req) => {
    const obj = /pgrst\.object/.test(String(req.headers().accept || ''));
    if (url.includes('/rpc/desde_quando_na_etapa')) return { body: ops.map((o) => ({ opl_id: o.id, desde: '2026-12-18T09:00:00-03:00' })) };
    if (url.includes('/rest/v1/oples_valores')) return { body: ops.map((o) => ({ op_id: o.id, valor_total: 1000, frete_cobrado: 0, atualizado_em: '2026-12-09T10:00:00+00:00' })).filter((v) => url.includes(v.op_id)) };
    if (url.includes('/rest/v1/auth_usuarios') && /(id|auth_id|email)=eq\./.test(url)) return { body: obj ? null : [] };
    if (url.includes('/rest/v1/clientes?') && url.includes('id=in.(')) return { body: [{ id: CLIENTE, documento: '11.222.333/0001-81' }] };
    if (url.includes('/rest/v1/clientes?') && url.includes('ilike')) return { body: [{ id: CLIENTE, nome: 'ZZTESTE Cliente Cadastro', documento: '11222333000181', tipo: 'PJ' }, { id: SEM_DOC, nome: 'ZZTESTE Cliente Sem Documento', documento: null, tipo: 'PJ' }] };
    if (!url.includes('/rest/v1/oples')) return null;
    const porEtapa = /status_geral=in\.\("?Aguardando Liberacao Comercial/.test(url);
    if (porEtapa) return { body: ops.filter((o) => o.status_geral === LIB) };
    if (url.includes('crm_oportunidade_id=in.(') || /or=\(opl\.eq\./.test(url)) return { body: ops };
    const qual = ops.filter((o) => url.includes(o.id));
    if (qual.length === 1 && url.includes('id=eq.')) return { body: obj ? qual[0] : [qual[0]] };
    if (qual.length) return { body: qual };
    if (url.includes('not.in')) return { body: ops };
    return { body: [] };
  };
}
const escrita = (url, metodo, corpo) => {
  if (url.includes('/rpc/')) return { body: [] };
  if (url.includes('/rest/v1/oples') && metodo === 'PATCH') {
    const ids = url.match(/[a-f0-9]{8}-0000-4000-8000-\d{12}/g) || [];
    return { body: ids.map((i) => ({ id: i, opl: 'x' })) };
  }
  return { status: 201, body: [] };
};
const texto = (page, sel = 'body') => page.evaluate((s) => [...document.querySelectorAll(s)].map((e) => e.innerText).join(' | ').replace(/\s+/g, ' '), sel);
const clicar = (page, t, dentro = 'body') => page.evaluate((tt, d) => {
  const raiz = [...document.querySelectorAll(d)].pop() || document.body;
  const b = [...raiz.querySelectorAll('button')].find((x) => x.offsetParent !== null && x.innerText.trim().toLowerCase() === tt.toLowerCase());
  if (!b) return false; b.click(); return true;
}, t, dentro);
const gravadas = (g, tabela, metodo) => g.filter((x) => x.url.includes('/rest/v1/' + tabela) && (!metodo || x.metodo === metodo)).map((x) => ({ ...x, dados: x.corpo ? JSON.parse(x.corpo) : null }));

async function cena(nome, ops, usuario, fn) {
  const t = await abrir({ largura: 1500, altura: 950, usuario, simular: simulador(ops), escritaSimulada: escrita });
  try {
    await fn(t);
    confere(t.falhasDePagina.length === 0, nome + ': sem erro de página', t.falhasDePagina);
  } catch (e) {
    falhas++; console.log('FALHA', nome, 'quebrou:', e.message);
    await t.page.screenshot({ path: path.join(FOTOS, 'onda2-' + nome + '-quebrou.png') });
  } finally { await t.browser.close(); }
}
const TODAS = [MINHA1, MINHA2, COM_NF, MINHA3, DE_OUTRO, EM_PRODUCAO];

async function abrirLiberar(page, numero) {
  await page.goto(BASE + '#/crm/opls?ver=tabela', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForFunction((n) => document.body.innerText.includes(n.split('/')[0]), { timeout: 60000 }, numero); await espera(1500);
  // a unidade de lote fica recolhida: abre o grupo antes de procurar o botão
  await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => /^\s*ver \d+/i.test(b.innerText)).forEach((b) => b.click())); await espera(800);
  const clicou = await page.evaluate((n) => {
    const linha = [...document.querySelectorAll('tr')].find((el) => el.innerText.includes(n) && [...el.querySelectorAll('button')].some((b) => b.innerText.includes('Liberar Fiscal')));
    const b = linha && [...linha.querySelectorAll('button')].find((x) => x.innerText.includes('Liberar Fiscal'));
    if (b) b.click(); return !!b;
  }, numero);
  if (!clicou) { if (process.env.DEBUG) console.log('DEBUG', (await page.evaluate(() => document.querySelector('table tbody')?.innerText || document.body.innerText.slice(0, 500))).replace(/\s+/g, ' ').slice(0, 900)); return false; }
  await page.waitForSelector('[data-teste="liberar-fiscal"] [data-teste="lfi-op"]', { timeout: 30000 }); await espera(2000);
  return true;
}
const campo = (page, rotulo) => page.evaluateHandle((r) => [...document.querySelectorAll('[data-teste="liberar-fiscal"] .acn-lfi-campo')].find((l) => l.innerText.toLowerCase().startsWith(r)).querySelector('input'), rotulo);
const valorDe = async (page, rotulo) => (await campo(page, rotulo)).evaluate((e) => e.value);

(async () => {
  // N — a faixa no Comercial: só as vendas do vendedor, e o "Ver" filtra a lista
  if (SO.includes('N')) await cena('N', TODAS, VENDEDOR, async ({ page }) => {
    await page.goto(BASE + '#/crm', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForSelector('[data-teste="vendas-esperando"]', { timeout: 40000 });
    const frase = await texto(page, '[data-teste="vendas-esperando"]');
    confere(/2 vendas suas esperando a liberação ao Fiscal \(2 OPs\), a mais antiga há \d+ dias úteis\./.test(frase), 'N: conta só as vendas do vendedor', frase);
    await page.screenshot({ path: path.join(FOTOS, 'onda2-N-faixa.png') });
    await clicar(page, 'Ver', '.acn-faixa'); await espera(3000);
    const linhas = await texto(page, '.acn-vn-itens, table tbody');
    confere(linhas.includes('A9932.2612') && !linhas.includes('A9934.2612'), 'N: "Ver" mostra só as que esperam a liberação', linhas.slice(0, 500));
    confere(!linhas.includes('A9933.2612'), 'N: "Ver" não traz a venda de outro vendedor', linhas.slice(0, 500));
    await page.screenshot({ path: path.join(FOTOS, 'onda2-N-lista.png') });
    // Onda 5: o filtro é o chip "Liberar ao Fiscal" da fila; tirar o chip e ver as de todos volta a lista inteira
    await page.evaluate(() => [...document.querySelectorAll('[data-teste="fila-opls"] button')].find((b) => b.innerText.trim().startsWith('Liberar ao Fiscal')).click()); await espera(500);
    await page.evaluate(() => [...document.querySelectorAll('[data-teste="fila-opls"] button')].find((b) => b.innerText.trim() === 'De todos').click()); await espera(1000);
    const todas = await texto(page, '.acn-vn-itens, table tbody');
    confere(todas.includes('A9933.2612') && todas.includes('A9934.2612'), 'N: o botão tira o filtro', todas.slice(0, 500));
  });

  // O — o Início mostra a mesma conta e leva para a lista
  if (SO.includes('O')) await cena('O', TODAS, VENDEDOR, async ({ page }) => {
    await page.goto(BASE + '#/inicio', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('Liberar ao Fiscal'), { timeout: 40000 }); await espera(800);
    const linha = await page.evaluate(() => [...document.querySelectorAll('.acn-ini-linha-botao')].find((b) => b.innerText.includes('Liberar ao Fiscal'))?.innerText.replace(/\s+/g, ' '));
    confere(/vendas suas esperando, a mais antiga há \d+ dias úteis\s*2/.test(linha || ''), 'O: a linha do Início', linha);
    await page.screenshot({ path: path.join(FOTOS, 'onda2-O-inicio.png') });
    await page.evaluate(() => [...document.querySelectorAll('.acn-ini-linha-botao')].find((b) => b.innerText.includes('Liberar ao Fiscal'))?.click()); await espera(4000);
    confere(page.url().includes('#/crm/opls'), 'O: leva à lista de OPs', page.url());
    const linhas = await texto(page, '.acn-vn-itens, table tbody');
    confere(linhas.includes('A9932.2612') && !linhas.includes('A9934.2612'), 'O: já filtrada', linhas.slice(0, 400));
  });

  // P — escolher o cliente do cadastro e usar em todas as OPs da venda
  if (SO.includes('P')) await cena('P', [MINHA1, MINHA2, COM_NF], USUARIO_ADMIN, async ({ page, gravacoes }) => {
    confere(await abrirLiberar(page, 'A9931.2612/01'), 'P: abre o Liberar Fiscal');
    confere(/Não ligado ao cadastro/.test(await texto(page, '[data-teste="lfi-ligado"]')), 'P: diz que não está ligado');
    const nome = await campo(page, 'cliente');
    await nome.click({ clickCount: 3 }); await page.keyboard.press('Backspace'); await nome.type('ZZTESTE Cli'); await espera(1500);
    const escolheu = await page.evaluate(() => { const s = [...document.querySelectorAll('.acn-clu-sug')].find((x) => x.innerText.includes('ZZTESTE Cliente Cadastro')); if (!s) return false; s.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); return true; });
    confere(escolheu, 'P: a lista do cadastro aparece'); await espera(800);
    confere(/Ligado ao cadastro/.test(await texto(page, '[data-teste="lfi-ligado"]')), 'P: ligou ao cadastro');
    confere((await valorDe(page, 'cpf/cnpj do cliente')) === '11.222.333/0001-81', 'P: trouxe o CNPJ', await valorDe(page, 'cpf/cnpj do cliente'));
    const caixa = await texto(page, '[data-teste="lfi-venda"]');
    confere(/todas as OPs desta venda/.test(caixa) && /\+1: A9931\.2612\/02/.test(caixa), 'P: oferece levar só à que ainda não tem nota', caixa);
    await page.evaluate(() => document.querySelector('[data-teste="lfi-venda"] input').click()); await espera(500);
    await page.screenshot({ path: path.join(FOTOS, 'onda2-P-janela.png') });
    gravacoes.length = 0;
    await clicar(page, 'Salvar correções', '.acn-lfi-rodape'); await espera(3000);
    const patches = gravadas(gravacoes, 'oples', 'PATCH');
    const janela = patches.find((p) => p.url.includes('id=eq.' + MINHA1.id));
    confere(janela && janela.dados.cliente_id === CLIENTE && janela.dados.cliente_documento === '11222333000181' && janela.dados.cliente_nome === 'ZZTESTE Cliente Cadastro', 'P: grava cliente e documento na OP da janela', janela && janela.dados);
    const venda = patches.find((p) => p.url.includes('id=in.('));
    confere(venda && venda.url.includes(MINHA2.id) && !venda.url.includes(COM_NF.id) && !venda.url.includes(MINHA1.id) && venda.url.includes('numero_nf=is.null') && venda.dados.cliente_id === CLIENTE,
      'P: leva à outra da venda, só a sem nota', venda && [venda.url, venda.dados]);
    const hist = gravadas(gravacoes, 'logs_movimentacao_opl', 'POST').map((g) => g.corpo).join(' ');
    confere(/copiados da OP A9931\.2612\/01/.test(hist), 'P: o histórico das outras diz de onde veio', hist.slice(0, 400));
  });

  // Q — OP já ligada ao cadastro sem documento: o CNPJ vem do cadastro
  if (SO.includes('Q')) await cena('Q', [LIGADA], USUARIO_ADMIN, async ({ page, gravacoes }) => {
    confere(await abrirLiberar(page, 'A9935.2612'), 'Q: abre o Liberar Fiscal');
    confere((await valorDe(page, 'cpf/cnpj do cliente')) === '11.222.333/0001-81', 'Q: o documento veio do cadastro', await valorDe(page, 'cpf/cnpj do cliente'));
    confere(/Correção não salva/.test(await texto(page, '[data-teste="lfi-op"]')), 'Q: aparece como correção a salvar');
    confere(!(await page.$('[data-teste="lfi-venda"]')), 'Q: sem outra OP na venda, sem a caixa');
    gravacoes.length = 0;
    await clicar(page, 'Salvar correções', '.acn-lfi-rodape'); await espera(2500);
    const p = gravadas(gravacoes, 'oples', 'PATCH')[0];
    confere(p && p.dados.cliente_documento === '11222333000181', 'Q: grava o documento do cadastro na OP', p && p.dados);
  });

  // R — duas unidades na janela: marcar leva o cliente à outra, desmarcar devolve o que ela tinha
  const DOIS = [MINHA1, { ...MINHA2, status_geral: LIB, cliente_nome: 'ZZTESTE Outro Nome' }];
  if (SO.includes('R')) await cena('R', DOIS, USUARIO_ADMIN, async ({ page, gravacoes }) => {
    await page.goto(BASE + '#/crm/opls?ver=tabela', { waitUntil: 'domcontentloaded' }); await esperarSistema(page);
    await page.waitForFunction(() => document.body.innerText.includes('A9931.2612'), { timeout: 60000 }); await espera(1500);
    await page.evaluate(() => document.querySelector('input[title^="Selecionar todas as unidades"]').click()); await espera(600);
    await clicar(page, 'Liberar Fiscal em Lote', '.acn-crm-lote-barra');
    await page.waitForSelector('[data-teste="liberar-fiscal"] [data-teste="lfi-op"]', { timeout: 30000 }); await espera(2000);
    const cartao = (n) => `[data-teste="lfi-op"][data-op="${n}"]`;
    const abrirCartao = async (n) => { await page.evaluate((s) => { const c = document.querySelector(s); if (!c.classList.contains('aberta')) c.querySelector('.acn-lfi-linha button').click(); }, cartao(n)); await espera(500); };
    const nomeDe = (n) => page.evaluate((s) => document.querySelector(s + ' .acn-clu-campo')?.value, cartao(n));
    const travado = (n) => page.evaluate((s) => document.querySelector(s + ' .acn-clu-campo')?.disabled, cartao(n));
    await abrirCartao('A9931.2612/01');
    const nome = await page.$(cartao('A9931.2612/01') + ' .acn-clu-campo');
    await nome.click({ clickCount: 3 }); await page.keyboard.press('Backspace'); await nome.type('ZZTESTE Cli'); await espera(1500);
    await page.evaluate(() => [...document.querySelectorAll('.acn-clu-sug')].find((x) => x.innerText.includes('ZZTESTE Cliente Cadastro')).dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))); await espera(800);
    await page.evaluate((s) => document.querySelector(s + ' [data-teste="lfi-venda"] input').click(), cartao('A9931.2612/01')); await espera(600);
    await abrirCartao('A9931.2612/02');
    confere((await nomeDe('A9931.2612/02')) === 'ZZTESTE Cliente Cadastro' && (await travado('A9931.2612/02')), 'R: a outra recebe o cliente e o campo trava', await nomeDe('A9931.2612/02'));
    confere(/Vem da OP A9931\.2612\/01/.test(await texto(page, cartao('A9931.2612/02'))), 'R: diz de onde vem');
    await page.screenshot({ path: path.join(FOTOS, 'onda2-R-duas.png') });
    await abrirCartao('A9931.2612/01');
    await page.evaluate((s) => document.querySelector(s + ' [data-teste="lfi-venda"] input').click(), cartao('A9931.2612/01')); await espera(600);
    await abrirCartao('A9931.2612/02');
    confere((await nomeDe('A9931.2612/02')) === 'ZZTESTE Outro Nome' && !(await travado('A9931.2612/02')), 'R: desmarcar devolve o que ela tinha', await nomeDe('A9931.2612/02'));
    gravacoes.length = 0;
    await clicar(page, 'Salvar correções', '.acn-lfi-rodape'); await espera(3000);
    const patches = gravadas(gravacoes, 'oples', 'PATCH');
    confere(patches.length > 0 && patches.every((p) => p.url.includes(MINHA1.id)), 'R: só a OP mexida é gravada', patches.map((p) => [p.url.slice(-80), p.dados]));
  });

  // S — trocar para um cliente sem documento no cadastro: o CNPJ do anterior não vai junto
  if (SO.includes('S')) await cena('S', [{ ...LIGADA, cliente_documento: '11222333000181' }], USUARIO_ADMIN, async ({ page, gravacoes }) => {
    confere(await abrirLiberar(page, 'A9935.2612'), 'S: abre o Liberar Fiscal');
    const nome = await campo(page, 'cliente');
    await nome.click({ clickCount: 3 }); await page.keyboard.press('Backspace'); await nome.type('ZZTESTE Cli'); await espera(1500);
    await page.evaluate(() => [...document.querySelectorAll('.acn-clu-sug')].find((x) => x.innerText.includes('Sem Documento')).dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))); await espera(800);
    confere((await valorDe(page, 'cpf/cnpj do cliente')) === '', 'S: o documento do cliente anterior sai', await valorDe(page, 'cpf/cnpj do cliente'));
    confere(/não tem CPF\/CNPJ/.test(await texto(page, '[data-teste="lfi-ligado"]')), 'S: avisa que o cadastro não tem documento');
    confere(!/Pronta para liberar/.test(await texto(page, '[data-teste="lfi-op"]')), 'S: não fica pronta sem documento');
    gravacoes.length = 0;
    await clicar(page, 'Salvar correções', '.acn-lfi-rodape'); await espera(3000);
    const p = gravadas(gravacoes, 'oples', 'PATCH')[0];
    confere(p && p.dados.cliente_id === SEM_DOC && p.dados.cliente_documento === null, 'S: grava o novo cliente sem documento', p && p.dados);
    confere(gravadas(gravacoes, 'clientes').length === 0, 'S: não escreve documento no cadastro', gravadas(gravacoes, 'clientes'));
  });

  // T — OP já ligada a este cliente, com o nome escrito diferente: escolher o cadastro regrava a ligação (o banco a desfaz quando só o nome muda)
  if (SO.includes('T')) await cena('T', [LIGADA], USUARIO_ADMIN, async ({ page, gravacoes }) => {
    confere(await abrirLiberar(page, 'A9935.2612'), 'T: abre o Liberar Fiscal');
    const nome = await campo(page, 'cliente');
    await nome.click({ clickCount: 3 }); await page.keyboard.press('Backspace'); await nome.type('ZZTESTE Cli'); await espera(1500);
    await page.evaluate(() => [...document.querySelectorAll('.acn-clu-sug')].find((x) => x.innerText.includes('ZZTESTE Cliente Cadastro')).dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))); await espera(800);
    gravacoes.length = 0;
    await clicar(page, 'Salvar correções', '.acn-lfi-rodape'); await espera(3000);
    const patches = gravadas(gravacoes, 'oples', 'PATCH');
    const ligacao = patches.find((p) => Object.keys(p.dados).join() === 'cliente_id');
    confere(patches[0] && patches[0].dados.cliente_nome === 'ZZTESTE Cliente Cadastro' && ligacao && ligacao.dados.cliente_id === CLIENTE, 'T: regrava a ligação depois do nome', patches.map((p) => p.dados));
  });

  console.log(`${ok} conferências certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
