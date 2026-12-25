// Teste de NAVEGADOR do estoque comparado (Compras e Almoxarifado, 25/12/2026). Itens, pedidos e reservas INVENTADOS; nenhuma gravação sai (a tela só lê).
// Rodar da raiz, com o servidor desta pasta de pé:  SEM_BANCO=1 BASE=http://localhost:5188/ACN/ NODE_PATH=<puppeteer-core> node ferramentas/teste_enderecos/teste_estoque_comparado.cjs
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');

let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('OK    ' + nome); } else { falhas++; console.log('FALHOU ' + nome + (extra ? '  → ' + extra : '')); } };

const id = (n) => `00000000-0000-4000-8000-0000000000${n}`;
const item = (n, o) => ({ id: id(n), ativo: true, controla_estoque: true, origem_producao: null, setor_fabricante: null, tem_inacabado: false, estoque_inacabado: null, unidade: 'un', estoque_minimo: null, estoque_ideal: null, ...o });
const CONTROLADOS = [
  item('a1', { codigo: '100', nome: 'CABO INVENTADO', unidade: 'm', estoque_atual: 10, estoque_minimo: 20, estoque_ideal: 50 }),
  item('b1', { codigo: '200', nome: 'CONECTOR INVENTADO', estoque_atual: 5, estoque_minimo: 10, estoque_ideal: 20 }),
  item('c1', { codigo: '300', nome: 'FUSIVEL INVENTADO', estoque_atual: 100, estoque_minimo: 10, estoque_ideal: 20 }),
];
const SEM_CONTROLE = [item('d1', { codigo: '400', nome: 'SIRENE INVENTADA', controla_estoque: false, estoque_atual: null })];
const pedido = (n, o) => ({ id: id(n), numero_pedido: 'PC-9' + n, numero_oc: null, status_compra: 'Comprado', opl: null, vinculo_tipo: null, vinculo_id: null, fornecedor: 'ALFA INVENTADA', vencedoras: null, vencedora_id: null,
  data_prevista_recebimento: '2020-01-01', quantidade: null, quantidade_comprada: null, tem_divergencia: false, ...o });
const PEDIDOS = [
  pedido('e1', { itens: [{ nome: 'CONECTOR INVENTADO', item_id: id('b1'), quantidade: 30, unidade: 'un' }, { nome: 'SIRENE INVENTADA', item_id: id('d1'), quantidade: 2, unidade: 'un' }] }),
  pedido('e2', { status_compra: 'Aprovado', itens: [{ nome: 'CABO INVENTADO', item_id: id('a1'), quantidade: 100, unidade: 'm' }] }),
  pedido('e3', { status_compra: 'Pendente', itens: [{ nome: 'PARAFUSO SEM CADASTRO', quantidade: 7 }] }),
];
const RESERVAS = [{ item_id: id('a1'), quantidade: 4, numero_opl: 'A9999.2612' }];

let modo = 'ok';
const certo = (body) => ({ status: 200, body });
const simular = (url) => {
  let u = url; try { u = decodeURIComponent(url); } catch { /* um % solto num filtro: segue com o endereço como veio */ }
  if (/\/rest\/v1\/cadastro_itens/.test(u)) return /controla_estoque=eq\.true/.test(u) ? certo(CONTROLADOS) : /id=in\./.test(u) ? certo(SEM_CONTROLE) : certo([]);
  if (/\/rest\/v1\/estoque_reservas/.test(u)) return modo === 'erro' ? { status: 500, body: { message: 'boom', code: 'XX000' } } : certo(RESERVAS);
  const um = /\/rest\/v1\/pcp_pedidos_compra\?.*\bid=eq\.([0-9a-f-]+)/.exec(u);
  if (um) return certo(PEDIDOS.filter(p => p.id === um[1]));
  if (/\/rest\/v1\/pcp_pedidos_compra\?/.test(u)) return certo(PEDIDOS);
  if (/\/rest\/v1\/(compras_entregas|compras_recebimentos_parciais|compras_entradas_estoque|demandas_setoriais|demandas_avulsas)(\?|$)/.test(u)) return certo([]);
  return null;
};

const texto = (page) => page.evaluate(() => (document.querySelector('[data-estoque-comparado]') || document.body).innerText.replace(/\s+/g, ' '));
const linha = (page, cod) => page.evaluate((c) => (document.querySelector(`tr[data-item-comparado="${c}"]`)?.innerText || '').replace(/\s+/g, ' '), cod);
const itens = (page) => page.evaluate(() => [...document.querySelectorAll('tr[data-item-comparado]')].map(x => x.getAttribute('data-item-comparado')));
const clicar = (page, seletor, rotulo) => page.evaluate((s, r) => { const b = [...document.querySelectorAll(s)].find(x => !r || (x.innerText || '').trim().startsWith(r)); if (b) { b.click(); return true; } return false; }, seletor, rotulo);
const abrirEm = async (page, hash) => {
  await page.goto(BASE + hash, { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page);
  await page.waitForFunction(() => !!document.querySelector('[data-estoque-comparado]') && !/Lendo o estoque/.test(document.body.innerText), { timeout: 30000 });
  await espera(900);
};

(async () => {
  const ctx = await abrir({ simular, escritaSimulada: (url) => (/audit_log/.test(url) ? { status: 201, body: [] } : null) });
  const { page, falhasDePagina } = ctx;
  try {
    await abrirEm(page, '#/compras/estoque');
    let t = await texto(page);
    confere('S1: a aba do Compras abre e mostra os quatro itens, o que falta primeiro', JSON.stringify(await itens(page)) === JSON.stringify(['100', '200', '300', '400']), JSON.stringify(await itens(page)));
    const a = await linha(page, '100');
    confere('S1: cabo: 10 − 4 = 6, vai faltar, pedir 44; os 100 em aprovação à parte', /CABO INVENTADO.*10 4 6 — 100 20 \/ 50 Vai faltar: pedir 44/.test(a), a);
    const b = await linha(page, '200');
    confere('S1: conector: chega 30, coberto; data atrasada', /CONECTOR INVENTADO.*5 — 5 30 01\/01\/2020 — 10 \/ 20 Coberto pelo que chega/.test(b), b);
    confere('S1: fusível em dia', /Em dia/.test(await linha(page, '300')));
    confere('S1: sirene sem controle: "sem saldo", não zero', /sem saldo/.test(await linha(page, '400')) && /Sem saldo controlado/.test(await linha(page, '400')), await linha(page, '400'));
    confere('S1: avisa a linha de pedido sem item', /1 linha\(s\) de pedido em aberto não dizem/.test(t));
    const kpis = await page.evaluate(() => [...document.querySelectorAll('[data-kpi-comparado] .val')].map(x => x.innerText));
    confere('S1: os números do alto', JSON.stringify(kpis) === JSON.stringify(['1', '1', '2', '1']), JSON.stringify(kpis));

    await page.evaluate(() => document.querySelector('tr[data-item-comparado="200"] button[aria-expanded]').click()); await espera(400);
    t = await texto(page);
    confere('S2: o detalhe diz o pedido, o fornecedor e o atraso', /Comprado, a chegar PC-9e1 · ALFA INVENTADA · 30 un · 01\/01\/2020 \(atrasado\)/i.test(t), t.slice(t.indexOf('Comprado'), t.indexOf('Comprado') + 160));
    await page.evaluate(() => document.querySelector('tr[data-item-comparado="100"] button[aria-expanded]').click()); await espera(400);
    t = await texto(page);
    confere('S2: o cabo mostra o pedido ainda não comprado e a OP reservada', /ainda não comprado.*PC-9e2 · Aprovado · 100 m/i.test(t) && /OP A9999\.2612 · 4 m/.test(t));

    await clicar(page, '[data-estoque-comparado] .acn-fcad-barra button', 'Vai faltar'); await espera(600);
    confere('S3: o filtro mostra só o que vai faltar e vai para o endereço', JSON.stringify(await itens(page)) === '["100"]' && /comparar=falta/.test(await page.evaluate(() => location.hash)), await page.evaluate(() => location.hash));
    await abrirEm(page, '#/compras/estoque?comparar=coberto');
    confere('S3: o link com o filtro abre filtrado', JSON.stringify(await itens(page)) === '["200"]', JSON.stringify(await itens(page)));
    await page.evaluate(() => { const i = document.querySelector('[data-estoque-comparado] input[type=search]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, 'conec'); i.dispatchEvent(new Event('input', { bubbles: true })); });
    await abrirEm(page, '#/compras/estoque');

    await page.evaluate(() => document.querySelector('tr[data-item-comparado="200"] button[aria-expanded]').click()); await espera(400);
    await clicar(page, '.acn-ecp-detalhe button.acn-ecp-link', 'PC-9e1'); await espera(1500);
    confere('S4: o número do pedido abre o pedido no Compras', (await page.evaluate(() => location.hash)) === `#/compras/pedido/${id('e1')}` && /Mesa de Cota|PC-9e1/.test(await page.evaluate(() => [...document.querySelectorAll('.modal-overlay, [role=dialog]')].map(x => x.innerText).join(' '))), await page.evaluate(() => location.hash));

    await abrirEm(page, '#/almoxarifado/estoque?ver=comparado');
    confere('S5: no Almoxarifado, a mesma tela pelo endereço', JSON.stringify(await itens(page)) === JSON.stringify(['100', '200', '300', '400']), JSON.stringify(await itens(page)));
    await clicar(page, '.acn-main .acn-estq-topo button', 'Saldos e contagem'); await espera(1200);
    confere('S5: voltar para os saldos tira o comparado e mostra a tabela de sempre', await page.evaluate(() => !document.querySelector('[data-estoque-comparado]') && !!document.querySelector('[data-teste=tabela-estoque]') && !/ver=/.test(location.hash)));

    modo = 'erro';
    await page.goto(BASE + '#/compras/estoque', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(2500);
    t = await texto(page);
    confere('S6: leitura que falha é vermelha, sem linhas nem números', /Não foi possível montar o estoque comparado \(não foi possível ler as reservas/.test(t) && (await itens(page)).length === 0 && await page.evaluate(() => [...document.querySelectorAll('[data-kpi-comparado] .val')].every(x => x.innerText === '—')), t.slice(0, 250));
    modo = 'ok';

    for (const [largura, toque] of [[1366, false], [820, false], [390, true]]) {
      await page.setViewport({ width: largura, height: 850, isMobile: toque, hasTouch: toque });
      await abrirEm(page, '#/compras/estoque');
      const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      confere(`S7: a ${largura}px a página não rola para o lado`, sobra <= 1, String(sobra));
      if (process.env.FOTOS) {
        await page.screenshot({ path: `${process.env.FOTOS}/comparado-${largura}.png` });
        await page.evaluate(() => { document.querySelector('tr[data-item-comparado="200"] button[aria-expanded]')?.click(); }); await espera(400);
        await page.evaluate(() => document.querySelector('tr[data-item-comparado="100"]')?.scrollIntoView({ block: 'start' })); await espera(400);
        await page.screenshot({ path: `${process.env.FOTOS}/comparado-tabela-${largura}.png` });
      }
    }
    confere('Sem erro de tela durante o teste', falhasDePagina.length === 0, falhasDePagina.join(' | ').slice(0, 300));
  } catch (e) {
    falhas++; console.log('FALHOU com erro: ' + e.stack);
  } finally {
    console.log(`\n${ok} conferências certas, ${falhas} falharam.`);
    await ctx.browser.close();
    process.exit(falhas ? 1 : 0);
  }
})();
