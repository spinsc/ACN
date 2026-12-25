// As abas do Almoxarifado (14/12/2026), com OPs e demandas INVENTADAS e toda gravação bloqueada (nada chega ao banco):
// 1) as quatro abas, cada uma com o seu conteúdo e o seu endereço; o aviso vermelho aparece em todas;
// 2) o aviso de demanda (menção) cai na aba Demandas com a janela aberta, vindo de outra tela ou já dentro do Almoxarifado;
// 3) o Telecom, que usa a mesma tela, continua sem abas; 4) nada estoura para o lado no notebook e no celular.
// BASE=http://localhost:5173/ACN/ NODE_PATH=<node_modules com puppeteer-core> node ferramentas/teste_enderecos/teste_almox_abas.cjs [pasta das fotos]
const os = require('os');
const path = require('path');
const { abrir, espera, esperarSistema, BASE } = require('./lib_enderecos.cjs');
const { uuid, objeto } = require('./saida_conjunta_dados.cjs');

const FOTOS = process.argv[2] || os.tmpdir();
let ok = 0, falhas = 0;
const confere = (nome, cond, extra) => { if (cond) { ok++; console.log('  ok', nome); } else { falhas++; console.log('  FALHA', nome, extra === undefined ? '' : '→ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra))); } };

// ── os dados inventados ──
const base = { cliente_nome: 'ZZTESTE Cliente', faturamento_empresa: 'ACN', quantidade: 1, tipo_projeto: 'Adaptação', fluxo_entrega: 'adaptacao_matriz', status_geral: 'Aguardando Almox', status_almox: null,
  status_bom: 'BOM Liberado', frete_responsavel: 'CIF', itens_vendidos: [{ nome: 'ITEM DE TESTE', qtd: 1 }], bom_itens: [],
  criado_em: '2026-12-01T12:00:00Z', data_entrada: '2026-12-01T12:00:00Z', data_chegada_pcp: '2026-12-01T12:00:00Z', data_prevista_entrega: '2026-12-30', saida_conjunta_id: null, saida_conjunta_pronta_em: null, kit_conferencia: null };
const op = (n, extra) => ({ ...base, id: uuid(n), opl: 'A99' + n + '.2612', opl_norm: 'a99' + n + '.2612', ...extra });
const FILA = [op(41), op(42), op(43)];
const COM_MARCA = op(44, { status_geral: 'Kit OK - Aguardando PCP', status_almox: 'Kit OK', kit_conferencia: { linhas: [], baixa_pendente: { em: '2026-12-11T10:00:00Z', por: 'ZZTESTE', erros: ['ZZ CABO: sem conexão'] } } });
const demanda = (n, descricao) => ({ id: uuid(n), setor_destino: 'Almoxarifado', status: 'Pendente', descricao, numero_opl: 'A9941.2612', opl_id: FILA[0].id, data_abertura: '2026-12-10T12:00:00Z', logs_demanda: [], segundos_pausados: 0, pausado: false });
const DEMANDAS = [demanda(51, 'ZZ separar cabo de teste'), demanda(52, 'ZZ conferir parafuso de teste')];

const FABRICADA = { id: uuid(61), numero_demanda: 'ZZ-1', descricao: 'ZZ peça fabricada de teste', setor_destino: 'Chicotes', quantidade: 2, quantidade_produzida: 2, unidade: 'UN', data_conclusao: '2026-12-10T12:00:00Z', item_id: uuid(900), numero_opl: 'A9941.2612' };
const simular = (url, r) => {
  const obj = objeto(r.headers());
  if (/\/rest\/v1\/demandas_setoriais\?/.test(url) && /estoque_creditado_em=is\.null/.test(url)) return { body: [FABRICADA] };
  if (/\/rest\/v1\/oples\?/.test(url)) {
    if (/pausa_comercial_em=not\.is\.null/.test(url)) return { body: [] };
    if (/baixa_pendente=not\.is\.null/.test(url)) return { body: [COM_MARCA] };
    const alvo = [...FILA, COM_MARCA].find(o => url.includes(`id=eq.${o.id}`));
    if (alvo) return { body: obj ? alvo : [alvo] };
    if (/status_geral=in\./.test(url)) return { body: FILA };
    return { body: obj ? null : [] };
  }
  if (/\/rest\/v1\/demandas_setoriais\?/.test(url)) {
    const uma = DEMANDAS.find(d => url.includes(`id=eq.${d.id}`));
    if (uma) return { body: obj ? uma : [uma] };
    if (/setor_destino=eq\.Almoxarifado/.test(url)) return { body: DEMANDAS };
    return { body: [] };
  }
  return null;
};

// ── o que a tela mostra ──
const ver = (page) => page.evaluate(() => {
  const visivel = (el) => !!el && el.getClientRects().length > 0;
  const lista = document.querySelector('.acn-main [role="tablist"]');
  const abas = lista ? [...lista.querySelectorAll('[role="tab"]')] : [];
  const texto = [...document.querySelectorAll('.acn-main .sec-hdr, .acn-main .acn-pcp-bloco > h2, .acn-main .acn-dse-cab, .acn-main .acn-mov-cab, .acn-main .acn-mov-filtros, .acn-main .acn-alm-tabela')].filter(visivel).map(e => (e.classList.contains('acn-alm-tabela') ? e.getAttribute('aria-label') : e.innerText).replace(/\s+/g, ' ').trim()).join(' | ');
  const main = document.querySelector('.acn-main');
  return {
    hash: location.hash,
    abas: abas.map(b => (b.querySelector('span') || b).innerText.trim()),
    ativa: abas.filter(b => b.getAttribute('aria-selected') === 'true').map(b => (b.querySelector('span') || b).innerText.trim()).join(),
    numeros: Object.fromEntries(abas.map(b => [(b.querySelector('span') || b).innerText.trim(), b.querySelector('em') ? b.querySelector('em').innerText.trim() : null])),
    faixa: [...document.querySelectorAll('.acn-main .acn-faixa, .acn-main [class*="faixa"]')].filter(visivel).some(e => /NÃO baixou/.test(e.innerText)),
    texto,
    sobra: Math.max(document.documentElement.scrollWidth - window.innerWidth, main ? main.scrollWidth - main.clientWidth : 0),
    alturaTotal: main ? main.scrollHeight : 0,
  };
});
const clicarAba = async (page, rotulo) => {
  await page.evaluate((r) => {
    const b = [...document.querySelectorAll('.acn-main [role="tablist"] [role="tab"]')].find(x => (x.querySelector('span') || x).innerText.trim() === r);
    if (!b) throw new Error('aba não achada: ' + r);
    b.click();
  }, rotulo);
  await espera(1800);
};
const janelaVisivel = (page, texto) => page.evaluate((t) => [...document.querySelectorAll('.modal-overlay, [role="dialog"]')].some(e => e.getClientRects().length > 0 && e.innerText.includes(t)), texto);

async function abas(largura, altura, toque) {
  console.log(`1) As quatro abas (${largura} px)`);
  const t = await abrir({ largura, altura, toque, simular });
  const { page, browser } = t;
  const foto = (n) => page.screenshot({ path: path.join(FOTOS, `almox-abas-${largura}-${n}.png`) });
  try {
    await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4500);
    let v = await ver(page);
    confere('tem as abas Fila, A conferir, Estoque, Demandas e Histórico, nessa ordem', v.abas.join() === 'Fila,A conferir,Estoque,Demandas,Histórico', v.abas);
    confere('abre na Fila, com o endereço de sempre', v.ativa === 'Fila' && v.hash === '#/almoxarifado', { a: v.ativa, h: v.hash });
    confere('o número da Fila é o de OPs na fila (3)', v.numeros.Fila === '3', v.numeros);
    confere('o número de Demandas já aparece sem abrir a aba (2 do setor + as gerais em aberto)', Number(v.numeros.Demandas) >= 2, v.numeros);
    confere('na Fila: a fila de kiting aparece, estoque e reposição não', /Kiting/.test(v.texto) && !/Reposição de Estoque/.test(v.texto) && !/estoque sob controle/i.test(v.texto), v.texto);
    confere('o aviso vermelho da baixa que falhou aparece na Fila', v.faixa);
    confere('nada estoura para o lado na Fila', v.sobra <= 1, v.sobra);
    await foto('1-fila');

    confere('o número de A conferir já aparece (1 peça fabricada)', v.numeros['A conferir'] === '1', v.numeros);
    confere('a Fila fica só com os kits: a fabricação pronta não está nela', !/Fabricação pronta/.test(v.texto), v.texto);

    await clicarAba(page, 'A conferir'); v = await ver(page);
    confere('A conferir: endereço próprio', v.ativa === 'A conferir' && v.hash === '#/almoxarifado/conferir', { a: v.ativa, h: v.hash });
    confere('A conferir: mostra a fabricação pronta e não a fila', /Fabricação pronta para conferir \(1\)/.test(v.texto) && !/Kiting/.test(v.texto), v.texto);
    confere('o aviso vermelho continua à vista em A conferir', v.faixa);
    confere('nada estoura para o lado em A conferir', v.sobra <= 1, v.sobra);
    await foto('1b-conferir');

    await clicarAba(page, 'Estoque'); v = await ver(page);
    confere('Estoque: endereço próprio', v.ativa === 'Estoque' && v.hash === '#/almoxarifado/estoque', { a: v.ativa, h: v.hash });
    confere('Estoque: mostra o estoque e a reposição, e não a fila', /Reposição de Estoque/.test(v.texto) && /estoque/i.test(v.texto) && !/Kiting/.test(v.texto), v.texto);
    confere('o aviso vermelho continua à vista no Estoque', v.faixa);
    confere('nada estoura para o lado no Estoque', v.sobra <= 1, v.sobra);
    await foto('2-estoque');

    await clicarAba(page, 'Demandas'); v = await ver(page);
    confere('Demandas: endereço próprio', v.ativa === 'Demandas' && v.hash === '#/almoxarifado/demandas', { a: v.ativa, h: v.hash });
    confere('Demandas: não mostra a fila nem o estoque', !/Kiting/.test(v.texto) && !/Reposição de Estoque/.test(v.texto), v.texto);
    confere('Demandas: as duas demandas do setor estão na tela', await page.evaluate(() => /ZZ separar cabo de teste/.test(document.querySelector('.acn-main').innerText) && /ZZ conferir parafuso de teste/.test(document.querySelector('.acn-main').innerText)));
    confere('nada estoura para o lado em Demandas', v.sobra <= 1, v.sobra);
    await foto('3-demandas');

    await clicarAba(page, 'Histórico'); await espera(2500); v = await ver(page);
    confere('Histórico: endereço próprio', v.ativa === 'Histórico' && v.hash === '#/almoxarifado/historico', { a: v.ativa, h: v.hash });
    confere('Histórico: as movimentações já vêm abertas, com os filtros', /Histórico de Movimentações/.test(v.texto) && /Operador/i.test(v.texto), v.texto);
    await foto('4-historico');

    await page.goBack(); await espera(900); v = await ver(page);
    confere('o Voltar do navegador volta à aba de antes (Demandas)', v.ativa === 'Demandas' && v.hash === '#/almoxarifado/demandas', { a: v.ativa, h: v.hash });
    await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4000); v = await ver(page);
    confere('F5 reabre na mesma aba', v.ativa === 'Demandas' && v.hash === '#/almoxarifado/demandas', { a: v.ativa, h: v.hash });
    await clicarAba(page, 'Fila'); v = await ver(page);
    confere('de volta à Fila, a fila aparece com as 3 OPs', v.hash === '#/almoxarifado' && /Kiting/.test(v.texto) && v.numeros.Fila === '3', { h: v.hash, n: v.numeros });
    confere('a coluna Ações continua fixa na tabela da fila depois de trocar de aba', await page.evaluate(() => !!document.querySelector('.acn-main table .acn-col-fixa')));
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
    confere('nada foi gravado', t.gravacoes.filter(g => !/\/rpc\/|visualizacoes_recentes|presenca|ver_como/.test(g.url)).length === 0, t.gravacoes.map(g => g.metodo + ' ' + g.url.slice(0, 90)));
  } finally { await browser.close(); }
}

async function recado() {
  console.log('2) O aviso de demanda cai na aba Demandas');
  const t = await abrir({ largura: 1366, altura: 768, simular });
  const { page, browser } = t;
  try {
    await page.goto(BASE + '#/inicio', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(2500);
    await page.evaluate((id) => { window.__acnDeepLink = { contexto: 'demanda', contextoId: id }; window.dispatchEvent(new CustomEvent('acn:ir-para-aba', { detail: { aba: 'almoxarifado' } })); }, DEMANDAS[1].id);
    await espera(5000);
    let v = await ver(page);
    confere('vindo de outra tela: cai na aba Demandas', v.ativa === 'Demandas' && v.hash === '#/almoxarifado/demandas', { a: v.ativa, h: v.hash });
    confere('e a janela da demanda avisada está aberta e à vista', await janelaVisivel(page, 'ZZ conferir parafuso de teste'));

    await page.goto(BASE + '#/almoxarifado', { waitUntil: 'domcontentloaded' }); await page.reload({ waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(4000);
    v = await ver(page);
    confere('(começa na Fila)', v.ativa === 'Fila', v.ativa);
    await page.evaluate((id) => { window.__acnDeepLink = { contexto: 'demanda', contextoId: id }; window.dispatchEvent(new CustomEvent('acn:abrir-registro')); }, DEMANDAS[0].id);
    await espera(2500); v = await ver(page);
    confere('já na tela: o aviso leva à aba Demandas', v.ativa === 'Demandas', v.ativa);
    confere('com a janela à vista', await janelaVisivel(page, 'ZZ separar cabo de teste'));
    await page.screenshot({ path: path.join(FOTOS, 'almox-abas-recado.png') });
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

async function telecom() {
  console.log('3) O Telecom usa a mesma tela, sem estas abas');
  const t = await abrir({ largura: 1366, altura: 768, simular });
  const { page, browser } = t;
  try {
    await page.goto(BASE + '#/telecom/separacao', { waitUntil: 'domcontentloaded' }); await esperarSistema(page); await espera(5000);
    const listas = await page.evaluate(() => [...document.querySelectorAll('.acn-main [role="tablist"]')].map(l => [...l.querySelectorAll('[role="tab"] span')].map(s => s.innerText.trim())));
    confere('só a barra de abas do próprio Telecom', listas.length === 1 && !listas[0].includes('Estoque'), listas);
    const v = await ver(page);
    confere('a fila do Telecom aparece, sem estoque nem reposição', /Separação e envio — OPs de rádio/.test(v.texto) && !/Reposição de Estoque/.test(v.texto) && v.hash === '#/telecom/separacao', { h: v.hash, t: v.texto });
    confere('sem erro de página', t.falhasDePagina.length === 0, t.falhasDePagina);
  } finally { await browser.close(); }
}

(async () => {
  await abas(1366, 768, false);
  await abas(390, 844, true);
  await recado();
  await telecom();
  console.log(`\n${ok} certas, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
